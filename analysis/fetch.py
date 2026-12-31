"""Calls to the public NHL web API, and validation of what comes back.

The API is unofficial and undocumented, so nothing it returns is trusted until
it has been checked.
"""

import time
from datetime import date as Date

import requests

STANDINGS_URL = "https://api-web.nhle.com/v1/standings/{date}"
SCHEDULE_URL = "https://api-web.nhle.com/v1/schedule/{date}"
TEAM_COUNT = 32

# Fields kept from each team. The names arrive nested, as {"default": "..."}.
TEXT_FIELDS = ["teamName", "teamAbbrev", "conferenceName", "divisionName", "date"]
COUNT_FIELDS = [
    "seasonId",
    "gamesPlayed",
    "wins",
    "losses",
    "otLosses",
    "regulationWins",
    "points",
    "goalFor",
    "goalAgainst",
    "divisionSequence",  # the NHL's own place within the division
    "wildcardSequence",  # 0 for a division's top three
]
OTHER_FIELDS = ["goalDifferential"]  # may be negative


class ValidationError(Exception):
    """The API response is missing something or does not add up."""


def get_json(url, attempts=3, timeout=15, wait=2):
    """GET a URL and decode its JSON, retrying with a growing pause."""
    for attempt in range(1, attempts + 1):
        try:
            response = requests.get(url, timeout=timeout)
            response.raise_for_status()
            return response.json()
        except (requests.RequestException, ValueError):
            if attempt == attempts:
                raise
            time.sleep(wait * attempt)


def in_regular_season(date):
    """True if `date` falls inside an NHL regular season.

    False all summer and during the playoffs, when the standings are frozen.
    """
    schedule = get_json(SCHEDULE_URL.format(date=date))
    try:
        start = Date.fromisoformat(schedule["regularSeasonStartDate"])
        end = Date.fromisoformat(schedule["regularSeasonEndDate"])
    except (KeyError, TypeError, ValueError) as error:
        raise ValidationError(f"unexpected schedule response: {error!r}") from error
    return start <= Date.fromisoformat(date) <= end


def parse_standings(payload):
    """Turn a standings response into a list of flat team dicts."""
    try:
        rows = payload["standings"]
        teams = []
        for row in rows:
            team = {}
            for field in TEXT_FIELDS:
                value = row[field]
                team[field] = value["default"] if isinstance(value, dict) else value
            for field in COUNT_FIELDS + OTHER_FIELDS:
                team[field] = row[field]
            teams.append(team)
    except (KeyError, TypeError) as error:
        raise ValidationError(f"unexpected response shape: {error!r}") from error
    return teams


def validate(teams, date, team_count=TEAM_COUNT):
    """Raise ValidationError, listing every problem, if the data is wrong."""
    if len(teams) != team_count:
        raise ValidationError(f"expected {team_count} teams, got {len(teams)}")
    if len({team["teamAbbrev"] for team in teams}) != team_count:
        raise ValidationError("team abbreviations are not unique")

    problems = []
    for t in teams:
        name = t["teamAbbrev"]
        if t["date"] != date:
            problems.append(f"{name}: dated {t['date']}, asked for {date}")
        if not all(isinstance(t[f], int) and t[f] >= 0 for f in COUNT_FIELDS):
            problems.append(f"{name}: a count is not a non-negative whole number")
            continue  # the sums below would be meaningless
        if not isinstance(t["goalDifferential"], int):
            problems.append(f"{name}: goalDifferential is not a whole number")
        if t["wins"] + t["losses"] + t["otLosses"] != t["gamesPlayed"]:
            problems.append(f"{name}: wins + losses + otLosses != gamesPlayed")
        if 2 * t["wins"] + t["otLosses"] != t["points"]:
            problems.append(f"{name}: 2 * wins + otLosses != points")
        if t["regulationWins"] > t["wins"]:
            problems.append(f"{name}: regulationWins > wins")

    if problems:
        raise ValidationError("; ".join(problems))


def fetch_standings(date):
    """Return validated standings including all games played on `date`."""
    teams = parse_standings(get_json(STANDINGS_URL.format(date=date)))
    validate(teams, date)
    return teams
