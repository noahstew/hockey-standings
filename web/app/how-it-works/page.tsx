import type { Metadata } from "next";

export const metadata: Metadata = { title: "How it works: NHL standings under 3-2-1-0" };

const SCORING = [
  { result: "Regulation win", nhl: 2, new: 3 },
  { result: "Overtime or shootout win", nhl: 2, new: 2 },
  { result: "Overtime or shootout loss", nhl: 1, new: 1 },
  { result: "Regulation loss", nhl: 0, new: 0 },
];

export default function HowItWorks() {
  return (
    <div className="max-w-prose space-y-10">
      <header>
        <h1 className="condensed text-4xl font-extrabold leading-[1.05] sm:text-6xl">
          The NHL standings, if a regulation win were worth three points.
        </h1>
      </header>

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

      <section>
        <h2 className="section-title">Ranking</h2>
        <p className="mt-3">
          Teams are ranked by points percentage, the share of available points they have earned,
          because they have played different numbers of games. Ties go to regulation wins, then
          goal differential. These are not all of the NHL&rsquo;s tiebreakers.
        </p>
      </section>

      <section>
        <h2 className="section-title">Playoffs</h2>
        <p className="mt-3">
          The top three teams in each division get in. In each conference, the next two best
          teams take the wild card places.
        </p>
      </section>

      <section>
        <h2 className="section-title">Past seasons</h2>
        <p className="mt-3">
          You can pick any season from 2016-17 to 2025-26, except 2019-20 and 2020-21, when COVID
          changed the schedule and playoff format. For past seasons, &ldquo;Under NHL&rdquo; shows
          who really made the playoffs.
        </p>
        <p className="mt-3">
          Teams played under the NHL&rsquo;s rules. Under 3-2-1-0 they might have played
          differently late in tied games, so this re-scores history and does not simulate it.
        </p>
      </section>

      <section>
        <h2 className="section-title">Updates</h2>
        <p className="mt-3">
          During the regular season, this season&rsquo;s standings update every night from the
          NHL&rsquo;s public web data.
        </p>
      </section>
    </div>
  );
}
