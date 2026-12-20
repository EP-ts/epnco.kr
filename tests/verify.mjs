// EP&Co pre-merge checks. Run: node tests/verify.mjs (serves the repo on a local port).
// Fails on: protected file changes, manse calculation drift, JS errors, unapproved external requests,
// broken internal links, panels that leave the screen, touch panels that close by themselves.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";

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
  if (p.includes("..")) { res.writeHead(400); return res.end(); }
  let f = join(ROOT, p);
  try { if ((await stat(f)).isDirectory()) f = join(f, "index.html"); res.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream" }); res.end(await readFile(f)); }
  catch { res.writeHead(404, { "content-type": TYPES[".html"] }); res.end(await readFile(join(ROOT, "404.html"))); }
}).listen(0);
const BASE = `http://localhost:${server.address().port}`;

// external hosts still allowed, per page. /manse/ keeps Google Fonts until issue #3 lands.
const ALLOWED = { "/manse/": [/^https:\/\/fonts\.(googleapis|gstatic)\.com\//] };
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] } : {});
async function page(vp, opts = {}, path = "/") {
  const ctx = await browser.newContext({ viewport: vp, ...opts }), p = await ctx.newPage(), errs = [], ext = [];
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
  const { p, ctx } = await page({ width: 1280, height: 800 }, {}, "/manse/");
  await p.waitForFunction(() => window.Saju, null, { timeout: 5000 });
  const inputs = [
    { y: 2000, m: 2, d: 29, h: 12, mi: 0, lunar: false, leap: false, male: true, yajasi: false, hourUnknown: false },
    { y: 1999, m: 12, d: 31, h: 23, mi: 40, lunar: false, leap: false, male: false, yajasi: true, hourUnknown: false },
    { y: 2001, m: 1, d: 1, h: 0, mi: 0, lunar: true, leap: false, male: true, yajasi: false, hourUnknown: true }];
  await p.waitForTimeout(800);
  const out = await p.evaluate(ins => ins.map(i => JSON.stringify(window.Saju.chart(i))), inputs);
  const hash = createHash("sha256").update(out.join("\n")).digest("hex");
  const want = (await readFile(join(ROOT, "tests/manse-chart.sha256"), "utf8")).trim();
  check(hash === want, `manse chart() results unchanged (${hash.slice(0, 12)})`);
  await ctx.close();
}

// 6. home panel stays on screen and stays open after a tap, across phone, tablet and desktop sizes
const SIZES = [[320, 568, 1], [390, 844, 1], [667, 375, 1], [844, 390, 1], [852, 393, 1], [896, 414, 1], [932, 430, 1], [1024, 480, 1], [768, 1024, 1], [1366, 768, 0], [1920, 1080, 0]];
for (const [w, h, touch] of SIZES) {
  const { p, ctx } = await page({ width: w, height: h }, touch ? { hasTouch: true, isMobile: true } : {});
  for (const id of ["apps", "models"]) {
    const star = `.star[data-peek="${id}"]`;
    try { if (touch) await p.tap(star, { timeout: 3000 }); else await p.click(star, { timeout: 3000 }); } catch { check(false, `${w}x${h} ${id} star can be ${touch ? "tapped" : "clicked"}`); continue; }
    await p.waitForTimeout(1200);
    const r = await p.evaluate(sel => { const e = document.querySelector(sel); if (!e || !e.classList.contains("on")) return null; const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, sh: e.scrollHeight, ch: e.clientHeight, ov: getComputedStyle(e).overflowY }; }, `#peek-${id}`);
    check(!!r, `${w}x${h} ${id} panel open 1.2s after ${touch ? "tap" : "click"}`);
    if (r) check(r.top >= 0 && r.bottom <= h && r.left >= 0 && r.right <= w && (r.sh <= r.ch + 1 || r.ov === "auto"), `${w}x${h} ${id} panel inside screen (${Math.round(r.top)}-${Math.round(r.bottom)})`);
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  }
  await ctx.close();
}

// 7. keyboard: Enter opens, focus moves into panel, Escape closes and returns focus
{
  const { p, ctx } = await page({ width: 1366, height: 768 });
  await p.focus('.menu [data-peek="apps"]'); await p.keyboard.press("Enter"); await p.waitForTimeout(300);
  check(await p.evaluate(() => document.activeElement.classList.contains("close")), "keyboard open moves focus to close button");
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  check(await p.evaluate(() => !document.querySelector(".peek.on") && document.activeElement.dataset.peek === "apps"), "Escape closes and returns focus");
  // first visit stores nothing
  check(await p.evaluate(() => localStorage.length === 0), "first visit writes no localStorage");
  await ctx.close();
}

await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} check(s) failed` : "\nall checks passed");
process.exit(fails.length ? 1 : 0);
