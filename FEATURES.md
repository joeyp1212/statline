# Statline: feature roadmap

The weekly feature run builds the **first unchecked item it can finish safely**, tests it, publishes it, and checks it off here with the date. Goal: bring people back every day and give them reasons to share.

## Rules for feature work
- Keep the game code in `index.html` (no frameworks). The only build step is `tools/build.js`. Fonts only from Google Fonts; scripts only from cdnjs if truly needed.
- Player and prompt data live in `data/players.json` and `data/prompts.json` and reach the page through `data.js` (built by `tools/build.js`). Don't change the row formats, the `<!--STATLINE_DATA-->` placeholder, or the boot/`loadData` flow; the nightly content run and the build depend on them.
- After publishing, verify the live site exactly as described in MAINTAINING.md ("After you push"), and roll back with `git revert` if it's broken.
- Keep existing saved data working. Never rename or clear existing `localStorage` keys (`sl-*`), so players keep their streaks and records.
- Match the current look: dark arena theme, Barlow Condensed numbers, sport colors.
- Phones first: everything must work at 360px wide with 44px tap targets.
- Add a check for the new feature to `tools/smoke.js` when practical.
- `npm run setup && npm run check` must pass before pushing. Keep the accessibility standard: screen-reader labels, keyboard access, focus handling in pop-ups, and readable contrast. If the feature can't pass, don't publish it; note why under the item and move on.
- Items marked **(needs owner)** require accounts, money or outside services. Skip them; the owner will decide.

## Backlog (top = next)
- [x] **Achievements**: badges saved per browser, such as "First 500 daily", "7-day streak", "Named a One in a million", "Hardcore perfect 10", shown in the Stats window, with a toast when earned.
- [x] **Streak shield**: earn one shield per 7-day streak (max 2); a missed day uses a shield instead of resetting the streak. Show shields beside the streak.
- [x] **Yesterday's answers**: on the home page after midnight, a small "Yesterday's five" reveal so returning players see what they missed.
- [ ] **Sport pick for unlimited Classic/Hardcore**: let players choose several leagues at once (e.g. NBA + NHL) instead of one or Mixed.
- [ ] **Era filter by decade** for unlimited modes (80s, 90s, 2000s, 2010s, 2020s), derived from each player's era field.
- [x] **Share card image**: generate a 1080x1080 PNG of today's result with a canvas (logo, score, colored grid) for Instagram and TikTok, with a Download button that works on phones.
- [ ] **Weekly challenge**: a fixed 10-player Hardcore set that changes every Monday (seeded by week number), with its own record and share text.
- [ ] **Higher or Lower mode**: two players, one stat; guess who had more. Streak-based, from existing data.
- [ ] **Team-color reveal graphic**: after each answer, a stylized silhouette in the sport's pose with the jersey number (no photos, no logos).
- [x] **Accessibility pass**: screen-reader labels on every tile and button, focus order, and contrast checks.
- [ ] **Spanish language toggle** for the interface (player data stays as is).
- [ ] **Real rarity for Sleeper** using a shared database of submitted answers. **(needs owner)**
- [ ] **Global leaderboards and friend groups.** **(needs owner)**
- [ ] **Accounts that sync streaks across devices.** **(needs owner)**

## Done
- 2026-11-28: Data moved to data/*.json with a build step (lighter page, answers scrambled in the source); backup codes; accessibility pass (axe: zero issues); privacy page; analytics ready to switch on; live-site check and rollback for automated runs.
- 2026-11-28: Achievements (13 badges), streak shields, Yesterday's five, and a 1080x1080 share image (built in chat, tested before release).
- 2026-11-28: Subtle UI sounds and stadium background.
- 2026-11-28: Daily five-player puzzle with clue-by-clue reveal, streaks, stats window and share grid.
- 2026-11-28: Classic, Hardcore and Sleeper modes; sport-aware autocorrect and name suggestions.
- 2026-11-28: NHL and soccer added; daily uses one player from each of the five sports.
