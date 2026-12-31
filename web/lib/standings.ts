// Types and formatting for data/standings.json, which analysis/nightly.py writes.

export type Team = {
  teamAbbrev: string;
  teamName: string;
  conferenceName: string;
  divisionName: string;
  gamesPlayed: number;
  wins: number;
  regulationWins: number;
  otLosses: number;
  losses: number;
  goalDifferential: number;
  points: number;
  points_3210: number;
  official_points_pct: number;
  points_pct_3210: number;
  official_rank: number;
  rank_3210: number;
  rank_change: number;
  division_official_rank: number;
  division_rank_3210: number;
  division_rank_change: number;
  playoff_seed_official: string;
  playoff_seed_3210: string;
  in_playoffs_official: boolean;
  in_playoffs_3210: boolean;
};

export type Season = {
  season: string; // "2025-26"
  standings_date: string;
  teams: Team[];
};

/** 0.425 -> ".425", the way hockey writes percentages. */
export function formatPct(pct: number): string {
  return pct.toFixed(3).replace(/^0/, "");
}

/** "2026-12-30" -> "December 30, 2026", the same in every time zone. */
export function formatDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Teams with the largest move in one direction (1 = up, -1 = down).
 * Several teams can be tied; the list is empty if nobody moved that way.
 */
export function biggestMovers(teams: Team[], direction: 1 | -1): Team[] {
  const largest = Math.max(0, ...teams.map((t) => t.rank_change * direction));
  if (largest === 0) return [];
  return teams.filter((t) => t.rank_change * direction === largest);
}
