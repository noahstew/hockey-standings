"""Fetch last night's standings, re-score them and write standings.json.

Run from the repository root:  python analysis/nightly.py
"""

import argparse
import json
import sys
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

from fetch import ValidationError, fetch_standings, in_regular_season
from scoring import score_standings

OUTPUT = Path(__file__).resolve().parent.parent / "web" / "data" / "standings.json"

OUTPUT_FIELDS = [
    "teamAbbrev",
    "teamName",
    "conferenceName",
    "divisionName",
    "gamesPlayed",
    "wins",
    "regulationWins",
    "otLosses",
    "losses",
    "goalFor",
    "goalAgainst",
    "goalDifferential",
    "points",
    "points_3210",
    "official_points_pct",
    "points_pct_3210",
    "official_rank",
    "rank_3210",
    "rank_change",
    "division_official_rank",
    "division_rank_3210",
    "division_rank_change",
    "playoff_seed_official",
    "playoff_seed_3210",
    "in_playoffs_official",
    "in_playoffs_3210",
]


def yesterday():
    """Yesterday in Regina: the most recent day whose games are all over.

    The API echoes back whatever date it is asked for, so asking for today
    would label last night's results with a day that has not been played.
    """
    today = datetime.now(ZoneInfo("America/Regina")).date()
    return (today - timedelta(days=1)).isoformat()


def build_output(teams, date):
    return {
        "standings_date": date,
        "season_id": teams[0]["seasonId"],
        "teams": [
            {field: team[field] for field in OUTPUT_FIELDS}
            for team in score_standings(teams)
        ],
    }


def write_json(data, path):
    """Write via a temporary file, so a crash cannot leave half a file."""
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(data, indent=2) + "\n")
    temporary.replace(path)


def main(argv=None, output=OUTPUT):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", default=yesterday(), help="YYYY-MM-DD")
    date = parser.parse_args(argv).date

    try:
        if not in_regular_season(date):
            print(f"{date} is outside the regular season, so nothing to update.")
            return 0
        teams = fetch_standings(date)
    except (ValidationError, requests.RequestException, ValueError) as error:
        print(f"Not updating {output.name} for {date}: {error}", file=sys.stderr)
        return 1

    write_json(build_output(teams, date), output)
    print(f"Wrote {len(teams)} teams through games of {date} to {output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
