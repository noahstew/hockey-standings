"""Scoring and ranking rules. Pure functions: no network, no files.

A "team" is a dict using the NHL API's field names: teamAbbrev, conferenceName,
divisionName, gamesPlayed, wins, otLosses, regulationWins, points and goalDifferential.
"""


def points_3210(wins, regulation_wins, ot_losses):
    """3 for a regulation win, 2 for an OT/SO win, 1 for an OT/SO loss.

    ot_losses already includes shootout losses.
    """
    ot_wins = wins - regulation_wins
    return 3 * regulation_wins + 2 * ot_wins + ot_losses


def points_pct(points, games_played, max_points_per_game):
    """Share of available points earned. A team with no games gets 0.0."""
    if games_played == 0:
        return 0.0
    return points / (max_points_per_game * games_played)


def rank(teams, pct_key):
    """Return {team abbreviation: rank among these teams}, where 1 is best.

    Sorted by points percentage, then regulation wins, then goal differential.
    Teams still level after all three are ordered alphabetically, so that the
    output is the same on every run.
    """
    ordered = sorted(
        teams,
        key=lambda t: (
            -t[pct_key],
            -t["regulationWins"],
            -t["goalDifferential"],
            t["teamAbbrev"],
        ),
    )
    return {t["teamAbbrev"]: place for place, t in enumerate(ordered, start=1)}


def playoff_seeds(teams, pct_key):
    """Return {team abbreviation: seed} under the NHL's playoff format.

    The top three in each division are "D1" to "D3". Everyone else is ranked
    within their conference as "WC1", "WC2", "WC3" and so on.
    """
    seeds = {}
    for division in {team["divisionName"] for team in teams}:
        rivals = [team for team in teams if team["divisionName"] == division]
        for abbrev, place in rank(rivals, pct_key).items():
            if place <= 3:
                seeds[abbrev] = f"D{place}"

    for conference in {team["conferenceName"] for team in teams}:
        others = [
            team
            for team in teams
            if team["conferenceName"] == conference and team["teamAbbrev"] not in seeds
        ]
        for abbrev, place in rank(others, pct_key).items():
            seeds[abbrev] = f"WC{place}"

    return seeds


def makes_playoffs(seed):
    """Division top three and the first two wild cards get in."""
    return seed.startswith("D") or seed in ("WC1", "WC2")


def score_standings(teams):
    """Return a copy of each team with both systems' percentages and ranks.

    The result is sorted by 3-2-1-0 rank. A positive rank_change means the
    team moves up under 3-2-1-0.
    """
    scored = []
    for team in teams:
        new_points = points_3210(team["wins"], team["regulationWins"], team["otLosses"])
        scored.append(
            {
                **team,
                "points_3210": new_points,
                "official_points_pct": points_pct(team["points"], team["gamesPlayed"], 2),
                "points_pct_3210": points_pct(new_points, team["gamesPlayed"], 3),
            }
        )

    official_ranks = rank(scored, "official_points_pct")
    ranks_3210 = rank(scored, "points_pct_3210")
    for team in scored:
        abbrev = team["teamAbbrev"]
        team["official_rank"] = official_ranks[abbrev]
        team["rank_3210"] = ranks_3210[abbrev]
        team["rank_change"] = team["official_rank"] - team["rank_3210"]

    for division in {team["divisionName"] for team in scored}:
        rivals = [team for team in scored if team["divisionName"] == division]
        official_ranks = rank(rivals, "official_points_pct")
        ranks_3210 = rank(rivals, "points_pct_3210")
        for team in rivals:
            abbrev = team["teamAbbrev"]
            team["division_official_rank"] = official_ranks[abbrev]
            team["division_rank_3210"] = ranks_3210[abbrev]
            team["division_rank_change"] = official_ranks[abbrev] - ranks_3210[abbrev]

    official_seeds = playoff_seeds(scored, "official_points_pct")
    seeds_3210 = playoff_seeds(scored, "points_pct_3210")
    for team in scored:
        abbrev = team["teamAbbrev"]
        team["playoff_seed_official"] = official_seeds[abbrev]
        team["playoff_seed_3210"] = seeds_3210[abbrev]
        team["in_playoffs_official"] = makes_playoffs(official_seeds[abbrev])
        team["in_playoffs_3210"] = makes_playoffs(seeds_3210[abbrev])

    return sorted(scored, key=lambda t: t["rank_3210"])
