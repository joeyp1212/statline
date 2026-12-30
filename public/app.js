/* Guess That Statline game (generated from index.html by tools/build.js) */
'use strict';

{
/* ---------- data: players and Sleeper prompts load from data.js, which the build makes from
   data/players.json and data/prompts.json (names are lightly scrambled so answers aren't readable in the source) ---------- */
let D=[],DC=[],READY=false;
const KEY=[...'statline'].map(c=>c.charCodeAt(0));
const dec=t=>{try{return decodeURIComponent(Array.from(atob(t),(c,i)=>'%'+(c.charCodeAt(0)^KEY[i%KEY.length]).toString(16).padStart(2,'0')).join(''))}catch(e){return t}};
function loadData(raw){
 D=raw.p.map(([s,n,g,p,e,t,l,st,f])=>({s,n:dec(n),g,p,e,t,l,f,cur:/–$/.test(e),st:st.split('|').map(x=>{const i=x.indexOf(':');return[x.slice(0,i),x.slice(i+1)]})}));
 DC=raw.q.map(([s,q,sc,a])=>({s,q,sc,a:dec(a).split('|').map(x=>{const i=x.lastIndexOf(':');return[x.slice(0,i),+x.slice(i+1)]})}));
}
const TIERS=[['Obvious',10,'Obvia'],['Common',25,'Común'],['Solid',40,'Sólida'],['Off the radar',60,'Fuera del radar'],['Scout pick',80,'Ojo de ojeador'],['One in a million',100,'Una entre un millón']];
const tierName=t=>L(TIERS[t-1][0],TIERS[t-1][2]);

/* ---------- helpers ---------- */
const SITE_URL='https://guessthatstatline.com';
/* Analytics: put your GoatCounter code here (the part before .goatcounter.com) to switch on cookie-free visitor stats. Empty = off. */
const GOATCOUNTER=''; // change if you add a custom domain
const $=id=>document.getElementById(id), LIVES=3;
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuf=(a,r=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},
 json(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},put(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
 /* saved lists and maps come back as the right shape or empty, so edited storage can't crash a mode */
 arr(k){const v=this.json(k,[]);return Array.isArray(v)?v:[]},obj(k){const v=this.json(k,{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const siteLink=()=>SITE_URL||(/^https?:/.test(location.href)?location.href.split('#')[0].split('?')[0]:'');
/* leagues: 'Mixed' (all five) or one or more sports joined with '+' in this fixed order, e.g. 'NBA+NHL' */
const SPORTS=['NBA','NFL','MLB','NHL','Soccer'],DECADES=['1980s','1990s','2000s','2010s','2020s'],ERAS=['legends','current','both',...DECADES];
const cleanLeague=v=>{const a=String(v==null?'':v).split('+'),pick=SPORTS.filter(x=>a.includes(x));return pick.length&&pick.length<SPORTS.length?pick.join('+'):'Mixed'};
const cleanEra=v=>ERAS.includes(v)?v:'both';
let league=cleanLeague(ls.get('sl-league','Mixed')), era=cleanEra(ls.get('sl-era','both')), sound=ls.get('sl-sound','1')==='1';
let G=null, raf=0;
/* interface language: English (default) or Spanish, saved in sl-lang. Only the game's own words change; player names, stats,
   labels, facts and Sleeper prompts stay as written. L(english, spanish) picks the current one. */
let lang=ls.get('sl-lang','en')==='es'?'es':'en';
const L=(en,es)=>lang==='es'?es:en;
const CFG={classic:{T:20,rounds:10,name:'Classic',es:'Clásico'},hard:{T:15,rounds:10,name:'Hardcore',es:'Hardcore'},deep:{T:25,rounds:7,name:'Sleeper',es:'Sleeper'},daily:{T:0,rounds:5,name:'Daily',es:'Diario'},hl:{T:0,rounds:1e6,name:'Higher or Lower',es:'Mayor o menor'}};
const modeName=t=>L(CFG[t].name,CFG[t].es);
const recKey=t=>`sl:${league}:${t==='deep'?'all':era}:${t}`;
const inLeague=s=>league==='Mixed'||league.split('+').includes(s);
const leagueName=()=>league==='Mixed'?L('Mixed','Mixtas'):league.replace(/\+/g,' + ');
/* era filter for Classic and Hardcore: Legends, Current, Both, or one decade. A player counts for a decade if he played at
   least two seasons in it (one, for a one-season career), read from his era field: '1984–2003', '2018–' (still active)
   or several stints like '1979–1991, 1996'. Unreadable eras simply match no decade. */
const NOW_Y=Math.min(2100,Math.max(2026,new Date().getFullYear()));
function decadesOf(p){if(p._dec)return p._dec;
 const segs=String(p.e).split(',').map(x=>x.trim().match(/^(\d{4})(\s*[–-]\s*(\d{4})?)?$/)).filter(Boolean).map(m=>{const a=+m[1];return[a,m[3]?+m[3]:m[2]?NOW_Y:a]});
 const yrs=(lo,hi)=>segs.reduce((t,[a,b])=>t+Math.max(0,Math.min(b,hi)-Math.max(a,lo)+1),0),len=yrs(0,9999);
 return p._dec=len?DECADES.filter(d=>{const y=+d.slice(0,4);return yrs(y,y+9)>=Math.min(2,len)}):[]}
const inEra=p=>era==='both'||(era==='legends'?!p.cur:era==='current'?p.cur:decadesOf(p).includes(era));
const decLabel=d=>d==='1980s'||d==='1990s'?d.slice(2):d;
const eraName=()=>era==='legends'?L('Legends','Leyendas'):era==='current'?L('Current','Actuales'):era==='both'?'':decLabel(era);

/* ---------- analytics (cookie-free GoatCounter; does nothing until GOATCOUNTER is set) ---------- */
if(GOATCOUNTER&&/^https?:/.test(location.href)){const sc=document.createElement('script');sc.async=true;sc.src='https://gc.zgo.at/count.js';sc.dataset.goatcounter=`https://${GOATCOUNTER}.goatcounter.com/count`;document.head.appendChild(sc)}
function track(name){try{if(GOATCOUNTER&&window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path:name,title:name,event:true})}catch(e){}}

/* ---------- daily ---------- */
const EPOCH=Date.UTC(2026,10,28);
function today(){const d=new Date();return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-EPOCH)/864e5)+1}
function msToMidnight(){const d=new Date(),m=new Date(d);m.setHours(24,0,0,0);return m-d}
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* Daily never repeats: each sport walks through its own list one player per day, in the order rows
   were added. New players are only ever appended, so a day's puzzle can never change once it exists,
   and the list grows faster than the daily uses it. */
const dailyList=s=>D.filter(p=>p.s===s&&p.st.length>=4);
function dailyPick(s,n){const L=dailyList(s);return L.length?L[(n-1)%L.length]:null}
function dailyDeck(n){
 const r=rng(n*7919+13);
 return shuf(['NBA','MLB','NFL','NHL','Soccer'],r).map(s=>dailyPick(s,n)).filter(Boolean);
}
/* a saved daily result, cleaned: score 0-500 and five entries that are 'x' or a clue count */
const cleanRes=r=>r&&typeof r==='object'&&Array.isArray(r.res)?{score:int(r.score,500),res:r.res.slice(0,5).map(v=>v==='x'?'x':int(v,10))}:null;
const dayRes=n=>cleanRes(ls.json('sl-day-'+n,null));
const int=(x,max=1e9)=>Math.min(max,Math.max(0,Math.floor(Number(x))||0));
const DS=()=>{const r=ls.json('sl-dstats',{}),o={};for(const k of ['played','streak','max','last','found','total','sum'])o[k]=int(r&&r[k]);o.shields=int(r&&r.shields,2);return o};
/* a streak survives missed days if there are enough shields to cover them (used when the next daily is finished) */
function liveStreak(){const s=DS(),gap=today()-1-s.last;return s.last&&gap<=s.shields?s.streak:0}
const SHIELD='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z"/></svg>';

/* ---------- weekly challenge: ten Hardcore players, the same for everyone, new every Monday ----------
   Week 1 started Monday 2026-12-14 (daily #17). Each week takes two players per sport from the first WEEK_BASE daily-eligible
   rows by a fixed formula that never looks at how long the list is now, so adding players can't change a week's set. It stays
   about 80 days away from the daily's own walk through the same rows, and no player repeats for over a year. */
const WEEK_DAY1=17,WEEK_BASE=160,WEEK_N=10;
const weekNo=(n=today())=>Math.max(1,Math.floor((n-WEEK_DAY1)/7)+1);
function weekDeck(w){
 const at=7*(w-1)+WEEK_DAY1-1+WEEK_BASE/2;
 return shuf(SPORTS.flatMap(s=>{const L=dailyList(s),m=Math.min(WEEK_BASE,L.length);return m?[...new Set([0,3].map(k=>L[(at+k)%m]))]:[]}),rng(w*104729+7));
}
/* a saved weekly result, cleaned: up to ten 'y' (right) or '' (wrong) entries, ending at the third miss, and a score those
   right answers could really have earned. Lives, streaks and where to resume are all worked out from it. */
function cleanWeek(r){if(!r||typeof r!=='object'||!Array.isArray(r.res))return null;
 const res=[];let miss=0;for(const v of r.res.slice(0,WEEK_N)){if(miss>=LIVES)break;res.push(v==='y'?'y':'');if(v!=='y')miss++}
 const right=res.length-miss;return{score:int(r.score,right*600),res,right,miss,done:res.length>=WEEK_N||miss>=LIVES}}
const weekRes=w=>cleanWeek(ls.json('sl-week-'+w,null));
const weekBest=()=>int(ls.get('sl-best-weekly',0),1e7);
/* saved after every answer, so leaving or reloading resumes instead of giving a second try. A second tab can't overwrite a
   game that is further along. The record counts finished games only. */
function saveWeek(){const old=weekRes(G.week);if(old&&old.res.length>=G.res.length)return;
 ls.put('sl-week-'+G.week,{score:G.score,res:G.res});
 const r=cleanWeek({score:G.score,res:G.res});if(r.done&&r.score>weekBest())ls.set('sl-best-weekly',r.score)}
const weekDots=r=>r.res.map(v=>`<i class="${v}"></i>`).join('')+'<i class="e"></i>'.repeat(WEEK_N-r.res.length);
const weekText=(w,r)=>`Statline ${L('Weekly','Semanal')} #${w}: ${r.score.toLocaleString()} pts · ${r.right}/${WEEK_N}\n${r.res.map(v=>v?'🟩':'🟥').join('')}${'⬛'.repeat(WEEK_N-r.res.length)}`;
function drawWeek(){const w=weekNo(),r=weekRes(w),best=weekBest(),done=!!r&&r.done,going=!!r&&!done&&r.res.length>0;
 $('wTitle').textContent=`${L('Weekly challenge','Reto semanal')} #${w}`;
 $('wText').textContent=done?L(`You scored ${r.score.toLocaleString()} with ${r.right} of ${WEEK_N} right. ${best>r.score?`Your best week: ${best.toLocaleString()}. `:''}New set on Monday.`,`Hiciste ${r.score.toLocaleString()} puntos con ${r.right} de ${WEEK_N} aciertos. ${best>r.score?`Tu mejor semana: ${best.toLocaleString()}. `:''}Nueva serie el lunes.`)
  :going?L(`${r.res.length} of ${WEEK_N} played, ${r.score.toLocaleString()} points so far. Pick up where you left off before Monday.`,`${r.res.length} de ${WEEK_N} jugados, ${r.score.toLocaleString()} puntos hasta ahora. Sigue donde lo dejaste antes del lunes.`)
  :L(`Ten players, the same for everyone. Hardcore rules, one try. New set every Monday.${best?` Your best week: ${best.toLocaleString()}.`:''}`,`Diez jugadores, los mismos para todos. Reglas Hardcore, un solo intento. Nueva serie cada lunes.${best?` Tu mejor semana: ${best.toLocaleString()}.`:''}`);
 $('wDots').classList.toggle('hide',!done&&!going);if(done||going){$('wDots').innerHTML=weekDots(r);$('wDots').setAttribute('aria-label',L(`${r.right} of ${r.res.length} correct`,`${r.right} de ${r.res.length} aciertos`))}
 $('playWeek').classList.toggle('hide',done);$('playWeek').textContent=going?L('Resume the weekly','Seguir el semanal'):L('Play the weekly','Jugar el semanal');$('wShare').classList.toggle('hide',!done);
}

/* ---------- sound ---------- */
let AC=null;
function tone(fs,dur=.12,type='sine',vol=.08){
 if(!sound)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();
 fs.forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+i*dur*.9;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+dur)})}catch(e){}}
