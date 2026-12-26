<img src=".github/assets/project-banner.svg" width="100%" alt="WeebProfile: code, anime, music and gaming stats for your GitHub profile README" />

# WeebProfile

**[weebprofile.lucashdo.com](https://weebprofile.lucashdo.com)** · Cards for your GitHub profile with your code, anime, music and games. You build them on a website, paste one line in your README, and they keep themselves up to date. There is no GitHub Action to set up and nothing to host.

<table>
  <tr>
    <td width="33%" valign="top"><img src="weeb-dashboard/public/previews/github/default/isocalendar.svg" width="100%" alt="GitHub: the year of contributions as an isometric calendar"><br><br><img src="weeb-dashboard/public/previews/github/default/code_habits.svg" width="100%" alt="GitHub: commits by hour, by weekday and by language"></td>
    <td width="33%" valign="top"><img src="weeb-dashboard/public/previews/myanimelist/default/character_favorites.svg" width="100%" alt="MyAnimeList: favorite characters"><br><br><img src="weeb-dashboard/public/previews/myanimelist/default/statistics.svg" width="100%" alt="MyAnimeList: anime and manga statistics"><br><br><img src="weeb-dashboard/public/previews/duolingo/default/current_streak.svg" width="100%" alt="Duolingo: current streak"></td>
    <td width="33%" valign="top"><img src="weeb-dashboard/public/previews/listenbrainz/default/top_artists.svg" width="100%" alt="ListenBrainz: most played artists"><br><br><img src="weeb-dashboard/public/previews/steam/default/recent_games.svg" width="100%" alt="Steam: recently played games"></td>
  </tr>
</table>

These are real cards with example data. [The gallery](docs/plugins.md) shows all of them, in the two styles: `default`, as above, and `terminal`.

## Using it

1. Sign in at [weebprofile.lucashdo.com](https://weebprofile.lucashdo.com) with GitHub, Google or email.
2. Pick the cards, the style and the colors.
3. Copy the line of Markdown it gives you.
4. Paste it in the README of your profile, which lives in the repository with your own username: `github.com/<username>/<username>`.

The cards are refreshed on a schedule, and the dashboard has a button to refresh them at once.

## What it can show

|                 |                                                                                                                                                                                                                                                                                                                                    |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Code            | [GitHub](docs/plugins.md#github), [a single repository](docs/plugins.md#github_repo), [WakaTime](docs/plugins.md#wakatime), [LeetCode](docs/plugins.md#leetcode), [Codeforces](docs/plugins.md#codeforces), [Codewars](docs/plugins.md#codewars), [Stack Overflow](docs/plugins.md#stackoverflow), [Dev.to](docs/plugins.md#devto) |
| Anime and manga | [MyAnimeList](docs/plugins.md#myanimelist), [AniList](docs/plugins.md#anilist) (suspended for now)                                                                                                                                                                                                                                 |
| Music           | [ListenBrainz](docs/plugins.md#listenbrainz), [Last.fm](docs/plugins.md#lastfm) (needs their paid plan)                                                                                                                                                                                                                            |
| Games           | [Steam](docs/plugins.md#steam), [chess](docs/plugins.md#chess) on Lichess or Chess.com, [WoW Forever](docs/plugins.md#wow_forever)                                                                                                                                                                                                 |
| You             | [About me](docs/plugins.md#about), [your websites](docs/plugins.md#websites), [Duolingo](docs/plugins.md#duolingo), [workouts](docs/plugins.md#lyfta) from Lyfta, [16Personalities](docs/plugins.md#16personalities)                                                                                                               |

## Running it

With Node and pnpm:

```bash
pnpm install
pnpm dev                              # the site and the card generator
pnpm --filter @weeb/debug-tool dev    # see each card while you change it
```

## How it was made

Each card is a React component in `weeb-plugins`. A Cloudflare Worker, in `svg-generator`, fetches the data and turns the component into an SVG without a browser. The site, in `weeb-dashboard`, is where people build theirs.

[AGENTS.md](AGENTS.md) explains the structure and how to add a plugin, in Portuguese. Ideas and problems go in the [issues](https://github.com/LucasHenriqueDiniz/WeebProfile/issues).

## License

[Apache 2.0](LICENSE)
