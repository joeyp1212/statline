// Plays the real game in a simulated browser (jsdom) and fails if anything breaks.
// Setup once: npm install   (installs jsdom; Netlify skips it)
// Run:        node tools/smoke.js        (exit code 1 = do not publish)
const fs = require('fs');
const path = require('path');
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require('jsdom')); }
catch (e) { console.error('FAIL: jsdom is not installed. Run "npm install" first.'); process.exit(1); }

// Tests the site exactly as Netlify publishes it: public/index.html + public/app.js + public/data.js
// (run tools/build.js first).
// DATA_LATE=1 loads the data after the game script (slow-network start-up path).
// POISON=1 fills every name, stat, label, fact and Sleeper answer with HTML markup and checks that none
// of it is ever turned into page elements (catches any unescaped output anywhere in the game).
const pub = path.join(__dirname, '..', 'public');
if (!fs.existsSync(path.join(pub, 'app.js'))) { console.error('FAIL: public/ not built. Run "node tools/build.js" first.'); process.exit(1); }
const appJs = fs.readFileSync(path.join(pub, 'app.js'), 'utf8');
let dataJs = fs.readFileSync(path.join(pub, 'data.js'), 'utf8');
if (process.env.POISON) {
  const { makeDataJs } = require('./build.js');
  const P = '<i class="pwned"></i><img src=x class="pwned">';
  const players = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'players.json'), 'utf8')).map(r => {
    const o = r.slice(); o[1] = P + ' ' + o[1]; o[3] += P; o[5] += P; o[6] += P; o[8] += P;
    o[7] = o[7].split('|').map(x => { const i = x.indexOf(':'); return x.slice(0, i) + P + ':' + x.slice(i + 1) + P; }).join('|');
    return o;
  });
  const prompts = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'prompts.json'), 'utf8')).map(r => {
    const o = r.slice(); o[1] += P; o[2] += P;
    o[3] = o[3].split('|').map(x => { const i = x.lastIndexOf(':'); return P + ' ' + x; }).join('|');
    return o;
  });
  dataJs = makeDataJs(players, prompts);
}
let html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
const appTag = /<script src="\/app\.js\?v=[^"]+" defer><\/script>/, dataTag = /<script src="\/data\.js\?v=[^"]+" async><\/script>/;
if (!appTag.test(html) || !dataTag.test(html)) { console.error('FAIL: built page does not load /app.js and /data.js'); process.exit(1); }
if ((html.match(/<script>/g) || []).length) { console.error('FAIL: built page still contains an inline script'); process.exit(1); }
html = html.replace(appTag, () => `<script>${appJs}</script>`);
html = process.env.DATA_LATE ? html.replace(dataTag, '').replace('</body>', () => `<script>${dataJs}</script></body>`) : html.replace(dataTag, () => `<script>${dataJs}</script>`);
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => { if (!/Not implemented|Could not load/.test(String(e.message))) errors.push('jsdom: ' + e.message); });
vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));