/* very subtle UI sounds: soft key tick while typing (throttled, slightly random pitch) and a soft two-note chime when the sport changes */
let lastKey=0,lastSport='';
const softKey=()=>{const t=performance.now();if(t-lastKey<45)return;lastKey=t;tone([1700+Math.random()*400],.016,'sine',.008)};
const softSport=()=>tone([440,660],.075,'sine',.018);
const softTap=()=>tone([880],.03,'triangle',.014);
/* soft tap on every button press (mouse, touch or keyboard). League buttons use the sport chime instead,
   and the sound switch makes its own sound, so neither double-plays. */
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.k==='league'||b.id==='bSound')return;softTap()},true);
const sfx={ok:()=>tone([660,880,1320],.11,'triangle'),bad:()=>tone([180,140],.16,'sawtooth',.05),clue:()=>tone([520],.08,'square',.04),win:()=>tone([523,659,784,1047],.13,'triangle')};
function drawSound(){$('bSound').textContent=sound?L('Sound on','Sonido sí'):L('Sound off','Sonido no');$('bSound').setAttribute('aria-pressed',sound)}
$('bSound').addEventListener('click',()=>{sound=!sound;ls.set('sl-sound',sound?'1':'0');drawSound();sfx.clue()});

/* ---------- names: autocorrect + suggestions, per sport ---------- */
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\b(jr|sr|ii|iii)\b\.?/g,'').replace(/[^a-z ]/g,'').replace(/\s+/g,' ').trim();
const ALIAS={"Shaquille O'Neal":['shaq'],"Magic Johnson":['magic'],"Calvin Johnson":['megatron'],"Kareem Abdul-Jabbar":['kareem','abdul jabbar'],"Giannis Antetokounmpo":['giannis','greek freak'],"Nikola Jokić":['joker'],"Babe Ruth":['bambino'],"Ken Griffey Jr.":['junior'],"Alex Rodriguez":['arod'],"David Ortiz":['big papi','papi'],"Frank Thomas":['big hurt'],"Grover Cleveland Alexander":['pete alexander'],"Charles Radbourn":['old hoss radbourn','hoss radbourn','radbourne'],"Ernie Banks":['mr cub'],"Victor Wembanyama":['wemby'],"Shai Gilgeous-Alexander":['sga'],"Christian McCaffrey":['cmc'],"Dikembe Mutombo":['deke'],"LaDainian Tomlinson":['ladainian'],"Cal Raleigh":['big dumper'],"Rogers Hornsby":['roger hornsby'],"O.J. Simpson":['juice'],"Carl Yastrzemski":['yaz']};
const lev=(a,b)=>{const m=a.length,n=b.length;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]};
/* typed guesses are cut to 60 characters (the longest name is far shorter): every keystroke is compared with every name,
   so a huge paste could otherwise freeze the page */
const TYPED_MAX=60,typedVal=()=>$('guess').value.slice(0,TYPED_MAX);
let SPORT_NAMES={},FORMS_BY={};
function buildForms(names){
 const parts=names.map(n=>norm(n).split(' ')), cnt={};
 const bump=k=>cnt[k]=(cnt[k]||0)+1;
 parts.forEach(w=>{bump('L'+w[w.length-1]);if(w.length>1)bump('F'+w[0])});
 return names.map((n,i)=>{const w=parts[i],f=[w.join('')];
  const last=w[w.length-1];if(cnt['L'+last]===1)f.push(last);
  if(w.length>1&&w[0].length>=4&&cnt['F'+w[0]]===1)f.push(w[0]);
  (ALIAS[n]||[]).forEach(a=>f.push(norm(a).replace(/ /g,'')));
  return{n,f}});
}
function initNames(){SPORT_NAMES={};FORMS_BY={};
 D.forEach(p=>(SPORT_NAMES[p.s]??=new Set).add(p.n));
 DC.forEach(q=>q.a.forEach(([n])=>(SPORT_NAMES[q.s]??=new Set).add(n)));
 for(const s in SPORT_NAMES)FORMS_BY[s]=buildForms([...SPORT_NAMES[s]]);}
const formsFor=s=>FORMS_BY[s]||[];
function closest(typed,sport){
 const g=norm(typed).replace(/ /g,'');if(g.length<2)return null;
 const sc={},pre=new Set();
 for(const {n,f} of formsFor(sport))for(const x of f){
  let s=x.length<5&&g!==x?1:lev(g,x)/Math.max(x.length,g.length);
  if(g.length>=4&&x.startsWith(g)&&x!==g){pre.add(n);s=Math.min(s,.12+(x.length-g.length)*.01)}
  if(s<(sc[n]??1))sc[n]=s;
 }
 if(pre.size>1)for(const n of pre)sc[n]=Math.max(sc[n],.5);
 const r=Object.entries(sc).sort((a,b)=>a[1]-b[1]);
 if(!r.length||r[0][1]>.36)return null;
 if(r[1]&&r[1][1]-r[0][1]<.02&&r[0][1]>0)return null;
 return r[0][0];
}
function suggest(typed,sport){
 const g=norm(typed).replace(/ /g,'');if(g.length<3)return[];
 const out=[];
 formsFor(sport).forEach(({n,f})=>{
  const w=norm(n).split(' '),forms=[...f,w[w.length-1]];
  let s=1;
  for(const x of forms){
   let v=x.length<5&&g!==x?1:lev(g,x)/Math.max(x.length,g.length);
   if(x.startsWith(g))v=Math.min(v,(x===g?0:.1)+(x.length-g.length)*.01);
   s=Math.min(s,v);
  }
  if(s<=.36)out.push([n,s]);
 });
 return out.sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0])).slice(0,5).map(x=>x[0]);
}

