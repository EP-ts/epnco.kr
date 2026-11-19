// 사주·토정비결 계산 엔진. 브라우저와 node 양쪽에서 쓴다.
(function (root) {
  'use strict';
  var S = '甲乙丙丁戊己庚辛壬癸', B = '子丑寅卯辰巳午未申酉戌亥';
  var SK = '갑을병정무기경신임계', BK = '자축인묘진사오미신유술해';
  var EL = ['木', '火', '土', '金', '水'];
  var BRANCH_MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8]; // 지지 본기 천간
  var JIJANGGAN = ['壬癸', '癸辛己', '戊丙甲', '甲乙', '乙癸戊', '戊庚丙', '丙己丁', '丁乙己', '戊壬庚', '庚辛', '辛丁戊', '戊甲壬'];
  // 월령 사령 일수(여기·중기·정기 순)
  var SARYEONG = [[10, 20], [9, 3, 18], [7, 7, 16], [10, 20], [9, 3, 18], [7, 7, 16], [10, 9, 11], [9, 3, 18], [7, 7, 16], [10, 20], [9, 3, 18], [7, 7, 16]];
  var UNSEONG = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  var JS = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];
  var SINSAL12 = ['겁살', '재살', '천살', '지살', '년살', '월살', '망신살', '장성살', '반안살', '역마살', '육해살', '화개살'];
  var NAEUM = ['해중금', '노중화', '대림목', '노방토', '검봉금', '산두화', '간하수', '성두토', '백랍금', '양류목', '천중수', '옥상토', '벽력화', '송백목', '장류수', '사중금', '산하화', '평지목', '벽상토', '금박금', '복등화', '천하수', '대역토', '차천금', '상자목', '대계수', '사중토', '천상화', '석류목', '대해수'];
  var TERM = ['소한', '대한', '입춘', '우수', '경칩', '춘분', '청명', '곡우', '입하', '소만', '망종', '하지', '소서', '대서', '입추', '처서', '백로', '추분', '한로', '상강', '입동', '소설', '대설', '동지'];
  var SIPSIN = [['비견', '겁재'], ['식신', '상관'], ['편재', '정재'], ['편관', '정관'], ['편인', '정인']];
  // 토정비결 수치표: 간지 → [태세수, 월건수, 일진수]
  var TJ_RAW = '甲子20,18,18 甲戌22,14,20 甲申21,16,19 甲午18,18,16 甲辰22,14,20 甲寅19,16,17 乙丑21,16,19 乙亥19,12,17 乙酉20,14,18 乙未21,16,19 乙巳17,12,15 乙卯18,14,16 丙寅17,14,15 丙子18,16,16 丙戌20,12,18 丙申19,14,17 丙午16,16,14 丙辰20,12,18 丁卯16,12,14 丁丑19,14,17 丁亥17,10,15 丁酉18,12,16 丁未19,14,17 丁巳15,10,13 戊辰18,10,16 戊寅15,12,13 戊子16,14,14 戊戌18,10,16 戊申17,12,15 戊午14,14,12 己巳18,13,16 己卯19,15,17 己丑22,17,20 己亥20,13,18 己酉21,15,19 己未22,17,20 庚午17,17,15 庚辰21,13,19 庚寅18,15,16 庚子19,17,17 庚戌21,13,19 庚申20,15,18 辛未20,15,18 辛巳16,11,14 辛卯17,13,15 辛丑20,15,18 辛亥18,11,16 辛酉19,13,17 壬申18,13,16 壬午15,15,13 壬辰19,11,17 壬寅16,13,14 壬子17,15,15 壬戌19,11,17 癸酉17,11,15 癸未18,13,16 癸巳14,9,12 癸卯15,11,13 癸丑18,13,16 癸亥16,9,14';
  var TJ = {};
  TJ_RAW.split(' ').forEach(function (x) { TJ[x.slice(0, 2)] = x.slice(2).split(',').map(Number); });

  var DATA = null; // {terms:[[idx,min]...], lunar:[...]}
  function setData(d) { DATA = d; }

  function mod(a, n) { return ((a % n) + n) % n; }
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  var J0 = jdn(1900, 1, 1);
  function fromJdn(j) {
    var a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
    var d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
    return { y: 100 * b + d - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1 };
  }
  function toMin(y, m, d, h, mi) { return (jdn(y, m, d) - J0) * 1440 + h * 60 + mi; }
  function fromMin(t) {
    var day = Math.floor(t / 1440), r = t - day * 1440, p = fromJdn(day + J0);
    p.h = Math.floor(r / 60); p.mi = r - p.h * 60; p.jdn = day + J0; return p;
  }
  function gz(i) { i = mod(i, 60); return S[i % 10] + B[i % 12]; }
  function gzK(i) { i = mod(i, 60); return SK[i % 10] + BK[i % 12]; }
  function gzIdx(stem, branch) { for (var i = 0; i < 60; i++) if (i % 10 === stem && i % 12 === branch) return i; return -1; }

  // 표준시·서머타임 보정
  var DST = [[1948, 6, 1, 0, 9, 13, 0], [1949, 4, 3, 0, 9, 11, 0], [1950, 4, 1, 0, 9, 10, 0], [1951, 5, 6, 0, 9, 9, 0], [1955, 5, 5, 0, 9, 9, 0], [1956, 5, 20, 0, 9, 30, 0], [1957, 5, 5, 0, 9, 22, 0], [1958, 5, 4, 0, 9, 21, 0], [1959, 5, 3, 0, 9, 20, 0], [1960, 5, 1, 0, 9, 18, 0], [1987, 5, 10, 2, 10, 11, 3], [1988, 5, 8, 2, 10, 9, 3]];
  function clockInfo(y, m, d, h, mi) {
    var t = toMin(y, m, d, h, mi), notes = [], dst = false, s127 = false;
    DST.forEach(function (r) { if (r[0] === y && t >= toMin(y, r[1], r[2], r[3], 0) && t < toMin(y, r[4], r[5], r[6], 0)) dst = true; });
    if ((t >= toMin(1908, 4, 1, 0, 0) && t < toMin(1912, 1, 1, 0, 0)) || (t >= toMin(1954, 3, 21, 0, 0) && t < toMin(1961, 8, 10, 0, 0))) s127 = true;
    var t9 = t + (s127 ? 30 : 0) - (dst ? 60 : 0);
    if (dst) notes.push('서머타임 기간이라 1시간을 뺐다');
    if (s127) notes.push('동경 127.5도 표준시 기간이라 경도 보정을 하지 않았다');
    else notes.push('동경 135도 표준시라 30분을 뺐다');
    return { t9: t9, solar: t9 - 30, notes: notes };
  }

  function lastJeol(t) { // t 이전(포함) 마지막 '절' 의 인덱스
    var T = DATA.terms, lo = 0, hi = T.length - 1, ans = -1;
    while (lo <= hi) { var mid = (lo + hi) >> 1; if (T[mid][1] <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1; }
    while (ans >= 0 && T[ans][0] % 2 === 1) ans--;
    return ans;
  }
  function nextJeol(i) { var T = DATA.terms; i++; while (i < T.length && T[i][0] % 2 === 1) i++; return i; }
  function yearMonthPillar(t9) {
    var T = DATA.terms, i = lastJeol(t9);
    if (i < 0) throw new Error('지원 범위(1900~2100년) 밖의 날짜');
    var p = fromMin(t9), y = p.y, ipchun = null;
    for (var k = 0; k < T.length; k++) if (T[k][0] === 2 && fromMin(T[k][1]).y === y) { ipchun = T[k][1]; break; }
    var sy = t9 >= ipchun ? y : y - 1;
    var yi = mod(sy - 4, 60), branch = (T[i][0] / 2 + 1) % 12;
    var stem = mod((yi % 10 % 5) * 2 + 2 + mod(branch - 2, 12), 10);
    return { sajuYear: sy, year: yi, month: gzIdx(stem, branch), jeolIndex: i };
  }
  function dayIdx(j) { return mod(j + 49, 60); }

  function sipsin(dayStem, stem) {
    var diff = mod(Math.floor(stem / 2) - Math.floor(dayStem / 2), 5);
    return SIPSIN[diff][(stem % 2 === dayStem % 2) ? 0 : 1];
  }
  function unseong(stem, branch) { return UNSEONG[stem % 2 === 0 ? mod(branch - JS[stem], 12) : mod(JS[stem] - branch, 12)]; }
  function sinsal12(base, branch) { var start = [5, 2, 11, 8][base % 4]; return SINSAL12[mod(branch - start, 12)]; }
  function gongmang(g) { var b = mod(10 - Math.floor(g / 10) * 2, 12); return [b, b + 1]; }
  var CHEONEUL = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [5, 3], [5, 3]];

  // 지지 관계
  var CHUNG = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];
  var YUKHAP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  var WONJIN = [[0, 7], [1, 6], [2, 9], [3, 8], [4, 11], [5, 10]];
  var HYEONG = [[2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7], [0, 3]];
  var SAMHAP = [[8, 0, 4], [2, 6, 10], [5, 9, 1], [11, 3, 7]];
  var BANGHAP = [[2, 3, 4], [5, 6, 7], [8, 9, 10], [11, 0, 1]];
  function has(list, a, b) { return list.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); }); }
  function inGroup(groups, a, b) { return a !== b && groups.some(function (g) { return g.indexOf(a) >= 0 && g.indexOf(b) >= 0; }); }
  function relations(branches, names) {
    var out = [];
    for (var i = 0; i < branches.length; i++) for (var j = i + 1; j < branches.length; j++) {
      var a = branches[i], b = branches[j], r = [];
      if (has(CHUNG, a, b)) r.push('충');
      if (has(HYEONG, a, b) || (a === b && [4, 6, 9, 11].indexOf(a) >= 0)) r.push('형');
      if (has(YUKHAP, a, b)) r.push('육합');
      if (inGroup(SAMHAP, a, b)) r.push('삼합');
      if (inGroup(BANGHAP, a, b)) r.push('방합');
      if (has(WONJIN, a, b)) r.push('원진');
      if (r.length) out.push({ a: names[i], b: names[j], pair: B[a] + B[b], kinds: r });
    }
    return out;
  }

  // 기타 신살 — 기준 앱 화면과 통용 표로 확인된 것만
  function extraSinsal(dayStem, dayG, monthBranch, pillars) {
    var out = [[], [], [], []];
    var rok = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0][dayStem];
    var yangin = { 0: 3, 2: 6, 4: 6, 6: 9, 8: 0 }[dayStem];
    var munchang = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3][dayStem];
    var hongyeom = [8, 6, 2, 7, 4, 4, 10, 9, 0, 8][dayStem];
    var cheondeok = { 2: 3, 3: 'b8', 4: 8, 5: 7, 6: 'b11', 7: 0, 8: 9, 9: 'b2', 10: 2, 11: 1, 0: 'b5', 1: 6 }[monthBranch];
    var woldeok = [8, 6, 2, 0][[0, 1, 2, 3][monthBranch % 4]]; // 申子辰→壬, 巳酉丑→庚, 寅午戌→丙, 亥卯未→甲
    var BAEKHO = ['甲辰', '乙未', '丙戌', '丁丑', '戊辰', '壬戌', '癸丑'], GOEGANG = ['庚辰', '庚戌', '壬辰', '戊戌'], GORAN = ['甲寅', '乙巳', '丁巳', '戊申', '辛亥'];
    pillars.forEach(function (g, i) {
      var st = g % 10, br = g % 12, name = gz(g), o = out[i];
      if (CHEONEUL[dayStem].indexOf(br) >= 0) o.push('천을귀인');
      if (br === rok) o.push('건록');
      if (yangin !== undefined && br === yangin) o.push('양인살');
      if (yangin !== undefined && br === mod(yangin + 6, 12)) o.push('비인살');
      if (br === munchang) o.push('문창귀인');
      if (br === hongyeom) o.push('홍염살');
      if (typeof cheondeok === 'number' ? st === cheondeok : br === Number(String(cheondeok).slice(1))) o.push('천덕귀인');
      if (st === woldeok) o.push('월덕귀인');
      if (BAEKHO.indexOf(name) >= 0) o.push('백호살');
      if (GOEGANG.indexOf(name) >= 0) o.push('괴강살');
      if (i === 1 && GORAN.indexOf(name) >= 0) o.push('고란살');
      if ('甲辛'.indexOf(S[st]) >= 0 || '申卯午'.indexOf(B[br]) >= 0) o.push('현침살');
      if (br === mod(rok - 1, 12) || br === mod(rok + 1, 12)) o.push('협록');
      if (BOKSEONG[dayStem].indexOf(br) >= 0) o.push('복성귀인');
      if (br === CHEONBOK[dayStem]) o.push('천복귀인');
    });
    return out;
  }
  var BOKSEONG = [[2, 0], [3, 1], [2, 0], [11], [8], [7], [6], [5], [4], [3, 1]]; // 연해자평 계열
  var CHEONBOK = [9, 8, 0, 11, 3, 2, 6, 5, 6, 5]; // 정관의 건록 자리

  // 추가 신살 — 통용 조견표 기준. 기준 앱 화면으로는 아직 대조하지 못한 것들
  var BYSTEM = {
    '태극귀인': [[0, 6], [0, 6], [3, 9], [3, 9], [4, 10, 1, 7], [4, 10, 1, 7], [2, 11], [2, 11], [5, 8], [5, 8]],
    '문곡귀인': [11, 0, 2, 3, 2, 3, 5, 6, 8, 9],
    '학당귀인': [11, 6, 2, 9, 2, 9, 5, 0, 8, 3],
    '관귀학관': [5, 5, 8, 8, 11, 11, 2, 2, 8, 8],
    '천주귀인': [5, 6, 5, 6, 8, 9, 11, 0, 2, 3],
    '천관귀인': [7, 4, 5, 2, 3, 9, 11, 8, 9, 6],
    '암록': [11, 10, 8, 7, 8, 7, 5, 4, 2, 1],
    '금여록': [4, 5, 7, 8, 7, 8, 10, 11, 1, 2],
    '유하살': [9, 10, 7, 8, 5, 6, 4, 3, 11, 2],
    '낙정관살': [5, 0, 8, 10, 3, 5, 0, 8, 10, 3]
  };
  var GWIMUN = [[0, 9], [1, 6], [2, 7], [3, 8], [4, 11], [5, 10]];
  var HWANGEUN = [8, 7, 10, 1, 2, 5, 9, 3, 0, 6, 11, 4];
  var EUMYANGCHAK = ['丙子', '丁丑', '戊寅', '辛卯', '壬辰', '癸巳', '丙午', '丁未', '戊申', '辛酉', '壬戌', '癸亥'];
  var SIBAK = ['甲辰', '乙巳', '丙申', '丁亥', '戊戌', '己丑', '庚辰', '辛巳', '壬申', '癸亥'];
  var HYOSIN = ['甲子', '乙亥', '丙寅', '丁卯', '戊午', '己巳', '庚辰', '庚戌', '辛丑', '辛未', '壬申', '癸酉'];
  // pillars 순서: 시, 일, 월, 년
  function moreSinsal(dayStem, pillars) {
    var out = [[], [], [], []];
    var db = pillars[1] % 12, mb = pillars[2] % 12, yb = pillars[3] % 12;
    var brs = pillars.map(function (g) { return g % 12; });
    var season = Math.floor(mod(mb - 2, 12) / 3); // 0 봄(寅卯辰) 1 여름 2 가을 3 겨울
    var geupgak = [[11, 0], [3, 7], [2, 10], [1, 4]][season];
    var yseason = Math.floor(mod(yb - 2, 12) / 3);
    var gosin = [5, 8, 11, 2][yseason], gwasuk = [1, 4, 7, 10][yseason];
    var cd = { 2: 3, 3: 'b8', 4: 8, 5: 7, 6: 'b11', 7: 0, 8: 9, 9: 'b2', 10: 2, 11: 1, 0: 'b5', 1: 6 }[mb];
    var wdHap = [3, 1, 7, 5][mb % 4];
    var has = function (b) { return brs.indexOf(b) >= 0; };
    pillars.forEach(function (g, i) {
      var st = g % 10, br = g % 12, name = gz(g), o = out[i], k;
      for (k in BYSTEM) { var v = BYSTEM[k][dayStem]; if (typeof v === 'number' ? v === br : v.indexOf(br) >= 0) o.push(k); }
      if (typeof cd === 'number' ? st === mod(cd + 5, 10) : br === { 5: 8, 8: 5, 11: 2, 2: 11 }[Number(String(cd).slice(1))]) o.push('천덕합');
      if (st === wdHap) o.push('월덕합');
      if (i !== 2 && br === mod(mb - 1, 12)) o.push('천의성');
      if (i !== 2 && br === HWANGEUN[mb]) o.push('황은대사');
      if (i !== 2 && geupgak.indexOf(br) >= 0) o.push('급각살');
      if (i !== 1 && GWIMUN.some(function (p) { return (p[0] === db && p[1] === br) || (p[1] === db && p[0] === br); })) o.push('귀문관살');
      if (i !== 3 && br === gosin) o.push('고신살');
      if (i !== 3 && br === gwasuk) o.push('과숙살');
      if ((br === 10 && has(11)) || (br === 11 && has(10))) o.push('천라살');
      if ((br === 4 && has(5)) || (br === 5 && has(4))) o.push('지망살');
      if (i === 1 && EUMYANGCHAK.indexOf(name) >= 0) o.push('음양차착살');
      if (i === 1 && SIBAK.indexOf(name) >= 0) o.push('십악대패살');
      if (i === 1 && HYOSIN.indexOf(name) >= 0) o.push('효신살');
    });
    return out;
  }
  function samjae(yb) { return [[2, 3, 4], [11, 0, 1], [8, 9, 10], [5, 6, 7]][yb % 4]; }

  // ───── 음력 (한국천문연구원 기준 데이터, korean-lunar-calendar 알고리즘)
  var LBASE = 1000, cumL = null, cumS = null;
  function ld(y) { return DATA.lunar[y - LBASE]; }
  function leapMonth(y) { return (ld(y) >>> 12) & 0xF; }
  function lunarMonthDays(y, m, leap) {
    var v = ld(y);
    if (leap && leapMonth(y) === m) return ((v >>> 16) & 1) ? 30 : 29;
    return ((v >>> (12 - m)) & 1) ? 30 : 29;
  }
  function lunarYearDays(y) { return (ld(y) >>> 17) & 0x1FF; }
  function solarLeap(y) { return ((ld(y) >>> 30) & 1) > 0; }
  var SD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  function solarMonthDays(y, m) { return (m === 2 && solarLeap(y)) ? 29 : SD[m - 1]; }
  function prep() {
    if (cumL) return; cumL = {}; cumS = {}; var a = 0, b = 0;
    for (var y = LBASE; y < LBASE + DATA.lunar.length; y++) { a += lunarYearDays(y); b += solarLeap(y) ? 366 : 365; cumL[y] = a; cumS[y] = b; }
    cumL[LBASE - 1] = 0; cumS[LBASE - 1] = 0;
  }
  function lunarBeforeMonth(y, month, withLeap) {
    var days = 0; if (month > 0) { for (var m = 1; m <= month; m++) days += lunarMonthDays(y, m, false); if (withLeap) { var lm = leapMonth(y); if (lm > 0 && lm < month + 1) days += lunarMonthDays(y, lm, true); } } return days;
  }
  function lunarAbs(y, m, d, leap) { prep(); var days = cumL[y - 1] + lunarBeforeMonth(y, m - 1, true) + d; if (leap && leapMonth(y) === m) days += lunarMonthDays(y, m, false); return days; }
  function solarAbs(y, m, d) { prep(); var days = cumS[y - 1]; for (var i = 1; i < m; i++) days += solarMonthDays(y, i); return days + d - 43; }
  function solarToLunar(y, m, d) {
    var abs = solarAbs(y, m, d), ly = abs >= lunarAbs(y, 1, 1, false) ? y : y - 1;
    for (var mm = 12; mm > 0; mm--) {
      if (abs >= lunarAbs(ly, mm, 1, false)) {
        var leap = leapMonth(ly) === mm && abs >= lunarAbs(ly, mm, 1, true);
        return { y: ly, m: mm, d: abs - lunarAbs(ly, mm, 1, leap) + 1, leap: leap };
      }
    }
    throw new Error('음력 변환 실패');
  }
  function lunarToSolar(y, m, d, leap) {
    var abs = lunarAbs(y, m, d, leap), sy = abs < solarAbs(y + 1, 1, 1) ? y : y + 1;
    for (var mm = 12; mm > 0; mm--) { var a = solarAbs(sy, mm, 1); if (abs >= a) return { y: sy, m: mm, d: abs - a + 1 }; }
    throw new Error('양력 변환 실패');
  }

  // ───── 사주
  function chart(inp) {
    // inp: {y,m,d,h,mi, lunar:boolean, leap:boolean, male:boolean, yajasi:boolean, hourUnknown:boolean}
    var sol = inp.lunar ? lunarToSolar(inp.y, inp.m, inp.d, !!inp.leap) : { y: inp.y, m: inp.m, d: inp.d };
    var lun = inp.lunar ? { y: inp.y, m: inp.m, d: inp.d, leap: !!inp.leap } : solarToLunar(inp.y, inp.m, inp.d);
    var h = inp.hourUnknown ? 12 : inp.h, mi = inp.hourUnknown ? 0 : inp.mi;
    var ci = clockInfo(sol.y, sol.m, sol.d, h, mi);
    var ym = yearMonthPillar(ci.t9);
    var sp = fromMin(ci.solar), dIdx = dayIdx(sp.jdn), hourDay = dIdx;
    if (sp.h >= 23) { if (inp.yajasi) hourDay = dIdx + 1; else { dIdx = dIdx + 1; hourDay = dIdx; } }
    dIdx = mod(dIdx, 60);
    var hb = Math.floor((sp.h + 1) / 2) % 12, hs = mod((mod(hourDay, 60) % 10 % 5) * 2 + hb, 10);
    var hIdx = gzIdx(hs, hb);
    var pillars = [hIdx, dIdx, ym.month, ym.year], labels = ['시주', '일주', '월주', '년주'];
    if (inp.hourUnknown) { pillars = [dIdx, ym.month, ym.year]; labels = ['일주', '월주', '년주']; }
    var ds = dIdx % 10, yb = ym.year % 12, db = dIdx % 12, mb = ym.month % 12;
    var gmY = gongmang(ym.year), gmD = gongmang(dIdx);
    var counts = [0, 0, 0, 0, 0];
    var extra = extraSinsal(ds, dIdx, mb, inp.hourUnknown ? [dIdx, dIdx, ym.month, ym.year] : pillars);
    var more = moreSinsal(ds, inp.hourUnknown ? [ym.year, dIdx, ym.month, ym.year] : pillars);
    if (inp.hourUnknown) { extra = extra.slice(1); more = more.slice(1); }
    var cols = pillars.map(function (g, i) {
      var st = g % 10, br = g % 12;
      counts[Math.floor(st / 2)]++; counts[Math.floor(BRANCH_MAIN[br] / 2)]++;
      return {
        label: labels[i], ganji: gz(g), ganjiK: gzK(g), stem: S[st], branch: B[br], stemEl: EL[Math.floor(st / 2)], branchEl: EL[Math.floor(BRANCH_MAIN[br] / 2)],
        stemSipsin: labels[i] === '일주' ? '일간(나)' : sipsin(ds, st), branchSipsin: sipsin(ds, BRANCH_MAIN[br]),
        jijanggan: JIJANGGAN[br], unseongBong: unseong(ds, br), unseongGeo: unseong(st, br), naeum: NAEUM[Math.floor(g / 2)],
        sinsalYear: sinsal12(yb, br), sinsalDay: sinsal12(db, br),
        gongmang: (gmY.indexOf(br) >= 0 ? ['년'] : []).concat(gmD.indexOf(br) >= 0 ? ['일'] : []), extra: extra[i], more: more[i]
      };
    });
    // 월령 사령
    var T = DATA.terms, since = (ci.t9 - T[ym.jeolIndex][1]) / 1440, acc = 0, sar = SARYEONG[mb], saryeong = JIJANGGAN[mb].slice(-1);
    for (var k = 0; k < sar.length; k++) { acc += sar[k]; if (since < acc) { saryeong = JIJANGGAN[mb][k]; break; } }
    // 대운
    var forward = (ym.year % 2 === 0) === !!inp.male;
    var ni = nextJeol(ym.jeolIndex), diffMin = forward ? T[ni][1] - ci.t9 : ci.t9 - T[ym.jeolIndex][1];
    var diffDays = diffMin / 1440, daeunsu = Math.max(1, Math.round(diffDays / 3));
    var startMin = ci.t9 + diffMin * (365.2425 / 3), birthY = fromMin(ci.t9).y, daeun = [];
    for (var n = 1; n <= 9; n++) {
      var g = mod(ym.month + (forward ? n : -n), 60), age = daeunsu + 10 * (n - 1), ex = fromMin(Math.round(startMin + (n - 1) * 3652.425 * 1440));
      daeun.push({ age: age, year: birthY + age - 1, ganji: gz(g), ganjiK: gzK(g), stemSipsin: sipsin(ds, g % 10), branchSipsin: sipsin(ds, BRANCH_MAIN[g % 12]), unseong: unseong(ds, g % 12), sinsalYear: sinsal12(yb, g % 12), sinsalDay: sinsal12(db, g % 12), exactY: ex.y, exactM: ex.m });
    }
    return {
      input: inp, solar: sol, lunar: lun, notes: ci.notes, corrected: sp, cols: cols, dayStem: S[ds], counts: counts,
      gongmangYear: B[gmY[0]] + B[gmY[1]], gongmangDay: B[gmD[0]] + B[gmD[1]], cheoneul: CHEONEUL[ds].map(function (b) { return B[b]; }).join(''), saryeong: saryeong, samjae: samjae(yb).map(function (b) { return B[b]; }).join(''),
      relations: relations(pillars.map(function (g) { return g % 12; }), labels.map(function (l) { return l[0]; })),
      daeun: { forward: forward, su: daeunsu, days: diffDays, list: daeun, startExact: fromMin(Math.round(startMin)) },
      _ds: ds, _yb: yb, _db: db
    };
  }
  function seun(ch, fromYear, n) {
    var out = []; for (var y = fromYear; y < fromYear + n; y++) { var g = mod(y - 4, 60); out.push({ year: y, ganji: gz(g), ganjiK: gzK(g), stemSipsin: sipsin(ch._ds, g % 10), branchSipsin: sipsin(ch._ds, BRANCH_MAIN[g % 12]), unseong: unseong(ch._ds, g % 12), sinsalYear: sinsal12(ch._yb, g % 12), sinsalDay: sinsal12(ch._db, g % 12) }); } return out;
  }
  function wolun(ch, year) {
    var T = DATA.terms, out = [], start = -1;
    for (var k = 0; k < T.length; k++) if (T[k][0] === 2 && fromMin(T[k][1]).y === year) { start = k; break; }
    var i = start;
    for (var n = 0; n < 12; n++) {
      var ym = yearMonthPillar(T[i][1] + 1), p = fromMin(T[i][1]), g = ym.month;
      out.push({ term: TERM[T[i][0]], y: p.y, m: p.m, d: p.d, ganji: gz(g), ganjiK: gzK(g), stemSipsin: sipsin(ch._ds, g % 10), branchSipsin: sipsin(ch._ds, BRANCH_MAIN[g % 12]), unseong: unseong(ch._ds, g % 12) });
      i = nextJeol(i);
    }
    return out;
  }
  // ───── 토정비결
  function tojeong(ch, year) {
    var L = ch.lunar, age = year - L.y + 1;
    var dal = lunarMonthDays(year, L.m, false), day = Math.min(L.d, dal);
    var s = lunarToSolar(year, L.m, day, false);
    var ym = yearMonthPillar(toMin(s.y, s.m, s.d, 12, 0)), dg = dayIdx(jdn(s.y, s.m, s.d)), yg = mod(year - 4, 60);
    var f = function (v, n) { var r = v % n; return r === 0 ? n : r; };
    var sang = f(age + TJ[gz(yg)][0], 8), jung = f(dal + TJ[gz(ym.month)][1], 6), ha = f(day + TJ[gz(dg)][2], 3);
    return { code: '' + sang + jung + ha, age: age, lunarMonth: L.m, lunarDay: day, monthDays: dal, solar: s, taese: gz(yg), wolgeon: gz(ym.month), iljin: gz(dg) };
  }

  // 그 해 음력 달마다 양력 시작일·끝일. 윤달은 앞 달에 붙인다.
  function lunarMonthRanges(year) {
    var out = [];
    for (var m = 1; m <= 12; m++) {
      var st = lunarToSolar(year, m, 1, false), nx, e;
      if (m < 12 || year < 2050) { nx = m < 12 ? lunarToSolar(year, m + 1, 1, false) : lunarToSolar(year + 1, 1, 1, false); e = new Date(Date.UTC(nx.y, nx.m - 1, nx.d - 1)); }
      else e = new Date(Date.UTC(st.y, st.m - 1, st.d + lunarMonthDays(year, 12, false) - 1));
      out.push({ start: st, end: { y: e.getUTCFullYear(), m: e.getUTCMonth() + 1, d: e.getUTCDate() }, leap: leapMonth(year) === m });
    }
    return out;
  }
  // ───── 오늘의 좋은 기운·나쁜 기운 (사주 8글자 + 그날 일진 2글자를 합쳐 모자란 것과 넘치는 것)
  function luckFrom(ch, g) {
    var se = Math.floor((g % 10) / 2), be = Math.floor(BRANCH_MAIN[g % 12] / 2);
    var me = Math.floor(ch._ds / 2), tot = ch.counts.map(function (c, e) { return c + (e === se ? 2 : 0) + (e === be ? 2 : 0); });
    var lowOrder = [1, 2, 3, 4, 0].map(function (k) { return (me + k) % 5; }), highOrder = [0, 4, 3, 2, 1].map(function (k) { return (me + k) % 5; });
    var good = lowOrder[0], bad = highOrder[0];
    lowOrder.forEach(function (e) { if (tot[e] < tot[good] || (tot[e] === tot[good] && ch.counts[e] < ch.counts[good])) good = e; });
    highOrder.forEach(function (e) { if (tot[e] > tot[bad] || (tot[e] === tot[bad] && ch.counts[e] > ch.counts[bad])) bad = e; });
    return { idx: g, ganji: gz(g), ganjiK: gzK(g), good: good, bad: bad, total: tot };
  }
  function daily(ch, y, m, d) { return luckFrom(ch, dayIdx(jdn(y, m, d))); }
  // 그 달 15일의 월주로 한 달치를 본다
  function monthly(ch, y, m) { return luckFrom(ch, yearMonthPillar(toMin(y, m, 15, 12, 0)).month); }
  // ───── 방식 비교용: 좋은 기운·나쁜 기운을 고르는 두 가지 방식
  function yongsinWeighted(ch, flip) { // 태어난 달을 3배로 치고 지장간까지 나눠 센 세력 → 신강·신약 → 억부, 여름·겨울은 조후 가미
    var W = { '년': [1, 1], '월': [1.2, 3], '일': [0, 2], '시': [1, 1.3] }, pw = [0, 0, 0, 0, 0], me = Math.floor(ch._ds / 2), mb = 0;
    ch.cols.forEach(function (c) {
      var w = W[c.label[0]], st = S.indexOf(c.stem), br = B.indexOf(c.branch), hid = JIJANGGAN[br];
      if (c.label[0] === '월') mb = br;
      pw[Math.floor(st / 2)] += w[0];
      for (var i = 0; i < hid.length; i++) pw[Math.floor(S.indexOf(hid[i]) / 2)] += w[1] * (i === hid.length - 1 ? 0.7 : 0.3 / (hid.length - 1));
    });
    var el = { bi: me, sik: (me + 1) % 5, jae: (me + 2) % 5, gwan: (me + 3) % 5, in: (me + 4) % 5 }, tg = {}, total = 0, k;
    for (k in el) { tg[k] = pw[el[k]]; total += tg[k]; }
    var strength = (tg.bi + tg.in) / total, strong = (strength >= 0.46) !== !!flip, yong, hee, gi, pick;
    var genBy = function (e) { return (e + 4) % 5; }, gen = function (e) { return (e + 1) % 5; };
    if (strong) {
      pick = tg.in > tg.bi ? 'jae' : (tg.bi > total * 0.35 ? 'gwan' : 'sik');
      if (tg[pick] > total * 0.3) pick = ['sik', 'jae', 'gwan'].sort(function (a, b) { return tg[a] - tg[b]; })[0];
      yong = el[pick]; hee = genBy(yong) === me ? gen(yong) : genBy(yong); gi = el[tg.in >= tg.bi ? 'in' : 'bi'];
    } else {
      pick = (tg.jae + tg.sik > tg.gwan * 1.5) ? 'bi' : 'in';
      yong = el[pick]; hee = el[pick === 'in' ? 'bi' : 'in']; gi = el[['sik', 'jae', 'gwan'].sort(function (a, b) { return tg[b] - tg[a]; })[0]];
    }
    var johu = -1;
    if (mb >= 5 && mb <= 7 && pw[4] < 2.2) johu = 4;
    if ((mb === 11 || mb <= 1) && pw[1] < 2.2) johu = 1;
    if (johu >= 0 && johu !== yong && johu !== gi) { hee = yong; yong = johu; }
    if (hee === gi) hee = genBy(yong);
    return { good: yong, help: hee, bad: gi, strong: strong, strength: strength, power: pw };
  }
  function methods(ch) {
    var me = Math.floor(ch._ds / 2), c = ch.counts, good = (me + 1) % 5, bad = me;
    [1, 2, 3, 4, 0].forEach(function (k) { var e = (me + k) % 5; if (c[e] < c[good]) good = e; });
    [0, 4, 3, 2, 1].forEach(function (k) { var e = (me + k) % 5; if (c[e] > c[bad]) bad = e; });
    var w = yongsinWeighted(ch, false), v = yongsinWeighted(ch, true);
    return [{ id: '가', name: '글자 개수만 센 방식', good: good, bad: bad },
      { id: '나', name: '태어난 달을 세게 치고, 내 기운이 ' + (w.strong ? '센' : '약한') + ' 사주로 본 방식', good: w.good, bad: w.bad },
      { id: '다', name: '같은 계산인데 내 기운이 ' + (v.strong ? '센' : '약한') + ' 사주로 뒤집어 본 방식', good: v.good, bad: v.bad }];
  }
  function dayScore(ch, y, m, d, good, bad) {
    var g = dayIdx(jdn(y, m, d)), fit = function (e) { return e === good ? 2 : (e + 1) % 5 === good ? 1 : e === bad ? -2 : (e + 1) % 5 === bad ? -1 : 0; };
    return 0.45 * fit(Math.floor((g % 10) / 2)) + 0.55 * fit(Math.floor(BRANCH_MAIN[g % 12] / 2));
  }
  root.Saju = { methods: methods, dayScore: dayScore, daily: daily, monthly: monthly, setData: setData, lunarMonthRanges: lunarMonthRanges, chart: chart, seun: seun, wolun: wolun, tojeong: tojeong, solarToLunar: solarToLunar, lunarToSolar: lunarToSolar, EL: EL };
})(typeof window !== 'undefined' ? window : globalThis);
