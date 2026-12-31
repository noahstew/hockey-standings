"""Pull and re-score the final standings for recent seasons.

Covers 2016-17 to 2025-26, leaving out 2019-20 and 2020-21: COVID changed their
schedules and playoff formats.

Run by hand from the repository root:  python analysis/history.py
Raw responses are cached in data/raw/, so a second run works offline.
"""

import json
from pathlib import Path

import pandas as pd

from fetch import STANDINGS_URL, get_json, parse_standings, validate
from nightly import build_output, write_json
from scoring import makes_playoffs

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "data" / "raw"
CSV_OUTPUT = ROOT / "data" / "history.csv"
JSON_OUTPUT = ROOT / "web" / "data" / "history.json"
SEASONS_URL = "https://api-web.nhle.com/v1/standings-season"

# Season id -> number of teams. Vegas joined in 2017 and Seattle in 2021.
SEASONS = {
    20162017: 30,
    20172018: 31,
    20182019: 31,
    20212022: 32,
    20222023: 32,
    20232024: 32,
    20242025: 32,
    20252026: 32,
}

def cached(name, url):
    """Return the JSON at `url`, saving it so it is only downloaded once."""
    path = CACHE / f"{name}.json"
    if path.exists():
        return json.loads(path.read_text())
    payload = get_json(url)
    write_json(payload, path)
    return payload


def made_playoffs_nhl(team):
    """Whether the NHL had this team in, using that season's real tiebreakers."""
    if team["wildcardSequence"] == 0:
        return True  # a division's top three
    return team["wildcardSequence"] <= 2


def season_name(season_id):
    """20252026 -> "2025-26"."""
    return f"{str(season_id)[:4]}-{str(season_id)[6:]}"


def load_season(date, team_count, payload):
    """Validate one season's final standings and re-score it.

    The result has the same shape as standings.json, so the site can show any
    season the same way. The NHL side of the playoff field is what really
    happened, using that season's own tiebreakers.
    """
    teams = parse_standings(payload)
    validate(teams, date, team_count)
    season = build_output(teams, date)

    wildcard = {t["teamAbbrev"]: t["wildcardSequence"] for t in teams}
    sequence = {t["teamAbbrev"]: t["divisionSequence"] for t in teams}
    for team in season["teams"]:
        abbrev = team["teamAbbrev"]
        # A wild card number of 0 means a top-three place in the division.
        seed = f"WC{wildcard[abbrev]}" if wildcard[abbrev] else f"D{sequence[abbrev]}"
        team["playoff_seed_official"] = seed
        team["in_playoffs_official"] = makes_playoffs(seed)
    return season


def check_field_size(season):
    """Both systems must put exactly 16 teams in, or something is wrong."""
    for key in ("in_playoffs_official", "in_playoffs_3210"):
        count = sum(team[key] for team in season["teams"])
        if count != 16:
            raise ValueError(f"{season['standings_date']}: {key} has {count} teams, not 16")


def csv_rows(name, date, season):
    return [{"season": name, "through": date, **team} for team in season["teams"]]


def main():
    dates = {
        s["id"]: s["standingsEnd"] for s in cached("seasons", SEASONS_URL)["seasons"]
    }
    every_row, seasons = [], []
    for season_id, team_count in SEASONS.items():
        date = dates[season_id]
        payload = cached(f"standings-{date}", STANDINGS_URL.format(date=date))
        season = load_season(date, team_count, payload)
        check_field_size(season)
        name = season_name(season_id)
        every_row += csv_rows(name, date, season)
        seasons.append({"season": name, **season})

    CSV_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    pd.DataFrame(every_row).round(4).to_csv(CSV_OUTPUT, index=False)
    write_json({"seasons": seasons[::-1]}, JSON_OUTPUT)  # newest first
    print(f"Wrote {len(seasons)} seasons, {len(every_row)} team-seasons")


if __name__ == "__main__":
    main()
