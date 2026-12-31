"use client";

import { useState } from "react";
import { formatPct, type Team } from "@/lib/standings";

type Column = {
  label: string;
  value: (team: Team) => number | string;
  show?: (team: Team) => React.ReactNode;
  lowFirst?: boolean; // sort direction on the first click
  highlight?: boolean; // the 3-2-1-0 numbers
};

function RankChange({ change }: { change: number }) {
  if (change === 0) {
    return <span className="text-muted">0</span>;
  }
  const up = change > 0;
  return (
    <span className={`font-semibold ${up ? "text-rise" : "text-fall"}`}>
      <span aria-hidden="true">{up ? "▲ +" : "▼ −"}</span>
      <span className="sr-only">{up ? "up " : "down "}</span>
      {Math.abs(change)}
    </span>
  );
}

type View = "League" | "Division";

// Rank and change mean something different in each view; the rest is shared.
function columnsFor(view: View): Column[] {
  const rankKey = view === "League" ? "rank_3210" : "division_rank_3210";
  const changeKey = view === "League" ? "rank_change" : "division_rank_change";

  return [
    { label: "Rank", value: (t) => t[rankKey], lowFirst: true },
    {
      label: "Team",
      value: (t) => t.teamAbbrev,
      show: (t) => <abbr title={t.teamName} className="no-underline">{t.teamAbbrev}</abbr>,
      lowFirst: true,
    },
    {
      label: "Change",
      value: (t) => t[changeKey],
      show: (t) => <RankChange change={t[changeKey]} />,
    },
    { label: "GP", value: (t) => t.gamesPlayed },
    { label: "Reg W", value: (t) => t.regulationWins },
    { label: "OT/SO W", value: (t) => t.wins - t.regulationWins },
    { label: "OT/SO L", value: (t) => t.otLosses },
    { label: "L", value: (t) => t.losses },
    { label: "NHL pts", value: (t) => t.points },
    { label: "3-2-1-0 pts", value: (t) => t.points_3210, highlight: true },
    { label: "NHL pct", value: (t) => t.official_points_pct, show: (t) => formatPct(t.official_points_pct) },
    {
      label: "3-2-1-0 pct",
      value: (t) => t.points_pct_3210,
      show: (t) => formatPct(t.points_pct_3210),
      highlight: true,
    },
  ];
}

const VIEWS: View[] = ["League", "Division"];
const CONFERENCES = ["All", "Eastern", "Western"];

// Rank and team stay in view while the table scrolls sideways on a phone.
const STICKY = ["sticky left-0 z-10 w-14 min-w-14", "sticky left-14 z-10"];

function Toggle<T extends string>(props: {
  label: string;
  options: T[];
  selected: T;
  onSelect: (option: T) => void;
}) {
  return (
    <div role="group" aria-label={props.label} className="flex gap-2">
      {props.options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={props.selected === option}
          onClick={() => props.onSelect(option)}
          className="rounded-full border border-blue px-4 py-1.5 text-sm font-semibold text-blue aria-pressed:bg-blue aria-pressed:text-white"
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export default function StandingsTable({ teams }: { teams: Team[] }) {
  const [view, setView] = useState<View>("League");
  const [conference, setConference] = useState("All");
  const [sort, setSort] = useState({ label: "Rank", ascending: true });

  const columns = columnsFor(view);
  const column = columns.find((c) => c.label === sort.label)!;
  const rows = teams
    .filter((t) => conference === "All" || t.conferenceName === conference)
    .sort((a, b) => {
      const x = column.value(a);
      const y = column.value(b);
      const order = x < y ? -1 : x > y ? 1 : 0;
      // Level teams stay in 3-2-1-0 order whichever way the column is sorted.
      return (sort.ascending ? order : -order) || a.rank_3210 - b.rank_3210;
    });

  // Eastern divisions first, then alphabetical.
  const divisions = [...new Set(
    [...rows]
      .sort((a, b) =>
        `${a.conferenceName} ${a.divisionName}`.localeCompare(`${b.conferenceName} ${b.divisionName}`),
      )
      .map((t) => t.divisionName),
  )];

  function sortBy(next: Column) {
    setSort({
      label: next.label,
      ascending: next.label === sort.label ? !sort.ascending : Boolean(next.lowFirst),
    });
  }

  function table(tableRows: Team[], name: string) {
    return (
      <div className="mt-4 overflow-x-auto border-t-4 border-blue bg-white">
        <table aria-label={name} className="w-full border-collapse text-sm tabular-nums">
          <thead>
            <tr className="border-b border-ink">
              {columns.map((c, i) => {
                const active = c.label === sort.label;
                return (
                  <th
                    key={c.label}
                    scope="col"
                    aria-sort={active ? (sort.ascending ? "ascending" : "descending") : undefined}
                    className={`whitespace-nowrap p-0 ${STICKY[i] ?? ""} ${c.highlight ? "bg-kick" : "bg-white"}`}
                  >
                    <button
                      type="button"
                      onClick={() => sortBy(c)}
                      className={`condensed w-full px-2.5 py-2 text-base ${i < 2 ? "text-left" : "text-right"} ${active ? "font-extrabold text-blue" : "font-semibold"}`}
                    >
                      {c.label}
                      <span aria-hidden="true" className="inline-block w-3 text-xs">
                        {active ? (sort.ascending ? "↑" : "↓") : ""}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {tableRows.map((team) => (
              <tr key={team.teamAbbrev} className="border-b border-line">
                {columns.map((c, i) => (
                  <td
                    key={c.label}
                    className={`whitespace-nowrap px-2.5 py-2 ${i < 2 ? "text-left" : "pr-5.5 text-right"} ${i === 1 ? "condensed text-base font-bold" : ""} ${STICKY[i] ?? ""} ${c.highlight ? "bg-kick-soft font-semibold" : "bg-white"}`}
                  >
                    {c.show ? c.show(team) : c.value(team)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <>
      <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
        <Toggle label="Group by" options={VIEWS} selected={view} onSelect={setView} />
        <Toggle label="Conference" options={CONFERENCES} selected={conference} onSelect={setConference} />
      </div>

      {view === "League"
        ? table(rows, "League standings")
        : divisions.map((division) => (
            <div key={division}>
              <h3 className="condensed mt-6 text-2xl font-bold">{division}</h3>
              {table(rows.filter((t) => t.divisionName === division), `${division} Division`)}
            </div>
          ))}
    </>
  );
}
