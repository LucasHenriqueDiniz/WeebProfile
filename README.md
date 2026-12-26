<div align='center'>
<img src='.github/assets/project-banner.svg' width='830' alt='WeebProfile — code, anime, music and gaming stats on your GitHub profile' />
</div>

# WeebProfile 🦀

A simple and customizable way to display code, anime, and music stats on your GitHub profile README — no GitHub Action or manual Gist setup required.

## 📝 Contents

- [How it works](#-how-it-works)
- [Available plugins](#-available-plugins)
- [Plugin gallery](#-plugin-gallery)
- [Contributing](#-contributing)
- [License](#-license)

## 🚀 How it works

1. Go to [weebprofile.lucashdo.com](https://weebprofile.lucashdo.com) and sign in (GitHub, Google or email).
2. Pick the plugins and sections you want, and customize the style (`default` or `terminal`) and colors.
3. The dashboard generates an SVG and hosts it for you — copy the markdown snippet it gives you.
4. Paste that snippet into your profile README (`github.com/<username>/<username>/README.md`).

Your SVG refreshes automatically on a schedule, and you can trigger a manual refresh from the dashboard at any time.

## 📦 Available plugins

| Plugin                                             | Category   | Description                                                  |
| -------------------------------------------------- | ---------- | ------------------------------------------------------------ |
| [GitHub](docs/plugins.md#github)                   | Coding     | Repositories, activity, contribution calendar, and more      |
| [Codeforces](docs/plugins.md#codeforces)           | Coding     | Competitive programming rating and stats                     |
| [Codewars](docs/plugins.md#codewars)               | Coding     | Kata solving stats and rank                                  |
| [LeetCode](docs/plugins.md#leetcode)               | Coding     | Problems solved, skills, languages, recent submissions       |
| [Stack Overflow](docs/plugins.md#stackoverflow)    | Coding     | Reputation, badges, and activity                             |
| [WakaTime](docs/plugins.md#wakatime)               | Coding     | Coding time by language, project, editor, and OS             |
| [Dev.to](docs/plugins.md#devto)                    | Coding     | Profile, recent articles, and top tags                       |
| [LastFM](docs/plugins.md#lastfm)                   | Music      | Recent tracks, top artists/albums/tracks (paid Last.fm Pro)  |
| [ListenBrainz](docs/plugins.md#listenbrainz)       | Music      | Recent tracks, top artists/albums/tracks (free, no key)      |
| [MyAnimeList](docs/plugins.md#myanimelist)         | Anime      | Anime/manga stats, favorites, and recent activity            |
| [AniList](docs/plugins.md#anilist)                 | Anime      | Stats, favorites, and currently watching (suspended for now) |
| [Steam](docs/plugins.md#steam)                     | Gaming     | Recent and most-played games, stats                          |
| [WoW Forever](docs/plugins.md#wow_forever)         | Gaming     | World of Warcraft: Forever character, gear, attributes       |
| [Chess](docs/plugins.md#chess)                     | Gaming     | Lichess or Chess.com ratings, results, recent games          |
| [About me](docs/plugins.md#about)                  | Profile    | Neofetch-style intro and link badges                         |
| [Websites](docs/plugins.md#websites)               | Profile    | Showcase your own sites with thumbnails                      |
| [Beach](docs/plugins.md#scene)                     | Profile    | Your name, GitHub year and projects drawn as a beach         |
| [16Personalities](docs/plugins.md#16personalities) | Profile    | Personality type badge                                       |
| [Lyfta](docs/plugins.md#lyfta)                     | Fitness    | Workout stats and recent exercises                           |
| [Duolingo](docs/plugins.md#duolingo)               | Languages  | Streaks, XP, and languages being learned                     |
| [Repository](docs/plugins.md#github_repo)          | Repository | Repository banner, stars, languages, and insights            |

See the [plugin gallery](docs/plugins.md) for a full preview of every section, in both `default` and `terminal` styles.

## 🖼️ Plugin gallery

Every plugin section, rendered in both styles, is in [`docs/plugins.md`](docs/plugins.md). It's generated straight from the same `svg-generator` used in production, so what you see there is what you'll get.

## 🤝 Contributing

If you are interested in contributing, the following resources may interest you:

- [🤖 Agent/architecture guide](/AGENTS.md) — monorepo layout, how plugins work, and conventions
- [📜 License](/LICENSE)

Use [`💬 issues`](https://github.com/LucasHenriqueDiniz/WeebProfile/issues) for feedback, feature suggestions, bug reports, or help.

## 📜 License

```
Apache License 2.0
Copyright (c) 2024-2026
```
