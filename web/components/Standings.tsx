"use client";

import { useState } from "react";
import Movers from "@/components/Movers";
import StandingsTable, {
  STAT_COLUMNS,
  TEAM_COLUMN,
  type Column,
  type Sort,
} from "@/components/StandingsTable";
import { formatDate, type Season, type Team } from "@/lib/standings";

type View = "Wild card" | "Division" | "League";

const VIEWS: View[] = ["Wild card", "Division", "League"];
const CONFERENCES = ["All", "Eastern", "Western"];

const DESCRIPTIONS: Record<View, string> = {
  "Wild card":
    "Seeded by 3-2-1-0: the top three in each division, then two wild cards in each conference. Teams above the red line are in. The last column marks where NHL points would disagree.",
  Division: "Rank and change compare teams within each division.",
  League: "Rank and change compare teams across the league.",
};

function Marker({ up, children }: { up: boolean; children: React.ReactNode }) {
  return (
    <span className={`font-semibold ${up ? "text-rise" : "text-fall"}`}>
      <span aria-hidden="true">{up ? "▲ " : "▼ "}</span>
      {children}
    </span>
  );
}

function rankChange(change: number) {
  if (change === 0) return <span className="text-muted">0</span>;
  return (
    <Marker up={change > 0}>
      <span className="sr-only">{change > 0 ? "up " : "down "}</span>
      {Math.abs(change)}
    </Marker>
  );
}

// "D2" or "WC1" -> 2 or 1.
const seedNumber = (team: Team) => Number(team.playoff_seed_3210.replace(/\D/g, ""));

const WILD_CARD_COLUMNS: Column[] = [
  { label: "Rank", value: seedNumber },
  TEAM_COLUMN,
  ...STAT_COLUMNS,
  {
    label: "Under NHL",
    value: (t) => t.playoff_seed_official,
    show: (t) => {
      if (t.in_playoffs_3210 === t.in_playoffs_official) return null;
      return <Marker up={t.in_playoffs_3210}>{t.in_playoffs_3210 ? "Out" : "In"}</Marker>;
    },
  },
];

function rankedColumns(view: View): Column[] {
  const rankKey = view === "League" ? "rank_3210" : "division_rank_3210";
  const changeKey = view === "League" ? "rank_change" : "division_rank_change";

  return [
    { label: "Rank", value: (t) => t[rankKey], lowFirst: true },
    TEAM_COLUMN,
    { label: "Change", value: (t) => t[changeKey], show: (t) => rankChange(t[changeKey]) },
    ...STAT_COLUMNS,
  ];
}

function Toggle<T extends string>(props: {
  label: string;
  options: T[];
  selected: T;
  onSelect: (option: T) => void;
}) {
  return (
    <div role="group" aria-label={props.label} className="flex flex-wrap gap-2">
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

/** `seasons` is newest first; the first one is the season in progress. */
export default function Standings({ seasons }: { seasons: Season[] }) {
  const [selected, setSelected] = useState(seasons[0].season);
  const [view, setView] = useState<View>("Wild card");
  const [conference, setConference] = useState("All");
  const [sort, setSort] = useState<Sort>({ label: "Rank", ascending: true });

  const season = seasons.find((s) => s.season === selected)!;
  const current = season === seasons[0];
  const teams = season.teams.filter((t) => conference === "All" || t.conferenceName === conference);
  const conferences = CONFERENCES.slice(1).filter((c) => conference === "All" || c === conference);
  const divisionsIn = (name: string) =>
    [...new Set(season.teams.filter((t) => t.conferenceName === name).map((t) => t.divisionName))].sort();

  const columns = rankedColumns(view);
  const column = columns.find((c) => c.label === sort.label) ?? columns[0];
  const sorted = (rows: Team[]) =>
    [...rows].sort((a, b) => {
      const x = column.value(a);
      const y = column.value(b);
      const order = x < y ? -1 : x > y ? 1 : 0;
      // Level teams stay in 3-2-1-0 order whichever way the column is sorted.
      return (sort.ascending ? order : -order) || a.rank_3210 - b.rank_3210;
    });

  function sortBy(next: Column) {
    setSort({
      label: next.label,
      ascending: next.label === sort.label ? !sort.ascending : Boolean(next.lowFirst),
    });
  }

  function wildCardGroups(name: string) {
    const inConference = season.teams
      .filter((t) => t.conferenceName === name)
      .sort((a, b) => seedNumber(a) - seedNumber(b));
    return [
      ...divisionsIn(name).map((division) => ({
        title: division,
        rows: inConference.filter(
          (t) => t.divisionName === division && t.playoff_seed_3210.startsWith("D"),
        ),
      })),
      {
        title: "Wild card",
        rows: inConference.filter((t) => t.playoff_seed_3210.startsWith("WC")),
        cutAfter: 2,
      },
    ];
  }

  return (
    <div className="space-y-12">
      <header>
        <h1 className="condensed text-4xl font-extrabold leading-[1.05] sm:text-5xl">
          NHL standings under <span className="whitespace-nowrap">3-2-1-0</span>
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <label className="flex items-center gap-2 font-semibold">
            Season
            <select
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
              className="rounded-md border border-blue bg-white px-3 py-1.5"
            >
              {seasons.map((s) => (
                <option key={s.season} value={s.season}>
                  {s.season}
                </option>
              ))}
            </select>
          </label>
          <p className="text-muted">
            {current ? "Updated through games of " : "Final standings, "}
            <time dateTime={season.standings_date}>{formatDate(season.standings_date)}</time>
          </p>
        </div>
      </header>

      <section aria-label="Standings">
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <Toggle label="View" options={VIEWS} selected={view} onSelect={setView} />
          <Toggle label="Conference" options={CONFERENCES} selected={conference} onSelect={setConference} />
        </div>
        <p className="mt-3 max-w-prose text-muted">{DESCRIPTIONS[view]}</p>

        {view === "Wild card" &&
          conferences.map((name) => (
            <div key={name}>
              <h2 className="section-title mt-8">{name}</h2>
              <StandingsTable name={`${name} wild card`} columns={WILD_CARD_COLUMNS} groups={wildCardGroups(name)} />
            </div>
          ))}

        {view === "Division" &&
          conferences.flatMap(divisionsIn).map((division) => (
            <div key={division}>
              <h2 className="section-title mt-8">{division}</h2>
              <StandingsTable
                name={`${division} Division`}
                columns={columns}
                groups={[{ rows: sorted(teams.filter((t) => t.divisionName === division)) }]}
                sort={sort}
                onSort={sortBy}
              />
            </div>
          ))}

        {view === "League" && (
          <div className="mt-6">
            <StandingsTable
              name="League standings"
              columns={columns}
              groups={[{ rows: sorted(teams) }]}
              sort={sort}
              onSort={sortBy}
            />
          </div>
        )}
      </section>

      <Movers teams={season.teams} />
    </div>
  );
}
