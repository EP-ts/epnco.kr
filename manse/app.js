// 화면 그리기
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var TJDATA = null, TJEASY = null, CH = null, NOW = new Date().getFullYear();
  var STEM_K = { '甲': '갑', '乙': '을', '丙': '병', '丁': '정', '戊': '무', '己': '기', '庚': '경', '辛': '신', '壬': '임', '癸': '계' };
  var BR_K = { '子': '자', '丑': '축', '寅': '인', '卯': '묘', '辰': '진', '巳': '사', '午': '오', '未': '미', '申': '신', '酉': '유', '戌': '술', '亥': '해' };
  var STEM_EL = { '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土', '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水' };
  var BR_EL = { '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土', '巳': '火', '午': '火', '未': '土', '申': '金', '酉': '金', '戌': '土', '亥': '水' };
  var EL_K = { '木': '목', '火': '화', '土': '토', '金': '금', '水': '수' };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tile(ch, isStem) {
    var el = isStem ? STEM_EL[ch] : BR_EL[ch], k = isStem ? STEM_K[ch] : BR_K[ch];
    return '<div class="tile el-' + el + '"><span class="big">' + k + '</span><span class="small">' + ch + ' ' + EL_K[el] + '</span></div>';
  }
  function hangul(str) { return str.split('').map(function (c) { return STEM_K[c] || BR_K[c] || c; }).join(''); }

  function readForm() {
    var v = function (id) { return parseInt($(id).value, 10); };
    var inp = { y: v('y'), m: v('m'), d: v('d'), h: v('h'), mi: v('mi'), lunar: $('cal-lunar').checked, leap: $('leap').checked, male: $('sex-m').checked, yajasi: $('yajasi').checked, hourUnknown: $('unknown').checked };
    if (!(inp.y >= 1900 && inp.y <= 2050)) throw new Error('연도는 1900년부터 2050년까지 넣을 수 있다.');
    if (!(inp.m >= 1 && inp.m <= 12)) throw new Error('월은 1부터 12까지다.');
    if (!(inp.d >= 1 && inp.d <= 31)) throw new Error('일은 1부터 31까지다.');
    if (!inp.hourUnknown) {
      if (!(inp.h >= 0 && inp.h <= 23)) throw new Error('시는 0부터 23까지다.');
      if (!(inp.mi >= 0 && inp.mi <= 59)) throw new Error('분은 0부터 59까지다.');
    }
    if (!inp.lunar) { var dim = new Date(inp.y, inp.m, 0).getDate(); if (inp.d > dim) throw new Error(inp.m + '월은 ' + dim + '일까지 있다.'); }
    return inp;
  }

  function renderChart() {
    var c = CH, cols = c.cols;
    var row = function (name, fn) { return '<tr><td class="rowname">' + name + '</td>' + cols.map(function (x) { return '<td>' + fn(x) + '</td>'; }).join('') + '</tr>'; };
    var html = '<table class="wonguk"><thead><tr><th></th>' + cols.map(function (x) { return '<th>' + x.label + '<br>' + x.ganjiK + '</th>'; }).join('') + '</tr></thead><tbody>';
    html += row('천간 십신', function (x) { return x.stemSipsin === '일간(나)' ? '<span class="me">나</span>' : x.stemSipsin; });
    html += '<tr class="tiles"><td class="rowname">천간</td>' + cols.map(function (x) { return '<td>' + tile(x.stem, true) + '</td>'; }).join('') + '</tr>';
    html += '<tr class="tiles"><td class="rowname">지지</td>' + cols.map(function (x) { return '<td>' + tile(x.branch, false) + '</td>'; }).join('') + '</tr>';
    html += row('지지 십신', function (x) { return x.branchSipsin; });
    html += row('지장간', function (x) { return hangul(x.jijanggan); });
    html += row('12운성', function (x) { return x.unseongBong + '<br><span class="sub">(' + x.unseongGeo + ')</span>'; });
    html += row('납음', function (x) { return x.naeum; });
    html += row('12신살', function (x) { return x.sinsalYear + '<br>' + x.sinsalDay; });
    html += row('공망', function (x) { return x.gongmang.length ? x.gongmang.join('·') + ' 공망' : '없음'; });
    html += row('기타 신살', function (x) { return x.extra.length ? x.extra.join('<br>') : '없음'; });
    html += row('추가 신살', function (x) { return x.more.length ? x.more.join('<br>') : '없음'; });
    html += '</tbody></table>';
    $('wonguk').innerHTML = html;

    var L = c.lunar, S = c.solar, k = c.counts;
    var facts = [
      ['양력 생일', S.y + '년 ' + S.m + '월 ' + S.d + '일'],
      ['음력 생일', L.y + '년 ' + (L.leap ? '윤' : '') + L.m + '월 ' + L.d + '일'],
      ['오행 개수', '목 ' + k[0] + ' · 화 ' + k[1] + ' · 토 ' + k[2] + ' · 금 ' + k[3] + ' · 수 ' + k[4]],
      ['공망', '년주 기준 ' + hangul(c.gongmangYear) + ' · 일주 기준 ' + hangul(c.gongmangDay)],
      ['천을귀인 자리', hangul(c.cheoneul)],
      ['월령', hangul(c.saryeong)],
      ['삼재 드는 해', hangul(c.samjae).split('').join('·') + '년']
    ];
    $('facts').innerHTML = facts.map(function (f) { return '<div class="fact"><b>' + f[0] + '</b>' + esc(f[1]) + '</div>'; }).join('');
    var p = c.corrected, pad = function (n) { return (n < 10 ? '0' : '') + n; };
    $('notes').textContent = c.input.hourUnknown
      ? '태어난 시각을 몰라 시주를 뺐다. 12운성 줄은 일간 기준(괄호 안은 그 기둥 천간 기준), 12신살 줄은 년지 기준과 일지 기준이다.'
      : '시각 보정: ' + c.notes.join(', ') + '. 계산에 쓴 시각은 ' + pad(p.h) + '시 ' + pad(p.mi) + '분이다. 12운성 줄은 일간 기준(괄호 안은 그 기둥 천간 기준), 12신살 줄은 년지 기준과 일지 기준이다.';

    $('rel').innerHTML = c.relations.length ? c.relations.map(function (r) { return '<span class="chip">' + r.a + '지 ' + hangul(r.pair[0]) + ' · ' + r.b + '지 ' + hangul(r.pair[1]) + ' ' + r.kinds.join('·') + '</span>'; }).join('') : '<span class="sub">충, 형, 합, 원진이 없다.</span>';

    // 대운
    var d = c.daeun, cur = -1;
    d.list.forEach(function (x, i) { if (NOW >= x.year) cur = i; });
    $('dae-head').textContent = '대운수 ' + d.su + ', ' + (d.forward ? '순행' : '역행') + '. 나이는 전통 나이(세는 나이)다.';
    $('dae').innerHTML = d.list.map(function (x, i) {
      return '<div class="cell' + (i === cur ? ' now' : '') + '"><span class="top">' + x.age + '세</span><span class="dim">' + x.year + '년~</span>' + tile(x.ganji[0], true) + tile(x.ganji[1], false) + '<span>' + x.stemSipsin + '·' + x.branchSipsin + '</span><span class="dim">' + x.unseong + '</span><span class="dim">실제 ' + x.exactY + '.' + x.exactM + '</span></div>';
    }).join('');
    $('dae-note').textContent = '칸 아래 실제 날짜는 절기까지의 날수를 반올림하지 않고 계산한 교체 시점이다. 태어나서 절기까지 ' + d.days.toFixed(1) + '일이라 첫 대운은 ' + d.startExact.y + '년 ' + d.startExact.m + '월에 시작한다.';

    // 세운
    $('se').innerHTML = window.Saju.seun(c, NOW - 2, 12).map(function (x) {
      return '<div class="cell' + (x.year === NOW ? ' now' : '') + '"><span class="top">' + x.year + '</span>' + tile(x.ganji[0], true) + tile(x.ganji[1], false) + '<span>' + x.stemSipsin + '·' + x.branchSipsin + '</span><span class="dim">' + x.unseong + '</span></div>';
    }).join('');
    renderWolun(); renderTojeong(); renderLuck();
  }

  function renderWolun() {
    var y = parseInt($('wol-year').value, 10);
    if (!(y >= 1900 && y <= 2100)) { $('wol').innerHTML = '<span class="sub">연도는 1900년부터 2100년까지 넣을 수 있다.</span>'; return; }
    var today = new Date(), list = window.Saju.wolun(CH, y), cur = -1;
    list.forEach(function (x, i) { if (new Date(x.y, x.m - 1, x.d) <= today) cur = i; });
    if (y !== NOW && y !== NOW - 1) cur = -1;
    if (cur === 11 && new Date(list[11].y, list[11].m, list[11].d) < today) cur = -1;
    $('wol').innerHTML = list.map(function (x, i) {
      return '<div class="cell' + (i === cur ? ' now' : '') + '"><span class="top">' + x.m + '월 ' + x.d + '일~</span><span class="dim">' + x.term + '</span>' + tile(x.ganji[0], true) + tile(x.ganji[1], false) + '<span>' + x.stemSipsin + '·' + x.branchSipsin + '</span><span class="dim">' + x.unseong + '</span></div>';
    }).join('');
  }

  function renderTojeong() {
    var y = parseInt($('tj-year').value, 10), box = $('tj');
    if (!(y >= CH.lunar.y && y <= 2050)) { box.innerHTML = '<p class="sub">연도는 태어난 해부터 2050년까지 넣을 수 있다.</p>'; return; }
    var t = window.Saju.tojeong(CH, y);
    var RG = window.Saju.lunarMonthRanges(y);
    var E = TJEASY && TJEASY[t.code];
    var ez = function (s) { return s ? '<div class="easy"><b>쉽게 풀면</b>' + esc(s) + '</div>' : ''; };
    var head = '<p><span class="tj-code">' + t.code + '괘</span> <span class="sub">전통 나이 ' + t.age + '세, 음력 ' + t.lunarMonth + '월 ' + t.lunarDay + '일 기준</span></p>';
    if (!TJDATA) { box.innerHTML = head + '<p class="sub">풀이 자료를 불러오지 못했다. 괘 번호만 표시한다.</p>'; return; }
    var rec = null; for (var i = 0; i < TJDATA.length; i++) if (TJDATA[i].code === t.code) { rec = TJDATA[i]; break; }
    if (!rec) { box.innerHTML = head; return; }
    box.innerHTML = head + '<h3>한 해 총운</h3><p>' + esc(rec.chongun) + '</p>' + ez(E && E.chongun) + rec.months.map(function (m, i) {
      var r = RG[i], yy = function (o) { return o.y !== y ? o.y + '년 ' : ''; };
      return '<h3>' + yy(r.start) + r.start.m + '월 ' + r.start.d + '일 ~ ' + yy(r.end) + r.end.m + '월 ' + r.end.d + '일 <span class="sub">음력 ' + (i + 1) + '월' + (r.leap ? '·윤' + (i + 1) + '월' : '') + '</span></h3><p>' + esc(m) + '</p>' + ez(E && E.months[i]);
    }).join('');
  }


  // ───── 오늘의 좋은 것, 나쁜 것
  var LUCK = [
    { name: '나무', num: '3, 8', color: ['초록', '연두', '청록'], dir: '동쪽', sung: 'ㄱ·ㅋ으로 시작하는 성 (김, 강, 고, 권, 곽, 구, 공, 길, 기, 국, 금 등)', thing: ['나무 제품', '종이와 책', '화분', '면으로 된 옷'] },
    { name: '불', num: '2, 7', color: ['빨강', '분홍', '주황'], dir: '남쪽', sung: 'ㄴ·ㄷ·ㄹ·ㅌ으로 시작하는 성 (남, 노, 나, 도, 류, 라, 탁, 태 등)', thing: ['조명', '전자기기', '양초', '따뜻한 음식'] },
    { name: '흙', num: '5, 10', color: ['노랑', '갈색', '베이지'], dir: '가운데 (집과 동네 근처)', sung: 'ㅇ·ㅎ으로 시작하는 성 (이, 윤, 임, 한, 오, 안, 황, 홍, 유, 양, 허, 하, 우, 엄, 원, 현, 함, 염, 여 등)', thing: ['도자기', '돌', '흙'] },
    { name: '쇠', num: '4, 9', color: ['흰색', '은색', '금색'], dir: '서쪽', sung: 'ㅅ·ㅈ·ㅊ으로 시작하는 성 (최, 정, 조, 장, 서, 신, 송, 전, 손, 심, 성, 차, 주, 진, 지, 채, 천, 추, 석, 선, 설 등)', thing: ['쇠붙이', '시계', '열쇠', '동전'] },
    { name: '물', num: '1, 6', color: ['검정', '남색', '회색'], dir: '북쪽', sung: 'ㅁ·ㅂ·ㅍ으로 시작하는 성 (박, 문, 배, 백, 민, 방, 변, 마, 명, 반, 맹, 모, 표, 편 등)', thing: ['물', '유리', '음료', '거울'] }
  ];
  function store(key, val) {
    try { if (val === undefined) return JSON.parse(localStorage.getItem(key) || 'null'); localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* 저장이 막힌 환경 */ }
    return null;
  }
  function pickLuck(r) {
    var pick = function (e) { var L = LUCK[e]; return { name: L.name, num: L.num, color: L.color[r.idx % L.color.length], sung: L.sung, dir: L.dir, thing: L.thing[r.idx % L.thing.length] }; };
    var mth = chosenMethod();
    return { ganjiK: r.ganjiK, good: pick(mth ? mth.good : r.good), bad: pick(mth ? mth.bad : r.bad) };
  }
  function chosenMethod() {
    var id = store('manse-method'); if (!id || id === 'auto') return null;
    var M = window.Saju.methods(CH); for (var i = 0; i < M.length; i++) if (M[i].id === id) return M[i];
    return null;
  }
  function renderMethod() {
    var cur = store('manse-method') || 'auto', M = window.Saju.methods(CH), mth = chosenMethod();
    var b = function (id, t) { return '<button type="button" class="' + (cur === id ? '' : 'ghost') + '" data-method="' + id + '">' + t + '</button>'; };
    $('method').innerHTML = '<p><b>기준 방식</b><br><span class="sub">' + (mth ? mth.id + ': ' + mth.name + '. 좋은 것과 나쁜 것은 이 방식으로 고정하고, 날마다 색깔과 물질만 돌아가며 바뀐다.' : '날마다 계산: 사주에 그날 글자를 더해 그날그날 고른다.') + '</span></p><div class="btns">' + b('auto', '날마다 계산') + M.map(function (m) { return b(m.id, m.id); }).join('') + '</div>';
  }
  function luckOf(date) { return pickLuck(window.Saju.daily(CH, date.getFullYear(), date.getMonth() + 1, date.getDate())); }
  function dkey(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function setLuckDate(d) { $('lk-y').value = d.getFullYear(); $('lk-m').value = d.getMonth() + 1; $('lk-d').value = d.getDate(); }
  function renderLuck() {
    var today = new Date(); if (!$('lk-y').value) setLuckDate(today);
    var y = parseInt($('lk-y').value, 10), m = parseInt($('lk-m').value, 10), dv = $('lk-d').value, d = parseInt(dv, 10), k, head, isToday = false;
    var box = function (cls, title, o) {
      return '<div class="box ' + cls + '"><h3>' + title + ' · ' + o.name + ' 기운</h3><dl><dt>숫자</dt><dd>' + o.num + '</dd><dt>색깔</dt><dd>' + o.color + '</dd><dt>성씨</dt><dd>' + o.sung + '</dd><dt>방향</dt><dd>' + o.dir + '</dd><dt>물질</dt><dd>' + o.thing + '</dd></dl></div>';
    };
    LK = null;
    if (!(y >= 1900 && y <= 2050) || !(m >= 1 && m <= 12)) { renderHit(); $('luck-head').textContent = '연도는 1900년부터 2050년까지, 월은 1부터 12까지 넣을 수 있다.'; $('luck').innerHTML = ''; return; }
    if (dv === '' || isNaN(d)) {
      LK = null; k = pickLuck(window.Saju.monthly(CH, y, m)); head = y + '년 ' + m + '월 한 달, ' + k.ganjiK + '월 기준. 사주에서는 달이 절기에 바뀌어서, 월초 며칠은 앞 달 기운이 남는다.';
    } else {
      var dim = new Date(y, m, 0).getDate(); if (d < 1 || d > dim) { $('luck-head').textContent = m + '월은 ' + dim + '일까지 있다.'; $('luck').innerHTML = ''; return; }
      var dt = new Date(y, m - 1, d); LK = dt; k = luckOf(dt); isToday = dkey(dt) === dkey(today);
      head = y + '년 ' + m + '월 ' + d + '일' + (isToday ? ' (오늘)' : '') + ', ' + k.ganjiK + '일';
      var cm = chosenMethod(); if (cm) head += '. ' + cm.id + ' 방식으로는 ' + ['안 좋은 날', '보통인 날', '좋은 날'][verdict(window.Saju.dayScore(CH, y, m, d, cm.good, cm.bad)) + 1];
    }
    $('luck-head').textContent = head;
    $('luck').innerHTML = box('good', '좋은 것', k.good) + box('bad', '나쁜 것', k.bad);
    $('luck-note').textContent = '사주 여덟 글자에 그날(또는 그 달)의 두 글자를 더해, 가장 모자란 기운을 좋은 것으로, 가장 넘치는 기운을 나쁜 것으로 골랐다. 맞는지 확인된 규칙은 아니다. 성씨는 첫소리로 나눈다. 괄호 안은 많이 쓰는 성을 적은 것이고, 같은 첫소리면 적혀 있지 않아도 모두 해당한다. 책에 따라 ㅇ·ㅎ과 ㅁ·ㅂ·ㅍ을 바꿔 보기도 하고, 이·임·유처럼 본래 소리가 ㄹ인 성은 ㄹ 쪽으로 보기도 한다.';
    renderMethod(); renderHit(); renderAlarm(false);
  }
  var LK = null; // 지금 보고 있는 날짜 (한 달 보기면 null)
  function verdict(v) { return v > 0.5 ? 1 : v < -0.5 ? -1 : 0; }
  function renderHit() {
    var el = $('hit'), today = new Date(); today.setHours(0, 0, 0, 0);
    if (!LK || LK > today) { el.hidden = true; return; }
    el.hidden = false;
    var log = store('manse-day') || {}, key = dkey(LK), M = window.Saju.methods(CH), word = { '1': '좋은 날', '0': '보통', '-1': '안 좋은 날' };
    var mine = log[key], days = Object.keys(log);
    var view = M.map(function (m) { return m.id + ' ' + word[verdict(window.Saju.dayScore(CH, LK.getFullYear(), LK.getMonth() + 1, LK.getDate(), m.good, m.bad))]; }).join(' · ');
    var rows = M.map(function (m) {
      var n = 0, hit = 0;
      days.forEach(function (d) {
        var p = d.split('-'), v = verdict(window.Saju.dayScore(CH, +p[0], +p[1], +p[2], m.good, m.bad));
        if (v === 0 || log[d] === 0) return; n++; if (v === log[d]) hit++;
      });
      return '<li><b>' + m.id + '</b> ' + m.name + ': 좋은 것 ' + LUCK[m.good].name + ', 나쁜 것 ' + LUCK[m.bad].name + (n ? ' · ' + n + '일 중 ' + hit + '일 맞음' : ' · 아직 기록 없음') + '</li>';
    }).join('');
    var b = function (v, t) { return '<button type="button" class="' + (mine === v ? '' : 'ghost') + '" data-day="' + v + '">' + t + '</button>'; };
    el.innerHTML = '<p><b>이날 하루는 어땠어요?</b><br><span class="sub">세 가지 방식이 본 이날: ' + view + '</span></p><div class="btns">' + b(1, '좋았어') + b(0, '보통') + b(-1, '안 좋았어') + '</div>' +
      '<p class="sub" style="margin-top:10px">적은 날 ' + days.length + '일. 지난 날짜를 골라 적어도 된다. 방식마다 좋다·나쁘다로 본 날만 세고, 30일쯤 쌓여야 어느 방식이 맞는지 가릴 수 있다.</p><ul class="sub" style="margin:4px 0 0;padding-left:18px">' + rows + '</ul>';
  }
  function renderAlarm(edit) {
    var a = store('manse-alarm'), el = $('alarm');
    if (a && !edit) {
      el.innerHTML = '<p class="sub">' + (a.on ? '매일 ' + a.time + ' 알림을 달력에 등록했다.' : '매일 알림은 받지 않기로 했다.') + ' <button type="button" class="linkbtn" data-alarm="edit">바꾸기</button></p>';
      return;
    }
    el.innerHTML = '<p><b>매일 알림으로 받을까요?</b><br><span class="sub">정한 시각에 그날의 좋은 것과 나쁜 것을 휴대폰 달력 알림으로 알려준다. 오늘부터 1년치를 한 번에 등록한다.</span></p><div class="btns"><input type="time" id="alarm-time" value="' + ((a && a.time) || '08:00') + '" aria-label="알림 시각"><button type="button" data-alarm="yes">받을래요</button><button type="button" class="ghost" data-alarm="no">괜찮아요</button></div><p class="sub" id="alarm-msg"></p>';
  }
  function makeIcs(time) {
    var hh = time.slice(0, 2), mm = time.slice(3, 5), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EPnCo//Manse//KO', 'CALSCALE:GREGORIAN'], base = new Date(), stamp = '' + base.getFullYear() + p2(base.getMonth() + 1) + p2(base.getDate());
    for (var i = 0; i < 365; i++) {
      var d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i), k = luckOf(d), ds = '' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate());
      var line = function (t, o) { return t + ': 숫자 ' + o.num.replace(/,/g, '\\,') + ' / 색깔 ' + o.color + ' / 성씨 ' + o.sung.split(' (')[0] + ' / 방향 ' + o.dir + ' / 물질 ' + o.thing; };
      out.push('BEGIN:VEVENT', 'UID:manse-' + ds + '-' + stamp + '@epnco', 'DTSTAMP:' + stamp + 'T000000Z', 'DTSTART:' + ds + 'T' + hh + mm + '00', 'DURATION:PT5M',
        'SUMMARY:좋은 것 ' + k.good.color + '·' + k.good.dir.split(' ')[0] + ' / 나쁜 것 ' + k.bad.color + '·' + k.bad.dir.split(' ')[0],
        'DESCRIPTION:' + line('좋은 것', k.good) + '\\n' + line('나쁜 것', k.bad),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:오늘의 좋은 것과 나쁜 것', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    }
    out.push('END:VCALENDAR');
    return out.join('\r\n');
  }
  function saveIcs(time) {
    var blob = new Blob([makeIcs(time)], { type: 'text/calendar;charset=utf-8' }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = '오늘의좋은것_1년.ics'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
  }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.getAttribute || !CH) return;
    var h = t.getAttribute('data-day'), a = t.getAttribute('data-alarm');
    if (h !== null && LK) { var log = store('manse-day') || {}; log[dkey(LK)] = parseInt(h, 10); store('manse-day', log); renderHit(); }
    var mt = t.getAttribute('data-method'); if (mt !== null) { store('manse-method', mt); renderLuck(); }
    if (a === 'edit') renderAlarm(true);
    if (a === 'no') { store('manse-alarm', { on: false }); renderAlarm(false); if (!store('manse-alarm')) $('alarm').innerHTML = '<p class="sub">매일 알림은 받지 않기로 했다.</p>'; }
    if (a === 'yes') {
      var time = ($('alarm-time').value || '08:00').slice(0, 5);
      try { saveIcs(time); store('manse-alarm', { on: true, time: time }); $('alarm-msg').textContent = '달력 파일을 내려받았다. 파일을 열어 달력에 추가하면 매일 ' + time + '에 알림이 온다. 생일을 바꾸면 다시 등록해야 한다.'; }
      catch (err) { $('alarm-msg').textContent = '이 화면에서는 달력 파일을 내려받지 못했다. 내려받은 프로그램 파일로 열어서 다시 눌러 달라.'; }
    }
  });

  function run(save) {
    var err = $('err');
    try {
      var inp = readForm();
      CH = window.Saju.chart(inp);
      err.hidden = true; $('example-note').hidden = !!save;
      if (save) { try { localStorage.setItem('manse-input', JSON.stringify(inp)); } catch (e) { /* 저장이 막힌 환경에서는 건너뛴다 */ } }
      renderChart();
    } catch (e) { err.textContent = e.message || '계산하지 못했다. 입력한 날짜를 확인해 달라.'; err.hidden = false; }
  }

  function restore() {
    try {
      var s = JSON.parse(localStorage.getItem('manse-input') || 'null'); if (!s) return false;
      $('y').value = s.y; $('m').value = s.m; $('d').value = s.d; $('h').value = s.h; $('mi').value = s.mi;
      $('cal-lunar').checked = !!s.lunar; $('cal-solar').checked = !s.lunar; $('leap').checked = !!s.leap;
      $('sex-m').checked = !!s.male; $('sex-f').checked = !s.male; $('yajasi').checked = !!s.yajasi; $('unknown').checked = !!s.hourUnknown;
      return true;
    } catch (e) { return false; }
  }
  function syncForm() { $('leap-wrap').hidden = !$('cal-lunar').checked; $('h').disabled = $('mi').disabled = $('unknown').checked; }

  $('wol-year').value = NOW; $('tj-year').value = NOW;
  $('f').addEventListener('submit', function (e) { e.preventDefault(); run(true); });
  $('go').addEventListener('click', function () { run(true); var w = $('h-won'); if (w && w.scrollIntoView) w.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('f').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); run(true); } });
  ['cal-solar', 'cal-lunar', 'unknown'].forEach(function (id) { $(id).addEventListener('change', syncForm); });
  $('wol-year').addEventListener('input', function () { if (CH) renderWolun(); });
  ['lk-y', 'lk-m', 'lk-d'].forEach(function (id) { $(id).addEventListener('input', function () { if (CH) renderLuck(); }); });
  $('lk-today').addEventListener('click', function () { setLuckDate(new Date()); if (CH) renderLuck(); });
  $('tj-year').addEventListener('input', function () { if (CH) renderTojeong(); });

  fetch('data.json').then(function (r) { return r.json(); }).then(function (d) {
    window.Saju.setData(d);
    var had = restore(); syncForm(); run(false); if (had) $('example-note').hidden = true;
    return fetch('tojeong.json').then(function (r) { return r.json(); }).then(function (t) { TJDATA = t; if (CH) renderTojeong(); });
  }).then(function () {
    return fetch('tojeong_easy.json').then(function (r) { return r.json(); }).then(function (e) { TJEASY = e; if (CH) renderTojeong(); }).catch(function () {});
  }).catch(function () {
    var err = $('err'); err.textContent = '계산용 자료를 불러오지 못했다. 페이지를 새로 고쳐 달라.'; err.hidden = false;
  });
})();
