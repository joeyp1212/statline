# Statline: content rules

This is the rulebook for the automated updates. Content lives in two data files; the game code is separate.

- `data/players.json`: every player, one row per line.
- `data/prompts.json`: every Sleeper prompt, one row per line.
- `index.html`: the game. **Content runs never edit it.**
- `data.js`: generated from the data files by `npm run check` (tools/build.js), which also updates the `data.js?v=` version line in `index.html`. Never edit it by hand, but **always commit it** together with your data changes (`git add -A`).

Netlify publishes `main` exactly as committed (no build step), so **pushing to main is publishing**.

## Before you push: always
1. `npm install` (once per run; installs the test tool. Netlify skips it, so it never affects the live build).
2. `npm run check`. It rebuilds `data.js`, runs `tools/validate.js` (data format, duplicates, append-only order, giveaway facts, runway), and plays every mode in a simulated browser twice (fast and slow data loading). Everything must print `OK`.
3. Commit with `git add -A` so the regenerated `data.js` and `index.html` go out with your data changes.
4. If anything fails, fix it or undo your change and run it again. **Never push a failing site.**

## Publish once per run (Netlify bills every publish)
Every push to `main` is one production deploy, and the hosting plan only allows a limited number per month. So:
- Save work in progress on a branch named `run/<YYYY-MM-DD>-<content|audit|feature>`: commit each batch there and push that branch (branch pushes don't publish).
- At the end of the run, merge that branch into `main` (fast-forward or one merge commit), run `npm run check` on `main`, and push `main` **once**.
- Push `main` a second time only to fix or roll back a broken live site.
- If Netlify shows deploys "skipped" because credits ran out, the live site simply stays on the previous version; say so in your summary.

## After you push: verify the live site (always)
1. Run `grep -o 'data.js?v=[a-z0-9]*' index.html` to get the version you just published.
2. Wait about 2 minutes, then fetch `https://guessthatstatline.com/?check=<commit sha>` with WebFetch and ask for the page title and the `data.js?v=` value in the page source.
3. **Healthy:** the title contains "Guess That Statline" and the version matches yours. Done.
4. **Version doesn't match after two more checks (about 5 minutes):** the deploy didn't go through, so the site is still showing the previous version (safe). Make sure you committed `data.js` and `index.html`, push again if not, and otherwise say so in your summary so the owner can look at Netlify's deploy log.
5. **The page is broken** (error page, missing title, empty): run `git revert --no-edit HEAD`, run `npm run check`, push, verify again, and explain in your summary. Never leave the live site broken.
6. Add one line to `CHANGELOG.md` for the run (date, what changed, verified live: yes/no) in the same push as the content, or in a final small push.

## Sports
Five sports, each with its own color and suggestion list: `NBA`, `NFL`, `MLB`, `NHL`, `Soccer`. The daily puzzle uses one player from each sport every day, from players with 4+ stats.

## Nightly needs assessment (do this first, every run)
Run `npm run check` and read its NEEDS REPORT, then decide where tonight's effort goes. Use judgment and pick the most reasonable plan; these are the priorities, highest first:
1. **The site is broken or a check fails:** fix that first (smallest safe fix), publish it, then continue.
2. **A known wrong stat:** if you find or suspect an error in an existing entry, verify it and correct it in place.
3. **Runway:** any sport with fewer than 14 days of daily puzzles left gets players first.
4. **Balance:** sports more than 10 behind the leader in daily-eligible players get the most new players.
5. **Freshness:** a sport with few current-era players gets more current stars; one heavy on current stars gets more legends.
6. **Sleeper:** the sport with the fewest Sleeper prompts gets tonight's prompt(s).
7. **Visitor data, once it exists:** if the owner adds analytics and a `stats/` file or note appears in the repo, give extra content to the sports and modes people play most, while keeping every sport above the minimums above.
If every sport is healthy, spread players evenly and favor variety (positions, eras, leagues and countries not yet covered).
Write one line at the top of your final summary saying what you prioritized and why.

## Daily content run: what to add
- **About 30 new players.** **Keep all five sports even:** `npm run check` prints each sport's daily-eligible count; give the most new players to the sports with the fewest, so no sport ends a run more than 10 behind the leader. Every sport still gets at least 3. Mix all-time legends and current stars. Pick players real fans could name, from the stars down to the cult heroes.
- **Work in batches of 10:** research and verify 10 players, add them, run `npm run check`, commit and push **to your run branch**, then start the next batch. Publish to `main` once at the end (see "Publish once per run").
- **1 or 2 new Sleeper prompts**, rotating sports so every sport keeps gaining prompts.
- Never add someone already in the list. Never change existing entries unless a source shows they are wrong; if so, fix it and say so in the commit message.

## Player row format (9 fields, in data/players.json)
```
["NBA","Full Name","G","Position","1996–2016","Team · Team","Career","Points:33,643|PPG:25.0|Titles:5|MVPs:1","One short true fact, under 140 characters."]
```
- Groups: NBA `G`/`F`/`C` · MLB `H` (hitter) / `P` (pitcher) · NFL `QB`/`RB`/`WR` (receivers and tight ends)/`DEF` · NHL `F`/`D`/`G` · Soccer `FW`/`MF`/`DF`/`GK`.
- Era: `1984–2003` for retired players, `2018–` for active players (the trailing dash marks them Current).
- Label: `Career`, one season (`2015–16 season`, `2022 season`) or one tournament (`Euro 2024`).
- Stats: **4 to 6** `Label:Value` pairs separated by `|`, so the player can appear in the daily puzzle. Never put the player's name, team, nickname or nationality in a stat or the fact (the check rejects facts that contain the player's own name).
- Each player appears once.
- **Never delete or reorder existing rows, and never cut an existing player below 4 stats.** The daily puzzle walks through each sport's rows in the order they were added; removing or moving rows would change past puzzles and cause repeats. The check enforces this. To fix a wrong stat, edit it in place.
- **Where:** add new rows at the end of the array in `data/players.json`. It's JSON: put a comma after the row that was previously last, and no comma after the new last row.

## Sleeper prompt format (in data/prompts.json)
```
["MLB","Name a ...","Through the 2025 season","Player One:1|Player Two:3|Player Three:6"]
```
- The answer list must be **complete and closed** (every player who fits, about 2 to 30 answers). If you can't confirm the full list, pick another prompt.
- The scope (third field) must say what the list is complete through.
- Tiers 1 (obvious) to 6 (rarest) estimate how often fans would name each player.
- **Where:** at the end of the array in `data/prompts.json` (same comma rule).

## Accuracy rules (most important)
- Confirm every number and fact with web searches against reliable sources (league and team sites, ESPN, AP, UEFA/FIFA, reference sites as shown in search results). If you can't confirm a stat, leave it out. If you can't confirm a player's line, pick a different player.
- Prefer stats that won't change: career totals for retired players, or one completed season or tournament for active players.
- Soccer: avoid World Cup totals and international caps/goals for active players (they changed at the 2026 World Cup and keep changing). Use completed club seasons instead.
- Adding fewer entries is fine. Adding a wrong one is not.

## Commit
Batches: `Nightly content batch N: +X players (names), +N Sleeper prompts (topics)` on the run branch. Then one merge to `main` and one push.
