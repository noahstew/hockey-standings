import json

import pytest
import requests

import fetch
import nightly
from fetch import ValidationError, parse_standings, validate

DATE = "2026-12-30"


def api_row(number):
    """One team as the API sends it, with names nested."""
    return {
        "teamName": {"default": f"Team {number}"},
        "teamAbbrev": {"default": f"T{number:02}"},
        "conferenceName": "Western",
        "divisionName": "Pacific",
        "date": DATE,
        "seasonId": 20262027,
        "gamesPlayed": 40,
        "wins": 16,
        "losses": 20,
        "otLosses": 4,
        "regulationWins": 15,
        "points": 36,
        "goalFor": 101,
        "goalAgainst": 140,
        "goalDifferential": -39,
        "divisionSequence": number % 8 + 1,
        "wildcardSequence": 0,
    }


def payload():
    return {"standings": [api_row(n) for n in range(32)]}


def fake_api(standings):
    """Stand in for get_json: a season in progress, plus the given standings."""
    season = {"regularSeasonStartDate": "2026-09-29", "regularSeasonEndDate": "2027-04-10"}
    return lambda url: season if "/schedule/" in url else standings


def test_good_response_passes_and_names_are_flattened():
    teams = parse_standings(payload())

    validate(teams, DATE)

    assert teams[0]["teamAbbrev"] == "T00"
    assert teams[0]["teamName"] == "Team 0"


@pytest.mark.parametrize(
    "field, bad_value, message",
    [
        ("gamesPlayed", 41, "gamesPlayed"),
        ("points", 37, "points"),
        ("regulationWins", 17, "regulationWins > wins"),
        ("wins", None, "non-negative whole number"),
        ("date", "2026-12-29", "dated"),
        ("teamAbbrev", {"default": "T01"}, "not unique"),
    ],
)
def test_bad_values_fail_validation(field, bad_value, message):
    response = payload()
    response["standings"][0][field] = bad_value

    with pytest.raises(ValidationError, match=message):
        validate(parse_standings(response), DATE)


def test_wrong_number_of_teams_fails_validation():
    response = payload()
    response["standings"].pop()

    with pytest.raises(ValidationError, match="expected 32 teams, got 31"):
        validate(parse_standings(response), DATE)


@pytest.mark.parametrize("response", [{}, {"standings": None}, {"standings": [{}]}])
def test_unexpected_shape_fails_validation(response):
    with pytest.raises(ValidationError, match="unexpected response shape"):
        parse_standings(response)


def test_successful_run_writes_json(monkeypatch, tmp_path):
    monkeypatch.setattr(fetch, "get_json", fake_api(payload()))
    output = tmp_path / "standings.json"

    assert nightly.main(["--date", DATE], output=output) == 0

    written = json.loads(output.read_text())
    assert written["standings_date"] == DATE
    assert len(written["teams"]) == 32
    assert written["teams"][0]["points_3210"] == 51


def test_failed_validation_leaves_old_json_alone(monkeypatch, tmp_path):
    monkeypatch.setattr(fetch, "get_json", fake_api({"standings": []}))
    output = tmp_path / "standings.json"
    output.write_text("old data")

    assert nightly.main(["--date", DATE], output=output) == 1
    assert output.read_text() == "old data"


@pytest.mark.parametrize(
    "date, expected",
    [
        ("2026-09-28", False),  # preseason
        ("2026-09-29", True),  # opening day
        ("2027-04-10", True),  # last day
        ("2027-04-11", False),  # playoffs
    ],
)
def test_regular_season_boundaries(monkeypatch, date, expected):
    monkeypatch.setattr(fetch, "get_json", fake_api(None))

    assert fetch.in_regular_season(date) is expected


def test_off_season_run_succeeds_and_keeps_old_json(monkeypatch, tmp_path):
    monkeypatch.setattr(fetch, "get_json", fake_api(None))
    output = tmp_path / "standings.json"
    output.write_text("final standings")

    assert nightly.main(["--date", "2027-05-01"], output=output) == 0
    assert output.read_text() == "final standings"


def test_unreadable_schedule_fails_the_run(monkeypatch, tmp_path):
    monkeypatch.setattr(fetch, "get_json", lambda url: {})

    assert nightly.main(["--date", DATE], output=tmp_path / "standings.json") == 1


def test_get_json_retries_then_gives_up(monkeypatch):
    calls = []

    def fail(url, timeout):
        calls.append(url)
        raise requests.ConnectionError("down")

    monkeypatch.setattr(fetch.requests, "get", fail)

    with pytest.raises(requests.ConnectionError):
        fetch.get_json("https://example.invalid", wait=0)
    assert len(calls) == 3
