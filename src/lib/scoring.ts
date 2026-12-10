import type { GameScore } from "@/lib/types";

export function gameError(yours: number, theirs: number): string | null {
  if (!Number.isInteger(yours) || !Number.isInteger(theirs)) {
    return "Scores are whole numbers.";
  }
  if (yours < 0 || theirs < 0) {
    return "Scores can't be negative.";
  }
  if (yours > 99 || theirs > 99) {
    return "Keep each score to 99 or less.";
  }
  if (yours === theirs) {
    return "A game can't finish level. The side ahead takes it.";
  }
  return null;
}

export function isValidGame(yours: number, theirs: number): boolean {
  return gameError(yours, theirs) === null;
}

export function countGameWins(games: GameScore[]): [number, number] {
  let yours = 0;
  let theirs = 0;
  for (const game of games) {
    if (game.yours > game.theirs) yours += 1;
    else if (game.theirs > game.yours) theirs += 1;
  }
  return [yours, theirs];
}

export function validateGames(games: GameScore[]): string | null {
  if (games.length < 2 || games.length > 3) {
    return "A match is best of 3, so it finishes in two or three games.";
  }

  for (let index = 0; index < games.length; index += 1) {
    const message = gameError(games[index].yours, games[index].theirs);
    if (message) return `Game ${index + 1}: ${message}`;
  }

  const [won, lost] = countGameWins(games.slice(0, 2));
  if (games.length === 2) {
    if (won === 2 || lost === 2) return null;
    return "It's one game each. Add the deciding game.";
  }
  if (won === 2 || lost === 2) {
    return "The match was already over after two games.";
  }

  const [finalWon, finalLost] = countGameWins(games);
  if (
    (finalWon === 2 && finalLost === 1) ||
    (finalWon === 1 && finalLost === 2)
  ) {
    return null;
  }
  return "A best-of-3 match ends when one side wins two games.";
}
