// EP&Co pre-merge checks. Run: node tests/verify.mjs (serves the repo on a local port).
// Fails on: protected file changes, manse calculation drift, JS errors, unapproved external requests,
// broken internal links, panels that leave the screen, touch panels that close by themselves.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { extname, join, normalize } from "node:path";
import { chromium, webkit } from "playwright";

const ROOT = new URL("..", import.meta.url).pathname;
const fails = [];
const check = (ok, msg) => { console.log((ok ? "ok   " : "FAIL ") + msg); if (!ok) fails.push(msg); };

// 1. protected files: CNAME and /manse/ must match tests/protected.sha256 byte for byte
for (const line of (await readFile(join(ROOT, "tests/protected.sha256"), "utf8")).trim().split("\n")) {
  const [hash, file] = line.split(/\s+/);
  const got = createHash("sha256").update(await readFile(join(ROOT, file))).digest("hex");
  check(got === hash, `protected ${file} unchanged`);
}

// 2. static server that behaves like GitHub Pages (dir -> index.html, unknown -> 404.html)
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2", ".txt": "text/plain", ".xml": "application/xml" };
const server = createServer(async (req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (p.includes("..") || /^\/(\.git|\.github|node_modules|tests)(\/|$)/.test(p)) { res.writeHead(403); return res.end(); }
  let f = join(ROOT, p);
  try { if ((await stat(f)).isDirectory()) f = join(f, "index.html"); res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }); res.end(await readFile(f)); }
  catch { res.writeHead(404, { "content-type": TYPES[".html"] }); res.end(await readFile(join(ROOT, "404.html"))); }
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;

// external hosts still allowed, per page. /manse/ keeps Google Fonts until issue #3 lands.
const ALLOWED = { "/manse/": [/^https:\/\/fonts\.(googleapis|gstatic)\.com\//] };
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] } : {});
async function page(vp, opts = {}, path = "/", br = browser) {
  const ctx = await br.newContext({ viewport: vp, ...opts }), p = await ctx.newPage(), errs = [], ext = [];
  p.on("pageerror", e => errs.push(e.message));
  p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  p.on("request", r => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith("data:") && !(ALLOWED[path] || []).some(rx => rx.test(u))) ext.push(u); });
  await p.goto(BASE + path); await p.waitForTimeout(800);
  return { p, errs, ext, ctx };
}

// 3. every page: no JS errors, no unapproved external requests
for (const path of ["/", "/privacy/", "/manse/", "/404.html"]) {
  const { p, errs, ext, ctx } = await page({ width: 1366, height: 768 }, {}, path);
  check(errs.length === 0, `${path} no JS errors ${errs.join(" | ")}`);
  check(ext.length === 0, `${path} no unapproved external requests ${ext.join(" ")}`);
  // 4. internal links resolve
  const links = await p.$$eval("a[href]", as => as.map(a => a.getAttribute("href")).filter(h => h.startsWith("/")));
  for (const h of [...new Set(links)]) { const r = await ctx.request.get(BASE + h.split("#")[0]); check(r.status() === 200, `${path} link ${h} -> ${r.status()}`); }
  await ctx.close();
}
for (const f of ["/robots.txt", "/sitemap.xml", "/.well-known/security.txt", "/favicon.ico", "/assets/img/og.jpg"]) {
  const r = await (await browser.newContext()).request.get(BASE + f); check(r.status() === 200, `${f} served`);
}

