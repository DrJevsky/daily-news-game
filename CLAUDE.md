# Instructions for Claude

This repo gets one new game per day, built by a scheduled Claude Code session.
The site is served by GitHub Pages from `main` (custom domain in `CNAME`) at https://nyhetsspill.no/.
**Never push a daily game to `main`.** Each game goes into a pull request; the owner reviews it and merging publishes it.
The front page (`index.html`) is a newspaper-style portal that renders `games/games.js`. Don't edit `index.html` or
`README.md` during a daily run.

## Daily run
1. Start from the latest `main` on a new branch: `git fetch origin main && git checkout -B <branch> origin/main`.
   Use the development branch your session was assigned if it has one; otherwise name it `game/YYYY-MM-DD-<slug>`.
2. Search for today's news in **Norwegian online news outlets only**: e.g. NRK, VG, Dagbladet, Aftenposten, TV 2, E24,
   regional papers. Don't use foreign or English-language outlets (Bloomberg, Reuters, The Local, newsinenglish.no…),
   neither for finding the story nor as the `source` link. The source link must point to the Norwegian outlet's article.
3. Read `HISTORY.md`. Pick a story from today or yesterday whose **topic category** differs from the last ~5 entries
   (politics, weather, sport, culture, science, nature/animals, economy, local oddities, crime, health…).
   Prefer light or playful stories; never make a game out of deaths, tragedies or real victims.
4. Pick a **game style** not used in the last ~5 entries (arcade, puzzle, quiz, memory, rhythm/timing,
   physics, sorting, management/tycoon, word game, clicker, platformer, stealth, tower defense…).
5. Build `games/YYYY-MM-DD-<slug>/index.html` to the quality bar below. Spend real effort here: this is the product.
6. Test it with Playwright: no console errors, start the game, play it for a while with real input, and look at
   screenshots at desktop (1280×900) and phone (390×844) sizes. Fix anything that looks off or plays badly, then look again.
7. Make the thumbnail: `node tools/thumb.js games/<slug> --click "<start button selector>" --keys <held keys> --wait <ms> --selector "<game area>"`.
   It writes `thumb.jpg`. Look at it: it should show the game mid-play with the main character visible, not a menu.
8. Add an entry at the **top** of `games/games.js` (same fields as the existing entries: date, slug, title, topic,
   style, dek, headline, story, source {name, url}, controls, minutes) and append a row to `HISTORY.md`
   (date, story and topic, link to the source article, game, style).
   Then run `node tools/seo.js`: it adds search and sharing tags (meta description from `dek`, canonical, Open Graph
   with `thumb.jpg`, GoatCounter stats) to the new game's `<head>` and regenerates `sitemap.xml`. Don't hand-edit the `<!-- seo -->` block.
9. Commit, push the branch (`git push -u origin <branch>`), and open a pull request into `main` with the REST API:
   `gh api repos/corgidogperson/daily-news-game/pulls -f title="Dagens spill YYYY-MM-DD: <title>" -f head=<branch> -f base=main -F body=@<body file>`.
   The body is for the owner's review and should contain:
   - **Play before merging:** `https://raw.githack.com/corgidogperson/daily-news-game/<branch>/games/<slug>/index.html`
   - the thumbnail: `![<title>](https://github.com/corgidogperson/daily-news-game/blob/<branch>/games/<slug>/thumb.jpg?raw=true)`
   - the news story with its source link, why it was chosen, the topic and style (and how they differ from recent days)
   - how to play, and what was tested (sizes, console errors, a play-through)
   - "Merging publishes it at `https://nyhetsspill.no/games/<slug>/`."
   Don't merge the pull request yourself. If yesterday's pull request is still open, leave it alone: build today's from `main`.

## Quality bar for every game
Each game should look like a small indie game made by a good studio, not a programming exercise.
`games/2026-12-09-glatt-fore/` is the minimum standard to match or beat.

- **One idea from the story.** The mechanic should come out of the news (slippery ice → sliding physics), not be a generic
  game with the headline pasted on.
- **A world of its own.** Pick a palette, mood and lighting from the story's setting (a dusky winter road, a bright
  parliament chamber, a stormy fjord). Use layered shapes with shading, shadows and highlights, gradients for light,
  particles, small animations (bobbing, blinking, wobble), screen shake and glow. Draw characterful sprites with canvas
  or SVG. No flat placeholder rectangles, no emoji as game art.
- **A designed housing.** A page background in the game's palette, a title, one-line lede tying it to the news, a
  styled start screen that explains the rules with small drawn icons, an in-game HUD in a panel, and a game-over screen
  with the score, best score (localStorage, wrapped in try/catch) and a retry button.
- **Game feel.** Ramp the difficulty, give feedback for every action (sound via WebAudio with a mute button, a flash,
  a particle), and keep a round to about 1–5 minutes.
- **Crisp and responsive.** Scale the canvas by devicePixelRatio. Keep the aspect ratio fixed and fit it to the screen
  on phones and desktops without scrolling during play. Support keyboard and touch (44px targets).
- **Text.** Norwegian UI, a Google Font (via fonts.googleapis.com) with system fallbacks. A "← Alle spill" link to `../../index.html`.
- **The news, clearly.** Copy the news markup and CSS from `games/2026-12-10-fiskelasset/` (`.pill`, `.layout`/`.col`, `.clip`,
  `.fact`, `.btns`/`.ghost`, Source Serif 4 for headlines, `--newsH` in the stage height) and fill in today's story:
  - a cream newspaper clipping ("Nyheten bak spillet": headline, 2–3 sentence summary, outlet · date, "Les saken →"; every link to the article opens in a new tab with `target="_blank" rel="noopener"`) beside
    the game on desktop, and below it on phones, where a one-line source pill also sits above the game;
  - an "I virkeligheten" box on the game-over screen that ties the player's result to the real story ("Du berget 18 av
    25 tonn. Det ekte vogntoget …"), with a "Les saken hos <outlet>" button next to the retry button.
- **Toppliste.** Every game uses the shared leaderboard in `games/leaderboard.js` (database side: `supabase/leaderboard.sql`).
  Load it with `<script src="../leaderboard.js"></script>` before the game script, then in the game's own script call
  `window.Leaderboard?.init({ game: '<slug>', format: n => fmt(n) + ' poeng' })` once (inside the game's scope, so `format` can use
  its helpers), `window.Leaderboard?.start()` when a round starts and `window.Leaderboard?.finish(Math.round(score))` in the
  game-over function (the `?.` keeps the game working if the script fails to load). The score must be a whole number where higher is better. The widget adds a nickname field and rank line above
  the "I virkeligheten" box and a "Toppliste" button in the header; check that the game-over screen still fits on a phone.
  It hides itself when Supabase isn't configured, so test it with a mocked `https://*.supabase.co/rest/v1/rpc/*` route.
- **Self-contained.** One HTML file plus `thumb.jpg`, and the shared `../leaderboard.js`. No other external assets or
  network requests besides Google Fonts, the leaderboard's calls to Supabase, and the GoatCounter visitor-stats script,
  which `tools/seo.js` adds to the `<!-- seo -->` block.
  Add a `<meta name="claude:search">` description after `<title>`.
- No real people's likenesses, no brand logos, no real company names as game elements.
