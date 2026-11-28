# Statline: daily content update rules

This file is the instruction sheet for the automated daily update. Each run adds new content to `index.html`, checks it, and pushes to `main`. Netlify publishes `main` automatically.

## What to add each run
- **5 new players** in the `const D=[ ... ]` array, spread across NBA, MLB and NFL (at least one of each sport). Mix legends and current players.
- **1 new Sleeper prompt** in the `const DC=[ ... ]` array, rotating sport each day.
- Never change existing entries unless a source shows they are wrong. If a run finds a wrong number, fix it and note it in the commit message.

## Player row format (9 fields)
```
["NBA","Full Name","G","Position","1996–2016","Team · Team","Career","Points:33,643|PPG:25.0|Titles:5","One short true fact, under 140 characters."],
```
- Sport: `NBA`, `MLB` or `NFL`.
- Group: NBA `G`/`F`/`C`; MLB `H` (hitter) or `P` (pitcher); NFL `QB`/`RB`/`WR` (receivers and tight ends)/`DEF`.
- Era: `1984–2003` for retired players, `2018–` for active players (the trailing dash marks them as Current).
- Label: `Career` or one season, like `2015–16 season` or `2022 season`.
- Stats: 4 to 6 `Label:Value` pairs separated by `|`. Players with 4+ stats can appear in the daily puzzle. Use regular-season numbers. Never put the player's name, team or nickname in a stat.
- One player appears once. Do not add a second season of someone already in the list.
- Add new rows directly before the line that starts with `["NFL","Tom Brady"` so the array stays valid.

## Sleeper prompt format
```
["MLB","Name a ...","Through the 2025 season","Player One:1|Player Two:3|Player Three:6"],
```
- The answer list must be **complete**: every player who fits must be listed, or players will be marked wrong for correct answers. Only choose prompts with a closed, well-documented list (about 2 to 30 answers).
- Tiers 1 (obvious) to 6 (rarest) estimate how often fans would name each player.
- Add new prompts directly before the line that starts with `["NFL","Name a running back with a 2,000-yard`.

## Accuracy rules (most important)
- Every number and every fact must be confirmed with a web search against a reliable source (league sites, ESPN, AP, Baseball/Basketball/Pro Football Reference pages viewed through search results, team sites). If a number cannot be confirmed, leave that stat or player out.
- Prefer stats that will not change: career totals for retired players, or one completed season for current players.

## Checks before pushing
1. `node tools/validate.js` must print `OK`. If it fails, fix the problem or remove the new entries and try again. Never push a failing file.
2. Commit with a message listing what was added, e.g. `Daily content: +5 players (names), +1 Sleeper prompt (topic)`.
3. Push to `main`.
