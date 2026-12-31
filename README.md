# NHL 3-2-1-0 Standings

The NHL standings re-scored so that a regulation win is worth three points, updated every night.

**Live site: https://hockey-standings.vercel.app**

The site has two tabs: **Standings** (wild card, division and league views, for this season or a past one) and **How it works**.

## The question

> At mid-season, does 3-2-1-0 points percentage predict the rest of a team's season better than the NHL's official points percentage?

**Result: not yet run.** The site publishes current and past standings re-scored; the prediction study is still to come.

## The two systems

| Result                    | NHL | 3-2-1-0 |
| ------------------------- | --- | ------- |
| Regulation win            | 2   | 3       |
| Overtime or shootout win  | 2   | 2       |
| Overtime or shootout loss | 1   | 1       |
| Regulation loss           | 0   | 0       |

```
points_3210     = 3 * regulationWins + 2 * (wins - regulationWins) + otLosses
points_pct_3210 = points_3210 / (3 * gamesPlayed)
```

`otLosses` already includes shootout losses.

Worked example, Calgary after games of 2026-12-30: 40 games, 16 wins (15 in regulation), 20 losses, 4 overtime losses. The NHL gives 36 points (.450). Under 3-2-1-0 it is 3(15) + 2(1) + 4 = 51 points (.425).

Teams are ranked by points percentage, because they have played different numbers of games. Ties go to regulation wins, then goal differential. These are not the NHL's playoff tiebreakers.

## Playoff format

The top three teams in each division get in, plus two wild cards in each conference.

`analysis/history.py` re-scores the final standings from 2016-17 to 2025-26 under both systems. It leaves out 2019-20 and 2020-21, when COVID changed the schedule and playoff format. It writes one row per team-season to `data/history.csv`, and the same seasons to `web/data/history.json` for the site's season picker. The NHL playoff field comes from the league's own ordering, so it uses each season's real tiebreakers; the 3-2-1-0 field uses points percentage, regulation wins, then goal differential.

## Planned study method

- **Seasons:** 2021-22 to 2025-26.
- **Snapshot:** standings on January 15.
- **Predictors:** NHL points percentage and 3-2-1-0 points percentage at the snapshot, each in its own simple linear regression.
- **Target:** goal differential per game after the snapshot, which favours neither system.
- **Test:** hold out one season at a time and compare mean absolute error with a baseline that always predicts the training average.

## Limits

- Five seasons is only about 160 team-seasons.
- Teams play to the current rules. Under 3-2-1-0 they might play differently late in tied games, so this re-scores history and does not simulate it.

## How it works

```
GitHub Actions (nightly) -> Python fetches and scores -> commits JSON -> Vercel redeploys
```

There is no database or API. Python writes `web/data/standings.json`, and the Next.js site reads it at build time.

| Path | What it does |
| ---- | ------------ |
| `analysis/scoring.py` | Points, percentages and ranks. Pure functions. |
| `analysis/fetch.py` | NHL API calls, retries and validation. |
| `analysis/nightly.py` | Writes `standings.json`. |
| `analysis/history.py` | Past seasons and playoff fields, run by hand. |
| `analysis/tests/` | pytest tests. |
| `web/` | Next.js, TypeScript and Tailwind site. |
| `.github/workflows/` | Nightly update, and tests plus build on pull requests. |

## Run it locally

Needs Python 3.12 or newer and Node 24.

```sh
python3 -m venv .venv
.venv/bin/pip install -r analysis/requirements.txt
.venv/bin/pytest                        # tests
.venv/bin/python analysis/nightly.py    # refresh the standings
.venv/bin/python analysis/history.py    # rebuild the past seasons

cd web
npm ci
npm run dev                             # http://localhost:3000
```

## Nightly update

The workflow runs at 10:17 UTC (4:17 a.m. in Regina), after the West Coast games. It can also be run by hand from the Actions tab.

- It asks for **yesterday's** standings. The API stamps its response with whatever date is requested, so asking for today would mislabel last night's results.
- Outside the regular season (summer and playoffs) it does nothing.
- It publishes only data that passes validation: 32 teams, wins + losses + OT losses = games played, 2 × wins + OT losses = points, and regulation wins no greater than wins. Otherwise the run fails and the old data stays.
- It commits only when the data changes.

GitHub turns off scheduled workflows in a public repo after 60 days without activity. After a summer off, check the Actions tab and re-enable it if needed.

## Data

Standings and season dates come from the public NHL web API (`api-web.nhle.com`). It is unofficial and undocumented, so every response is checked before use.

This is an unofficial project. It is not affiliated with or endorsed by the NHL.
