# Instructions for Claude

This repo gets one new game per day, built by a scheduled Claude Code session.
The site is served by GitHub Pages from `main` at https://drjevsky.github.io/daily-news-game/.

## Daily run
1. Work on `main` (`git fetch origin main && git checkout -B main origin/main`).
2. Search for today's Norwegian news (e.g. The Local Norway "Today in Norway", NRK, newsinenglish.no).
3. Read `HISTORY.md`. Pick a story from today or yesterday whose **topic category** differs from the last ~5 entries
   (politics, weather, sport, culture, science, nature/animals, economy, local oddities, crime, health…).
   Prefer light or playful stories; never make a game out of deaths, tragedies or real victims.
4. Pick a **game style** not used in the last ~5 entries (arcade, puzzle, quiz, memory, rhythm/timing,
   physics, sorting, management/tycoon, word game, clicker, platformer, stealth, tower defense…).
5. Create `games/YYYY-MM-DD-<slug>/index.html`:
   - one self-contained file, no external assets or network requests
   - works on desktop and mobile (keyboard and touch)
   - Norwegian UI text, a short intro tying it to the news, a link back to `../../index.html`
   - a `<meta name="claude:search">` description right after `<title>`
   - no real people's likenesses, no brand logos
6. Test it headless with Playwright: no console errors, play a few seconds, look at a screenshot.
7. Add the game to the top of the list in `index.html` (below the `NEW GAMES GO AT THE TOP` comment)
   and append a row to `HISTORY.md` (date, story and topic, link to the source article, game, style).
8. Commit and push to `main` (`git push origin HEAD:main`; on rejection fetch, merge, push again).
   The game is live at `https://drjevsky.github.io/daily-news-game/games/YYYY-MM-DD-<slug>/` a minute later.

Don't edit `README.md` during a daily run; it is the public front page and links to `HISTORY.md` for the game list.
