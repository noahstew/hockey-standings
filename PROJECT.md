# NHL 3-2-1-0 Standings

Build a small public site that re-scores the NHL standings under a 3-2-1-0 points system, updates every night, and shows how the standings and playoff field would differ.

Portfolio project for a hockey analytics job application. Keep it small, correct, and easy for me to explain in an interview. Readable code beats clever code.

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

Use `regulationWins`, not `regulationPlusOtWins`. `otLosses` already includes shootout losses, so do not add `shootoutLosses`.

**Test case (Calgary, after games of 2026-12-30):** 40 GP, 16 W, 15 regulation wins, 20 L, 4 OTL. Official points = 36. 3-2-1-0 points = 3(15) + 2(1) + 4 = **51**, and percentage = 51/120 = **0.425**.

## Stack

- **Analysis:** Python, requests, pandas, pytest
- **Site:** Next.js (App Router), TypeScript, Tailwind
- **Nightly job:** GitHub Actions
- **Hosting:** Vercel, connected to the GitHub repo

No database, API routes, auth, or Vercel Cron. Python writes JSON, the site reads it at build time.

```
GitHub Actions (nightly) -> Python fetches and scores -> commits JSON -> Vercel redeploys
```

## Layout

```
analysis/
  fetch.py        # API calls, retries, validation
  scoring.py      # pure functions, no network
  nightly.py      # writes web/data/standings.json
  history.py      # past seasons, run by hand
  tests/
  requirements.txt
data/raw/         # cached historical responses for history.py
web/              # Next.js app (Vercel root directory)
  data/standings.json
  data/history.json
.github/workflows/nightly.yml
README.md
```

## Data source

Public NHL web API. No key, but unofficial and undocumented, so validate responses.

- Current: `https://api-web.nhle.com/v1/standings/now` (follow redirects)
- By date: `https://api-web.nhle.com/v1/standings/YYYY-MM-DD`
- Season start and end dates: `https://api-web.nhle.com/v1/standings-season`

Teams are expected in a `standings` array. Fields used: `teamName`, `teamAbbrev`, `teamLogo`, `conferenceName`, `divisionName`, `gamesPlayed`, `wins`, `losses`, `otLosses`, `regulationWins`, `points`, `pointPctg`, `goalDifferential`, `date`, `seasonId`. Names may be nested as `{ "default": "..." }`.

**Inspect a live response before writing the parser**, and check that historical dates also include `regulationWins`.

## Part 1: Nightly standings

`nightly.py` should:

1. Fetch current standings, with a timeout and retries.
2. Validate: 32 teams; `wins + losses + otLosses == gamesPlayed`; `2 * wins + otLosses == points`; `regulationWins <= wins`.
3. Calculate 3-2-1-0 points and percentage.
4. Rank teams league-wide under both systems **by points percentage**, since teams have played different numbers of games. Break ties by regulation wins, then goal differential.
5. Calculate `rank_change = official_rank - rank_3210` (positive means the team moves up).
6. Write `standings.json` with the standings date and all teams.

If validation fails, exit with an error and leave the old JSON alone. Never publish bad data.

## Part 2: The site

One page, good on mobile:

1. One-sentence explanation and "Updated through games of {date}".
2. Tonight's headline, generated from the data: the biggest riser and faller.
3. Sortable table: 3-2-1-0 rank, team, GP, regulation wins, OT/SO wins, OT/SO losses, losses, official points, 3-2-1-0 points, both percentages, rank change. Conference filter.
4. Link to the GitHub repo and a note that the site is unofficial and not affiliated with the NHL.

Show rank change with a sign or arrow as well as colour. Use team abbreviations as text; do not ship NHL or team logos.

## Nightly update

`.github/workflows/nightly.yml`:

- `schedule: "17 10 * * *"` (UTC, 4:17 a.m. in Regina, after West Coast games) plus `workflow_dispatch` for manual runs.
- `permissions: contents: write`.
- Install Python, run pytest, run `nightly.py`.
- Commit and push **only if** `standings.json` changed.
- Use my GitHub name and email as the commit author so Vercel ties the commit to my account.

A second workflow runs pytest and `next build` on pull requests.

## Deploying

1. Push to a **public** GitHub repo.
2. In Vercel, import the repo and set **Root Directory** to `web`.
3. Every push to `main`, including the nightly one, then triggers a production deploy.

Ask me before creating the repo, the Vercel project, or anything that costs money.

## Done when

- [ ] The Calgary test case passes, plus tests for zero games and failed validation
- [ ] The site is live on Vercel
- [ ] A manual workflow run updates the data and triggers a deploy
- [ ] A scheduled run has worked overnight
- [ ] The README has the method, limits, and live link

## Build order

Work in this order and stop after each step so I can review:

1. `scoring.py` and tests
2. `fetch.py` and `nightly.py`
3. The site
4. Deploy and the nightly workflow