// 5. manse calculation snapshot
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), p = await ctx.newPage();
  const data = p.waitForResponse(r => r.url().endsWith("/manse/data.json"), { timeout: 10000 });
  await p.goto(BASE + "/manse/");
  check((await data).ok(), "manse data.json loaded");
  await p.waitForFunction(() => window.Saju && window.Saju.chart, null, { timeout: 5000 });
  const inputs = [
    { y: 2000, m: 2, d: 29, h: 12, mi: 0, lunar: false, leap: false, male: true, yajasi: false, hourUnknown: false },
    { y: 1999, m: 12, d: 31, h: 23, mi: 40, lunar: false, leap: false, male: false, yajasi: true, hourUnknown: false },
    { y: 2001, m: 1, d: 1, h: 0, mi: 0, lunar: true, leap: false, male: true, yajasi: false, hourUnknown: true }];
  const out = await p.evaluate(ins => ins.map(i => JSON.stringify(window.Saju.chart(i))), inputs);
  const hash = createHash("sha256").update(out.join("\n")).digest("hex");
  const want = (await readFile(join(ROOT, "tests/manse-chart.sha256"), "utf8")).trim();
  check(hash === want, `manse chart() results unchanged (${hash.slice(0, 12)})`);
  await ctx.close();
}

// 6. home panel stays on screen and stays open after a tap, across phone, tablet and desktop sizes
const SIZES = [[320, 568, 1], [390, 844, 1], [667, 375, 1], [844, 390, 1], [852, 393, 1], [896, 414, 1], [932, 430, 1], [1024, 480, 1], [768, 1024, 1], [1366, 768, 0], [1920, 1080, 0]];
for (const [w, h, touch] of SIZES) {
  const { p, ctx, errs, ext } = await page({ width: w, height: h }, touch ? { hasTouch: true, isMobile: true } : {});
  for (const id of ["apps", "models"]) {
    const star = `.star[data-peek="${id}"]`;
    try { if (touch) await p.tap(star, { timeout: 3000 }); else await p.click(star, { timeout: 3000 }); } catch { check(false, `${w}x${h} ${id} star can be ${touch ? "tapped" : "clicked"}`); continue; }
    await p.waitForTimeout(1200);
    const r = await p.evaluate(sel => { const e = document.querySelector(sel); if (!e || !e.classList.contains("on")) return null; const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, sh: e.scrollHeight, ch: e.clientHeight, ov: getComputedStyle(e).overflowY }; }, `#peek-${id}`);
    check(!!r, `${w}x${h} ${id} panel open 1.2s after ${touch ? "tap" : "click"}`);
    if (r) check(r.top >= 0 && r.bottom <= h && r.left >= 0 && r.right <= w && (r.sh <= r.ch + 1 || r.ov === "auto"), `${w}x${h} ${id} panel inside screen (${Math.round(r.top)}-${Math.round(r.bottom)})`);
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  }
  check(errs.length === 0 && ext.length === 0, `${w}x${h} no errors or external requests while using panels ${errs.concat(ext).join(" | ")}`);
  await ctx.close();
}

// 7. keyboard: Enter opens, focus moves into panel, Escape closes and returns focus (normal and reduced motion)
for (const rm of ["no-preference", "reduce"]) {
  const { p, ctx } = await page({ width: 1366, height: 768 }, { reducedMotion: rm });
  await p.focus('.menu [data-peek="apps"]'); await p.keyboard.press("Enter"); await p.waitForTimeout(300);
  check(await p.evaluate(() => document.activeElement.classList.contains("close")), `keyboard open moves focus to close button (${rm})`);
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  check(await p.evaluate(() => !document.querySelector(".peek.on") && document.activeElement.dataset.peek === "apps"), `Escape closes and returns focus (${rm})`);
  // first visit stores nothing
  check(await p.evaluate(() => localStorage.length === 0), `first visit writes no localStorage (${rm})`);
  await ctx.close();
}