/* ---------- home ---------- */
const FLAME='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2c1 4-3 5-3 9a3 3 0 0 0 6 0c0-1.5-.6-2.6-1.2-3.5C16.6 9 19 11.6 19 15a7 7 0 0 1-14 0c0-5 5-7 7-13z"/></svg>';
const MODES=[['classic','Four choices, 20 seconds, streak multipliers. The warm-up.','#ff6a1a','Cuatro opciones, 20 segundos, multiplicadores por racha. El calentamiento.'],['hard','Type the name. No choices, no hints, three lives, double points.','#ff4d5e','Escribe el nombre. Sin opciones ni pistas, tres vidas, puntos dobles.'],['deep','Name anyone who fits the prompt. The rarer your pick, the bigger the score.','#ff4d8d','Nombra a cualquiera que encaje con la pregunta. Cuanto más rara tu elección, más puntos.'],['hl','Two players, one stat. Pick who had more and keep your streak alive.','#ffb020','Dos jugadores, una estadística. Elige quién tuvo más y mantén viva tu racha.']];
const dailyName=n=>`${L('Daily','Diario')} #${n}`;
const dayStreak=n=>L(`${n} day streak`,`racha de ${n} días`);
function drawHome(){
 if(!READY)return;
 const n=today(),res=dayRes(n),st=liveStreak();
 $('dKick').textContent=dailyName(n);
 $('dTodo').classList.toggle('hide',!!res);$('dDone').classList.toggle('hide',!res);
 {const sh=DS().shields;$('hStreakTxt').innerHTML=(st?FLAME+esc(dayStreak(int(st))):'')+(sh?`<span class="shield" title="${esc(L('Streak shields: a missed day uses one instead of ending your streak','Escudos de racha: un día sin jugar gasta uno en vez de acabar con tu racha'))}">${SHIELD}${int(sh)}</span>`:'');}
 drawYday();drawWeek();
 if(res){$('dScore').textContent=res.score;$('dDots').innerHTML=res.res.map(dot).join('');$('dDots').setAttribute('aria-label',dotsLabel(res.res))}
 const chips=(id,lab,list,on,key)=>$(id).innerHTML=`<span>${lab}</span>`+list.map(([v,l])=>`<button class="chip" data-k="${key}" data-v="${v}" aria-pressed="${on(v)}">${l}</button>`).join('');
 chips('gLeague',L('Leagues','Ligas'),[['Mixed',L('Mixed','Mixtas')],...SPORTS.map(s=>[s,s])],v=>v==='Mixed'?league==='Mixed':league!=='Mixed'&&inLeague(v),'league');
 chips('gEra',L('Players','Jugadores'),[['legends',L('Legends','Leyendas')],['current',L('Current','Actuales')],['both',L('Both','Ambos')]],v=>era===v,'era');
 chips('gDec',L('Decade','Década'),DECADES.map(d=>[d,decLabel(d)]),v=>era===v,'dec');
 $('cards').innerHTML=MODES.map(([t,d,c,des])=>{const rec=int(ls.get(recKey(t),0),1e7);return`<button class="mcard" data-mode="${t}" style="--mc:${c}"><b>${modeName(t)}</b><span>${L(d,des)}</span><small>${rec?L('Your record: ','Tu récord: ')+rec.toLocaleString():L('No record yet','Sin récord aún')}${t==='deep'?L(' · all eras',' · todas las épocas'):''}</small><i>${L('Play','Jugar')}</i></button>`}).join('');
 document.body.dataset.s='NBA';
}
/* league chips: Mixed plays all five; tapping a sport from Mixed picks just that sport, after that each tap adds or
   removes one (none left or all five = Mixed). Focus stays on the tapped chip after the redraw for keyboard users. */
document.querySelector('.filters').addEventListener('click',e=>{const c=e.target.closest('[data-k]');if(!c)return;
 const k=c.dataset.k,v=c.dataset.v,had=document.activeElement===c;
 if(k==='league'){let nl=v;if(v!=='Mixed'&&league!=='Mixed'){const set=new Set(league.split('+'));set.has(v)?set.delete(v):set.add(v);nl=[...set].join('+')}
  nl=cleanLeague(nl);if(league!==nl)softSport();league=nl;ls.set('sl-league',league)}
 else{era=cleanEra(k==='dec'&&era===v?'both':v);ls.set('sl-era',era)}
 drawHome();if(had){const f=[...document.querySelectorAll('.filters [data-k]')].find(b=>b.dataset.k===k&&b.dataset.v===v);if(f)f.focus()}});
$('cards').addEventListener('click',e=>{const c=e.target.closest('[data-mode]');if(c)startGame(c.dataset.mode)});
$('playDaily').addEventListener('click',()=>startGame('daily'));
$('playWeek').addEventListener('click',()=>startGame('weekly'));
$('wShare').addEventListener('click',()=>{const w=weekNo(),r=weekRes(w);if(r&&r.done)share(weekText(w,r))});
$('dShare').addEventListener('click',()=>{const r=dayRes(today());if(r)share(dailyText(today(),r))});
function goHome(){if(G){G.over=true;G.locked=true;cancelAnimationFrame(raf)}show('home');drawHome();scrollTo(0,0)}
$('bHome').addEventListener('click',goHome);$('endHome').addEventListener('click',goHome);$('logo').addEventListener('click',goHome);
function tickCd(){const ms=msToMidnight(),h=ms/36e5|0,m=ms/6e4%60|0,s=ms/1e3%60|0;const t=[h,m,s].map(x=>String(x).padStart(2,'0')).join(':');document.querySelectorAll('.cd').forEach(e=>e.textContent=t);
 if(READY&&!$('home').classList.contains('hide')&&$('dKick').textContent!==dailyName(today()))drawHome()}
setInterval(tickCd,1000);

/* ---------- modals ---------- */
let lastFocus=null;
function openM(id){lastFocus=document.activeElement;$(id).classList.remove('hide');$(id).querySelector('[data-close]').focus()}
function closeM(m){if(m.classList.contains('hide'))return;m.classList.add('hide');if(lastFocus&&lastFocus.focus)lastFocus.focus()}
document.addEventListener('keydown',e=>{const m=document.querySelector('.modal:not(.hide)');if(!m||e.key!=='Tab')return;
 const f=[...m.querySelectorAll('button,textarea,[href],input')].filter(x=>!x.closest('.hide')&&!x.disabled);if(!f.length)return;
 const first=f[0],last=f[f.length-1];if(e.shiftKey&&document.activeElement===first){last.focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault()}});
document.querySelectorAll('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-close]'))closeM(m)}));
$('bHelp').addEventListener('click',()=>openM('mHelp'));
$('bStats').addEventListener('click',()=>{
 const s=DS(),st=liveStreak();
 $('msGrid').innerHTML=[[L('Daily played','Diarios jugados'),s.played],[L('Current streak','Racha actual'),st],[L('Best streak','Mejor racha'),s.max],[L('Avg daily score','Media diaria'),s.played?Math.round(s.sum/s.played):0],[L('Players named','Jugadores acertados'),s.total?Math.round(s.found/s.total*100)+'%':'0%'],[L('Best weekly score','Mejor semanal'),weekBest().toLocaleString()]].map(([l,v])=>`<div><b>${esc(v)}</b><small>${esc(l)}</small></div>`).join('');
 const recs=['classic','hard','deep','hl'].map(t=>[modeName(t),int(ls.get(recKey(t),0),1e7)]).filter(x=>x[1]);
 $('msNote').textContent=recs.length?`${L('Records','Récords')} (${leagueName()}${era!=='both'?', '+eraName():''}): `+recs.map(([n,v])=>`${n} ${v.toLocaleString()}`).join(' · '):L('Play the unlimited modes to set records.','Juega los modos ilimitados para fijar récords.');
 drawBadges();openM('mStats');
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.modal').forEach(closeM)});

/* ---------- share ---------- */
const TQ=[];let tBusy=false;
function toast(t,cls){TQ.push([t,cls]);if(!tBusy)nextToast()}
function nextToast(){const it=TQ.shift();if(!it){tBusy=false;return}tBusy=true;const d=document.createElement('div');d.className='toast'+(it[1]?' '+it[1]:'');d.setAttribute('role','status');d.setAttribute('aria-live','polite');d.textContent=it[0];document.body.appendChild(d);setTimeout(()=>{d.remove();nextToast()},2200)}

/* ---------- achievements (saved in this browser) ---------- */
const BADGES=[['first_daily','Opening day','Finish your first daily puzzle','Día inaugural','Termina tu primer puzzle diario'],['daily_400','All-Star','Score 400+ on a daily','All-Star','Haz 400+ en un diario'],['daily_500','Perfect game','Score 500 on a daily','Partido perfecto','Haz 500 en un diario'],
 ['streak_3','Hot streak','Play the daily 3 days in a row','Racha caliente','Juega el diario 3 días seguidos'],['streak_7','Iron man','Play the daily 7 days in a row','Hombre de hierro','Juega el diario 7 días seguidos'],['streak_30','Franchise player','Play the daily 30 days in a row','Jugador franquicia','Juega el diario 30 días seguidos'],
 ['classic_10','Clean sweep','Go 10 for 10 in Classic','Pleno','Acierta 10 de 10 en Clásico'],['hard_10','Hardcore legend','Go 10 for 10 in Hardcore','Leyenda Hardcore','Acierta 10 de 10 en Hardcore'],['sleeper_6','One in a million','Name the rarest answer in Sleeper','Uno entre un millón','Nombra la respuesta más rara en Sleeper'],
 ['sleeper_400','Scout of the year','Score 400+ in a Sleeper game','Ojeador del año','Haz 400+ en una partida de Sleeper'],['all_sports','Five-tool fan','Name a player from all five sports','Fan total','Acierta un jugador de los cinco deportes'],['shield','Saved by the shield','Have a shield save your streak','Salvado por el escudo','Deja que un escudo salve tu racha'],['sharer','Talk of the town','Share a result','En boca de todos','Comparte un resultado'],['hl_10','Stat sheet savant','Get 10 in a row in Higher or Lower','Sabio de la estadística','Acierta 10 seguidas en Mayor o menor']];
const myBadges=()=>ls.obj('sl-badges');
function award(id){const b=myBadges();if(b[id])return;const def=BADGES.find(x=>x[0]===id);if(!def)return;b[id]=Date.now();ls.put('sl-badges',b);toast(L('Achievement unlocked: ','Logro desbloqueado: ')+L(def[1],def[3]),'ach');sfx.win()}
function hitSport(s){const h=new Set(ls.arr('sl-sportsHit').filter(x=>SPORTS.includes(x)));h.add(s);ls.put('sl-sportsHit',[...h]);if(SPORTS.every(x=>h.has(x)))award('all_sports')}
function drawBadges(){const b=myBadges(),got=BADGES.filter(x=>b[x[0]]).length;$('msBadgeCount').textContent=`${got}/${BADGES.length}`;
 $('msBadges').innerHTML=BADGES.map(([id,n,d,ne,de],i)=>`<div class="bdg${b[id]?' got':''}"><i>${b[id]?'&#10003;':i+1}</i><div><b>${esc(L(n,ne))}</b><small>${esc(L(d,de))}</small></div></div>`).join('')}

/* ---------- backup codes: every sl-* setting and progress key, packed into one copyable code ---------- */
const BK_PREFIX='STATLINE1-',BK_MAX=1500000; /* a real code is a few KB; anything this long is not one and could fill storage */
function backupCode(){const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sl[-:]/.test(k))o[k]=localStorage.getItem(k)}}catch(e){}
 const json=JSON.stringify(o);let h=0;for(const ch of json)h=(Math.imul(h,31)+ch.charCodeAt(0))|0;
 return BK_PREFIX+btoa(unescape(encodeURIComponent(json)))+'.'+(h>>>0).toString(36)}
