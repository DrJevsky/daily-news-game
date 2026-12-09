# 📰🎮 Dagens nyhetsspill – Daily News Game

**▶ Play: [drjevsky.github.io/daily-news-game](https://drjevsky.github.io/daily-news-game/)**

A new little browser game every day, each one inspired by a story in that day's Norwegian news.
Icy roads become a sliding-car arcade game. Other stories might become a puzzle, a quiz or a rhythm game.
The topic and the game style change from day to day.

## The games

The full list, with the story behind each game, is in **[HISTORY.md](HISTORY.md)**.
The newest games are at the top of the [collection page](https://drjevsky.github.io/daily-news-game/).

## How it's made

Every morning a scheduled [Claude Code](https://claude.com/claude-code) session:

1. reads the day's Norwegian news,
2. picks a story on a different kind of topic from the last few days, leaving out tragedies,
3. designs and builds a game in a style it hasn't used lately,
4. tests it in a headless browser, adds it to the collection and pushes it here.

GitHub Pages publishes it automatically. The instructions the AI follows are in [CLAUDE.md](CLAUDE.md).

## About the games

- Each game is a **single HTML file** with no dependencies, downloads or tracking.
- They work on **desktop and mobile**, with keyboard and touch controls.
- The in-game text is **Norwegian**.
- High scores stay in your own browser (`localStorage`).
- The games are light-hearted takes on the news, not news reporting. Follow the source links in
  [HISTORY.md](HISTORY.md) for the actual stories.

## Repository layout

```
index.html                     collection page (the site's front page)
games/YYYY-MM-DD-<slug>/       one folder per game, each with its own index.html
HISTORY.md                     log of every game: date, story, topic and style
CLAUDE.md                      instructions for the daily AI run
```

To play locally, clone the repo and open `index.html` in a browser.