// seed: localStorage values to plant before the page runs (used to test tampered saved data).
// fixedRandom: Math.random always 0, so Classic always puts the right answer on the last button.
// page: another version of the page (used to test that new players don't change a weekly set).
const makeDom = (seed, fixedRandom, page) => new JSDOM(page || html, {
  url: 'https://statline.test/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) {
    w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    w.scrollTo = () => {};
    w.HTMLElement.prototype.scrollIntoView = () => {};
    w.addEventListener('error', e => errors.push('page error: ' + (e.error && e.error.stack || e.message)));
    for (const [k, v] of Object.entries(seed || {})) w.localStorage.setItem(k, v);
    if (fixedRandom) w.Math.random = () => 0;
  }
});
let dom = makeDom();
let w = dom.window, d = w.document;
const $ = id => d.getElementById(id);
const int0 = v => Math.floor(Number(v)) || 0;
const visible = id => !$(id).classList.contains('hide');
const click = el => { if (!el) throw new Error('missing element to click'); el.click(); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const must = (cond, msg) => { if (!cond) throw new Error(msg); };
const type = async v => { const g = $('guess'); g.value = v; g.dispatchEvent(new w.Event('input', { bubbles: true })); await wait(20); };
const submit = () => $('typed').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
const mkCode = obj => { const json = JSON.stringify(obj); let h = 0; for (const ch of json) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0; return 'STATLINE1-' + w.btoa(unescape(encodeURIComponent(json))) + '.' + (h >>> 0).toString(36); };
const restore = async code => { click($('bStats')); click($('bkOpen')); $('bkText').value = code; click($('bkApply')); await wait(30); };
const home = async () => { click($('bHome')); await wait(30); must(visible('home'), 'Home button did not return home'); };

(async () => {
  try {
    await wait(100);
    must(visible('home'), 'home screen not visible on load');
    must(d.documentElement.classList.contains('ready'), 'player data did not load');
    if (!process.env.POISON) must(!dataJs.includes('"Michael Jordan"'), 'answers are readable in the page source');
    must(d.querySelectorAll('#cards [data-mode]').length === 4, 'mode cards missing');
    const leagues = [...d.querySelectorAll('#gLeague [data-v]')].map(b => b.dataset.v);
    must(leagues.length >= 4, 'league buttons missing');

    // Daily: skip through every clue of every player until the end screen.
    click($('playDaily')); await wait(50);
    must(visible('game'), 'daily did not start');
    for (let r = 0; r < 5; r++) {
      for (let k = 0; k < 15 && !$('reveal').classList.contains('on'); k++) { click($('skip')); await wait(10); }
      must($('reveal').classList.contains('on'), `daily round ${r + 1} never revealed`);
      click($('next')); await wait(30);
    }
    must(visible('end'), 'daily did not reach the end screen');
    must(/\d/.test($('eScore').textContent), 'daily score missing');
    click($('endHome')); await wait(30);
    must(!$('dDone').classList.contains('hide'), 'home does not show today\'s finished daily');

    // Every league x every unlimited mode: play one round.
    for (const lg of leagues) {
      click(d.querySelector(`#gLeague [data-v="${lg}"]`)); await wait(20);
      for (const mode of ['classic', 'hard', 'deep']) {
        click(d.querySelector(`[data-mode="${mode}"]`)); await wait(50);
        must(visible('game'), `${lg}/${mode} did not start`);
        if (mode === 'classic') click(d.querySelector('.opt'));
        else { await type('zzzz'); submit(); }
        await wait(30);
        must($('reveal').classList.contains('on'), `${lg}/${mode} round did not resolve`);
        if (mode !== 'deep') must($('rTitle').textContent.length > 3, `${lg}/${mode} reveal empty`);
        await home();
      }
    }

    // Several leagues at once: Mixed -> NBA -> add NHL plays only NBA and NHL players, and is saved.
    {
      const chip = v => d.querySelector(`#gLeague [data-v="${v}"]`);
      const pressed = () => [...d.querySelectorAll('#gLeague [aria-pressed="true"]')].map(b => b.dataset.v).join(',');
      click(chip('Mixed')); await wait(10); must(pressed() === 'Mixed', 'Mixed chip not selected');
      click(chip('NBA')); await wait(10); must(pressed() === 'NBA', 'tapping a sport from Mixed should pick just that sport');
      chip('NHL').focus(); click(chip('NHL')); await wait(10);
      must(pressed() === 'NBA,NHL', `multi-league pick failed (pressed: ${pressed()})`);
      must(d.activeElement && d.activeElement.dataset && d.activeElement.dataset.v === 'NHL', 'focus lost after tapping a league chip');
      must(w.localStorage.getItem('sl-league') === 'NBA+NHL', 'multi-league pick not saved');
      for (const mode of ['classic', 'hard', 'deep']) {
        click(d.querySelector(`[data-mode="${mode}"]`)); await wait(40);
        must(visible('game'), `NBA+NHL/${mode} did not start`);
        must(/NBA \+ NHL/.test($('gMode').textContent), `NBA+NHL/${mode} header does not name both leagues`);
        for (let r = 0; r < (mode === 'deep' ? 7 : 10); r++) {
          const sp = $('sport').textContent.split(' ')[0];
          must(sp === 'NBA' || sp === 'NHL', `NBA+NHL/${mode} served a ${sp} question`);
          if (mode === 'classic') click(d.querySelector('.opt')); else { await type('zzzz'); submit(); }
          await wait(10);
          if (visible('end') || $('next').textContent === 'See results') break;
          click($('next')); await wait(10);
        }
        await home();
      }
      click(chip('NBA')); await wait(10); must(pressed() === 'NHL', 'removing a league failed');
      click(chip('NHL')); await wait(10); must(pressed() === 'Mixed', 'removing the last league should go back to Mixed');
      for (const v of ['NBA', 'NFL', 'MLB', 'NHL', 'Soccer']) click(chip(v));
      await wait(10); must(pressed() === 'Mixed', 'picking all five leagues should show Mixed');
    }

    // Decade filter: picking the 90s serves only players whose careers reach the 1990s, is saved, and taps off again.
    {
      const dec = v => d.querySelector(`#gDec [data-v="${v}"]`);
      must(d.querySelectorAll('#gDec [data-v]').length === 5, 'decade chips missing');
      dec('1990s').focus(); click(dec('1990s')); await wait(10);
      must(dec('1990s').getAttribute('aria-pressed') === 'true', '90s chip not selected');
      must(!d.querySelector('#gEra [aria-pressed="true"]'), 'Legends/Current/Both should be unselected while a decade is picked');
      must(w.localStorage.getItem('sl-era') === '1990s', 'decade pick not saved');
      must(d.activeElement && d.activeElement.dataset && d.activeElement.dataset.v === '1990s', 'focus lost after tapping a decade chip');
      for (const mode of ['classic', 'hard']) {
        click(d.querySelector(`[data-mode="${mode}"]`)); await wait(40);
        must(visible('game') && /90s/.test($('gMode').textContent), `90s/${mode} did not start or header does not name the decade`);
        for (let r = 0; r < 10; r++) {
          if (mode === 'classic') click(d.querySelector('.opt')); else { await type('zzzz'); submit(); }
          await wait(10);
          const m = $('rFact').textContent.match(/\b(1[89]\d\d|20\d\d)–(\d{4})?/);
          must(m && +m[1] <= 1999 && (!m[2] || +m[2] >= 1990), `90s/${mode} served a player outside the 1990s: ${m && m[0]}`);
          if ($('next').textContent === 'See results') break;
          click($('next')); await wait(10);
        }
        await home();
      }
      click(dec('1990s')); await wait(10);
      must(w.localStorage.getItem('sl-era') === 'both' && d.querySelector('#gEra [data-v="both"]').getAttribute('aria-pressed') === 'true', 'tapping the picked decade again should go back to Both');
    }

    // Higher or Lower: two players from one sport and one shared stat, values hidden until a pick, the right pick always
    // wins, one miss ends the run, and the best run is saved as the record (and kept by backup codes).
    {
      const rows = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'players.json'), 'utf8'));
      const num = v => parseFloat(String(v).replace(/[,%]/g, ''));
      const opts = () => [...d.querySelectorAll('#opts .opt')];
      const nameOf = b => b.childNodes[1].textContent;
      const kind = l => l === 'Career' ? 'c' : /season/i.test(l) ? 's' : 'o';
      // Poisoned run: every name, label, team, era and fact carries attack markup, but the numbers stay numbers so the
      // mode can still be played (fully poisoned values simply leave no comparable stats, which is also checked).
      const main = [dom, w, d];
      if (process.env.POISON) {
        click(d.querySelector('[data-mode="hl"]')); await wait(20);
        must(visible('home') && !d.querySelector('.pwned'), 'Higher or Lower started with no comparable numbers');
        const P = '<i class="pwned"></i><img src=x class="pwned">';
        const clean = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'players.json'), 'utf8')).map(r => {
          const o = r.slice(); o[1] = P + ' ' + o[1]; o[3] += P; o[4] += P; o[5] += P; o[6] += P; o[8] += P;
          o[7] = o[7].split('|').map(x => { const i = x.indexOf(':'); return x.slice(0, i) + P + ':' + x.slice(i + 1); }).join('|');
          return o;
        });
        const page = html.replace(dataJs, () => require('./build.js').makeDataJs(clean, JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'prompts.json'), 'utf8'))));
        must(page !== html, 'test setup: Higher or Lower poisoned data not swapped in');
        dom = makeDom(null, false, page); w = dom.window; d = w.document; await wait(80);
      }
      // league chips work for this mode too; every league gets one round
      for (const lg of ['NBA', 'NFL', 'MLB', 'NHL', 'Soccer', 'Mixed']) {
        click(d.querySelector('#gLeague [data-v="Mixed"]')); if (lg !== 'Mixed') click(d.querySelector(`#gLeague [data-v="${lg}"]`));
        await wait(10);
        click(d.querySelector('[data-mode="hl"]')); await wait(40);
        must(visible('game') && /Higher or Lower/.test($('gMode').textContent), `${lg}/Higher or Lower did not start`);
        if (lg !== 'Mixed') must($('sport').textContent.startsWith(lg + ' '), `${lg}/Higher or Lower served a ${$('sport').textContent} pair`);
        must(opts().length === 2 && !visible('typed') && !visible('hints') && !visible('stats') && visible('hlStat'), `${lg}/Higher or Lower board is wrong`);
        must(opts().every(b => b.querySelector('.hlv').textContent === '?'), 'Higher or Lower shows the numbers before a pick');
        click(opts()[0]); await wait(20);
        must($('reveal').classList.contains('on') && opts().every(b => b.querySelector('.hlv').textContent !== '?'), `${lg}/Higher or Lower pick did not reveal`);
        await home();
      }
      must(d.querySelector('#gLeague [data-v="Mixed"]').getAttribute('aria-pressed') === 'true', 'test setup: league not back to Mixed');
      click(d.querySelector('[data-mode="hl"]')); await wait(40);
      const RUN = 25;
      for (let r = 0; r < RUN; r++) {
        must($('hRound').textContent === String(r + 1), `Higher or Lower round counter wrong (${$('hRound').textContent})`);
        const label = $('hlStat').textContent, sport = $('sport').textContent.split(' ')[0];
        if (process.env.POISON) { click(opts()[0]); await wait(10); if ($('reveal').classList.contains('miss')) break; click($('next')); await wait(10); continue; }
        const vals = opts().map(b => {
          const row = rows.find(x => x[0] === sport && x[1] === nameOf(b));
          must(row, `Higher or Lower player not found: ${sport} ${nameOf(b)}`);
          const st = row[7].split('|').find(x => x.slice(0, x.indexOf(':')) === label);
          must(st, `Higher or Lower: ${row[1]} has no ${label} stat`);
          return [num(st.slice(st.indexOf(':') + 1)), kind(row[6]), row[2]];
        });
        must(vals[0][0] !== vals[1][0], `Higher or Lower asked a tie (${label})`);
        must(vals[0][1] === vals[1][1], `Higher or Lower compared a career with a season (${label})`);
        if (sport === 'MLB' || sport === 'NFL') must(vals[0][2] === vals[1][2], `Higher or Lower compared different positions (${label})`);
        must(nameOf(opts()[0]) !== nameOf(opts()[1]), 'Higher or Lower paired a player with himself');
        const win = vals[0][0] > vals[1][0] ? '1' : '2';
        if (r < RUN - 1) {
          d.dispatchEvent(new w.KeyboardEvent('keydown', { key: win, bubbles: true })); await wait(10);
          must(!$('reveal').classList.contains('miss'), `Higher or Lower marked the higher number wrong (${label}: ${vals[0][0]} vs ${vals[1][0]})`);
          must($('hScore').textContent === String(r + 1), 'Higher or Lower score did not count the streak');
          must(d.activeElement === $('next'), 'focus did not move to Next after a pick');
          click($('next')); await wait(10);
        } else {
          click(opts()[win === '1' ? 1 : 0]); await wait(10);
          must($('reveal').classList.contains('miss') && $('next').textContent === 'See results', 'a wrong Higher or Lower pick did not end the run');
        }
      }
      click($('next')); await wait(20);
      must(visible('end'), 'Higher or Lower did not reach the end screen');
      if (!process.env.POISON) {
        must($('eCorrect').textContent === String(RUN - 1) && $('eScore').textContent === String(RUN - 1), 'Higher or Lower final score wrong');
        must(w.localStorage.getItem('sl:Mixed:both:hl') === String(RUN - 1), 'Higher or Lower record not saved');
        must(w.localStorage.getItem('sl-badges').includes('hl_10'), 'Higher or Lower 10-in-a-row badge not awarded');
      }
      must($('eDots').children.length <= 30, 'Higher or Lower end grid too long');
      click($('endHome')); await wait(20);
      if (!process.env.POISON) must(/Your record: 24/.test(d.querySelector('[data-mode="hl"] small').textContent), 'Higher or Lower record not shown on the home card');
      const old = {}; for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); old[k] = w.localStorage.getItem(k); }
      await restore(mkCode({ 'sl:NBA+NHL:1990s:hl': '7', 'sl:Mixed:both:hlx': '9', 'sl:Mixed:both:hl': '<b>' }));
      must(w.localStorage.getItem('sl:NBA+NHL:1990s:hl') === '7' && w.localStorage.getItem('sl:Mixed:both:hlx') === null && w.localStorage.getItem('sl:Mixed:both:hl') === '0', 'Higher or Lower records not cleaned by backup codes');
      click($('mStats').querySelector('[data-close]'));
      await restore(mkCode(old)); click($('mStats').querySelector('[data-close]'));
      must(!d.querySelector('.pwned'), 'poisoned data became page elements in Higher or Lower');
      if (process.env.POISON) { dom.window.close(); [dom, w, d] = main; }
    }

    // Suggestions appear for a common last name.
    click(d.querySelector('#gLeague [data-v="NBA"]')); click(d.querySelector('[data-mode="hard"]')); await wait(50);
    await type('johnson');
    must(d.querySelectorAll('#sugg [data-n]').length >= 1, 'name suggestions did not appear');
    await home();

    // Security: a huge paste in the guess box must be cut short, not compared with every name (it could freeze the page).
    {
      must(+$('guess').getAttribute('maxlength') === 60, 'the guess box has no length limit');
      click(d.querySelector('[data-mode="hard"]')); await wait(40);
      const t0 = Date.now(); await type('ab'.repeat(20000)); submit(); await wait(20);
      must(Date.now() - t0 < 4000, 'a huge paste in the guess box made the page hang');
      must($('reveal').classList.contains('on') && $('rAc').textContent.length < 200, 'a huge paste was not cut short');
      await home();
    }

    // Weekly challenge: ten Hardcore players, two per sport, one try, resumes after leaving, survives new players and bad saved data.
    {
      const rows = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'players.json'), 'utf8'));
      const board = () => $('sport').textContent + '|' + $('label').textContent + '|' + [...d.querySelectorAll('#stats .tile')].map(t => t.querySelector('small').textContent + ':' + t.querySelector('b').dataset.v).join('|');
      const wk = +$('wTitle').textContent.replace(/\D/g, ''), key = 'sl-week-' + wk, saved = () => JSON.parse(w.localStorage.getItem(key));
      must(wk >= 1, 'weekly challenge number missing on the home page');
      must(!w.localStorage.getItem(key), 'weekly challenge started by itself');
      click($('playWeek')); await wait(40);
      must(visible('game') && $('gMode').textContent.includes('Weekly #' + wk) && $('hRound').textContent === '1/10', 'weekly challenge did not start');
      must(visible('hLivesBox') && visible('typed'), 'weekly challenge is not using Hardcore rules');
      const hardRecs = () => Object.keys(w.localStorage).filter(k => /^sl:.*:hard$/.test(k)).sort().map(k => k + '=' + w.localStorage.getItem(k)).join();
      const first = board(), recsBefore = hardRecs();
      let right = 0;
      if (!process.env.POISON) {
        const p = rows.find(r => first === r[0] + ' · Weekly|' + r[6] + '|' + r[7]);
        must(p, 'weekly player not found in the data');
        await type(p[1]); submit(); await wait(20); right = 1;
        must(!$('reveal').classList.contains('miss') && saved().res.join() === 'y' && saved().score >= 200, 'a right weekly answer was not scored and saved');
      } else { await type('zzzz'); submit(); await wait(20); }
      await home();
      must(/Resume/.test($('playWeek').textContent) && /1 of 10 played/.test($('wText').textContent), 'weekly challenge cannot be resumed from the home page');
      click($('playWeek')); await wait(40);
      must($('hRound').textContent === '2/10' && board() !== first, 'resuming the weekly challenge gave the same player again');
      must(right ? $('hScore').textContent !== '0' && $('hLives').textContent === '●●●' : $('hLives').textContent === '●●○', 'resuming the weekly challenge lost the score or lives');
      for (let r = 0; r < 3; r++) { await type('zzzz'); submit(); await wait(10); if ($('next').textContent === 'See results') break; click($('next')); await wait(10); }
      click($('next')); await wait(20);
      must(visible('end') && $('eCorrect').textContent === right + '/10', 'weekly challenge did not end after three misses');
      must(int0(w.localStorage.getItem('sl-best-weekly')) === saved().score, 'weekly record not saved');
      must(hardRecs() === recsBefore, 'weekly score leaked into the unlimited Hardcore records');
      click($('endHome')); await wait(20);
      must(!visible('playWeek') && visible('wShare') && /You scored/.test($('wText').textContent), 'a finished weekly challenge can be played again');
      click($('playWeek')); await wait(20); must(visible('home'), 'a finished weekly challenge restarted');

      // The whole set: two players per sport, no repeats, and the same after a night of new players.
      const main = [dom, w, d];
      const grown = rows.concat(rows.slice(-60).map((r, i) => { const o = r.slice(); o[1] = 'New Player' + i; o[6] = 'Test row'; return o; }));
      const page2 = html.replace(dataJs, () => require('./build.js').makeDataJs(grown, JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'prompts.json'), 'utf8'))));
      must(page2 !== html, 'test setup: grown data not swapped in');
      const seen = [];
      for (let k = 0; k < 10; k++) {
        const pair = [];
        for (const page of process.env.POISON ? [html] : [html, page2]) {
          dom = makeDom({ [key]: JSON.stringify({ score: 0, res: Array(k).fill('y') }) }, false, page); w = dom.window; d = w.document; await wait(60);
          click($('playWeek')); await wait(20);
          must($('hRound').textContent === k + 1 + '/10', `weekly round ${k + 1} did not resume`);
          pair.push(board()); dom.window.close();
        }
        must(pair.length === 1 || pair[0] === pair[1], `adding players changed this week's set (round ${k + 1})`);
        seen.push(pair[0]);
      }
      must(new Set(seen).size === 10, 'weekly set repeats a player');
      for (const s of ['NBA', 'NFL', 'MLB', 'NHL', 'Soccer']) must(seen.filter(x => x.startsWith(s + ' ')).length === 2, `weekly set does not have two ${s} players`);

      // Tampered results: impossible scores, junk entries and wrong shapes are cleaned and never reach the page.
      for (const [bad, want] of [['{"score":"<img class=pwned>","res":["<i class=pwned>","y"]}', /2 of 10 played, 0 points/], ['{"score":99999999,"res":["y"]}', /1 of 10 played, 600 points/], ['{"res":5}', /one try/], ['[[]]', /one try/], ['null', /one try/]]) {
        dom = makeDom({ [key]: bad, 'sl-best-weekly': '<img class=pwned>' }); w = dom.window; d = w.document; await wait(60);
        must(want.test($('wText').textContent), `tampered weekly result not cleaned: ${bad} -> ${$('wText').textContent}`);
        click($('bStats')); must(!d.querySelector('.pwned'), 'tampered weekly result became page elements');
        dom.window.close();
      }
      [dom, w, d] = main;

      // Backup codes keep weekly results, cleaned, and can't lock a future week.
      const old = {}; for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); old[k] = w.localStorage.getItem(k); }
      await restore(mkCode({ [key]: JSON.stringify({ score: 5e9, res: ['y', 'x', '', 'y', '', 'y', 'y'] }), 'sl-week-99999': JSON.stringify({ score: 1, res: ['y'] }), 'sl-best-weekly': '900' }));
      must(saved().res.join() === 'y,,,y,' && saved().score === 1200, 'a weekly result from a backup code was not cleaned');
      must(w.localStorage.getItem('sl-week-99999') === null, 'a backup code stored a result for a future week');
      must(w.localStorage.getItem('sl-best-weekly') === '900', 'the weekly record was dropped from a backup code');
      click($('mStats').querySelector('[data-close]'));
      await restore(mkCode(old)); click($('mStats').querySelector('[data-close]'));
    }

    // Achievements list renders in the Stats window; the first daily badge was earned above.
    click($('bStats'));
    must(d.querySelectorAll('#msBadges .bdg').length >= 10, 'achievements missing from Stats');
    must(d.querySelector('#msBadges .bdg.got'), 'finishing the daily did not award an achievement');
    click($('mStats').querySelector('[data-close]'));
    must($('yday'), "yesterday's five section missing");

    // Security: a crafted backup code must not be able to inject HTML or script.
    {
      const evil = { 'sl-dstats': JSON.stringify({ played: '<img src=x onerror=alert(1)>', streak: '<img src=x>', shields: '<b>2</b>', last: 1 }), 'sl-league': '"><img src=x>' };
      const json = JSON.stringify(evil); let h = 0; for (const ch of json) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
      const code = 'STATLINE1-' + w.btoa(unescape(encodeURIComponent(json))) + '.' + (h >>> 0).toString(36);
      click($('bStats')); click($('bkOpen')); $('bkText').value = code; click($('bkApply')); await wait(30);
      must(!d.querySelector('#hStreakTxt img, #msGrid img, #msGrid b b'), 'a crafted backup code injected HTML');
      must(!/<img/i.test(w.localStorage.getItem('sl-dstats') || '') && w.localStorage.getItem('sl-league') === 'Mixed', 'a crafted backup code was stored unsanitized');
      click($('mStats').querySelector('[data-close]'));
    }

    // Security: a backup code can't lock future dailies, a too-long code is refused, and a restore the browser can't
    // finish (full or blocked storage) puts the old progress back instead of wiping it.
    {
      await restore(mkCode({ 'sl-dstats': JSON.stringify({ played: 3, streak: 3, max: 3, last: 99999 }), 'sl-day-99999': JSON.stringify({ score: 500, res: [0, 0, 0, 0, 0] }), 'sl:Mixed:1990s:classic': '1234' }));
      must(w.localStorage.getItem('sl-day-99999') === null, 'a backup code stored a result for a future daily');
      must(JSON.parse(w.localStorage.getItem('sl-dstats')).last < 99999, 'a backup code set the last-played day in the future');
      must(w.localStorage.getItem('sl:Mixed:1990s:classic') === '1234', 'a decade record was dropped from a backup code');
      click($('mStats').querySelector('[data-close]'));
      const before = w.localStorage.getItem('sl-dstats');
      await restore('STATLINE1-' + 'A'.repeat(1600000));
      must(/too long/.test($('bkMsg').textContent) && w.localStorage.getItem('sl-dstats') === before, 'an over-long backup code was not refused');
      click($('mStats').querySelector('[data-close]'));
      const proto = w.Storage.prototype, orig = proto.setItem;
      proto.setItem = function (k, v) { if (k === 'sl-era') throw new w.DOMException('full', 'QuotaExceededError'); return orig.call(this, k, v); };
      try { await restore(mkCode({ 'sl-dstats': JSON.stringify({ played: 77 }), 'sl-era': 'current' })); } finally { proto.setItem = orig; }
      must(/was not restored/.test($('bkMsg').textContent), 'a failed restore did not say so');
      must(w.localStorage.getItem('sl-dstats') === before && w.localStorage.getItem('sl:Mixed:1990s:classic') === '1234', 'a failed restore wiped the old progress');
      click($('mStats').querySelector('[data-close]'));
    }

    // Spanish interface: the language button switches the game's own words (player data stays as written), is saved, survives
    // a reload, works in every mode and switches back. Translated elements hold plain text only, so switching can't drop markup.
    {
      for (const el of d.querySelectorAll('[data-es]')) must(el.children.length === 0, `a translated element has child elements: ${el.outerHTML.slice(0, 80)}`);
      must($('bLang').textContent === 'Español' && d.documentElement.lang === 'en', 'language button missing or the page is not English by default');
      $('bLang').focus(); click($('bLang')); await wait(20);
      must(w.localStorage.getItem('sl-lang') === 'es' && d.documentElement.lang === 'es', 'Spanish was not switched on or not saved');
      must(d.activeElement === $('bLang') && $('bLang').textContent === 'English', 'the language button lost focus or its label');
      const pageText = () => d.querySelector('header').textContent + $('home').textContent + $('game').textContent + $('end').textContent + $('mHelp').textContent + $('mStats').textContent;
      click($('bStats')); click($('mStats').querySelector('[data-close]'));
      for (const en of ['How to play', 'Unlimited play', 'Weekly challenge', 'Your record', 'No record yet', "Today's score", 'Leagues', 'Legends', 'Sound on', 'Share result', 'Next puzzle in', 'You scored', "Yesterday's five", 'Daily played', 'Opening day', 'Keep your streak', 'Got it'])
        must(!pageText().includes(en), `Spanish page still shows "${en}"`);
      must(/Jugar el puzzle de hoy/.test($('playDaily').textContent) && /Diario #\d+/.test($('dKick').textContent) && /Reto semanal #\d+/.test($('wTitle').textContent), 'Spanish home text missing');
      click($('bHelp')); must($('hT').textContent === 'Cómo jugar', 'help window not in Spanish'); click($('mHelp').querySelector('[data-close]'));
      const modes = ['classic', 'hard', 'deep', ...(process.env.POISON ? [] : ['hl'])];
      for (const mode of modes) {
        click(d.querySelector(`[data-mode="${mode}"]`)); await wait(40);
        must(visible('game'), `Spanish ${mode} did not start`);
        if (mode === 'classic') { must(/Clásico/.test($('gMode').textContent) && $('hMultL').textContent === 'Multiplicador' && /Pistas/.test($('hints').textContent), 'Spanish Classic board wrong'); click(d.querySelector('.opt')); }
        else if (mode === 'hl') { must(/Mayor o menor/.test($('gMode').textContent) && /número más alto/.test($('qText').textContent), 'Spanish Higher or Lower board wrong'); click(d.querySelector('.opt')); }
        else { if (mode === 'deep') must(/Obvia 10/.test($('tierKey').textContent), 'Spanish Sleeper tiers missing'); await type('zzzz'); submit(); }
        await wait(20);
        must($('reveal').classList.contains('on') && /^(Siguiente|Ver resultados)$/.test($('next').textContent), `Spanish ${mode} round did not resolve in Spanish`);
        if (mode === 'hard') must(/No pudimos asociar/.test($('rAc').textContent), 'Spanish autocorrect message missing');
        if (mode === 'deep') must(/No está en la lista/.test($('rTitle').textContent), 'Spanish Sleeper reveal missing');
        await home();
      }
      must(!d.querySelector('.pwned'), 'poisoned data became page elements in Spanish');
      // the choice survives a reload; an unknown saved value falls back to English
      const main = [dom, w, d];
      for (const [v, want] of [['es', 'Cómo jugar'], ['"><img class=pwned>', 'How to play']]) {
        dom = makeDom({ 'sl-lang': v }); w = dom.window; d = w.document; await wait(60);
        must($('bHelp').textContent === want && !d.querySelector('.pwned'), `saved language "${v}" not applied on load`);
        dom.window.close();
      }
      [dom, w, d] = main;
      // Security: backup codes keep only keys the game really writes, so a shared code can't fill storage with junk keys,
      // odd duplicates or oversized lists (which could stop real progress from saving). The language is kept.
      const old = {}; for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); old[k] = w.localStorage.getItem(k); }
      const junk = {}; for (let i = 0; i < 3000; i++) junk['sl-best-x' + i] = '1';
      await restore(mkCode({ ...junk, 'sl-best-weekly': '5', 'sl-day-0001': JSON.stringify({ score: 1, res: [0] }), 'sl-week-01': JSON.stringify({ score: 0, res: ['y'] }),
        'sl:NBA+NBA:both:classic': '9', 'sl:NHL+NBA:both:classic': '9', 'sl:NBA+NHL:all:classic': '9', 'sl:NBA+NHL:both:deep': '9', 'sl:NBA+NHL:all:deep': '4', 'sl:NBA+NHL:2020s:hard': '3',
        'sl-seenP': JSON.stringify(['x'.repeat(61), 'Ok Name']), 'sl-lang': 'es' }));
      const keys = Object.keys(w.localStorage);
      must(!keys.some(k => k.startsWith('sl-best-x')) && w.localStorage.getItem('sl-best-weekly') === '5', 'a backup code stored open-ended junk keys');
      must(w.localStorage.getItem('sl-day-0001') === null && w.localStorage.getItem('sl-week-01') === null, 'a backup code stored zero-padded duplicate keys');
      must(['sl:NBA+NBA:both:classic', 'sl:NHL+NBA:both:classic', 'sl:NBA+NHL:all:classic', 'sl:NBA+NHL:both:deep'].every(k => w.localStorage.getItem(k) === null), 'a backup code stored records the game never writes');
      must(w.localStorage.getItem('sl:NBA+NHL:all:deep') === '4' && w.localStorage.getItem('sl:NBA+NHL:2020s:hard') === '3', 'a backup code dropped real records');
      must(w.localStorage.getItem('sl-seenP') === '["Ok Name"]', 'a backup code kept an oversized seen-list entry');
      must(w.localStorage.getItem('sl-lang') === 'es' && d.documentElement.lang === 'es' && /Progreso restaurado/.test($('bkMsg').textContent), 'the language was not restored from a backup code');
      click($('mStats').querySelector('[data-close]'));
      await restore(mkCode({ 'sl-lang': '<b>', 'sl-sound': '1' })); must(w.localStorage.getItem('sl-lang') === null, 'a bad language in a backup code was stored');
      click($('mStats').querySelector('[data-close]'));
      await restore(mkCode(old)); click($('mStats').querySelector('[data-close]'));
      // and back to English
      if (d.documentElement.lang === 'es') click($('bLang'));
      await wait(20);
      must(d.documentElement.lang === 'en' && w.localStorage.getItem('sl-lang') === 'en' && $('bHelp').textContent === 'How to play' && /Unlimited play/.test($('home').textContent) && /Play today's puzzle/.test($('playDaily').textContent), 'switching back to English failed');
    }

    // Modals open and close.
    for (const [btn, m] of [['bHelp', 'mHelp'], ['bStats', 'mStats']]) {
      click($(btn)); must(visible(m), m + ' did not open');
      click($(m).querySelector('[data-close]')); must(!visible(m), m + ' did not close');
    }
    if (process.env.POISON) {
      // Walk every view once more so all rendering paths have shown poisoned text.
      click($('bHome')); await wait(20); click(d.querySelector('#gLeague [data-v="Mixed"]'));
      for (const mode of ['classic', 'hard', 'deep', ...(process.env.POISON ? [] : ['hl'])]) {
        click(d.querySelector(`[data-mode="${mode}"]`)); await wait(40);
        if (mode === 'hl') click(d.querySelector('.opt'));
        else if (mode === 'classic') { for (const k of ['e', 'p', 't']) click(d.querySelector(`[data-h="${k}"]`)); click(d.querySelector('.opt')); }
        else { await type('mic'); await type('a'); submit(); }
        await wait(30); click($('bHome')); await wait(20);
      }
      const bad = d.querySelectorAll('.pwned');
      must(bad.length === 0, `poisoned data became page elements in ${bad.length} place(s): ${[...bad].slice(0, 3).map(x => x.parentElement && (x.parentElement.id || x.parentElement.className)).join(', ')}`);
    }

    // Security: hand-edited or corrupted saved data (wrong types, unknown league/era, huge numbers) must not
    // crash any mode or reach the page. Fresh page with tampered storage; Classic answers are always correct.
    {
      const P = '"><img src=x class="pwned">';
      dom = makeDom({ 'sl-league': 'NBA' + P, 'sl-era': P, 'sl-seenP': '{"a":1}', 'sl-seenQ': '7', 'sl-sportsHit': '{"x":1}',
        'sl-badges': '"oops"', 'sl-dstats': '[1,2]', 'sl-lang': P, 'sl:Mixed:both:classic': '1e400', 'sl:Mixed:both:hl': P, ['sl-day-1']: '{"score":"<b>","res":5}' }, true);
      w = dom.window; d = w.document;
      await wait(100);
      must(d.documentElement.classList.contains('ready'), 'tampered storage stopped the page from starting');
      must(d.querySelector('#gLeague [data-v="Mixed"]').getAttribute('aria-pressed') === 'true', 'an unknown saved league was not reset to Mixed');
      must(d.querySelector('#gEra [data-v="both"]').getAttribute('aria-pressed') === 'true', 'an unknown saved era was not reset');
      must(d.documentElement.lang === 'en' && $('bLang').textContent === 'Español', 'an unknown saved language was not reset to English');
      must(/10,000,000|No record/.test(d.querySelector('[data-mode="classic"] small').textContent), 'a saved record was not cleaned to a number');
      for (const mode of ['classic', 'hard', 'deep', ...(process.env.POISON ? [] : ['hl'])]) {
        click(d.querySelector(`[data-mode="${mode}"]`)); await wait(40);
        must(visible('game'), `${mode} did not start with tampered saved data`);
        if (mode === 'hl') click(d.querySelector('.opt'));
        else if (mode === 'classic') { const o = d.querySelectorAll('.opt'); click(o[o.length - 1]); }
        else { await type('zzzz'); submit(); }
        await wait(20);
        must($('reveal').classList.contains('on'), `${mode} round did not resolve with tampered saved data`);
        if (mode === 'classic') must(!$('reveal').classList.contains('miss'), 'test setup: Classic right answer was not on the last button');
        await home();
      }
      const hit = JSON.parse(w.localStorage.getItem('sl-sportsHit'));
      must(Array.isArray(hit) && hit.length === 1, 'sports-named list was not repaired');
      click($('playDaily')); await wait(40); must(visible('game'), 'daily did not start with tampered saved data');
      click($('bHome')); await wait(20); click($('bStats'));
      must(d.querySelectorAll('.pwned').length === 0, 'tampered saved data became page elements');
    }
  } catch (e) { errors.push(e.message); }
  if (errors.length) { console.error('FAIL\n' + [...new Set(errors)].join('\n')); process.exit(1); }
  console.log(`OK: smoke test passed${process.env.POISON ? ' with poisoned data (no injection anywhere)' : process.env.DATA_LATE ? ' (slow data loading)' : ''} (daily, all leagues x all modes, multi-league pick, decade filter, Higher or Lower, weekly challenge, Spanish interface, suggestions, modals, security, tampered saved data)`);
  process.exit(0);
})();