const BK_LONG=()=>L('That code is too long to be a Statline backup code.','Ese código es demasiado largo para ser un código de respaldo de Statline.'),BK_BAD=()=>L('That code could not be read.','No se pudo leer ese código.');
function readBackup(code){code=String(code||'');if(code.length>BK_MAX*2)throw BK_LONG();
 code=code.trim().replace(/\s+/g,'');if(code.length>BK_MAX)throw BK_LONG();if(!code.startsWith(BK_PREFIX))throw L('That is not a Statline backup code.','Eso no es un código de respaldo de Statline.');
 const [b,sum]=code.slice(BK_PREFIX.length).split('.');let json;try{json=decodeURIComponent(escape(atob(b)))}catch(e){throw L('That code is incomplete. Copy the whole thing and try again.','Ese código está incompleto. Cópialo entero y vuelve a intentarlo.')}
 let h=0;for(const ch of json)h=(Math.imul(h,31)+ch.charCodeAt(0))|0;if((h>>>0).toString(36)!==sum)throw L('That code is incomplete or was changed. Copy the whole thing and try again.','Ese código está incompleto o fue modificado. Cópialo entero y vuelve a intentarlo.');
 let o;try{o=JSON.parse(json)}catch(e){throw BK_BAD()}if(!o||typeof o!=='object'||Array.isArray(o))throw BK_BAD();
 return cleanBackup(o)}
/* keep only keys the game uses, rebuilt as safe values, so a crafted code can't smuggle anything in. Every key is on an exact
   allowlist (no open-ended key patterns), so a shared code can't fill the browser's storage with junk keys and stop real
   progress from saving; saved lists are capped to sizes real play reaches. Daily results and the
   last-played day can't be later than tomorrow (one day of slack for time zones), so a code can't lock future dailies. */
/* a record key as the game writes it: leagues in the fixed order with no repeats, 'all' eras only for Sleeper */
const recOk=k=>{const m=/^sl:([\w+]{1,30}):(\w{1,9}):(classic|hard|deep|hl)$/.exec(k);return!!m&&cleanLeague(m[1])===m[1]&&(m[3]==='deep'?m[2]==='all':ERAS.includes(m[2]))};
function cleanBackup(o){const maxDay=today()+1,out={},J=v=>{try{return typeof v==='string'?JSON.parse(v):v}catch(e){return null}},str=(v,list)=>list.includes(v)?v:null;
 for(const [k,v] of Object.entries(o)){let val=null;
  if(k==='sl-dstats'){const r=J(v)||{},c={};for(const f of ['played','streak','max','last','found','total','sum'])c[f]=int(r[f]);c.shields=int(r.shields,2);c.last=int(r.last,maxDay);val=JSON.stringify(c)}
  else if(/^sl-day-[1-9]\d{0,4}$/.test(k)){const r=+k.slice(7)<=maxDay&&cleanRes(J(v));val=r?JSON.stringify(r):null}
  else if(/^sl-week-[1-9]\d{0,4}$/.test(k)){const r=+k.slice(8)<=weekNo(maxDay)&&cleanWeek(J(v));val=r?JSON.stringify({score:r.score,res:r.res}):null}
  else if(k==='sl-badges'){const r=J(v)||{},c={};for(const [id] of BADGES)if(r[id])c[id]=int(r[id],1e13)||1;val=JSON.stringify(c)}
  else if(k==='sl-sportsHit'){const r=J(v);val=Array.isArray(r)?JSON.stringify(r.filter(x=>['NBA','NFL','MLB','NHL','Soccer'].includes(x))):null}
  else if(k==='sl-seenP'||k==='sl-seenQ'){const r=J(v),P=k==='sl-seenP';val=Array.isArray(r)?JSON.stringify(r.filter(x=>typeof x==='string'&&x.length<=(P?60:160)).slice(0,P?20000:5000)):null}
  else if(k==='sl-league')val=typeof v==='string'?cleanLeague(v):null;
  else if(k==='sl-era')val=str(v,ERAS);
  else if(k==='sl-sound'||k==='sl-hard')val=str(v,['0','1']);
  else if(k==='sl-lang')val=str(v,['en','es']);
  else if(k==='sl-type'||k==='sl-mode'||k==='sl-seen')val=typeof v==='string'&&v.length<20&&/^[\w-]+$/.test(v)?v:null;
  else if(recOk(k)||k==='sl-best-weekly')val=String(int(v,1e7));
  if(val!==null&&val!==undefined)out[k]=val}
 if(!Object.keys(out).length)throw L('That code had no Statline progress in it.','Ese código no tenía progreso de Statline.');return out}
const bkSay=(t,bad)=>{$('bkMsg').textContent=t;$('bkMsg').style.color=bad?'var(--bad)':'var(--good)'};
$('bkCopy').addEventListener('click',async()=>{const c=backupCode();try{await navigator.clipboard.writeText(c);bkSay(L('Backup code copied. Paste it somewhere safe, like your notes app.','Código copiado. Pégalo en un lugar seguro, como tu app de notas.'))}catch(e){$('bkBox').classList.remove('hide');$('bkText').value=c;$('bkText').select();bkSay(L('Copy the code above and keep it somewhere safe.','Copia el código de arriba y guárdalo en un lugar seguro.'))}});
$('bkOpen').addEventListener('click',()=>{$('bkBox').classList.remove('hide');$('bkText').value='';$('bkText').focus();bkSay('')});
/* restore is all-or-nothing: if the browser refuses part of it (blocked or full storage), the old progress is put back */
const slKeys=()=>{const a=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sl[-:]/.test(k))a.push(k)}return a};
$('bkApply').addEventListener('click',()=>{try{const o=readBackup($('bkText').value);let old=null;
 try{old={};for(const k of slKeys())old[k]=localStorage.getItem(k);for(const k in old)localStorage.removeItem(k);for(const k in o)localStorage.setItem(k,o[k])}
 catch(e){try{if(old){for(const k of slKeys())localStorage.removeItem(k);for(const k in old)localStorage.setItem(k,old[k])}}catch(e2){}
  throw L('This browser is blocking saved data or is out of space, so the code was not restored. Your progress here was kept.','Este navegador bloquea los datos guardados o no tiene espacio, así que el código no se restauró. Se mantuvo tu progreso aquí.')}
 league=cleanLeague(ls.get('sl-league','Mixed'));era=cleanEra(ls.get('sl-era','both'));sound=ls.get('sl-sound','1')==='1';lang=ls.get('sl-lang','en')==='es'?'es':'en';applyLang();drawHome();
 $('bkBox').classList.add('hide');bkSay(L(`Progress restored: ${DS().played} dailies played, ${liveStreak()} day streak.`,`Progreso restaurado: ${DS().played} diarios jugados, racha de ${liveStreak()} días.`));$('bStats').click()}
 catch(err){bkSay(typeof err==='string'?err:BK_BAD(),true)}});

/* ---------- yesterday's five ---------- */
const SPORTC={NBA:'#ff6a1a',NFL:'#1fd17a',MLB:'#3d8bff',NHL:'#5ad1ff',Soccer:'#ffc53d'};
function drawYday(){const n=today()-1,el=$('yday');if(n<1){el.classList.add('hide');return}el.classList.remove('hide');
 const mine=dayRes(n);$('yday').querySelector('summary').textContent=L(`Yesterday's five (Daily #${n})`,`Los cinco de ayer (Diario #${n})`)+(mine?L(` · you scored ${mine.score}`,` · hiciste ${mine.score}`):'');
 $('ylist').innerHTML=dailyDeck(n).map(p=>`<div style="--c:${SPORTC[p.s]}"><small>${esc(p.s)} · ${esc(p.l)}</small><b>${esc(p.n)}</b></div>`).join('')}

