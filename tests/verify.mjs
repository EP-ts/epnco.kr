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
for (const path of ["/", "/privacy/", "/manse/", "/ai/", "/404.html"]) {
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

// 5b. /ai/ questions keep their shape and unique ids, a tap answers and records, next goes on
{
  const rows = JSON.parse(await readFile(join(ROOT, "ai/questions.json"), "utf8"));
  check(new Set(rows.map(r => r[0])).size === rows.length, "ai question ids unique " + rows.length);
  check(rows.every(([id, k, t, a, w, wh, ex, lv, o]) => Number.isInteger(id) && [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11].includes(k) && t && w && wh && ex && [1, 2, 3].includes(lv) && (o ? o.length === 4 && a >= 1 && a <= 4 : a === 0 || a === 1)), "ai question shape");
  for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
    const { p, errs, ctx } = await page({ width, height }, { hasTouch: true }, "/ai/");
    const seen = new Set();
    for (let i = 0; i < 12; i++) {
      const t = await p.textContent("#q"); seen.add(t);
      const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector("#answers").getBoundingClientRect().bottom <= innerHeight);
      const a = await fits(); await p.tap("#answers button"); const b = await fits();
      if (!a || !b || !(await p.isVisible("#why"))) check(false, `ai ${width}x${height} question ${i} ${t}`);
      await p.waitForTimeout(380); await p.tap("#answers button");
    }
    check(seen.size >= 7 && await p.evaluate(() => JSON.parse(localStorage.getItem("epnco-ai")).n) === 12, `ai ${width}x${height} 12 answered and saved, ${seen.size} different`);
    await p.tap("#open"); check(await p.isVisible("#stages li"), "ai record opens"); await p.tap("#close");
    check(!errs.length, "ai no JS errors " + errs.join(" | ")); await ctx.close();
  }
}

// 6. home panel stays on screen and stays open after a tap, across phone, tablet and desktop sizes
const SIZES = [[320, 568, 1], [390, 844, 1], [667, 375, 1], [844, 390, 1], [852, 393, 1], [896, 414, 1], [932, 430, 1], [1024, 480, 1], [768, 1024, 1], [1366, 768, 0], [1920, 1080, 0]];
async function verifyStars(br,w,h,touch){
 const {p,ctx,errs,ext}=await page({width:w,height:h},{hasTouch:!!touch,locale:'ko-KR'},'/',br)
 p.setDefaultTimeout(3500)
 const hit=sel=>touch?p.tap(sel):p.click(sel)
 try{
 check(await p.evaluate(()=>localStorage.length===0),'first visit clean')
 for(const [i,name] of ['Industry','Media','Studio','Digital'].entries()){
  const sel='#map .star'+i
  await hit(sel);await p.waitForTimeout(1200)
  const rect=await p.locator('main').boundingBox()
  check(rect&&rect.x>=-1&&rect.y>=-1&&rect.x+rect.width<=w+1&&rect.y+rect.height<=h+1&&await p.isVisible('main h1')&&await p.textContent('main h1')==='EP '+name&&await p.getAttribute(sel,'aria-expanded')==='true',w+'x'+h+' '+name)
 }
 await hit('#map .star3');check(await p.isHidden('main'),'repeat closes')
 await hit('#map .star2');await hit('[data-group="1"]');check((await p.innerText('main')).includes('천지예'),'Studio details')
 await hit('#back');await hit('#close');check(await p.isHidden('main'),'close')
 await hit('#map .star1');check(await p.locator('main a[rel~="noreferrer"]').count()===2,'media links')
 await p.keyboard.press('Escape')
 await hit('#lang');await p.reload();check(await p.evaluate(()=>localStorage.getItem('epnco-lang')==='en'&&document.documentElement.lang==='en'),'language')
 check(!await p.locator('a[href*="manse"],a[href^="mailto:"]').count(),'deferred links absent')
 check(!errs.length&&!ext.length,JSON.stringify([w,h,errs,ext]))
 }catch(e){check(false,w+' '+e.message.slice(0,180))}finally{await ctx.close()}
}
for(const size of SIZES)await verifyStars(browser,...size)
for(const reducedMotion of ['reduce','no-preference']){
 const {p,ctx}=await page({width:1366,height:768},{reducedMotion})
 await p.focus('.star0');await p.keyboard.press('Enter')
 check(await p.evaluate(()=>document.activeElement.id==='close'),'keyboard enter')
 await p.keyboard.press('Escape');check(await p.evaluate(()=>document.activeElement.matches('.star0')&&document.querySelector('main').hidden),'focus restored')
 await p.hover('.star1');await p.click('.star1');await p.mouse.move(5,500);await p.waitForTimeout(600)
 check(await p.isVisible('main'),'hover and click pinned')
 await ctx.close()
}
for(const width of [320,390,844,1366]){
 const {p,ctx}=await page({width,height:700},{javaScriptEnabled:false})
 check(await p.isVisible('noscript div')&&await p.isVisible('footer a')&&!await p.isVisible('#menu')&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no JS '+width)
 await ctx.close()
}
// 11. unknown path answers 404 with the 404 page
{
  const ctx = await browser.newContext(), r = await ctx.request.get(BASE + "/no-such-page");
  check(r.status() === 404 && (await r.text()).includes("Lost in the stars"), "unknown path returns 404 page");
  await ctx.close();
}
{
  let wk = null; try { wk = await webkit.launch(); } catch (e) { check(!process.env.CI, "WebKit available" + (process.env.CI ? "" : " (skipped locally)")); }
  if (wk) {
    for(const size of [[390,844,1],[844,390,1],[1366,768,0]])await verifyStars(wk,...size)
    await wk.close();
  }
}

await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} check(s) failed` : "\nall checks passed");
process.exit(fails.length ? 1 : 0);
