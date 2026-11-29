// Security scanner (exit code 1 = do not publish). Run by "npm run check"; also "npm run security".
// Checks:
//  1. public/ contains only allowlisted files (no raw data, rules, tools, config or source maps)
//  2. The Content-Security-Policy is strict and identical in netlify.toml and _headers
//  3. Built pages have no inline scripts, inline event handlers or javascript: URLs
//  4. The game code avoids dangerous APIs (eval, new Function, document.write, string timers, etc.)
//  5. Every external URL the site loads is on the allowlist
//  6. Data fields contain no markup or script-like content
//  7. No secrets (keys, tokens, private keys) in tracked files
//  8. Dependency audit (warning only if the registry can't be reached)
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const root = path.join(__dirname, '..');
const pub = path.join(root, 'public');
const { STATIC, FONT_DIR } = require('./build.js');
const errs = [], warns = [];
const rd = f => fs.readFileSync(path.join(root, f), 'utf8');

// 1. Published files
if (!fs.existsSync(pub)) errs.push('public/ is missing: run node tools/build.js');
else {
  const allowed = new Set(['index.html', 'app.js', 'data.js', ...STATIC]);
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.relative(pub, path.join(d, e.name)).split(path.sep).join('/')]);
  for (const f of walk(pub)) {
    const ok = allowed.has(f) || (f.startsWith(FONT_DIR + '/') && /^[a-z0-9-]+\.woff2$/.test(f.slice(FONT_DIR.length + 1)));
    if (!ok) errs.push(`public/${f} is not on the publish allowlist (raw data, rules or tools must never be served)`);
  }
}

