// Checks the game before publishing: script parses, no duplicate players,
// every row has the right shape, and every Sleeper answer list is well formed.
// Run: node tools/validate.js   (exit code 1 = do not publish)
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const m=html.match(/<script>([\s\S]*?)<\/script>/);
if(!m){console.error('FAIL: no inline script');process.exit(1)}
const js=m[1];
try{new Function(js)}catch(e){console.error('FAIL: script syntax:',e.message);process.exit(1)}
const errs=[];
const dStart=js.indexOf('const D=['),dEnd=js.indexOf('].map(([s,n,g,p,e,t,l,st,f])',dStart);
const rows=eval(js.slice(dStart+'const D='.length,dEnd+1));
const seen=new Set(),G={NBA:['G','F','C'],MLB:['H','P'],NFL:['QB','RB','WR','DEF'],NHL:['F','D','G'],Soccer:['FW','MF','DF','GK']};
rows.forEach((r,i)=>{
 if(r.length!==9)errs.push(`player row ${i}: expected 9 fields, got ${r.length}`);
 const [s,n,g,p,e,t,l,st,f]=r;
 if(!G[s])errs.push(`${n}: bad sport ${s}`);else if(!G[s].includes(g))errs.push(`${n}: bad group ${g} for ${s}`);
 const key=n+'|'+l;if(seen.has(key))errs.push(`duplicate: ${key}`);seen.add(key);
 if([...rows].filter(x=>x[1]===n).length>1)errs.push(`player listed twice: ${n}`);
 const stats=String(st).split('|');
 if(stats.length<2||stats.length>6)errs.push(`${n}: needs 2-6 stats, has ${stats.length}`);
 stats.forEach(x=>{if(!/^[^:|]+:[^|]+$/.test(x))errs.push(`${n}: bad stat "${x}"`)});
 if(!/^\d{4}–(\d{4})?$|^\d{4}–\d{4}, \d{4}$/.test(e))errs.push(`${n}: bad era "${e}" (use 2009– or 1984–2003)`);
 if(!f||f.length>140)errs.push(`${n}: fact missing or too long`);
});
const cStart=js.indexOf('const DC=['),cEnd=js.indexOf('].map(([s,q,sc,a])',cStart);
const prompts=eval(js.slice(cStart+'const DC='.length,cEnd+1));
const qs=new Set();
prompts.forEach(([s,q,sc,a])=>{
 if(!G[s])errs.push(`prompt "${q}": bad sport`);
 if(qs.has(q))errs.push(`duplicate prompt: ${q}`);qs.add(q);
 const ans=a.split('|');if(ans.length<2)errs.push(`prompt "${q}": needs 2+ answers`);
 const names=new Set();
 ans.forEach(x=>{const i=x.lastIndexOf(':'),n=x.slice(0,i),t=+x.slice(i+1);
  if(!(t>=1&&t<=6))errs.push(`prompt "${q}": bad tier for ${n}`);
  if(names.has(n))errs.push(`prompt "${q}": ${n} twice`);names.add(n)});
});
const daily={NBA:0,MLB:0,NFL:0,NHL:0,Soccer:0};rows.forEach(r=>{if(String(r[7]).split('|').length>=4)daily[r[0]]++});
const day=Math.floor((Date.now()-Date.UTC(2026,10,28))/864e5)+1,runway={};
for(const s in daily){runway[s]=daily[s]-day;if(daily[s]<day)errs.push(`${s}: daily puzzle has used up its list (${daily[s]} players, day ${day}); add more ${s} players`)}
const top=Math.max(...Object.values(daily)),behind=Object.entries(daily).filter(([s,c])=>top-c>10).map(([s,c])=>`${s} (${top-c} behind)`);
if(errs.length){console.error('FAIL\n'+errs.join('\n'));process.exit(1)}
if(behind.length)console.log('NOTE: sports more than 10 behind the leader, add these first: '+behind.join(', '));
const pq={NBA:0,MLB:0,NFL:0,NHL:0,Soccer:0};prompts.forEach(([s])=>pq[s]++);
const cur={NBA:0,MLB:0,NFL:0,NHL:0,Soccer:0};rows.forEach(r=>{if(/–$/.test(r[4]))cur[r[0]]++});
console.log('NEEDS REPORT');
for(const s of Object.keys(daily))console.log(`  ${s.padEnd(7)} daily-eligible ${String(daily[s]).padStart(4)} | days of runway ${String(runway[s]).padStart(4)} | current-era players ${String(cur[s]).padStart(3)} | Sleeper prompts ${String(pq[s]).padStart(3)}`);
console.log(`OK: ${rows.length} players (daily-eligible ${JSON.stringify(daily)}), ${prompts.length} Sleeper prompts. Days of daily puzzles left before repeats: ${JSON.stringify(runway)}`);
