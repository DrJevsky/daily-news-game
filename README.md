# Daily News Game

**Play the collection:** https://drjevsky.github.io/daily-news-game/

Every day: pick one Norwegian news story from that day and turn it into a small, self-contained HTML game.

## Rules for each daily run
1. Search for today's Norwegian news (e.g. The Local Norway, NRK, newsinenglish.no).
2. Read `HISTORY.md`. Pick a story whose **topic category** differs from the last ~5 entries
   (politics, weather, sport, culture, science, nature/animals, economy, local oddities, crime, health…).
   Prefer light or playful stories; avoid making games out of deaths, tragedies or real victims.
3. Pick a **game style** not used in the last ~5 entries (arcade, puzzle, quiz, memory, rhythm/timing,
   physics, sorting, management/tycoon, word game, clicker, platformer, stealth, tower defense…).
4. Create `games/YYYY-MM-DD-<slug>/index.html`: one file, no external assets, works on desktop + mobile
   (keyboard and touch), Norwegian UI text, a short intro tying it to the news, and a link back to `../../index.html`.
   Don't use real people's likenesses or brand logos.
5. Test it headless (Playwright) for console errors.
6. Add the game to the top of the list in `index.html` and append a row to `HISTORY.md`.
7. Commit and push. The game is live at `https://drjevsky.github.io/daily-news-game/games/YYYY-MM-DD-<slug>/` a minute later (GitHub Pages).
