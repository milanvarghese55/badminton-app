import { sortMatches } from "@/lib/format";
import { countGameWins } from "@/lib/scoring";
import type { Match } from "@/lib/types";

export type Result = "W" | "L";

export type Stats = {
  played: number;
  wins: number;
  losses: number;
  winRate: number | null;
  gamesFor: number;
  gamesAgainst: number;
  pointsFor: number;
  pointsAgainst: number;
  streak: { result: Result; count: number } | null;
  form: { id: string; result: Result }[];
};

export function resultOf(match: Match): Result | null {
  const [yours, theirs] = countGameWins(match.games);
  if (yours === theirs) return null;
  return yours > theirs ? "W" : "L";
}

export function computeStats(matches: Match[]): Stats {
  const ordered = sortMatches(matches);
  const results = ordered.flatMap((match) => {
    const result = resultOf(match);
    return result ? [{ id: match.id, result }] : [];
  });

  let wins = 0;
  let losses = 0;
  let gamesFor = 0;
  let gamesAgainst = 0;
  let pointsFor = 0;
  let pointsAgainst = 0;

  for (const match of ordered) {
    const result = resultOf(match);
    if (result === "W") wins += 1;
    else if (result === "L") losses += 1;
    const [forGames, againstGames] = countGameWins(match.games);
    gamesFor += forGames;
    gamesAgainst += againstGames;
    for (const game of match.games) {
      pointsFor += game.yours;
      pointsAgainst += game.theirs;
    }
  }

  const played = wins + losses;
  let streak: Stats["streak"] = null;
  if (results.length > 0) {
    const latest = results[0].result;
    let count = 0;
    for (const item of results) {
      if (item.result !== latest) break;
      count += 1;
    }
    streak = { result: latest, count };
  }

  return {
    played,
    wins,
    losses,
    winRate: played === 0 ? null : Math.round((wins / played) * 100),
    gamesFor,
    gamesAgainst,
    pointsFor,
    pointsAgainst,
    streak,
    form: results.slice(0, 8).reverse(),
  };
}

export function streakLabel(streak: Stats["streak"]): string {
  if (!streak) return "No streak yet";
  const word = streak.result === "W" ? "win" : "loss";
  return streak.count === 1
    ? `1 ${word}`
    : `${streak.count} ${word}s in a row`;
}