// 8. touch flow: switch panels, re-tap closes, close button, manse card navigates
{
  const { p, ctx, errs, ext } = await page({ width: 390, height: 844 }, { hasTouch: true, isMobile: true });
  const openId = () => p.evaluate(() => document.querySelector(".peek.on")?.id || null);
  await p.tap('.star[data-peek="apps"]'); await p.waitForTimeout(400);
  await p.tap('.star[data-peek="models"]'); await p.waitForTimeout(400);
  check(await openId() === "peek-models", "touch: Apps -> Models switches directly");
  await p.tap('.star[data-peek="models"]'); await p.waitForTimeout(400);
  check(await openId() === null, "touch: same star again closes");
  await p.tap('.star[data-peek="apps"]'); await p.waitForTimeout(400);
  await p.tap("#peek-apps .close"); await p.waitForTimeout(400);
  check(await openId() === null, "touch: close button closes");
  await p.tap('.star[data-peek="apps"]'); await p.waitForTimeout(400);
  await Promise.all([p.waitForURL(/\/manse\/$/), p.tap('#peek-apps a.slot.card[href="/manse/"]')]);
  check(p.url().endsWith("/manse/"), "touch: manse card opens /manse/");
  check(errs.length === 0, `touch flow no JS errors ${errs.join(" | ")}`);
  await ctx.close();
}

// 9. language choice survives a reload; Korean labels and aria-label switch
{
  const { p, ctx } = await page({ width: 1366, height: 768 });
  await p.click('[data-lang="ko"]'); await p.reload(); await p.waitForTimeout(500);
  check(await p.evaluate(() => document.documentElement.lang === "ko" && localStorage.getItem("epnco-lang") === "ko"), "KO choice restored after reload");
  check(await p.evaluate(() => document.querySelector("#peek-apps .close").getAttribute("aria-label") === "닫기" && document.querySelector(".legal .pp").textContent === "개인정보처리방침"), "KO text and aria-label applied");
  await ctx.close();
}

// 10. without JavaScript the key links still exist
for (const w of [320, 390, 844, 1366]) {
  const { p, ctx } = await page({ width: w, height: 700 }, { javaScriptEnabled: false });
  const box = await p.$eval(".nojs", e => { const b = e.getBoundingClientRect(); return [b.left, b.right]; });
  check(box[0] >= 0 && box[1] <= w, `no-JS links inside ${w}px screen`);
  const hrefs = await p.$$eval(".nojs a", as => as.map(a => a.getAttribute("href")));
  check(hrefs.includes("/manse/") && hrefs.includes("/privacy/") && await p.isVisible(".nojs"), "no-JS fallback links to /manse/ and /privacy/ are visible");
  check(!(await p.isVisible(".star")) && !(await p.isVisible(".menu")), "no-JS hides controls that need JavaScript");
  await ctx.close();
}

// 11. unknown path answers 404 with the 404 page
{
  const ctx = await browser.newContext(), r = await ctx.request.get(BASE + "/no-such-page");
  check(r.status() === 404 && (await r.text()).includes("Lost in the stars"), "unknown path returns 404 page");
  await ctx.close();
}

// 12. WebKit (Safari family): home loads clean, tap keeps panel open, panel on screen
{
  let wk = null; try { wk = await webkit.launch(); } catch (e) { check(!process.env.CI, "WebKit available" + (process.env.CI ? "" : " (skipped locally)")); }
  if (wk) {
    for (const [w, h] of [[390, 844], [844, 390], [1366, 768]]) {
      const { p, ctx, errs, ext } = await page({ width: w, height: h }, w < 1000 ? { hasTouch: true, isMobile: true } : {}, "/", wk);
      const star = '.star[data-peek="apps"]';
      if (w < 1000) await p.tap(star); else await p.click(star);
      await p.waitForTimeout(1200);
      const r = await p.evaluate(() => { const e = document.querySelector("#peek-apps.on"); if (!e) return null; const b = e.getBoundingClientRect(); return [b.top, b.bottom]; });
      check(!!r && r[0] >= 0 && r[1] <= h, `WebKit ${w}x${h} panel open and on screen`);
      check(errs.length === 0 && ext.length === 0, `WebKit ${w}x${h} no errors or external requests ${errs.concat(ext).join(" | ")}`);
      await ctx.close();
    }
    await wk.close();
  }
}

await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} check(s) failed` : "\nall checks passed");
process.exit(fails.length ? 1 : 0);
