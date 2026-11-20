import { Trophy } from "lucide-react";
import { samples, type Issue } from "./data";

const sampleReporters: Record<string, string> = {
  "JD-1042": "Asha M.",
  "JD-1041": "Kabir S.",
  "JD-1040": "Meera R.",
  "JD-1039": "Asha M.",
  "JD-1038": "Kabir S.",
};

function issueKey(issue: Issue) {
  return [
    issue.area,
    issue.title.trim().toLocaleLowerCase("en-IN").replace(/\s+/g, " "),
  ].join("|");
}

export default function Leaderboard({
  mine,
  name,
}: {
  mine: Issue[];
  name: string;
}) {
  const reported = new Set(samples.map(issueKey));
  let points = 0;
  for (const issue of mine) {
    const key = issueKey(issue);
    if (!reported.has(key)) {
      reported.add(key);
      points++;
    }
  }
  const totals = new Map<string, number>();
  for (const issue of samples) {
    const reporter = sampleReporters[issue.id];
    totals.set(reporter, (totals.get(reporter) ?? 0) + 1);
  }
  const entries = Array.from(totals, ([label, score]) => ({
    label,
    score,
    self: false,
  }));
  if (points)
    entries.push({ label: name || "Guest", score: points, self: true });
  entries.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
  let rank = 0;
  return (
    <section
      className="panel leaderboard"
      aria-labelledby="leaderboard-heading"
    >
      <div className="panelHead">
        <div>
          <span className="kicker">NEW DELHI · DEMO STANDINGS</span>
          <h2 id="leaderboard-heading">Community leaderboard</h2>
        </div>
        <Trophy size={24} aria-hidden="true" />
      </div>
      <p>
        Earn one point for being the first to report an issue. Supporting an
        existing report earns no extra points.
      </p>
      <table aria-labelledby="leaderboard-heading">
        <thead>
          <tr>
            <th scope="col">Rank</th>
            <th scope="col">Contributor</th>
            <th scope="col">Points</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(({ label, score, self }, i) => {
            if (i === 0 || entries[i - 1].score !== score) rank = i + 1;
            return (
              <tr
                key={self ? "session-user" : label}
                className={self ? "ownStanding" : undefined}
              >
                <td>{rank}</td>
                <th scope="row">
                  {label}
                  {self && <small> · You</small>}
                </th>
                <td>{score}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="standingNote">
        <strong>
          Your session · {points} {points === 1 ? "point" : "points"}
        </strong>
        <small>
          This demo counts a matching title in the same neighbourhood once.
          Your points follow the reports recorded in this tab.
        </small>
      </div>
    </section>
  );
}
