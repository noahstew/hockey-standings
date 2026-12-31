import { formatPct, type Team } from "@/lib/standings";

export type Column = {
  label: string;
  value: (team: Team) => number | string;
  show?: (team: Team) => React.ReactNode;
  lowFirst?: boolean; // sort direction on the first click
  highlight?: boolean; // the 3-2-1-0 numbers
};

export type Group = {
  title?: string;
  rows: Team[];
  cutAfter?: number; // draw the playoff line under this many rows
};

export type Sort = { label: string; ascending: boolean };

export const TEAM_COLUMN: Column = {
  label: "Team",
  value: (t) => t.teamAbbrev,
  show: (t) => (
    <abbr title={t.teamName} className="no-underline">
      {t.teamAbbrev}
    </abbr>
  ),
  lowFirst: true,
};

export const STAT_COLUMNS: Column[] = [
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

// Rank and team stay in view while the table scrolls sideways on a phone.
const STICKY = ["sticky left-0 z-10 w-14 min-w-14", "sticky left-14 z-10"];

/** One table. Headers sort it only when `onSort` is given. */
export default function StandingsTable(props: {
  name: string;
  columns: Column[];
  groups: Group[];
  sort?: Sort;
  onSort?: (column: Column) => void;
}) {
  const { columns, groups, sort, onSort } = props;

  return (
    <div className="mt-2 overflow-x-auto border-t-4 border-blue bg-white">
      <table aria-label={props.name} className="w-full border-collapse text-sm tabular-nums">
        <thead>
          <tr className="border-b border-ink">
            {columns.map((c, i) => {
              const active = c.label === sort?.label;
              const style = `condensed block w-full px-2.5 py-2 text-base ${i < 2 ? "text-left" : "text-right"} ${active ? "font-extrabold text-blue" : "font-semibold"}`;
              return (
                <th
                  key={c.label}
                  scope="col"
                  aria-sort={active ? (sort.ascending ? "ascending" : "descending") : undefined}
                  className={`whitespace-nowrap p-0 ${STICKY[i] ?? ""} ${c.highlight ? "bg-kick" : "bg-white"}`}
                >
                  {onSort ? (
                    <button type="button" onClick={() => onSort(c)} className={style}>
                      {c.label}
                      <span aria-hidden="true" className="inline-block w-3 text-xs">
                        {active ? (sort.ascending ? "↑" : "↓") : ""}
                      </span>
                    </button>
                  ) : (
                    <span className={style}>{c.label}</span>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        {groups.map((group, g) => (
          <tbody key={group.title ?? g}>
            {group.title && (
              <tr className="border-b border-line bg-ice">
                <th scope="colgroup" colSpan={columns.length} className="p-0 text-left">
                  <span className="condensed sticky left-0 inline-block px-2.5 py-1.5 text-base font-bold">
                    {group.title}
                  </span>
                </th>
              </tr>
            )}
            {group.rows.map((team, row) => (
              <tr
                key={team.teamAbbrev}
                className={row + 1 === group.cutAfter ? "border-b-4 border-fall" : "border-b border-line"}
              >
                {columns.map((c, i) => (
                  <td
                    key={c.label}
                    className={`whitespace-nowrap px-2.5 py-2 ${i < 2 ? "text-left" : "text-right"} ${onSort && i >= 2 ? "pr-5.5" : ""} ${i === 1 ? "condensed text-base font-bold" : ""} ${STICKY[i] ?? ""} ${c.highlight ? "bg-kick-soft font-semibold" : "bg-white"}`}
                  >
                    {c.show ? c.show(team) : c.value(team)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
