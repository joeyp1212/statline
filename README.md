# Guess That Statline

A free daily sports trivia game: name NBA, NFL, MLB, NHL and soccer players from their stats. Live at https://guessthatstatline.com

- `index.html`: the game code.
- `data/players.json`, `data/prompts.json`: all content (append-only; see MAINTAINING.md).
- `tools/build.js`: makes `data.js` from the data files (run by `npm run check`; commit the result). Netlify publishes the repository as-is.
- `npm run setup && npm run check`: data checks, build, and two simulated play-throughs. Must pass before any push.
- `MAINTAINING.md`: rules for the nightly content updates. `FEATURES.md`: roadmap for the weekly feature updates. `CHANGELOG.md`: what changed and when.
- Analytics: set `GOATCOUNTER` near the top of the game script in `index.html` to switch on cookie-free visitor stats.
