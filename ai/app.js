"use strict";
/* 문제: [번호, 분야, 문장, 정답(OX는 1/0, 고르기는 보기 번호), 이유, 언제, 예시, 난이도, 보기 넷?]
   번호가 학습 기록의 열쇠다. 번호를 바꾸거나 다시 쓰지 않는다. */
const $ = q => document.querySelector(q), KEY = "epnco-ai", DAY = 864e5, REAL = 9;
const ORDER = [8, 9, 0, 1, 2, 3, 4, 10, 11];
const STAGES = ["이해", "찾기", "부탁", "자료", "나누기", "검수", "굴리기", "도구", "소통", "실전"];
const FIELDS = ["전체", "콘텐츠", "앱 만들기"];
const SCOLD = ["AI를 사람으로 착각했어.", "이러니 시킬 게 없다고 하지.", "그렇게 시키면 뻔한 답만 나와.", "안 준 걸 알 거라고 믿었네.", "그러다 끝에 가서 다 엎는다.", "그냥 냈으면 네 이름으로 틀려.", "매번 처음부터 하겠다는 거네.", "이름값 말고 할 일을 봐.", "네 머릿속은 AI한테 안 보여.", "돈과 시간을 버리는 쪽이야."];
const TASKS = ["AI가 자신 있게 틀린 답을 하나 찾아 왜 틀렸는지 적기", "지난주에 한 일을 적고 AI에 넘길 일 3개 고르기", "실패했던 부탁글 하나를 고쳐서 다시 시켜보기", "내 파일 하나를 주고 그 안에서만 답하게 하기", "큰 일 하나를 4단계로 쪼개 확인하며 끝내기", "AI 글 하나에서 사실 5개를 골라 출처 확인하기", "세 번 넘게 한 일을 지시문 하나로 저장하기", "같은 부탁을 AI 두 곳에 시키고 나은 쪽 고르기", "나를 소개하는 글 10줄을 써서 새 대화에 붙이기", "AI로 만든 결과물 하나를 끝까지 완성해 공개하기"];

/* box[번호] = [맞힌 횟수, 몇 번째로 풀었나, 푼 날], log[날] = 푼 개수, lv = 지금 난이도, task[단계] = 과제 한 날 */
const fresh = () => ({ v: 1, n: 0, last: null, box: {}, log: {}, lv: 2, task: {}, field: 0, tip: 0, rep: 0 });
let S = fresh(), Q = [], cur = null, answered = 0;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { /* 저장을 못 읽으면 새로 시작 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 저장이 막힌 브라우저에서도 풀 수는 있다 */ } };
const day = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const svg = (box, parts) => { const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", box); s.setAttribute("aria-hidden", "true");
  for (const [t, a] of parts) { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); s.append(e); } return s; };

const pool = () => Q.filter(q => q.st !== REAL || !S.field || q.kind === S.field + 5);
/* 순서: 다시 볼 때가 된 문제, 방금 틀린 단계의 새 문제, 새 문제(단계마다 6개씩, 내 난이도에 가까운 것부터, 네 번에 한 번은 실전), 오래된 문제.
   틀리면 3문제 뒤, 맞히면 2일과 7일 뒤에 다시 나온다 */
