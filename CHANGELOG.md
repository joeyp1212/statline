# Changelog

One line per update: date, what changed, whether the live site was verified afterward.

- 2026-11-28: Data split into data/*.json with a Netlify build step; scrambled answers; backup codes; accessibility pass; privacy page; analytics hook; live-check and rollback rules for automation. Verified live: see below.
- 2026-11-28: Stat audit of all 70 NBA/MLB rows: 12 rows corrected in place (teams/eras for Westbrook, Giannis, Durant, LeBron, Nash, Skubal, Verlander; facts for Ruth, Bonds, Cobb, Pedro; Mays SB/era/teams). Verified live: no (the audit run could not fetch the site; check needed).
- 2026-11-28: Stat audit of all 92 NFL/NHL rows: 6 rows corrected in place (teams for Rodgers, Henry, Adrian Peterson; facts for Barry Sanders, Reggie White; two unverifiable Nacua stats replaced). Verified live: see run summary.
- 2026-11-28: Security: fixed an injection hole via crafted backup codes (saved values now cleaned and escaped; regression test added); security headers (CSP, frame blocking, nosniff, HSTS, referrer and permissions policies); 404 page, iPhone icon and web app manifest to stop failed requests. Dependency audit: 0 vulnerabilities; secrets scan: clean. Publish pending: Netlify free-plan credits used up.
- 2026-11-28 Security lockdown: only a clean public/ folder is published (raw data, rules and tools no longer reachable); game code moved out of the page so the security policy blocks all injected inline scripts; fonts self-hosted (no Google requests); stricter headers; security scanner and poisoned-data attack test run before every publish.
- 2026-11-28 Nightly content: +60 players (NBA +17, NHL +17, MLB +15, NFL +7, Soccer +4) toward 75 per sport, +2 Sleeper prompts (NHL, Soccer), Guy Lafleur team order fixed. Verified live: see run summary.
- 2026-11-28 (extra run) Nightly content: +60 players (12 per sport: NBA, NHL, MLB, NFL, Soccer) toward 75 per sport, +2 Sleeper prompts (NHL 700+ goals, Soccer Ballon d'Or 2008–2025). Verified live: see run summary.
- 2026-11-29 Nightly content: +57 players (NBA +12, MLB +12, NHL +12, NFL +11, Soccer +10); every sport now at 75 players, completing the 75-per-sport goal. +1 Sleeper prompt (Soccer: World Cup winner as player and head coach). Verified live: see run summary.
