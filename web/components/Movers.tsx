import { biggestMovers, type Team } from "@/lib/standings";

const places = (n: number) => `${n} ${n === 1 ? "place" : "places"}`;

function MoverList({ teams, direction }: { teams: Team[]; direction: 1 | -1 }) {
  const movers = biggestMovers(teams, direction);
  const rising = direction === 1;
  const color = rising ? "text-rise" : "text-fall";

  if (movers.length === 0) {
    return <p className="text-muted">No team {rising ? "moves up" : "drops"} tonight.</p>;
  }

  return (
    <div>
      <h3 className={`condensed text-2xl font-bold ${color}`}>
        {rising ? "▲ Up" : "▼ Down"} {places(Math.abs(movers[0].rank_change))}
        {movers.length > 1 && " each"}
      </h3>
      <ul className="mt-2">
        {movers.map((team) => (
          <li
            key={team.teamAbbrev}
            className="flex items-center justify-between gap-4 border-t border-line py-3"
          >
            <p className="font-semibold">{team.teamName}</p>
            <p className="condensed flex items-baseline gap-3 tabular-nums">
              <span className="text-3xl text-muted">{team.official_rank}</span>
              <span className="text-base text-muted">to</span>
              <span className={`text-5xl font-extrabold leading-none ${color}`}>
                {team.rank_3210}
              </span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Movers({ teams }: { teams: Team[] }) {
  return (
    <section aria-labelledby="movers">
      <h2 id="movers" className="section-title">
        Tonight&rsquo;s biggest movers
      </h2>
      <p className="mt-1 max-w-prose text-muted">
        League rank under the NHL&rsquo;s points percentage, then under 3-2-1-0.
      </p>
      <div className="mt-5 grid items-start gap-8 sm:grid-cols-2">
        <MoverList teams={teams} direction={1} />
        <MoverList teams={teams} direction={-1} />
      </div>
    </section>
  );
}
