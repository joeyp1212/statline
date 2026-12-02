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
const makeDom = (seed, fixedRandom) => new JSDOM(html, {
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
const visible = id => !$(id).classList.contains('hide');
const click = el => { if (!el) throw new Error('missing element to click'); el.click(); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const must = (cond, msg) => { if (!cond) throw new Error(msg); };
const type = async v => { const g = $('guess'); g.value = v; g.dispatchEvent(new w.Event('input', { bubbles: true })); await wait(20); };
const submit = () => $('typed').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
const home = async () => { click($('bHome')); await wait(30); must(visible('home'), 'Home button did not return home'); };

(async () => {
  try {
    await wait(100);
    must(visible('home'), 'home screen not visible on load');
    must(d.documentElement.classList.contains('ready'), 'player data did not load');
    if (!process.env.POISON) must(!dataJs.includes('"Michael Jordan"'), 'answers are readable in the page source');
    must(d.querySelectorAll('#cards [data-mode]').length === 3, 'mode cards missing');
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

    // Suggestions appear for a common last name.
    click(d.querySelector('#gLeague [data-v="NBA"]')); click(d.querySelector('[data-mode="hard"]')); await wait(50);
    await type('johnson');
    must(d.querySelectorAll('#sugg [data-n]').length >= 1, 'name suggestions did not appear');
    await home();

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

    // Modals open and close.
    for (const [btn, m] of [['bHelp', 'mHelp'], ['bStats', 'mStats']]) {
      click($(btn)); must(visible(m), m + ' did not open');
      click($(m).querySelector('[data-close]')); must(!visible(m), m + ' did not close');
    }
    if (process.env.POISON) {
      // Walk every view once more so all rendering paths have shown poisoned text.
      click($('bHome')); await wait(20); click(d.querySelector('#gLeague [data-v="Mixed"]'));
      for (const mode of ['classic', 'hard', 'deep']) {
        click(d.querySelector(`[data-mode="${mode}"]`)); await wait(40);
        if (mode === 'classic') { for (const k of ['e', 'p', 't']) click(d.querySelector(`[data-h="${k}"]`)); click(d.querySelector('.opt')); }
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
        'sl-badges': '"oops"', 'sl-dstats': '[1,2]', 'sl:Mixed:both:classic': '1e400', ['sl-day-1']: '{"score":"<b>","res":5}' }, true);
      w = dom.window; d = w.document;
      await wait(100);
      must(d.documentElement.classList.contains('ready'), 'tampered storage stopped the page from starting');
      must(d.querySelector('#gLeague [data-v="Mixed"]').getAttribute('aria-pressed') === 'true', 'an unknown saved league was not reset to Mixed');
      must(d.querySelector('#gEra [data-v="both"]').getAttribute('aria-pressed') === 'true', 'an unknown saved era was not reset');
      must(/10,000,000|No record/.test(d.querySelector('[data-mode="classic"] small').textContent), 'a saved record was not cleaned to a number');
      for (const mode of ['classic', 'hard', 'deep']) {
        click(d.querySelector(`[data-mode="${mode}"]`)); await wait(40);
        must(visible('game'), `${mode} did not start with tampered saved data`);
        if (mode === 'classic') { const o = d.querySelectorAll('.opt'); click(o[o.length - 1]); }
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
  console.log(`OK: smoke test passed${process.env.POISON ? ' with poisoned data (no injection anywhere)' : process.env.DATA_LATE ? ' (slow data loading)' : ''} (daily, all leagues x all modes, multi-league pick, suggestions, modals, security, tampered saved data)`);
  process.exit(0);
})();