/* ---------- share image (1080x1080) ---------- */
async function makeCard(n,r){
 try{await document.fonts.load("800 100px 'Barlow Condensed'")}catch(e){}
 const c=document.createElement('canvas');c.width=c.height=1080;const x=c.getContext('2d');if(!x)return null;
 const g=x.createRadialGradient(540,0,50,540,0,900);g.addColorStop(0,'#3a1a08');g.addColorStop(1,'#0c0f14');x.fillStyle=g;x.fillRect(0,0,1080,1080);
 x.fillStyle='#ffffff10';for(let i=0;i<1080;i+=18)for(let j=0;j<1080;j+=18)x.fillRect(i,j,2,2);
 const F=(w,s)=>`${w} ${s}px 'Barlow Condensed', 'Arial Narrow', sans-serif`;
 x.textAlign='center';x.fillStyle='#f3f5f8';x.font=F(800,72);x.fillText('GUESS THAT STATLINE',540,150);
 x.fillStyle='#ff6a1a';x.font=F(700,48);x.fillText(dailyName(n),540,225);
 x.fillStyle='#f3f5f8';x.font=F(800,260);x.shadowColor='#ff6a1a88';x.shadowBlur=60;x.fillText(String(r.score),540,520);x.shadowBlur=0;
 x.fillStyle='#93a0b3';x.font=F(700,56);x.fillText(L('out of 500','de 500'),540,595);
 const col={x:'#ff4d5e',0:'#22d38a',1:'#c9d93a',2:'#ffb020',3:'#ff8a3a'},sz=130,gap=24,w=r.res.length*sz+(r.res.length-1)*gap;
 r.res.forEach((v,i)=>{const k=v==='x'?'x':Math.min(3,Math.ceil(v/2));x.fillStyle=col[k];const px=540-w/2+i*(sz+gap);x.beginPath();x.roundRect?x.roundRect(px,660,sz,sz,22):x.rect(px,660,sz,sz);x.fill()});
 const st=liveStreak();x.fillStyle='#ffb020';x.font=F(700,52);if(st>1)x.fillText(dayStreak(st),540,900);
 x.fillStyle='#93a0b3';x.font=F(700,44);x.fillText('guessthatstatline.com',540,1010);
 return c;
}
async function saveImage(){
 const n=G&&G.type==='daily'?G.day:today(),r=G&&G.type==='daily'?{score:G.score,res:G.res}:dayRes(today());if(!r)return;
 const c=await makeCard(n,r);if(!c){toast(L('Your browser cannot make images.','Tu navegador no puede crear imágenes.'));return}
 c.toBlob(async b=>{if(!b)return;const name=`statline-daily-${n}.png`,file=new File([b],name,{type:'image/png'});award('sharer');track('share-image');
  try{if(navigator.canShare&&navigator.canShare({files:[file]})&&matchMedia('(pointer:coarse)').matches){await navigator.share({files:[file],text:siteLink()});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{const a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3e4);toast(L('Image saved.','Imagen guardada.'))}catch(e){toast(L('Your browser blocked the download.','Tu navegador bloqueó la descarga.'))}},'image/png');
}
$('saveImg').addEventListener('click',saveImage);
async function share(text){
 award('sharer');track('share-text');
 const url=siteLink(),full=url?`${text}\n${url}`:text;
 try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({text:full});return}}catch(e){if(e&&e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(full);toast(L('Result copied. Paste it anywhere.','Resultado copiado. Pégalo donde quieras.'))}catch(e){$('copyText').value=full;openM('mCopy');$('copyText').select()}
}
const dotsLabel=res=>res.map((r,i)=>L(`Player ${i+1}: `,`Jugador ${i+1}: `)+(r==='x'?L('missed','fallado'):r===0?L('first clue','primera pista'):L(`${r+1} clues`,`${r+1} pistas`))).join(', ');
const dot=r=>r==='x'?'<i></i>':`<i class="g${Math.min(3,Math.ceil(r/2))}"></i>`;
const dEmoji=r=>r==='x'?'🟥':r===0?'🟩':r<=2?'🟨':'🟧';
function dailyText(n,r){const st=liveStreak();return`Statline #${n}  ${r.score}/500\n${r.res.map(dEmoji).join('')}${st>1?`\n🔥 ${dayStreak(st)}`:''}`}

/* ---------- higher or lower: two players from one sport, one stat they both have; pick who had more ----------
   Only plain numbers are compared ('33,643', '25.0', '.406', '61.5%') and only like with like: the same sport and stat label,
   career against career and one season against one season (MLB and NFL also by position group, so a pitcher's strikeouts
   never meet a hitter's). Ties are never asked. A run lasts until the first miss. */
const HL_NUM=/^(\.\d+|\d{1,3}(,\d{3})+(\.\d+)?|\d+(\.\d+)?)%?$/;
const hlVal=v=>{v=String(v).trim();return v.length<20&&HL_NUM.test(v)?parseFloat(v.replace(/[,%]/g,'')):NaN};
const hlKind=p=>p.l==='Career'?'c':/season/i.test(p.l)?'s':'o';
function hlPool(){const m=new Map();
 for(const p of D){if(!inLeague(p.s)||!inEra(p))continue;
  for(const [k,v] of p.st){const x=hlVal(v);if(!Number.isFinite(x))continue;
   const key=[p.s,hlKind(p),p.s==='MLB'||p.s==='NFL'?p.g:'',k].join('|');if(!m.has(key))m.set(key,[]);m.get(key).push({p,k,v,x})}}
 /* every entry from a stat group with at least two different values; picking one at random favours the common stats */
 return [...m.values()].filter(a=>new Set(a.map(e=>e.x)).size>1).flatMap(a=>a.map(e=>(e.grp=a,e)))}
/* a fresh pair, avoiding players seen in the last few rounds when possible */
function hlPair(){const pool=G.pool,seen=n=>G.recent.includes(n);let pr=null;
 for(let t=0;t<60&&!pr;t++){const a=pool[Math.random()*pool.length|0],loose=t>=40;if(!loose&&seen(a.p.n))continue;
  const o=a.grp.filter(e=>e.x!==a.x&&e.p.n!==a.p.n&&(loose||!seen(e.p.n)));if(o.length)pr=[a,o[Math.random()*o.length|0]]}
 if(!pr){const a=pool[0];pr=[a,a.grp.find(e=>e.x!==a.x)]}
 G.recent=G.recent.concat(pr.map(e=>e.p.n)).slice(-40);
 return Math.random()<.5?pr:[pr[1],pr[0]]}
function hlRound(){
 const pr=hlPair(),[a]=pr,s=a.p.s,kd=hlKind(a.p);G.pair=pr;G.p=a.p;G.locked=false;
 if(G.i>0&&lastSport&&lastSport!==s)softSport();lastSport=s;document.body.dataset.s=s;
 $('sport').textContent=s+' · '+modeName('hl');$('label').textContent=kd==='c'?L('Career','Carrera'):kd==='s'?L('One season each','Una temporada cada uno'):L('As labelled','Según se indica');
 $('qText').textContent=L('Who had the higher number?','¿Quién tuvo el número más alto?');$('qText').classList.remove('deep');
 $('hlStat').textContent=a.k;$('hlStat').classList.remove('hide');
 for(const id of ['dSub','tierKey','stats','timer','dMsg','hStreakBox','hints','typed'])$(id).classList.add('hide');
 $('info').innerHTML='';$('opts').classList.remove('hide');$('opts').classList.add('hl');
 $('opts').innerHTML=pr.map((e,i)=>`<button class="opt" data-i="${i}"><kbd>${i+1}</kbd>${esc(e.p.n)}<span class="hlm">${esc(e.p.l)} · ${esc(e.p.e)} · ${esc(e.p.t)}</span><span class="hlv" aria-hidden="true">?</span></button>`).join('');
 $('reveal').className='reveal';hud();
}
function hlPick(i){
 if(G.locked)return;lock();
 const pr=G.pair,w=pr[0].x>pr[1].x?0:1,ok=i===w,W=pr[w],Lo=pr[1-w];
 $('opts').querySelectorAll('.opt').forEach((b,k)=>{b.disabled=true;const v=b.querySelector('.hlv');v.textContent=pr[k].v;v.removeAttribute('aria-hidden');if(k===w)b.classList.add('ok');else if(k===i)b.classList.add('no')});
 if(ok){G.correct++;G.score=G.correct;G.streak++;G.best=Math.max(G.best,G.streak);pop('+1');sfx.ok()}else{G.miss=true;G.streak=0;sfx.bad()}
 G.res.push(ok?'y':'');
 $('reveal').className='reveal on'+(ok?'':' miss');
 $('rTitle').innerHTML=`<span>${ok?L('Correct','Correcto'):L('Game over','Fin del juego')}</span> · ${esc(W.p.n)} ${L('had more','tuvo más')}`;
 $('rAc').classList.add('hide');$('rList').innerHTML='';
 const ofw=L("for","de");$('rFact').textContent=`${W.k}: ${W.v} ${ofw} ${W.p.n} (${W.p.l}), ${Lo.v} ${ofw} ${Lo.p.n} (${Lo.p.l}). ${W.p.f}`;
 after();
}
const hlText=()=>`Statline ${modeName('hl')} (${leagueName()}${G.eraL?' · '+G.eraL:''}): ${G.correct} ${L('in a row','seguidas')}\n${'🟩'.repeat(Math.min(G.correct,20))}${G.correct>20?` +${G.correct-20}`:''}${G.miss?'🟥':''}`;

/* ---------- game flow ---------- */
function show(id){for(const s of['home','game','end'])$(s).classList.toggle('hide',s!==id)}

function startGame(type){
 if(!READY){toast(L('Loading players. One second...','Cargando jugadores. Un segundo...'));return}
 cancelAnimationFrame(raf);
 const week=type==='weekly'?weekNo():0,saved=week?weekRes(week):null;if(week)type='hard';
 const c=CFG[type];let deck,hp=null;
 if(type==='daily'){const n=today();if(dayRes(n)){drawHome();return}deck=dailyDeck(n)}
 else if(week){if(saved&&saved.done){drawHome();return}deck=weekDeck(week)}
 else if(type==='hl'){hp=hlPool();if(!hp.length){toast(L('Not enough matching stats for those filters yet. Try another league, era or decade.','Aún no hay suficientes estadísticas comparables con esos filtros. Prueba otra liga, época o década.'));return}deck=[]}
 else{
  /* unlimited modes: show what this visitor hasn't seen yet first; reset once they've seen it all */
  const deep=type==='deep',sk=deep?'sl-seenQ':'sl-seenP',id=x=>deep?x.q:x.n;
  const pool=deep?DC.filter(q=>inLeague(q.s)):D.filter(p=>inLeague(p.s)&&inEra(p));
  if(!pool.length){toast(L('No players match those filters yet. Try another league, era or decade.','Aún no hay jugadores con esos filtros. Prueba otra liga, época o década.'));return}
  let seen=new Set(ls.arr(sk).filter(x=>typeof x==='string'));
  let fresh=pool.filter(x=>!seen.has(id(x)));
  if(fresh.length<Math.min(c.rounds,pool.length)){pool.forEach(x=>seen.delete(id(x)));fresh=pool}
  deck=shuf(fresh).slice(0,c.rounds);
  deck.forEach(x=>seen.add(id(x)));ls.put(sk,[...seen]);
 }
 deck=deck.slice(0,c.rounds);
 track('start-'+(week?'weekly':type+(type==='daily'?'':'-'+league)));
 G={type,deck,n:hp?c.rounds:deck.length,pool:hp,recent:[],miss:false,rec:hp?int(ls.get(recKey('hl'),0),1e7):0,i:0,score:0,streak:0,best:0,top:0,correct:0,res:[],over:false,lives:LIVES,T:c.T,day:today(),eraL:type!=='deep'&&type!=='daily'&&!week?eraName():'',week};
 if(saved){G.i=saved.res.length;G.res=saved.res;G.score=saved.score;G.correct=saved.right;G.lives=LIVES-saved.miss;
  for(const v of saved.res){G.streak=v?G.streak+1:0;G.best=Math.max(G.best,G.streak)}}
 $('gMode').textContent=type==='daily'?dailyName(G.day):week?L(`Weekly #${week} · Hardcore rules`,`Semanal #${week} · Reglas Hardcore`):`${modeName(type)} · ${leagueName()}${G.eraL?' · '+G.eraL:''}`;
 show('game');scrollTo(0,0);round();
}