function pick() {
  const today = day(), all = pool().filter(q => q.id !== S.last), rec = q => S.box[q.id], old = (a, b) => rec(a)[1] - rec(b)[1];
  const due = all.filter(q => { const r = rec(q); return r && (r[0] === 0 ? S.n - r[1] >= 3 : r[0] < 3 && today - r[2] >= (r[0] === 1 ? 2 : 7)); }).sort(old);
  const news = all.filter(q => !rec(q)).sort((a, b) => a.st - b.st || Math.abs(a.lv - S.lv) - Math.abs(b.lv - S.lv) || a.id - b.id);
  /* 복습은 두 번 이어서 내지 않는다. 많이 틀려도 새 문제가 사이사이 나온다 */
  if (due.length && !(S.rep && news.length)) return due[0];
  const lastQ = Q.find(q => q.id === S.last), missed = lastQ && S.box[S.last]?.[0] === 0;
  const first = missed ? news.find(q => q.st === lastQ.st) : S.n % 4 === 3 ? news.find(q => q.st === REAL) : null;
  if (first) return first;
  const seen = {}, round = new Map();
  for (const q of all) if (rec(q)) seen[q.st] = (seen[q.st] ?? 0) + 1;
  for (const q of news) { const i = seen[q.st] ?? 0; seen[q.st] = i + 1; round.set(q.id, Math.floor(i / 6)); }
  news.sort((a, b) => round.get(a.id) - round.get(b.id));
  return news[0] ?? all.filter(rec).sort(old)[0];
}

const streak = () => { let d = day(), n = 0; if (!S.log[d]) d--; while (S.log[d]) { n++; d--; } return n; };
const head = () => { $("#today").textContent = "오늘 " + (S.log[day()] ?? 0) + "개"; };
const stageName = q => q.st === REAL ? "실전 · " + FIELDS[q.kind - 5] : q.st + 1 + "단계 · " + STAGES[q.st];

function ask() {
  cur = pick(); answered = 0;
  const r = S.box[cur.id];
  document.body.className = "";
  $("#tag").textContent = !r ? stageName(cur) : r[0] === 0 ? "틀렸던 문제 다시" : r[0] < 3 ? "기억나? 복습" : "졸업한 문제 확인";
  $("#verdict").textContent = ""; $("#q").textContent = cur.text; $("#explain").hidden = true; $("main").scrollTop = 0;
  const box = $("#answers"); box.textContent = ""; box.className = cur.opts ? "" : "ox";
  if (cur.opts) cur.opts.forEach((o, i) => { const b = el("button", "", o); b.type = "button"; b.onclick = () => answer(i + 1); box.append(b); });
  else for (const v of [1, 0]) { const b = el("button", v ? "o" : "x"); b.type = "button"; b.setAttribute("aria-label", v ? "맞다" : "아니다"); b.onclick = () => answer(v);
    b.append(svg("0 0 100 100", v ? [["circle", { cx: 50, cy: 50, r: 38 }]] : [["path", { d: "M18 18L82 82M82 18L18 82" }]])); box.append(b); }
  head();
}

function answer(v) {
  if (answered) return;
  answered = Date.now();
  const ok = v === cur.a, today = day();
  S.rep = S.box[cur.id] ? 1 : 0; S.n++; S.last = cur.id; S.lv = Math.min(3, Math.max(1, S.lv + (ok ? .5 : -.5)));
  S.box[cur.id] = [ok ? Math.min((S.box[cur.id]?.[0] ?? 0) + 1, 3) : 0, S.n, today];
  S.log[today] = (S.log[today] ?? 0) + 1;
  save(); head();
  document.body.className = "done " + (ok ? "ok" : "no");
  $("#verdict").textContent = (ok ? "맞혔어. " : "틀렸어. ") + "답은 " + (cur.opts ? cur.opts[cur.a - 1] : cur.a ? "O" : "X");
  $("#why").textContent = cur.why; $("#when").textContent = cur.when + " 이렇게 써봐"; $("#ex").textContent = cur.ex; $("#copy").textContent = "예시 복사";
  $("#plan").textContent = [SCOLD[cur.st] + " 조금 뒤에 다시 물어볼게.", "이틀 뒤에 다시 물어볼게.", "일주일 뒤에 마지막으로 확인할게.", "이건 졸업이야."][S.box[cur.id][0]];
  $("#explain").hidden = false; $("main").scrollTop = 0;
  const box = $("#answers"), b = el("button", "", "다음 문제"); box.textContent = ""; box.className = "next"; b.type = "button"; b.onclick = ask; box.append(b);
  /* 답을 두 번 두드려도 해설이 바로 넘어가지 않게 */
  b.disabled = true; setTimeout(() => { b.disabled = false; }, 350);
}

