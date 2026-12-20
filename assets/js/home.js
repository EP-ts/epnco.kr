"use strict";
document.documentElement.classList.add("js");
const smallMQ = matchMedia("(max-width: 820px), (max-height: 500px) and (orientation: landscape)"), small = () => smallMQ.matches;  /* same breakpoint as site.css */
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];

/* sky: stars, real moon phase, drifting clouds, a rare shooting star */
const cv = $("#sky"), g = cv.getContext("2d"); let W, H, pts = [], clouds = [], mx = 0, my = 0, px = 0, py = 0, moon = { x: 0, y: 0, r: 0 };
const SYNODIC = 29.530588853, NEW_MOON = Date.UTC(2000, 0, 6, 18, 14) / 864e5;
const moonPhase = () => { if (window.__phase != null) return window.__phase; const d = Date.now() / 864e5 - NEW_MOON; return ((d % SYNODIC) + SYNODIC) % SYNODIC / SYNODIC; };  /* 0 new, .5 full */
function cloudSprite(w, h, seed, lit) {
  /* wispy night cloud: fbm noise stretched sideways, dark body that hides stars, moonlit fringe on top */
  const S = 2, cw = w / S | 0, ch = h / S | 0, c = document.createElement("canvas"); c.width = cw; c.height = ch;
  const x = c.getContext("2d"), im = x.createImageData(cw, ch), P = new Uint8Array(512); let r = seed;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 256; i++) P[i] = i; for (let i = 255; i > 0; i--) { const j = rnd() * (i + 1) | 0; [P[i], P[j]] = [P[j], P[i]]; } for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const sm = t => t * t * (3 - 2 * t), hv = (i, j) => P[P[i & 255] + (j & 255)] / 255;
  const vn = (u, v) => { const i = Math.floor(u), j = Math.floor(v), fu = sm(u - i), fv = sm(v - j);
    return (hv(i, j) * (1 - fu) + hv(i + 1, j) * fu) * (1 - fv) + (hv(i, j + 1) * (1 - fu) + hv(i + 1, j + 1) * fu) * fv; };
  const fbm = (u, v) => { let a = .5, s = 0; for (let o = 0; o < 5; o++) { s += a * vn(u, v); u = u * 2.03 + 17; v = v * 2.03 + 9; a *= .5; } return s; };
  const den = (px, py) => { const nx = px / cw, ny = py / ch, ex = sm(Math.max(0, 1 - Math.abs(nx - .5) * 2)), ey = sm(Math.max(0, 1 - Math.abs(ny - .55) * 2.1));
    const n = fbm(nx * w / 150, ny * h / 55); return Math.max(0, Math.min(1, (n * Math.sqrt(ex * ey) - .3) * 2.6)); };
  for (let py = 0; py < ch; py++) for (let px = 0; px < cw; px++) {
    const d = den(px, py), up = d - den(px, py - 3), edge = Math.max(0, up) * 2.4, k = (py * cw + px) * 4;
    const hl = Math.min(1, edge * lit + (1 - d) * .25 * lit);
    im.data[k] = 34 + 150 * hl; im.data[k + 1] = 40 + 148 * hl; im.data[k + 2] = 66 + 150 * hl; im.data[k + 3] = 255 * Math.min(1, d * .95 + edge * .3 * lit);
  }
  x.putImageData(im, 0, 0); return c;
}
const spriteCache = {};
function size() {
  const d = Math.min(devicePixelRatio, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
  pts = Array.from({ length: Math.round(620 * W * H / 1e6) }, () => ({ x: Math.random() * W, y: Math.random() * H, z: Math.random(), p: Math.random() * 6.28, s: .6 + Math.random() * 1.6 }));
  const sm = small(); moon = { x: sm ? W - 64 : W - 170, y: sm ? 120 : 175, r: sm ? 26 : 42 };
  clouds = [
    { y: H * .26, w: 640, h: 130, v: 4.5, a: .55, s: 37, l: .45, x: W * .06 },
    { y: H * .62, w: 760, h: 150, v: 3.5, a: .5, s: 53, l: .35, x: W * .5 },
    { y: H * .86, w: 700, h: 140, v: 5, a: .55, s: 71, l: .3, x: -260 }
  ].map(c => ({ ...c, img: spriteCache[c.s] || (spriteCache[c.s] = cloudSprite(c.w, c.h, c.s, c.l)) }));  /* drawn once, reused on resize */
}
const moonImgs = []; const moonImg = i => moonImgs[i] || (moonImgs[i] = Object.assign(new Image(), { src: `/assets/img/moon/${i}.png`, onload: () => { if (calm) draw(0); } }));  /* only the phase on screen is downloaded */
function drawMoon() {
  const { x, y, r } = moon, ph = moonPhase(), lit = (1 - Math.cos(ph * 2 * Math.PI)) / 2, im = moonImg(Math.round(ph * 8) % 8);
  const glow = g.createRadialGradient(x, y, r * .6, x, y, r * 4.2); glow.addColorStop(0, `rgba(246,236,210,${.05 + lit * .2})`); glow.addColorStop(1, "rgba(246,236,210,0)");
  g.fillStyle = glow; g.beginPath(); g.arc(x, y, r * 4.2, 0, 6.29); g.fill();
  if (im.complete && im.naturalWidth) g.drawImage(im, x - r, y - r, 2 * r, 2 * r);
}
let shoot = null, nextShot = performance.now() + 4000;
function drawShoot(t) {
  if (!shoot && t > nextShot) {
    let sx, sy, tries = 0; do { sx = W * (.15 + Math.random() * .7); sy = H * (.06 + Math.random() * .3); } while (Math.hypot(sx - moon.x, sy - moon.y) < 160 && ++tries < 12);
    const ang = Math.PI * (.72 + Math.random() * .12);                                                    /* down and to the left */
    shoot = { sx, sy, dx: Math.cos(ang), dy: Math.sin(ang), len: 110 + Math.random() * 70, dist: 260 + Math.random() * 140, t0: t, dur: 950 };
  }
  if (!shoot) return;
  const k = (t - shoot.t0) / shoot.dur; if (k >= 1) { shoot = null; nextShot = t + 9000 + Math.random() * 2500; return; }
  const e = 1 - Math.pow(1 - k, 2), hx = shoot.sx + shoot.dx * shoot.dist * e, hy = shoot.sy + shoot.dy * shoot.dist * e;
  const tl = shoot.len * Math.min(1, k * 3) * (1 - k * .6), tx = hx - shoot.dx * tl, ty = hy - shoot.dy * tl, a = k < .15 ? k / .15 : 1 - (k - .15) / .85;
  const gr = g.createLinearGradient(hx, hy, tx, ty); gr.addColorStop(0, `rgba(255,248,230,${.85 * a})`); gr.addColorStop(1, "rgba(255,248,230,0)");
  g.strokeStyle = gr; g.lineWidth = 1.4; g.lineCap = "round"; g.beginPath(); g.moveTo(hx, hy); g.lineTo(tx, ty); g.stroke();
}
let last = 0;
function draw(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  px += (mx - px) * .04; py += (my - py) * .04;
  g.clearRect(0, 0, W, H);
  const gr = g.createRadialGradient(W * .72, H * .95, 0, W * .72, H * .95, Math.max(W, H) * .95);
  gr.addColorStop(0, "rgba(40,52,100,.6)"); gr.addColorStop(.5, "rgba(18,22,44,.35)"); gr.addColorStop(1, "rgba(7,9,15,0)");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (const s of pts) { const r = s.z > .93 ? 1.6 : .3 + s.z * .9, a = calm ? .8 : .4 + .6 * Math.abs(Math.sin(t / 1000 * s.s + s.p));
    g.globalAlpha = a; g.fillStyle = r > 1.4 ? "#fff3d6" : "#fff"; g.beginPath(); g.arc(s.x + px * s.z * 18, s.y + py * s.z * 18, r, 0, 6.29); g.fill(); }
  g.globalAlpha = 1;
  if (!calm) drawShoot(t);
  drawMoon();
  for (const c of clouds) { if (!calm) { c.x += c.v * dt; if (c.x > W + 40) c.x = -c.w - 40; }
    g.globalAlpha = c.a; g.drawImage(c.img, c.x + px * 8, c.y - c.h / 2 + py * 6, c.w, c.h); }
  g.globalAlpha = 1;
  if (!calm && !document.hidden) requestAnimationFrame(draw); else running = false;
}
let running = true;
size(); requestAnimationFrame(draw);
document.addEventListener("visibilitychange", () => { if (!document.hidden && !calm && !running) { running = true; last = performance.now(); requestAnimationFrame(draw); } });
if (calm) setInterval(() => { if (!document.hidden) draw(0); }, 60000);
addEventListener("mousemove", e => { mx = e.clientX / W - .5; my = e.clientY / H - .5; });

/* stars and their peek panels
   mouse: hover previews, click pins. touch and keyboard: tap or Enter opens and it stays until closed. */

function place() {
  $$(".star").forEach(s => { s.style.left = (+(small() ? s.dataset.mx : s.dataset.x) * innerWidth) + "px"; s.style.top = Math.max(124, +(small() ? s.dataset.my : s.dataset.y) * innerHeight) + "px"; });  /* keep clear of the header */
  $$(".peek").forEach(p => {
    if (small()) { p.style.left = p.style.top = ""; return; }
    const r = $(`.star[data-peek="${p.id.slice(5)}"]`).getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    p.style.left = Math.max(20, r.left - w - 36) + "px";
    p.style.top = Math.max(96, Math.min(innerHeight - h - 90, r.top + r.height / 2 - h / 2)) + "px"; });
}
let resizeT; place();
addEventListener("resize", () => { clearTimeout(resizeT); resizeT = setTimeout(() => { size(); place(); if (calm) draw(0); }, 150); });

let open = null, pinned = false, hideT, opener = null;
function show(id, pin) {
  clearTimeout(hideT); if (pin) pinned = true;
  if (open === id) return; open = id;
  $$(".peek").forEach(p => { const on = p.id === "peek-" + id; p.classList.toggle("on", on); p.setAttribute("aria-hidden", !on); });
  $$("[data-peek]").forEach(a => { const on = a.dataset.peek === id; a.classList.toggle("hot", on); a.setAttribute("aria-expanded", on); });
  document.body.classList.add("peeking");
}
function hide(returnFocus) {
  clearTimeout(hideT); if (!open) return;
  open = null; pinned = false;
  $$(".peek").forEach(p => { p.classList.remove("on"); p.setAttribute("aria-hidden", "true"); });
  $$("[data-peek]").forEach(a => { a.classList.remove("hot"); a.setAttribute("aria-expanded", "false"); });
  document.body.classList.remove("peeking");
  if (returnFocus && opener) opener.focus();
}
const later = () => { if (pinned) return; clearTimeout(hideT); hideT = setTimeout(hide, 260); };
$$("[data-peek]").forEach(a => {
  a.setAttribute("aria-controls", "peek-" + a.dataset.peek); a.setAttribute("aria-expanded", "false");
  a.addEventListener("pointerenter", e => { if (e.pointerType === "mouse" && !pinned) show(a.dataset.peek); });
  a.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") later(); });
  a.addEventListener("click", e => { opener = a; if (open === a.dataset.peek && pinned) { hide(); return; } show(a.dataset.peek, true); if (e.detail === 0) { const c = $(`#peek-${a.dataset.peek} .close`); setTimeout(() => c.focus(), 60); } });  /* wait until the panel is visible */  /* keyboard: move into the panel */
});
$$(".peek").forEach(p => {
  p.setAttribute("aria-hidden", "true");
  p.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") clearTimeout(hideT); });
  p.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") later(); });
});
$$(".peek .close").forEach(b => b.addEventListener("click", () => hide(true)));
document.addEventListener("click", e => { if (open && !e.target.closest("[data-peek],.peek")) hide(); });
document.addEventListener("focusin", e => { if (open && !e.target.closest("[data-peek],.peek")) hide(); });
addEventListener("keydown", e => { if (e.key === "Escape" && open) hide(true); });

/* contact address is assembled here so it is not sitting in the HTML for scrapers */
$$("[data-mail]").forEach(el => { const m = el.dataset.mail.split("|").reverse().join("@"); if (el.tagName === "A") el.href = "mailto:" + m; el.textContent = m; });

/* EN / KO */
const KO = {"Privacy Policy": "개인정보처리방침", "Close": "닫기", "All models are AI-generated virtual characters.": "소속 모델은 모두 AI로 만든 가상 인물입니다."};
const EN = {}; for (const k in KO) EN[KO[k]] = k;
function setLang(l, save) {
  const map = l === "ko" ? KO : EN, w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) { if (n.parentElement.closest(".hero-title,.mark")) continue; const t = n.nodeValue.trim(); if (t && map[t]) n.nodeValue = n.nodeValue.replace(t, map[t]); }
  $$("[data-aria-en]").forEach(el => el.setAttribute("aria-label", l === "ko" ? el.dataset.ariaKo : el.dataset.ariaEn));
  document.documentElement.lang = l;
  $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === l));
  if (save) { try { localStorage.setItem("epnco-lang", l); } catch (e) {} }
  place();
}
$$("[data-lang]").forEach(b => b.onclick = () => setLang(b.dataset.lang, true));
let first = "en"; try { first = localStorage.getItem("epnco-lang") || ((navigator.language || "").startsWith("ko") ? "ko" : "en"); } catch (e) {}
if (first === "ko") setLang("ko");
