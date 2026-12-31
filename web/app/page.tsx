import Standings from "@/components/Standings";
import history from "@/data/history.json";
import data from "@/data/standings.json";

// "20262027" -> "2026-27"
const id = String(data.season_id);
const thisSeason = { ...data, season: `${id.slice(0, 4)}-${id.slice(6)}` };

export default function Home() {
  // In the summer the current data is the season that just ended, already in history.
  const past = history.seasons.filter((s) => s.season !== thisSeason.season);
  return <Standings seasons={[thisSeason, ...past]} />;
}