function sheet() {
  const today = day(), run = streak(), total = Object.values(S.log).reduce((a, b) => a + b, 0);
  $("#sum").textContent = total ? "지금까지 " + total + "번 풀었어. " + (run > 1 ? run + "일째 이어서 하는 중이야." : "하루에 하나라도 풀면 이어져.") : "아직 푼 문제가 없어. 하나만 풀어보자.";
  const days = Array.from({ length: 7 }, (_, i) => today - 6 + i), top = Math.max(5, ...days.map(d => S.log[d] ?? 0));
  $("#week").replaceChildren(...days.map(d => { const n = S.log[d] ?? 0, h = n ? Math.max(8, n / top * 72) : 0, c = el("div"); c.append(el("span", "", n || "\u00a0"), svg("0 0 14 72", [["rect", { class: "t", width: 14, height: 72, rx: 5 }], ["rect", { class: "f", y: 72 - h, width: 14, height: h, rx: 5 }]]), el(d === today ? "b" : "span", "", "일월화수목금토"[(d + 4) % 7])); return c; }));
  $("#field").replaceChildren(...FIELDS.map((f, i) => { const b = el("button", "", f); b.type = "button"; b.setAttribute("aria-pressed", S.field === i); b.onclick = () => { S.field = i; save(); sheet(); if (!answered) ask(); }; return b; }));
  $("#stages").replaceChildren(...STAGES.map((name, st) => {
    const all = pool().filter(q => q.st === st), known = all.filter(q => S.box[q.id]?.[0] > 0).length, enough = known >= all.length * .8, pass = enough && S.task[st];
    const li = el("li"), h = el("div", "h"), b = el("button", "", S.task[st] ? "과제 취소" : "과제 했어"); b.type = "button";
    h.append(el("span", pass ? "pass" : "", name + (pass ? " 통과" : "")), el("span", "", known + " / " + all.length));
    b.onclick = () => { if (S.task[st]) delete S.task[st]; else S.task[st] = day(); save(); sheet(); };
    li.append(h, Object.assign(svg("0 0 100 8", [["rect", { class: "t", width: 100, height: 8 }], ["rect", { class: "f", width: known / all.length * 100, height: 8 }]])), el("p", "", (S.task[st] ? "과제 완료: " : "과제: ") + TASKS[st]), b);
    li.querySelector("svg").setAttribute("preserveAspectRatio", "none");
    return li; }));
}

$("#open").onclick = () => { sheet(); $("#sheet").showModal(); $("#sheet").scrollTop = 0; };
$("#close").onclick = () => $("#sheet").close();
$("#copy").onclick = async () => { try { await navigator.clipboard.writeText(cur.ex); $("#copy").textContent = "복사했어"; } catch { $("#copy").textContent = "글자를 길게 눌러 복사해줘"; } };
$("#noinstall").onclick = () => { S.tip = 1; save(); $("#install").hidden = true; };
/* 폰을 다시 켰을 때 다 푼 문제가 남아 있으면 새 문제로 바꾼다 */
document.addEventListener("visibilitychange", () => { if (document.hidden || !cur) return; head(); if (answered && Date.now() - answered > 60000 && !$("#sheet").open) ask(); });

fetch("/ai/questions.json").then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(rows => {
  Q = rows.map(([id, kind, text, a, why, when, ex, lv, opts]) => ({ id, kind, st: kind === 6 || kind === 7 ? REAL : ORDER.indexOf(kind), text, a, why, when, ex, lv, opts }));
  ask();
  const ios = /iPhone|iPad/.test(navigator.userAgent), app = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  $("#install").hidden = !ios || app || !!S.tip;
}).catch(() => { $("#q").textContent = "문제를 못 불러왔어. 인터넷을 확인하고 다시 열어줘."; });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/ai/sw.js", { scope: "/ai/" }).catch(() => {});
