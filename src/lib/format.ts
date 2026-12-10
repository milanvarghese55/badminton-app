import type { Match } from "@/lib/types";

export function formatDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function scoreline(match: Match): string {
  return match.games.map((game) => `${game.yours}–${game.theirs}`).join(", ");
}

export function opponentLabel(match: Match): string {
  return match.opponents.join(" & ");
}

export function formatLabel(match: Match): string {
  if (match.format === "doubles" && match.partner) {
    return `Doubles with ${match.partner}`;
  }
  return "Singles";
}

export function sortMatches(matches: Match[]): Match[] {
  return [...matches].sort((a, b) => {
    if (a.playedOn !== b.playedOn) return a.playedOn < b.playedOn ? 1 : -1;
    return a.createdAt < b.createdAt ? 1 : -1;
  });
}

export function localIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