function round(){
 $('opts').classList.remove('hl');$('hlStat').classList.add('hide');
 if(G.type==='hl'){hlRound();return}
 const p=G.deck[G.i],t=G.type,deep=t==='deep',daily=t==='daily',typing=t!=='classic';
 G.p=p;G.hints=0;G.locked=false;G.stage=0;
 if(G.i>0&&lastSport&&lastSport!==p.s)softSport();lastSport=p.s;
 document.body.dataset.s=p.s;
 $('sport').textContent=p.s+(G.week?L(' · Weekly',' · Semanal'):t==='hard'?' · Hardcore':deep?' · Sleeper':daily?L(' · Daily',' · Diario'):'');
 $('label').textContent=deep?p.sc:p.l;
 $('qText').textContent=deep?p.q:L('Who put up these numbers?','¿Quién firmó estos números?');$('qText').classList.toggle('deep',deep);
 $('dSub').classList.toggle('hide',!deep);$('tierKey').classList.toggle('hide',!deep);$('stats').classList.toggle('hide',deep);
 $('timer').classList.toggle('hide',daily);$('dMsg').classList.toggle('hide',!daily);$('skip').classList.toggle('hide',!daily);
 $('hStreakBox').classList.toggle('hide',daily);
 $('info').innerHTML='';
 if(deep)$('tierKey').innerHTML=TIERS.map(([,pt],i)=>`<i class="c${i+1}">${esc(tierName(i+1))} ${pt}</i>`).join('');
 else if(daily)drawDaily(true);
 else{$('stats').innerHTML=p.st.map(([k,v],i)=>`<div class="tile" role="listitem" style="animation-delay:${i*60}ms"><small>${esc(k)}</small><b data-v="${esc(v)}"${longV(v)}>${esc(v)}</b></div>`).join('');countUp()}
 $('hints').classList.toggle('hide',typing);$('opts').classList.toggle('hide',typing);$('typed').classList.toggle('hide',!typing);
 if(typing){SG=[];drawSugg();const g=$('guess');g.value='';g.disabled=false;g.placeholder=deep?L('Type any player who fits','Escribe cualquier jugador que encaje'):L('Type the player\'s name','Escribe el nombre del jugador');g.focus({preventScroll:true})}
 else{
  const same=D.filter(x=>x.s===p.s&&x.n!==p.n&&inEra(x));
  const pick=shuf(same.filter(x=>x.g===p.g)).concat(shuf(same.filter(x=>x.g!==p.g)));
  const fill=pick.length>=3?pick:pick.concat(shuf(D.filter(x=>x.s===p.s&&x.n!==p.n&&!pick.includes(x))));
  G.opts=shuf([p,...fill.slice(0,3)]);
  $('opts').innerHTML=G.opts.map((o,i)=>`<button class="opt" data-i="${i}"><kbd>${i+1}</kbd>${esc(o.n)}</button>`).join('');
  $('hints').innerHTML=`<span>${L('Hints','Pistas')} (−25)</span>`+[['e',L('Era','Época')],['p',L('Position','Posición')],['t',L('Team','Equipo')]].map(([k,l])=>`<button class="hint" data-h="${k}">${esc(l)}<em>${L('reveal','ver')}</em></button>`).join('');
 }
 $('reveal').className='reveal';
 hud();if(!daily)timer();
}

/* daily: clue-by-clue */
const LOCKSVG='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/></svg>';
const longV=v=>String(v).length>5&&!/^[\d.,–%+:\/ ]+$/.test(v)?' class="long"':'';
const startN=p=>p.st.length>=5?2:1;
const maxStage=p=>Math.max(0,p.st.length-startN(p))+2;
const dPts=s=>Math.max(10,100-20*s);
function drawDaily(first,newIdx=-1){
 const p=G.p,s=G.stage,vis=Math.min(p.st.length,startN(p)+s),extra=s-Math.max(0,p.st.length-startN(p));
 $('stats').innerHTML=p.st.map(([k,v],i)=>i<vis?`<div role="listitem" class="tile${i===newIdx?' new':''}"${first?` style="animation-delay:${i*60}ms"`:''}><small>${esc(k)}</small><b${longV(v)}>${esc(v)}</b></div>`
  :`<div role="listitem" class="tile lock"><small>${esc(k)}</small><b>${LOCKSVG}${L('Locked','Bloqueado')}</b></div>`).join('')+(vis<p.st.length?`<p class="lockhint">${L('Locked stats open one at a time when you guess wrong or press Next clue.','Las estadísticas bloqueadas se abren una a una cuando fallas o pulsas Siguiente pista.')}</p>`:'');
 const info=[];if(extra>=1)info.push([L('Position','Posición'),p.p],[L('Era','Época'),p.e]);if(extra>=2)info.push([L('Team','Equipo'),p.t]);
 $('info').innerHTML=info.map(([k,v])=>`<span><em>${esc(k)}</em>${esc(v)}</span>`).join('');
 const ms=maxStage(p);
 $('skip').textContent=s>=ms?L('Give up','Rendirse'):L('Next clue','Siguiente pista');
 if(first)$('dMsg').className='dmsg',$('dMsg').textContent=L(`Worth ${dPts(0)} points now. Each wrong guess or extra clue costs 20.`,`Vale ${dPts(0)} puntos ahora. Cada fallo o pista extra resta 20.`);
 $('hMult').textContent=`${dPts(s)} pts`;
}
function nextClue(msg,bad){
 const p=G.p,ms=maxStage(p);
 if(G.stage>=ms){finishDaily(false);return}
 G.stage++;sfx.clue();
 const vis=Math.min(p.st.length,startN(p)+G.stage)-1;
 drawDaily(false,G.stage<=p.st.length-startN(p)?vis:-1);
 $('dMsg').className='dmsg'+(bad?' bad':'');$('dMsg').textContent=`${msg} ${G.stage>=ms?L('Last clue. One more miss and he is revealed.','Última pista. Un fallo más y se revela.'):L(`Now worth ${dPts(G.stage)} points.`,`Ahora vale ${dPts(G.stage)} puntos.`)}`;
 const g=$('guess');g.value='';SG=[];drawSugg();g.focus({preventScroll:true});
}
$('skip').addEventListener('click',()=>{if(!G||G.locked||G.type!=='daily')return;nextClue(L('New clue unlocked.','Nueva pista desbloqueada.'),false)});
function finishDaily(ok){
 lock();const p=G.p;
 if(ok){hitSport(p.s);const pts=dPts(G.stage);G.score+=pts;G.correct++;G.res.push(G.stage);sfx.ok();pop('+'+pts)}else{G.res.push('x');sfx.bad()}
 G.stage=99;drawDaily(false);$('dMsg').className='dmsg';$('dMsg').textContent='';
 $('reveal').className='reveal on'+(ok?'':' miss');
 $('rTitle').innerHTML=`<span>${ok?(G.res.at(-1)===0?L('First clue!','¡A la primera!'):L('Got him','¡Acertaste!')):L('Revealed','Revelado')}</span> · ${esc(p.n)}`;
 $('rAc').classList.add('hide');$('rList').innerHTML='';
 $('rFact').textContent=`${p.p}, ${p.t}, ${p.e}. ${p.f}`;
 after();
}

function countUp(){
 if(reduce)return;
 for(const b of $('stats').querySelectorAll('b[data-v]')){
  const v=b.dataset.v, m=v.match(/^(\.?)([\d,]*\.?\d+)$/);if(!m)continue;
  const raw=m[2].replace(/,/g,''), target=parseFloat(raw), dec=(raw.split('.')[1]||'').length, comma=v.includes(','), lead=v.startsWith('.');
  const t0=performance.now();
  const step=t=>{const k=Math.min(1,(t-t0)/700),e=1-(1-k)**3,n=target*e;
   let s=dec?n.toFixed(dec):Math.round(n).toString();if(comma)s=Number(s).toLocaleString('en-US');if(lead)s=s.replace(/^0/,'');
   b.textContent=k<1?s:v;if(k<1&&b.isConnected)requestAnimationFrame(step)};
  requestAnimationFrame(step);
 }
}

function timer(){
 cancelAnimationFrame(raf);const t0=performance.now(),T=G.T;G.left=T;
 const bar=$('tbar'),wrap=$('timer');
 const tick=t=>{if(G.locked)return;G.left=Math.max(0,T-(t-t0)/1000);
  bar.style.transform=`scaleX(${G.left/T})`;wrap.classList.toggle('low',G.left<5);
  if(G.left<=0)return timeout();raf=requestAnimationFrame(tick)};
 raf=requestAnimationFrame(tick);
}

