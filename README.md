# 📰🎮 Dagens nyhetsspill – Daily News Game

**▶ Play: [nyhetsspill.no](https://nyhetsspill.no/)**

A new little browser game every day, each one inspired by a story in that day's Norwegian news.
Icy roads become a sliding-car arcade game. Other stories might become a puzzle, a quiz or a rhythm game.
The topic and the game style change from day to day.

## The games

The full list, with the story behind each game, is in **[HISTORY.md](HISTORY.md)**.
The newest games are at the top of the [collection page](https://nyhetsspill.no/).

## How it's made

Every morning a scheduled [Claude Code](https://claude.com/claude-code) session:

1. reads the day's Norwegian news,
2. picks a story on a different kind of topic from the last few days, leaving out tragedies,
3. designs and builds a game in a style it hasn't used lately,
4. tests it in a headless browser and opens a pull request with a playable preview.

Each game is reviewed by a person before it's merged. Merging publishes it on GitHub Pages. The instructions the AI follows are in [CLAUDE.md](CLAUDE.md).

## About the games

- Each game is a **single HTML file**. Besides a web font from Google Fonts and the shared leaderboard, the only outside script is GoatCounter, which counts visits anonymously without cookies.
- They work on **desktop and mobile**, with keyboard and touch controls.
- The in-game text is **Norwegian**.
- High scores stay in your own browser (`localStorage`).
- The games are light-hearted takes on the news, not news reporting. Follow the source links in
  [HISTORY.md](HISTORY.md) for the actual stories.

## Repository layout

```
index.html                     the front page: a newspaper-style portal of all games
games/games.js                 the list of games the front page shows (newest first)
games/YYYY-MM-DD-<slug>/       one folder per game: index.html and a thumb.jpg screenshot
tools/thumb.js                 makes a game's thumbnail with a headless browser
HISTORY.md                     log of every game: date, story, topic, source and style
CLAUDE.md                      instructions and quality bar for the daily AI run
```

To play locally, clone the repo and open `index.html` in a browser.
