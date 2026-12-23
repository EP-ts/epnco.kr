const data=[
['EP Industry','건설과 제조 현장에서 쓰는 실무 자료',['안전·보건','공무·현장 관리']],
['EP Media','생활 정보와 방송 이야기를 만나는 두 채널',['세상 사용설명서','방송 사용설명서']],
['EP Studio','캐릭터와 모델의 화보와 영상',['캐릭터','모델']],
['EP Digital','일상과 학습을 위한 웹 서비스',['게임','자격증 학습']],
['EP&Co','산업 현장과 일상에 필요한 정보를 전하고, 캐릭터와 디지털 서비스를 만듭니다.',['개인정보처리방침']]];
const urls={'세상 사용설명서':'https://blog.naver.com/ep_place','방송 사용설명서':'https://blog.naver.com/ep_ent','개인정보처리방침':'/privacy/','Privacy Policy':'/privacy/'};
const panel=document.querySelector('main'),nav=document.querySelector('nav'),list=document.querySelector('aside');
const about=document.querySelector('#about'),menu=document.querySelector('#menu'),lang=document.querySelector('#lang')
let en=!navigator.language.toLowerCase().startsWith('ko'),locked=false,active=-1,origin=null
try{const saved=localStorage.getItem('epnco-lang');if(saved==='en'||saved==='ko')en=saved==='en'}catch{}
const tr=(ko,eng)=>en?eng:ko
const english=[
['Practical resources for construction and manufacturing',['Safety & Health','Site management']],
['Two channels for everyday life and entertainment',['세상 사용설명서','방송 사용설명서']],
['Photography and stories of characters and virtual models',['Characters','Models']],
['Web services for everyday life and learning',['Games','Exam preparation']],
['We share practical information and create characters and digital services.',['Privacy Policy']]]
const stories=[['Hazard','Cause','Prevention','We explain how accidents happen and how to prevent them.'],['Daily life','TV news','Insights','Clear answers about daily life and entertainment.'],['Characters','Models','Film & art','Our characters and virtual models in motion and in print.'],['Web tools','Games','Learning','Tools and games for everyday life.']]
const nodes=[]
function hide(restore=false){
 clearTimeout(exitTimer);panel.hidden=list.hidden=true;locked=false;active=-1
 for(const b of [...nodes,about,menu])b.setAttribute('aria-expanded','false')
 if(restore)origin?.focus({preventScroll:true})
}
function show(n,trigger,lock,key,detail=-1){
 if(lock&&locked&&active===n&&trigger===origin&&detail===-1&&!panel.querySelector('#back'))return hide(true)
 if(!lock&&(panel.matches(':focus-within')||locked||!list.hidden))return
 hide();active=n;origin=trigger;locked=lock
 ;(nodes[n]||about).setAttribute('aria-expanded','true')
 const [sub,items]=en?english[n]:data[n].slice(1)
 const names=[['랑이','모찌','후추'],['최시연','천지예']]
 const studio=n===2&&detail<0
 panel.innerHTML='<button id="close" aria-label="'+tr('닫기','Close')+'">×</button><h1>'+data[n][0]+'</h1><p>'+sub+'</p><section class="'+(studio?'studio':'')+'">'+(detail>=0?names[detail]:items).map((t,j)=>studio?'<button data-group="'+j+'"><div class="pics">'+names[j].map((v,k)=>'<span><i class="'+(j?'s':'pet p')+k+'"></i>'+v+'</span>').join('')+'</div>'+t+' ↗</button>':urls[t]?'<a target="_blank" rel="noopener noreferrer" href="'+urls[t]+'">'+t+' ↗</a>':'<div>'+t+'<small>'+tr('준비 중','Coming soon')+'</small></div>').join('')+'</section>'+(detail>=0?'<button id="back">← Studio</button>':'')+(n===2?'<p>'+tr('모델은 AI로 제작한 가상 인물입니다.','Models are AI-generated virtual people.')+'</p>':'')
 panel.hidden=false;panel.scrollTop=0
 const close=panel.querySelector('#close')
 close.onclick=()=>hide(true)
 panel.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>show(2,trigger,true,true,+b.dataset.group))
 const back=panel.querySelector('#back');if(back)back.onclick=()=>show(2,trigger,true,true)
 if(key)close.focus({preventScroll:true})
}
for(let i=0;i<4;i++){
 const b=document.createElement('button'),l=document.createElement('button')
 b.className='star'+i;b.setAttribute('aria-controls','panel');b.setAttribute('aria-expanded','false')
 b.onpointerenter=e=>{if(e.pointerType==='mouse')show(i,b,false,false)}
 b.onclick=e=>show(i,b,true,!e.detail)
 nav.append(b);nodes.push(b);l.textContent=data[i][0];l.onclick=e=>show(i,menu,true,!e.detail);list.append(l)
}
about.onclick=e=>show(4,about,true,!e.detail)
menu.onclick=e=>{const opening=list.hidden;hide();origin=menu;list.hidden=!opening;menu.setAttribute('aria-expanded',opening);if(opening&&!e.detail)list.firstElementChild.focus()}
nav.onclick=e=>{if(!e.target.closest('button'))hide()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(!panel.hidden||!list.hidden))hide(true)})
document.addEventListener('focusin',e=>{if(!panel.hidden&&e.target!==origin&&!panel.contains(e.target))hide();if(!list.hidden&&e.target!==menu&&!list.contains(e.target))hide()})
function translate(){
 document.documentElement.lang=tr('ko','en');lang.textContent=tr('EN','KO');about.textContent=tr('그룹 소개','About')
 menu.setAttribute('aria-label',tr('전체 메뉴','Menu'));nav.setAttribute('aria-label',tr('사업 분야','Divisions'))
 document.querySelector('footer a').textContent=tr('개인정보처리방침','Privacy Policy')
 nodes.forEach((b,i)=>{b.setAttribute('aria-label',data[i][0]);view.children[i].querySelectorAll('text').forEach((e,j)=>e.textContent=(en?stories:originalLabels)[i][j])})
 cycle(idx)
}
lang.onclick=()=>{hide();en=!en;translate();try{localStorage.setItem('epnco-lang',tr('ko','en'))}catch{}}
const cv=document.createElement('canvas'),ctx=cv.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
nav.prepend(cv);cv.setAttribute('aria-hidden','true');
let seed=431,rnd=()=> (seed=seed*16807%2147483647)/2147483647;
const stars=Array.from({length:240},()=>[rnd(),rnd(),rnd()*6.28,1+rnd()*1.6,.55+rnd()*1.15]);
function size(){cv.width=Math.round(cv.clientWidth*Math.min(2,devicePixelRatio));cv.height=Math.round(cv.clientHeight*Math.min(2,devicePixelRatio))}
size();
function draw(t){
let c=ctx,W=cv.width,H=cv.height,s=Math.min(W/1550,devicePixelRatio)*.78+.15;
c.clearRect(0,0,W,H);
for(let [x,y,p,v,r] of stars){
let a=(.5+.5*Math.sin(p+t*v))**3;
if(r<1.45){c.fillStyle='rgba(238,230,202,'+(.25+.58*a)+')';c.fillRect(x*W,y*H,s*1.6,s*1.6);continue}c.save();c.translate(x*W,y*H);c.scale(s,s);c.globalAlpha=.13+.62*a;
let g=c.createRadialGradient(0,0,0,0,0,6*r);g.addColorStop(0,'#ffeacf');g.addColorStop(.23,'#ffdc9255');g.addColorStop(1,'#f8ba6400');c.fillStyle=g;c.fillRect(-10,-10,20,20);c.fillStyle='#fff';c.beginPath();c.arc(0,0,r*.72,0,7);c.fill();c.restore()}
if(window.mist)mist(c,t,W,H)}
let frame,prev=-100,resizeTimer;
function tick(now){if(document.hidden)return;if(now-prev>=40){prev=now;draw(now/1000+1.1)}frame=requestAnimationFrame(tick)}
function refresh(){cancelAnimationFrame(frame);document.body.classList.toggle('still',document.hidden||hold);if(document.hidden)return;if(hold||reduce.matches)draw(5);else frame=requestAnimationFrame(tick)}
addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{size();refresh()},150)})
const logo=document.querySelector('header a');
logo.insertAdjacentHTML('beforeend',`<span class="bf" aria-hidden="true"><svg viewBox="0 0 100 90"><defs>
<radialGradient id="silk" cx="12%" cy="60%" r="87%"><stop stop-color="#305986"/><stop offset=".34" stop-color="#c6eeff"/><stop offset=".68" stop-color="#64a5e9"/><stop offset=".87" stop-color="#5364ab"/><stop offset=".93" stop-color="#102044"/><stop offset="1" stop-color="#030a20"/></radialGradient>
<g id="half" stroke="#729dce" stroke-width=".65">
<path fill="url(#silk)" d="M50 44Q81 25 85 48Q85 62 79 62Q77 69 72 68Q66 75 61 69Q54 67 50 46Z"/>
<path fill="url(#silk)" d="M50 45 C59 23 82 7 97 7 Q102 20 92 31 Q91 37 85 38 Q84 45 76 44 Q66 49 50 45Z"/>
<path d="M51 45Q71 37 95 10M51 45Q74 40 92 27M51 45L83 39M51 45Q58 56 63 68M51 45L76 64M51 45L83 53M51 45Q64 22 76 26L81 36" fill="none" opacity=".58"/>
<g fill="#e0f6ff" stroke="none"><circle cx="93" cy="13" r="1.7"/><circle cx="92" cy="19" r="1.2"/><circle cx="89" cy="25" r="1"/><circle cx="78" cy="58" r="1.4"/><circle cx="72" cy="63" r="1.2"/></g></g></defs></svg>
<svg class="flywing leftwing" viewBox="0 0 100 90"><use href="#half"/></svg><svg class="flywing" viewBox="0 0 100 90"><use href="#half"/></svg>
<svg viewBox="0 0 100 90"><path stroke="#b2daf0" fill="none" d="M50 36Q46 21 38 18M50 36Q55 20 62 18"/><ellipse cx="50" cy="48" rx="2.6" ry="16" fill="#101d37" stroke="#7f9dbc"/><circle cx="50" cy="34" r="3" fill="#23344b"/></svg></span>`)
const icons=[
'<path d="M32 4Q43 11 55 12V29Q55 49 32 60Q9 49 9 29V12Q21 11 32 4Z M20 30l9 9 16-18"/>',
'<path d="M4 14Q18 10 32 18Q46 10 60 14V50Q45 46 32 54Q18 46 4 50ZM32 18V54M11 24H24M11 31H24M11 38H20M41 24V40L53 32Z"/>',
'<path d="M8 19H18L23 12H41L46 19H56Q60 19 60 23V48Q60 52 56 52H8Q4 52 4 48V23Q4 19 8 19ZM48 25H53"/><circle cx="32" cy="34" r="13"/><circle cx="32" cy="34" r="8"/>',
'<path d="M32 4L56 18V46L32 60 8 46V18ZM8 18L32 32 56 18M32 32V60M20 11L44 25V38"/>']
nav.querySelectorAll('button').forEach((el,j)=>{el.dataset.name=data[j][0].slice(3);el.innerHTML='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+icons[j]+'</svg>'})
document.body.prepend(cv);size()
nav.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 1000 690" fill="none" stroke="#e9c386" stroke-width="1"><path opacity=".5" d="M167 446L304 255M434 225L566 332M695 319L843 171"/><g fill="#fff4dc">'+[[237,349],[500,279],[770,244]].map(([x,y])=>'<path transform="translate('+x+' '+y+')" d="M0 -12L2 -2 12 0 2 2 0 12 -2 2 -12 0 -2 -2Z"/>').join('')+'</g></svg>')
const dock=document.body.classList.contains('dock')
const ribbon=Array.from({length:3600},()=>[rnd(),(rnd()+rnd()+rnd()-1.5),rnd(),rnd()*6.28])
function mist(c,t,W,H){
let port=W/H<=1.2
let opacity=panel.hidden?.22:.105
c.save()
c.translate(W*(port||dock?.5:.8),H*(dock?.42:port?.72:.49))
c.scale((port?W*1.2:dock?W:W*.65)/1000,Math.min(H*.52,W*.43)/460)
c.rotate(-.18)
for(let [u,v,r,p] of ribbon){
let x=(u-.5)*1080,y=(55+65*v)*Math.sin(u*6+t*.38+v*1.8)+v*56+12*Math.cos(10*u+t*.43+p)
c.globalAlpha=opacity*Math.sin(Math.PI*u)**2*(.22+.6*r)*(.82+.18*Math.sin(p+t))
c.fillStyle=r>.84?'#ffdfa9':'#98ccff';let d=.65+1.85*r;c.fillRect(x,y,d,d)}
c.restore()
}
const box=document.querySelector('#reels'),view=document.querySelector('#screen'),cap=document.querySelector('#cap'),pauseBtn=document.querySelector('#pause'),dots=document.querySelector('#dots')
const story=[
['위험 발견','원인 분석','예방 대책','현장 사고의 원인과 예방 방법을 알립니다.'],
['생활 정보','방송 이슈','쉽게 풀이','일상과 방송 속 궁금증을 쉽게 풀어줍니다.'],
['캐릭터','모델','영상·화보','캐릭터와 모델의 이야기를 영상과 화보로 만듭니다.'],
['웹 도구','게임','학습 앱','일상에 쓰는 도구와 즐길 거리를 만듭니다.']]
const symbols=[
['M0 -32L34 27H-34Z M0 -12V7 M0 16v2','M16 16L34 34 M-22 7v-10m10 10v-22M0 7V-6 M22 -5a27 27 0 1 1-54 0a27 27 0 1 1 54 0','M0 -32L28 -22V-2Q28 19 0 33Q-28 19-28-2V-22Z M-13 0L-4 9 15 -10'],
['M-30 -19H30V27H-30Z M-14 -28V-10M14 -28V-10 M-30 -4H30M-13 10H-5M6 10H14','M-32 -21H32V23H-32Z M-8 -11V12L12 0Z M-18 31H18','M0 -16Q-16 -26-33 -21V24Q-16 19 0 27Q16 19 33 24V-21Q16-26 0-16V27M-24-9L-9-6M-24 2L-9 5M9-6L24-9M9 5L24 2'],
['M-26 -4L-27 -29L-9 -17Q0-20 9-17L27-29L26-4C45 40-45 40-26-4ZM-12 -2V2M12 -2V2M-3 9H3M-20 9L-36 6M20 9L36 6','M-29 30Q-28 16-10 11Q-31 -24 0-30Q31-24 10 11Q28 16 29 30ZM-19-5Q-1-8 4-21L18-6','M-33-17H-13L-8-26H9L15-17H33V25H-33ZM17 3a17 17 0 1 1-34 0a17 17 0 1 1 34 0 M-5-5V11L8 3Z'],
['M-29-23H29V27H-29ZM-29-11H29M-15-30V-17M15-30V-17M3-4A12 12 0 1 0 14 12Q-1 16 3-4Z','M-24-18Q-36-13-35 17Q-33 31-17 13H17Q33 31 35 17Q36-13 24-18ZM-24-3H-10M-17-10V4M12 1h2M21-7h2','M-35-9L0-27L35-9L0 8ZM-21 0V16Q0 30 21 16V0M34-9V17']]
const originalLabels=story.map(a=>a.slice());let idx=0,hold=reduce.matches,pinned=false,timer,exitTimer
story.forEach((row,n)=>{
view.insertAdjacentHTML('beforeend','<svg viewBox="0 0 450 265" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">'+symbols[n].map((d,j)=>'<g transform="translate('+(75+j*150)+' '+[134,82,134][j]+')"><g class="float"><path class="draw" d="'+d+'"/></g><text y="64">'+row[j]+'</text></g>').join('')+'<path class="line" d="M119 120L174 98M276 98L331 120"/><path class="pulse" fill="#ffdc9b" stroke="none" d="M148 100l2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM302 100l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/></g></svg>')
let b=document.createElement('button');b.ariaLabel=data[n][0];b.onclick=()=>cycle(n);b.onpointerenter=e=>{if(e.pointerType==='mouse'){pinned=true;cycle(n)}};dots.append(b)})
function cycle(n){
 clearTimeout(timer);idx=n
 nav.querySelectorAll('button').forEach((b,j)=>{b.classList.toggle('playing',panel.hidden&&j===n);dots.children[j].classList.toggle('live',j===n);view.children[j].classList.toggle('live',j===n)})
 cap.children[0].textContent=data[n][0];cap.children[1].textContent=(en?stories:story)[n][3]
 pauseBtn.textContent=hold?'▶':'Ⅱ';pauseBtn.ariaLabel=hold?tr('재생','Play'):tr('일시정지','Pause');box.classList.toggle('paused',hold||!panel.hidden)
 if(!hold&&!pinned&&panel.hidden&&!document.hidden)timer=setTimeout(()=>cycle((idx+1)%4),4600)
}
function pick(e){let r=view.getBoundingClientRect();let n=Math.min(3,Math.max(0,Math.floor(4*(e.clientX-r.left)/r.width)));if(n!==idx||!pinned){pinned=e.pointerType==='mouse';cycle(n)}}
view.onpointermove=e=>{if(e.pointerType==='mouse')pick(e)}
view.onclick=pick;box.onpointerleave=()=>{pinned=false;cycle(idx)}
pauseBtn.onclick=()=>{hold=!hold;cycle(idx);refresh()}
new MutationObserver(()=>cycle(idx)).observe(panel,{attributes:true,attributeFilter:['hidden']})
document.addEventListener('visibilitychange',()=>cycle(idx))

document.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;clearTimeout(exitTimer);if(!locked&&!panel.hidden&&!e.target.closest('main,nav,aside,header'))exitTimer=setTimeout(()=>{if(!locked&&!panel.matches(':hover,:focus-within')&&!nav.matches(':hover'))hide()},520)})
document.addEventListener('pointerdown',e=>{if(!e.target.closest('main,aside,header,#map button'))hide()})
reduce.onchange=()=>{hold=reduce.matches;cycle(idx);refresh()}
document.addEventListener('visibilitychange',refresh)
document.body.classList.add('js')
translate();size();refresh()