const mult=()=>1+.25*Math.min(G.streak,4);
function hud(){
 const t=G.type;
 $('hRound').textContent=t==='hl'?String(G.i+1):`${Math.min(G.i+1,G.n)}/${G.n}`;$('hScore').textContent=G.score.toLocaleString();$('hStreak').textContent=G.streak;
 $('hMultL').textContent=t==='deep'?L('Best pick','Mejor elección'):t==='daily'?L('This player','Este jugador'):t==='hl'?L('Your record','Tu récord'):L('Multiplier','Multiplicador');
 if(t==='hl')$('hMult').textContent=Math.max(G.rec,G.score).toLocaleString();
 else if(t==='deep')$('hMult').textContent=G.top?tierName(G.top):'—';
 else if(t==='daily')$('hMult').textContent=G.locked?'—':`${dPts(G.stage)} pts`;
 else $('hMult').textContent=mult().toFixed(2).replace(/\.?0+$/,'')+'×';
 $('hLivesBox').classList.toggle('hide',t!=='hard');$('hLives').textContent='●'.repeat(Math.max(0,G.lives))+'○'.repeat(LIVES-Math.max(0,G.lives));
}

$('hints').addEventListener('click',e=>{
 const h=e.target.closest('[data-h]');if(!h||h.disabled||G.locked)return;
 G.hints++;h.disabled=true;h.textContent=({e:G.p.e,p:G.p.p,t:G.p.t})[h.dataset.h];sfx.clue();
});
$('opts').addEventListener('click',e=>{const o=e.target.closest('[data-i]');if(o&&!G.locked)pickOpt(+o.dataset.i)});

let SG=[],SI=0;
function drawSugg(){
 const box=$('sugg');
 if(!SG.length||!G||G.locked){box.innerHTML='';return}
 box.innerHTML=SG.map((n,i)=>`<button type="button" role="option" data-n="${esc(n)}" aria-selected="${i===SI}">${esc(n)}${i===SI?'<kbd>Enter</kbd>':''}</button>`).join('')+(SG.length>1?`<span class="tip">${L('Use the arrow keys or tap to pick a different player.','Usa las flechas o toca para elegir otro jugador.')}</span>`:'');
}
$('guess').addEventListener('input',()=>{softKey();SG=G&&!G.locked?suggest(typedVal(),G.p.s):[];SI=0;drawSugg();$('guess').classList.remove('shake')});
$('guess').addEventListener('keydown',e=>{
 if(!SG.length)return;
 if(e.key==='ArrowDown'||e.key==='ArrowRight'&&e.target.selectionStart===e.target.value.length){SI=(SI+1)%SG.length;drawSugg();e.preventDefault()}
 else if(e.key==='ArrowUp'){SI=(SI-1+SG.length)%SG.length;drawSugg();e.preventDefault()}
 else if(e.key==='Escape'){SG=[];drawSugg()}
});
$('sugg').addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(b)submitGuess(b.dataset.n,true)});
$('typed').addEventListener('submit',e=>{
 e.preventDefault();if(!G||G.locked)return;
 if(SG.length)submitGuess(SG[SI],true);
 else{const v=typedVal().trim();if(v)submitGuess(v,false)}
});
function submitGuess(v,picked){
 if(!G||G.locked)return;
 const name=picked?v:closest(v,G.p.s),typed=picked?'':v;
 if(G.type==='daily'){
  if(name===G.p.n){finishDaily(true);return}
  const g=$('guess');g.classList.remove('shake');void g.offsetWidth;g.classList.add('shake');sfx.bad();
  nextClue(name?L(`Not ${name}.`,`No es ${name}.`):L(`Couldn't match "${v}" to one player.`,`No pudimos asociar “${v}” a un jugador.`),true);return;
 }
 lock();SG=[];drawSugg();if(picked)$('guess').value=v;
 if(G.type==='deep'){const hit=name&&G.p.a.find(a=>a[0]===name);settleDeep(hit,typed,name)}
 else settle(name===G.p.n,false,typed,name);
}

function lock(){G.locked=true;cancelAnimationFrame(raf);$('guess').disabled=true;SG=[];drawSugg()}
function timeout(){if(G.locked)return;lock();
 if(G.type==='deep')settleDeep(null,'',null,true);
 else if(G.type==='hard')settle(false,true);
 else{markOpts(-1);settle(false,true)}}
function pickOpt(i){if(G.locked)return;if(G.type==='hl'){hlPick(i);return}lock();markOpts(i);settle(G.opts[i]===G.p,false)}
function markOpts(i){$('opts').querySelectorAll('.opt').forEach((b,k)=>{b.disabled=true;if(G.opts[k]===G.p)b.classList.add('ok');else if(k===i)b.classList.add('no')})}

function acLine(typed,name){
 const el=$('rAc');
 if(!typed){el.classList.add('hide');return}
 if(!name){el.textContent=L(`Couldn't match "${typed}" to one player. Try the full name.`,`No pudimos asociar “${typed}” a un jugador. Prueba con el nombre completo.`);el.classList.remove('hide');return}
 if(norm(typed).replace(/ /g,'')!==norm(name).replace(/ /g,'')){el.textContent=L(`Autocorrected "${typed}" to ${name}.`,`“${typed}” corregido a ${name}.`);el.classList.remove('hide')}
 else el.classList.add('hide');
}

function settle(ok,isTimeout,typed,name){
 if(ok){
  const hard=G.type==='hard',base=hard?200:100,bonus=hard?100:50;
  const pts=Math.round((Math.max(25,base-25*G.hints)+Math.round(G.left/G.T*bonus))*mult());
  hitSport(G.p.s);G.score+=pts;G.streak++;G.correct++;G.best=Math.max(G.best,G.streak);pop('+'+pts);sfx.ok();
 }else{G.streak=0;if(G.type==='hard')G.lives--;sfx.bad()}
 G.res.push(ok?'y':'');if(G.week){G.prevBest=weekBest();saveWeek()}
 $('reveal').className='reveal on'+(ok?'':' miss');
 $('rTitle').innerHTML=`<span>${ok?L('Correct','Correcto'):isTimeout?L("Time's up",'Se acabó el tiempo'):L('Nope','No')}</span> · ${esc(G.p.n)}`;
 acLine(typed,name);
 $('rFact').textContent=`${G.p.p}, ${G.p.t}, ${G.p.e}. ${G.p.f}`;
 $('rList').innerHTML='';
 after();
}

function settleDeep(hit,typed,name,isTimeout){
 const q=G.p;
 if(hit){const [n,t]=hit,pts=TIERS[t-1][1];hitSport(q.s);if(t===6)award('sleeper_6');G.score+=pts;G.correct++;G.streak++;G.best=Math.max(G.best,G.streak);G.top=Math.max(G.top,t);G.res.push('c'+t);pop(`${tierName(t)} +${pts}`);t>=5?sfx.win():sfx.ok()}
 else{G.streak=0;G.res.push('');sfx.bad()}
 $('reveal').className='reveal on'+(hit?'':' miss');
 $('rTitle').innerHTML=hit?`<span class="c${hit[1]}" style="color:currentColor">${esc(tierName(hit[1]))} +${TIERS[hit[1]-1][1]}</span> · ${esc(hit[0])}`
  :`<span>${isTimeout?L("Time's up",'Se acabó el tiempo'):L('Not on the list','No está en la lista')}</span>${name?' · '+esc(name):''}`;
 acLine(typed,name);
 const top=Math.max(...q.a.map(x=>x[1])),rarest=q.a.filter(a=>a[1]===top).map(a=>a[0]);
 $('rFact').textContent=L(`${q.a.length} valid answers. Rarest: ${rarest.join(', ')}.`,`${q.a.length} respuestas válidas. Las más raras: ${rarest.join(', ')}.`);
 $('rList').innerHTML=q.a.slice().sort((a,b)=>b[1]-a[1]).map(([n,t])=>`<i class="c${t}${hit&&hit[0]===n?' me':''}"><b>${esc(n)}</b></i>`).join('');
 after();
}

function after(){
 const last=G.i+1>=G.n||(G.type==='hard'&&G.lives<=0)||G.miss;
 $('next').textContent=last?L('See results','Ver resultados'):L('Next','Siguiente');
 hud();$('next').focus({preventScroll:true});
}

function pop(t){crowdBurst();if(reduce)return;const d=document.createElement('div');d.className='float';d.setAttribute('aria-hidden','true');d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),1000)}

function next(){
 if(!G||!G.locked||G.over)return;
 G.i++;
 if(G.i<G.n&&!(G.type==='hard'&&G.lives<=0)&&!G.miss)round();else end();
}
$('next').addEventListener('click',next);

