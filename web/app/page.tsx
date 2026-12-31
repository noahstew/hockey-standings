import Movers from "@/components/Movers";
import StandingsTable from "@/components/StandingsTable";
import data from "@/data/standings.json";
import { formatDate } from "@/lib/standings";

const REPO_URL = "https://github.com/noahstew/hockey-standings";

const SCORING = [
  { result: "Regulation win", nhl: 2, new: 3 },
  { result: "Overtime or shootout win", nhl: 2, new: 2 },
  { result: "Overtime or shootout loss", nhl: 1, new: 1 },
  { result: "Regulation loss", nhl: 0, new: 0 },
];

export default function Home() {
  return (
    <>
      {/* Centre-ice red line */}
      <div aria-hidden="true" className="h-2 bg-fall" />
      <main className="mx-auto max-w-5xl space-y-16 px-4 py-10 sm:px-6">
        <header className="grid items-end gap-8 lg:grid-cols-[3fr_2fr]">
          <div>
            <h1 className="condensed text-4xl font-extrabold leading-[1.05] sm:text-6xl">
              The NHL standings, if a regulation win were worth three points.
            </h1>
            <p className="mt-4 text-muted">
              Updated through games of{" "}
              <time dateTime={data.standings_date}>{formatDate(data.standings_date)}</time>
            </p>
          </div>

          <table className="w-full bg-white text-sm tabular-nums">
            <caption className="sr-only">Points for each result under both systems</caption>
            <thead>
              <tr className="condensed border-b border-ink text-base">
                <th scope="col" className="px-3 py-2 text-left font-semibold">Result</th>
                <th scope="col" className="px-3 py-2 font-semibold">NHL</th>
                <th scope="col" className="bg-kick px-3 py-2 font-semibold">3-2-1-0</th>
              </tr>
            </thead>
            <tbody>
              {SCORING.map((row) => (
                <tr key={row.result} className="border-b border-line">
                  <th scope="row" className="px-3 py-2 text-left font-normal">{row.result}</th>
                  <td className="condensed px-3 py-2 text-center text-xl">{row.nhl}</td>
                  <td className="condensed bg-kick-soft px-3 py-2 text-center text-xl font-extrabold">
                    {row.new}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </header>

        <Movers teams={data.teams} />

        <section aria-labelledby="standings">
          <h2 id="standings" className="section-title">Standings under{" "}
            <span className="whitespace-nowrap">3-2-1-0</span>
          </h2>
          <p className="mt-1 max-w-prose text-muted">
            Both systems rank by points percentage, because teams have played different numbers of
            games. Ties go to regulation wins, then goal differential. Rank and change compare teams
            across the league, or within a division when grouped that way. These are not the
            NHL&rsquo;s playoff tiebreakers.
          </p>
          <StandingsTable teams={data.teams} />
        </section>

        <section aria-labelledby="study" className="max-w-prose">
          <h2 id="study" className="section-title">Does 3-2-1-0 predict better?</h2>
          <p className="mt-3 text-lg">
            The question: at mid-season, does 3-2-1-0 points percentage predict the rest of a
            team&rsquo;s season better than the NHL&rsquo;s points percentage?
          </p>
          <p className="mt-3">The study has not been run yet, so there is no answer to show.</p>
          <h3 className="mt-5 font-bold">Limits</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Five seasons is only about 160 team-seasons.</li>
            <li>
              Teams play to the current rules. Under 3-2-1-0 they might play differently late in
              tied games, so this re-scores history and does not simulate it.
            </li>
          </ul>
        </section>

        <footer className="border-t-4 border-blue pt-4 text-sm text-muted">
          <p>
            <a href={REPO_URL} className="font-semibold text-blue underline">
              Code and method on GitHub
            </a>
          </p>
          <p className="mt-2">
            This is an unofficial site. It is not affiliated with or endorsed by the NHL.
          </p>
        </footer>
      </main>
    </>
  );
}