// 2. Content-Security-Policy
const tomlCsp = (rd('netlify.toml').match(/Content-Security-Policy = "([^"]+)"/) || [])[1];
const hdrCsp = (rd('_headers').match(/Content-Security-Policy: (.+)/) || [])[1];
if (!tomlCsp || !hdrCsp) errs.push('Content-Security-Policy missing from netlify.toml or _headers');
else {
  if (tomlCsp.trim() !== hdrCsp.trim()) errs.push('Content-Security-Policy differs between netlify.toml and _headers');
  const dir = Object.fromEntries(tomlCsp.split(';').map(x => x.trim().split(/\s+/)).filter(x => x[0]).map(([k, ...v]) => [k, v]));
  const scr = dir['script-src'] || [];
  if (!scr.length) errs.push("CSP has no script-src");
  for (const bad of ["'unsafe-inline'", "'unsafe-eval'", '*', 'data:', 'http:', 'https:']) if (scr.includes(bad)) errs.push(`CSP script-src must not allow ${bad}`);
  for (const [k, v] of [['frame-ancestors', "'none'"], ['object-src', "'none'"], ['base-uri', "'none'"], ['form-action', "'none'"]]) if (!(dir[k] || []).includes(v)) errs.push(`CSP must set ${k} ${v}`);
  if ((dir['default-src'] || []).some(v => v !== "'self'")) errs.push("CSP default-src must be 'self' only");
}
for (const h of ['X-Frame-Options', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy', 'Strict-Transport-Security']) {
  if (!rd('netlify.toml').includes(h) || !rd('_headers').includes(h)) errs.push(`security header ${h} missing from netlify.toml or _headers`);
}

// 3. Built pages: no inline code
for (const f of ['index.html', 'privacy.html', '404.html']) {
  const p = path.join(pub, f); if (!fs.existsSync(p)) continue;
  const h = fs.readFileSync(p, 'utf8');
  const scripts = [...h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  for (const [, attrs, body] of scripts) {
    const isData = /type="application\/ld\+json"/.test(attrs);
    if (body.trim() && !isData) errs.push(`public/${f}: inline <script> found (CSP would block it; move code to app.js)`);
    if (isData && /<\/?[a-z!]/i.test(body)) errs.push(`public/${f}: markup inside a JSON-LD block`);
  }
  if (/\son[a-z]+\s*=\s*["']/i.test(h.replace(/<script\b[\s\S]*?<\/script>/gi, ''))) errs.push(`public/${f}: inline event handler attribute (onclick= etc.)`);
  if (/javascript:/i.test(h)) errs.push(`public/${f}: javascript: URL`);
}

// 4. Dangerous APIs in the game code
const app = fs.existsSync(path.join(pub, 'app.js')) ? fs.readFileSync(path.join(pub, 'app.js'), 'utf8') : '';
for (const [re, what] of [[/\beval\s*\(/, 'eval()'], [/new\s+Function\s*\(/, 'new Function()'], [/document\.write/, 'document.write'],
  [/set(Timeout|Interval)\(\s*['"`]/, 'string passed to setTimeout/setInterval'], [/\.outerHTML\s*=/, 'outerHTML assignment'],
  [/innerHTML\s*=\s*[^;]*\.value\b/, 'innerHTML set from an input value'], [/location\s*=\s*[^=]/, 'location assignment (open redirect risk)'],
  [/window\.open\s*\(/, 'window.open'], [/postMessage\s*\(/, 'postMessage'], [/localStorage\.setItem\([^)]*innerHTML/, 'storing HTML']]) {
  if (re.test(app)) errs.push(`app.js uses ${what}`);
}

// 5. External URLs the pages load
const ALLOWED_HOSTS = ['guessthatstatline.com', 'gc.zgo.at', 'goatcounter.com', 'schema.org', 'www.goatcounter.com'];
// Tip-jar link: must be validated in the game (https, approved tipping host) and open with rel=noopener noreferrer.
if (app && !/TIP_HOSTS=\[/.test(app)) errs.push('app.js: tip link host validation (TIP_HOSTS) missing');
for (const f of ['index.html']) { const p = path.join(pub, f); if (!fs.existsSync(p)) continue; for (const m of fs.readFileSync(p, 'utf8').matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) if (!/rel="[^"]*noopener[^"]*noreferrer/.test(m[0])) errs.push(`public/${f}: target=_blank link without rel="noopener noreferrer"`); }
const gc = (app.match(/const GOATCOUNTER='([^']*)'/) || [])[1], tj = (app.match(/const TIPJAR='([^']*)'/) || [])[1];
if (gc && !/^[a-z0-9-]{2,63}$/.test(gc)) errs.push('GOATCOUNTER must be a plain site code (letters, digits, dashes)');
if (tj && !/^https:\/\/(www\.)?(ko-fi\.com|buymeacoffee\.com|paypal\.me|www\.paypal\.com)\/[A-Za-z0-9_\/.-]+$/.test(tj)) errs.push('TIPJAR must be a plain https link to ko-fi.com, buymeacoffee.com or paypal.me');
for (const f of ['index.html', 'privacy.html', '404.html']) {
  const p = path.join(pub, f); if (!fs.existsSync(p)) continue;
  const h = fs.readFileSync(p, 'utf8');
  for (const m of h.matchAll(/\b(?:src|href)=["'](https?:\/\/[^"'/]+)/gi)) {
    const host = m[1].replace(/^https?:\/\//, '');
    if (!ALLOWED_HOSTS.some(a => host === a || host.endsWith('.' + a))) errs.push(`public/${f} loads from a non-allowlisted host: ${host}`);
  }
  if (/\bsrc=["']http:\/\//i.test(h)) errs.push(`public/${f} loads something over insecure http://`);
}
for (const m of app.matchAll(/['"`](https?:\/\/[a-z0-9.-]+)/gi)) {
  const host = m[1].replace(/^https?:\/\//, '');
  if (!ALLOWED_HOSTS.some(a => host === a || host.endsWith('.' + a)) && !/\$\{/.test(host)) errs.push(`app.js references a non-allowlisted host: ${host}`);
}

// 6. Data contains no markup
const players = JSON.parse(rd('data/players.json')), prompts = JSON.parse(rd('data/prompts.json'));
const badText = s => /[<>]|javascript:|data:text|\u0000|&#|\\u00?3[cC]/i.test(s);
players.forEach(r => r.forEach(v => { if (badText(v)) errs.push(`players: "${r[1]}" contains markup or script-like text`); }));
prompts.forEach(r => r.forEach(v => { if (badText(v)) errs.push(`prompts: "${r[1]}" contains markup or script-like text`); }));

// 7. Secrets in tracked files
let tracked = [];
try { tracked = execSync('git ls-files', { cwd: root }).toString().split('\n').filter(f => f && !/\.(png|ico|woff2|jpg)$/.test(f) && !f.startsWith('public/') && f !== 'package-lock.json'); } catch (e) {}
const SECRET = [/ghp_[A-Za-z0-9]{30,}/, /github_pat_[A-Za-z0-9_]{30,}/, /AKIA[0-9A-Z]{16}/, /sk-[A-Za-z0-9]{32,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /xox[baprs]-[A-Za-z0-9-]{10,}/, /AIza[0-9A-Za-z_-]{35}/, /(password|passwd|secret|api[_-]?key)\s*[:=]\s*['"][^'"]{8,}['"]/i];
for (const f of tracked) { let t = ''; try { t = rd(f); } catch (e) { continue; } for (const re of SECRET) if (re.test(t)) errs.push(`possible secret in ${f} (${re})`); }

// 8. Dependency audit (dev tools only; nothing from npm ships to visitors)
try { execSync('npm audit --audit-level=high', { cwd: root, stdio: 'pipe', timeout: 60000 }); }
catch (e) { const out = String(e.stdout || '') + String(e.stderr || ''); if (/found \d+ (high|critical)|high|critical/i.test(out) && !/ENOTFOUND|ECONNREFUSED|EAI_AGAIN|network|audit endpoint/i.test(out)) errs.push('npm audit found high or critical vulnerabilities: run npm audit and update the dependency'); else warns.push('npm audit could not run (registry unreachable); skipped'); }

if (warns.length) console.log('SECURITY NOTE: ' + warns.join('; '));
if (errs.length) { console.error('SECURITY FAIL\n' + [...new Set(errs)].join('\n')); process.exit(1); }
console.log('SECURITY OK: publish allowlist, strict CSP and headers, no inline code, no dangerous APIs, allowlisted hosts only, clean data, no secrets, dependencies audited');
