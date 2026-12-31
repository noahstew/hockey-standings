import pytest

from scoring import playoff_seeds, points_3210, points_pct, rank, score_standings


def make_team(abbrev, wins, regulation_wins, losses, ot_losses, goal_diff=0, division="Pacific"):
    return {
        "teamAbbrev": abbrev,
        "conferenceName": "Western",
        "divisionName": division,
        "gamesPlayed": wins + losses + ot_losses,
        "wins": wins,
        "regulationWins": regulation_wins,
        "losses": losses,
        "otLosses": ot_losses,
        "points": 2 * wins + ot_losses,
        "goalDifferential": goal_diff,
    }


def test_calgary_after_games_of_2026_12_30():
    calgary = make_team("CGY", wins=16, regulation_wins=15, losses=20, ot_losses=4)

    [scored] = score_standings([calgary])

    assert scored["gamesPlayed"] == 40
    assert scored["points"] == 36
    assert scored["points_3210"] == 51
    assert scored["points_pct_3210"] == pytest.approx(0.425)
    assert scored["official_points_pct"] == pytest.approx(0.45)


@pytest.mark.parametrize(
    "wins, regulation_wins, ot_losses, expected",
    [
        (1, 1, 0, 3),  # regulation win
        (1, 0, 0, 2),  # overtime or shootout win
        (0, 0, 1, 1),  # overtime or shootout loss
        (0, 0, 0, 0),  # regulation loss
    ],
)
def test_points_for_each_result(wins, regulation_wins, ot_losses, expected):
    assert points_3210(wins, regulation_wins, ot_losses) == expected


def test_zero_games_scores_zero_instead_of_dividing_by_zero():
    team = make_team("NEW", wins=0, regulation_wins=0, losses=0, ot_losses=0)

    [scored] = score_standings([team])

    assert points_pct(0, 0, 3) == 0.0
    assert scored["points_3210"] == 0
    assert scored["official_points_pct"] == 0.0
    assert scored["points_pct_3210"] == 0.0


def test_ranks_by_percentage_not_total_points():
    more_points = make_team("AAA", wins=6, regulation_wins=6, losses=6, ot_losses=0)
    better_pct = make_team("BBB", wins=5, regulation_wins=5, losses=1, ot_losses=0)

    assert rank([more_points, better_pct], "points") == {"AAA": 1, "BBB": 2}
    scored = score_standings([more_points, better_pct])
    assert [t["teamAbbrev"] for t in scored] == ["BBB", "AAA"]


def test_tie_broken_by_regulation_wins_then_goal_differential():
    teams = [
        {"teamAbbrev": "LOW", "pct": 0.5, "regulationWins": 9, "goalDifferential": 30},
        {"teamAbbrev": "MID", "pct": 0.5, "regulationWins": 10, "goalDifferential": -5},
        {"teamAbbrev": "TOP", "pct": 0.5, "regulationWins": 10, "goalDifferential": 5},
    ]

    assert rank(teams, "pct") == {"TOP": 1, "MID": 2, "LOW": 3}


def test_positive_rank_change_means_team_moves_up():
    # Same record, so level on official points; REG won more in regulation.
    overtime_team = make_team("OTW", wins=10, regulation_wins=2, losses=10, ot_losses=0)
    regulation_team = make_team("REG", wins=9, regulation_wins=9, losses=11, ot_losses=0)

    scored = {t["teamAbbrev"]: t for t in score_standings([overtime_team, regulation_team])}

    assert scored["REG"]["official_rank"] == 2
    assert scored["REG"]["rank_3210"] == 1
    assert scored["REG"]["rank_change"] == 1
    assert scored["OTW"]["rank_change"] == -1


def test_division_ranks_only_compare_teams_in_the_same_division():
    teams = [
        make_team("BIG", wins=20, regulation_wins=20, losses=0, ot_losses=0, division="Central"),
        make_team("OTW", wins=10, regulation_wins=2, losses=10, ot_losses=0),
        make_team("REG", wins=9, regulation_wins=9, losses=11, ot_losses=0),
    ]

    scored = {t["teamAbbrev"]: t for t in score_standings(teams)}

    assert scored["REG"]["rank_3210"] == 2
    assert scored["REG"]["division_official_rank"] == 2
    assert scored["REG"]["division_rank_3210"] == 1
    assert scored["REG"]["division_rank_change"] == 1
    assert scored["BIG"]["division_rank_3210"] == 1


def test_playoff_seeds_take_three_per_division_then_two_wild_cards():
    # Central is much stronger than Pacific, so both wild cards come from it.
    central = [
        {"teamAbbrev": f"C{n}", "conferenceName": "Western", "divisionName": "Central",
         "pct": 0.9 - n / 100, "regulationWins": 0, "goalDifferential": 0}
        for n in range(1, 7)
    ]
    pacific = [
        {**team, "teamAbbrev": f"P{n}", "divisionName": "Pacific", "pct": 0.5 - n / 100}
        for n, team in enumerate(central, start=1)
    ]

    seeds = playoff_seeds(central + pacific, "pct")

    assert [seeds[f"C{n}"] for n in range(1, 7)] == ["D1", "D2", "D3", "WC1", "WC2", "WC3"]
    assert [seeds[f"P{n}"] for n in range(1, 5)] == ["D1", "D2", "D3", "WC4"]


def test_input_is_not_modified():
    team = make_team("CGY", wins=16, regulation_wins=15, losses=20, ot_losses=4)
    original = dict(team)

    score_standings([team])

    assert team == original
