// Checks the data before publishing (exit code 1 = do not publish):
//  - data/players.json and data/prompts.json parse and every row has the right shape
//  - no duplicate players or prompts; Sleeper answer lists are well formed
//  - players are append-only (existing rows never removed or reordered, so past daily puzzles never change)
//  - no fact gives away the player's own name; every sport keeps daily-puzzle runway
//  - the game page still parses and still has the data placeholder
// Also prints a NEEDS REPORT used by the nightly content run.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const root = path.join(__dirname, '..');
const errs = [];
const load = f => { try { return JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')); } catch (e) { console.error(`FAIL: ${f} is not valid JSON: ${e.message}`); process.exit(1); } };
const rows = load('data/players.json');
const prompts = load('data/prompts.json');

// The game page: script parses, placeholder present.
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (!scripts.length) errs.push('index.html: no inline script');
scripts.forEach((js, i) => { try { new Function(js); } catch (e) { errs.push(`index.html script ${i + 1}: ${e.message}`); } });
if (!/<!--STATLINE_DATA--><script src="data\.js\?v=[a-z0-9]+" async><\/script>/.test(html)) errs.push('index.html: missing the <!--STATLINE_DATA--><script src="data.js?v=..."> tag');
if (!fs.existsSync(path.join(root, 'public', 'data.js'))) errs.push('public/ not built: run node tools/build.js');

const G = { NBA: ['G', 'F', 'C'], MLB: ['H', 'P'], NFL: ['QB', 'RB', 'WR', 'DEF'], NHL: ['F', 'D', 'G'], Soccer: ['FW', 'MF', 'DF', 'GK'] };
const names = new Map();
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
rows.forEach((r, i) => {
  if (!Array.isArray(r) || r.length !== 9) { errs.push(`players row ${i + 1}: expected 9 fields, got ${Array.isArray(r) ? r.length : typeof r}`); return; }
  if (r.some(x => typeof x !== 'string' || !x.trim())) errs.push(`players row ${i + 1}: every field must be non-empty text`);
  const [s, n, g, p, e, t, l, st, f] = r;
  if (!G[s]) errs.push(`${n}: bad sport ${s}`); else if (!G[s].includes(g)) errs.push(`${n}: bad group ${g} for ${s}`);
  if (names.has(n)) errs.push(`player listed twice: ${n} (rows ${names.get(n)} and ${i + 1})`); names.set(n, i + 1);
  const stats = String(st).split('|');
  if (stats.length < 2 || stats.length > 6) errs.push(`${n}: needs 2-6 stats, has ${stats.length}`);
  stats.forEach(x => { if (!/^[^:|]+:[^|]+$/.test(x)) errs.push(`${n}: bad stat "${x}"`); });
  if (!/^\d{4}–(\d{4})?$|^\d{4}–\d{4}, \d{4}$/.test(e)) errs.push(`${n}: bad era "${e}" (use 2009– or 1984–2003)`);
  if (!f || f.length > 140) errs.push(`${n}: fact missing or too long`);
  const last = norm(n.replace(/\b(Jr|Sr|II|III)\.?$/, '').trim()).split(' ').pop();
  if (last.length > 3 && (norm(f).includes(last) || norm(st).includes(last))) errs.push(`${n}: the fact or stats mention the player's own name`);
});

// Same player under two spellings (e.g. "Alex" vs "Alejandro"): same sport, surname, first initial and debut year.
// KNOWN_DUPES lists pairs already published (rows are append-only); they are reported, never added to.
const KNOWN_DUPES = new Set(['Soccer|grimaldo|a|2011']);
// DISTINCT_PAIRS: keys shared by two different, verified players (e.g. twins Amen and Ausar Thompson, both 2023 debuts).
const DISTINCT_PAIRS = new Set(['NBA|thompson|a|2023']);
const alike = new Map();
rows.forEach((r, i) => {
  if (!Array.isArray(r) || r.length !== 9) return;
  const parts = norm(String(r[1]).replace(/\b(Jr|Sr|II|III)\.?$/, '').trim()).split(' ');
  const k = `${r[0]}|${parts[parts.length - 1]}|${parts[0][0]}|${String(r[4]).slice(0, 4)}`;
  if (alike.has(k) && !KNOWN_DUPES.has(k) && !DISTINCT_PAIRS.has(k)) errs.push(`possible duplicate player: ${r[1]} (row ${i + 1}) looks like ${alike.get(k)}; check before adding`);
  if (!alike.has(k)) alike.set(k, `${r[1]} (row ${i + 1})`);
});
// Same player once by a single name and once in full (e.g. "Alisson" vs "Alisson Becker"):
// same sport and debut year, and the one-word name is one of the other name's words.
// KNOWN_MONONYM_DUPES lists pairs already published; they are reported, never added to.
const KNOWN_MONONYM_DUPES = new Set(['Soccer|alisson|2013']);
const byWord = new Map();
rows.forEach((r, i) => {
  if (!Array.isArray(r) || r.length !== 9) return;
  const parts = norm(String(r[1])).split(/[\s-]+/).filter(Boolean);
  if (parts.length < 2) return;
  parts.forEach(w => { const k = `${r[0]}|${w}|${String(r[4]).slice(0, 4)}`; if (!byWord.has(k)) byWord.set(k, `${r[1]} (row ${i + 1})`); });
});
rows.forEach((r, i) => {
  if (!Array.isArray(r) || r.length !== 9) return;
  const parts = norm(String(r[1])).split(/[\s-]+/).filter(Boolean);
  if (parts.length !== 1) return;
  const k = `${r[0]}|${parts[0]}|${String(r[4]).slice(0, 4)}`;
  if (byWord.has(k) && !KNOWN_MONONYM_DUPES.has(k)) errs.push(`possible duplicate player: ${r[1]} (row ${i + 1}) looks like ${byWord.get(k)}; check before adding`);
});

const qs = new Set();
prompts.forEach((r, i) => {
  if (!Array.isArray(r) || r.length !== 4) { errs.push(`prompts row ${i + 1}: expected 4 fields`); return; }
  const [s, q, sc, a] = r;
  if (!G[s]) errs.push(`prompt "${q}": bad sport`);
  if (!sc) errs.push(`prompt "${q}": missing scope (what the list is complete through)`);
  if (qs.has(q)) errs.push(`duplicate prompt: ${q}`); qs.add(q);
  const ans = String(a).split('|'); if (ans.length < 2) errs.push(`prompt "${q}": needs 2+ answers`);
  const seen = new Set();
  ans.forEach(x => {
    const j = x.lastIndexOf(':'), n = x.slice(0, j), t = +x.slice(j + 1);
    if (!n) errs.push(`prompt "${q}": empty answer name`);
    if (!(t >= 1 && t <= 6)) errs.push(`prompt "${q}": bad tier for ${n}`);
    if (seen.has(n)) errs.push(`prompt "${q}": ${n} twice`); seen.add(n);
  });
});

// Append-only: compare with the last committed version.
try {
  const prev = JSON.parse(execSync('git show HEAD:data/players.json', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString());
  prev.forEach((r, i) => { if (!rows[i] || rows[i][1] !== r[1] || rows[i][0] !== r[0]) errs.push(`row ${i + 1} (${r[1]}) was removed, moved or renamed. Players are append-only: add new rows at the end and fix stats in place.`); });
  prev.forEach((r, i) => { if (rows[i] && rows[i][1] === r[1] && String(r[7]).split('|').length >= 4 && String(rows[i][7]).split('|').length < 4) errs.push(`${r[1]}: was cut below 4 stats (would change past daily puzzles)`); });
} catch (e) { /* no committed version yet */ }

const sports = Object.keys(G);
const daily = Object.fromEntries(sports.map(s => [s, 0])); rows.forEach(r => { if (String(r[7]).split('|').length >= 4) daily[r[0]]++; });
const day = Math.floor((Date.now() - Date.UTC(2026, 10, 28)) / 864e5) + 1, runway = {};
for (const s of sports) { runway[s] = daily[s] - day; if (daily[s] < day) errs.push(`${s}: daily puzzle has used up its list (${daily[s]} players, day ${day}); add more ${s} players`); }
if (errs.length) { console.error('FAIL\n' + [...new Set(errs)].join('\n')); process.exit(1); }

const top = Math.max(...Object.values(daily)), behind = Object.entries(daily).filter(([, c]) => top - c > 10).map(([s, c]) => `${s} (${top - c} behind)`);
if (behind.length) console.log('NOTE: sports more than 10 behind the leader, add these first: ' + behind.join(', '));
const low = sports.filter(s => runway[s] < 14); if (low.length) console.log('NOTE: under two weeks of daily puzzles left for: ' + low.join(', '));
const pq = Object.fromEntries(sports.map(s => [s, 0])); prompts.forEach(([s]) => pq[s]++);
const cur = Object.fromEntries(sports.map(s => [s, 0])); rows.forEach(r => { if (/–$/.test(r[4])) cur[r[0]]++; });
console.log('NEEDS REPORT');
for (const s of sports) console.log(`  ${s.padEnd(7)} daily-eligible ${String(daily[s]).padStart(4)} | days of runway ${String(runway[s]).padStart(4)} | current-era players ${String(cur[s]).padStart(3)} | Sleeper prompts ${String(pq[s]).padStart(3)}`);
console.log(`OK: ${rows.length} players (daily-eligible ${JSON.stringify(daily)}), ${prompts.length} Sleeper prompts. Days of daily puzzles left before repeats: ${JSON.stringify(runway)}`);