function end(){
 G.over=true;cancelAnimationFrame(raf);
 track('finish-'+(G.week?'weekly':G.type)+(G.type==='daily'?'-'+(G.score>=400?'400plus':G.score>=250?'250plus':'under250'):''));
 const t=G.type,deep=t==='deep',daily=t==='daily',hl=t==='hl',out=t==='hard'&&G.lives<=0,ratio=G.correct/G.n;
 let prev=0,rec=false;
 if(daily){
  const n=G.day,r={score:G.score,res:G.res};
  if(!dayRes(n)){ls.put('sl-day-'+n,r);const s=DS(),gap=n-1-s.last;
   if(!s.last)s.streak=1;else if(gap<=0)s.streak++;else if(gap<=s.shields){s.shields-=gap;s.streak++;toast(gap>1?L(`${gap} streak shields used. Streak saved!`,`${gap} escudos de racha usados. ¡Racha salvada!`):L('Streak shield used. Streak saved!','Escudo de racha usado. ¡Racha salvada!'));award('shield')}else s.streak=1;
   if(s.streak%7===0&&s.shields<2){s.shields++;setTimeout(()=>toast(L('You earned a streak shield! A missed day won\'t end your streak.','¡Ganaste un escudo de racha! Un día sin jugar no acabará con tu racha.')),900)}
   s.last=n;s.max=Math.max(s.max,s.streak);s.played++;s.found+=G.correct;s.total+=G.n;s.sum+=G.score;ls.put('sl-dstats',s);
   award('first_daily');if(G.score>=400)award('daily_400');if(G.score>=500)award('daily_500');
   if(s.streak>=3)award('streak_3');if(s.streak>=7)award('streak_7');if(s.streak>=30)award('streak_30')}
 }else if(G.week){prev=G.prevBest;rec=G.score>prev;if(G.correct===G.n)award('hard_10')}
 else{const k=recKey(t);prev=int(ls.get(k,0),1e7);rec=G.score>prev;if(rec)ls.set(k,G.score);
  if(t==='classic'&&G.n>=10&&G.correct===G.n)award('classic_10');if(t==='hard'&&G.n>=10&&G.correct===G.n)award('hard_10');if(deep&&G.score>=400)award('sleeper_400');if(hl&&G.correct>=10)award('hl_10')}
 if(rec&&prev||daily&&G.score>=400)sfx.win();
 document.body.dataset.s=deep?'DEEP':'NBA';
 const FILM=L('Back to the film room','De vuelta a la sala de vídeo'),START=L('Starter material','Madera de titular');
 $('eTitle').textContent=daily?(G.score>=400?L('Front-office genius','Genio de los despachos'):G.score>=250?L('Certified ball knower','Experto certificado'):G.score>0?L('Rough day at the office','Mal día en la oficina'):FILM)
  :rec&&prev?L('New record!','¡Nuevo récord!'):hl?(G.correct>=15?L('Stat sheet savant','Sabio de la estadística'):G.correct>=7?L('Box score reader','Lector de boxscores'):G.correct>=3?START:FILM):out?L('Struck out','Eliminado'):deep?(G.score>=450?L('Scout of the year','Ojeador del año'):G.score>=250?L('Front office material','Madera de director deportivo'):L('Stick to the box scores','Mejor quédate con las estadísticas')):ratio>=.8?L('Hall of Famer','Leyenda del Salón de la Fama'):ratio>=.5?START:FILM;
 $('eScore').textContent=G.score.toLocaleString();$('eCorrect').textContent=hl?String(G.correct):`${G.correct}/${G.n}`;
 $('eStreakL').textContent=daily?L('Day streak','Racha de días'):deep?L('Best pick','Mejor elección'):hl?L('Rounds played','Rondas jugadas'):L('Best streak','Mejor racha');
 $('eStreak').textContent=daily?liveStreak():hl?G.res.length:deep?(G.top?tierName(G.top):'—'):G.best;
 $('eBestL').textContent=daily?L('Out of','De'):G.week?L('Your best week','Tu mejor semana'):L('Your record','Tu récord');
 $('eBest').textContent=daily?'500':Math.max(prev,G.score).toLocaleString();
 $('eDots').innerHTML=daily?G.res.map(dot).join(''):hl?G.res.slice(-30).map(r=>`<i class="${r}"></i>`).join(''):G.res.map(r=>`<i class="${r}"></i>`).join('')+'<i class="e"></i>'.repeat(G.n-G.res.length);
 $('eDots').setAttribute('aria-label',daily?dotsLabel(G.res):L(`${G.correct} of ${hl?G.res.length:G.n} correct`,`${G.correct} de ${hl?G.res.length:G.n} aciertos`));
 $('again').textContent=daily?L('Play Sleeper','Jugar Sleeper'):G.week?L('Play Hardcore','Jugar Hardcore'):L('Play again','Jugar otra vez');$('saveImg').classList.toggle('hide',!daily);
 $('eNext').innerHTML=daily?`${L('Next daily puzzle in','Próximo diario en')} <span class="cdbox cd">--:--:--</span>`:(G.week?L('New weekly set on Monday. ','Nueva serie semanal el lunes. '):'')+(dayRes(today())?'':`${L("Today's daily puzzle is waiting.",'El diario de hoy te espera.')} <button class="ghost" id="toDaily" style="margin-left:8px">${L('Play daily','Jugar el diario')}</button>`);
 show('end');scrollTo(0,0);tickCd();
}
$('again').addEventListener('click',()=>startGame(G&&G.type==='daily'?'deep':G.type));
$('end').addEventListener('click',e=>{if(e.target.id==='toDaily')startGame('daily')});
$('share').addEventListener('click',()=>{
 if(G.type==='daily'){share(dailyText(G.day,{score:G.score,res:G.res}));return}
 if(G.week){share(weekText(G.week,cleanWeek(G)));return}
 if(G.type==='hl'){share(hlText());return}
 const em={'':'🟥',y:'🟩',c1:'⬜',c2:'🟫',c3:'🟦',c4:'🟩',c5:'🟨',c6:'🟪'};
 share(`Statline ${modeName(G.type)} (${leagueName()}${G.eraL?' · '+G.eraL:''}): ${G.score} pts · ${G.correct}/${G.n}\n${G.res.map(r=>em[r]).join('')}`);
});

document.addEventListener('keydown',e=>{
 if(!G||G.over||$('game').classList.contains('hide')||e.target.tagName==='INPUT'||!document.querySelector('.modal:not(.hide)')===false)return;
 if(!G.locked&&(G.type==='classic'&&e.key>='1'&&e.key<='4'||G.type==='hl'&&(e.key==='1'||e.key==='2'))){pickOpt(+e.key-1);e.preventDefault()}
 else if(G.locked&&(e.key==='Enter'||e.key===' ')){next();e.preventDefault()}
});

/* camera flashes in the crowd; a burst after every correct answer */
{/* fan silhouettes: three uneven rows of heads and shoulders, darkest in front */
 const r=rng(42),rows=[[38,'#0b0f15',.62],[62,'#080b10',.78],[92,'#05070a',1]];let svg='';
 rows.forEach(([y,c,sc],ri)=>{for(let x=-10+ri*9;x<1610;x+=(24+r()*14)*sc){const h=(8+r()*3.5)*sc,yy=y+(r()*6-3);
  svg+=`<g fill="${c}"><circle cx="${x.toFixed(1)}" cy="${(yy-h*1.6).toFixed(1)}" r="${h.toFixed(1)}"/><path d="M${(x-h*1.9).toFixed(1)} ${(yy+h*2).toFixed(1)} Q${(x-h*1.8).toFixed(1)} ${(yy-h*.3).toFixed(1)} ${x.toFixed(1)} ${(yy-h*.4).toFixed(1)} Q${(x+h*1.8).toFixed(1)} ${(yy-h*.3).toFixed(1)} ${(x+h*1.9).toFixed(1)} ${(yy+h*2).toFixed(1)}Z"/></g>`;
  if(r()<.07)svg+=`<rect x="${(x-1.5).toFixed(1)}" y="${(yy-h*5.2).toFixed(1)}" width="3" height="${(h*3.4).toFixed(1)}" fill="${c}" transform="rotate(${(r()*30-15).toFixed(0)} ${x.toFixed(1)} ${(yy-h*1.6).toFixed(1)})"/>`}});
 $('crowd').innerHTML=`<svg viewBox="0 0 1600 110" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect y="96" width="1600" height="14" fill="#05070a"/>${svg}</svg>`;}
{$('crowd').insertAdjacentHTML('beforeend',Array.from({length:18},(_,i)=>`<span class="flash" style="left:${(i*53+7)%97}%;bottom:${12+((i*17)%58)}%;--fd:${4+((i*7)%9)}s;--fdl:-${(i*11)%13}s;--bdl:${((i*37)%40)/100}s"></span>`).join(''));}
let burstT=0;function crowdBurst(){if(reduce)return;const b=$('bgfx');b.classList.remove('burst');void b.offsetWidth;b.classList.add('burst');clearTimeout(burstT);burstT=setTimeout(()=>b.classList.remove('burst'),1500)}
/* floating stat numbers for the background */
{const nums=['30.1','762','2,857','.406','649','99','73','50.4','23','1,964','2,105','8','4,256','.366','894','52'],box=$('floaties');
 box.innerHTML=nums.map((n,i)=>`<span class="floaty" style="left:${(i*37+11)%92}%;--fs:${44+((i*29)%70)}px;--dur:${22+((i*13)%18)}s;--delay:-${(i*7)%30}s;--op:${(.035+((i*3)%4)*.009).toFixed(3)}">${n}</span>`).join('');}
/* language switch: static words carry their Spanish in data-es (text) and data-es-label (aria-label); the English is kept from
   the page itself. Only fixed text from this file is ever written, always as plain text. */
function applyLang(){const es=lang==='es';document.documentElement.lang=lang;
 document.querySelectorAll('[data-es]').forEach(el=>{if(el.dataset.en==null)el.dataset.en=el.textContent;el.textContent=es?el.dataset.es:el.dataset.en});
 document.querySelectorAll('[data-es-label]').forEach(el=>{if(el.dataset.enLabel==null)el.dataset.enLabel=el.getAttribute('aria-label')||'';el.setAttribute('aria-label',es?el.dataset.esLabel:el.dataset.enLabel)});
 const b=$('bLang');b.textContent=es?'English':'Español';b.lang=es?'en':'es';b.setAttribute('aria-label',es?'English: switch the language to English':'Español: cambiar el idioma a español');
 drawSound();if(G&&!$('game').classList.contains('hide'))hud()}
$('bLang').addEventListener('click',()=>{lang=lang==='es'?'en':'es';ls.set('sl-lang',lang);applyLang();if(!$('home').classList.contains('hide'))drawHome();track('lang-'+lang)});
applyLang();tickCd();
/* start once the player data has arrived (data.js may load before or after this script) */
function boot(){if(READY||!window.STATLINE_DATA)return;loadData(window.STATLINE_DATA);initNames();READY=true;document.documentElement.classList.add('ready');drawHome()}
window.STATLINE_BOOT=boot;boot();
}
