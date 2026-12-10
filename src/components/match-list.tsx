import Link from "next/link";
import {
  formatDate,
  formatLabel,
  opponentLabel,
  scoreline,
  sortMatches,
} from "@/lib/format";
import { resultOf } from "@/lib/stats";
import type { Match } from "@/lib/types";

export function MatchList({
  matches,
  linked,
  empty,
}: {
  matches: Match[];
  linked: boolean;
  empty: string;
}) {
  const ordered = sortMatches(matches);
  if (ordered.length === 0) {
    return <p className="text-sm text-muted-foreground">{empty}</p>;
  }

  return (
    <ol className="grid gap-2">
      {ordered.map((match) => {
        const result = resultOf(match);
        const row = (
          <>
            <span
              aria-hidden="true"
              className={
                result === "W"
                  ? "grid size-9 shrink-0 place-items-center rounded-full bg-court text-sm font-semibold text-primary-foreground"
                  : "grid size-9 shrink-0 place-items-center rounded-full bg-loss text-sm font-semibold text-primary-foreground"
              }
            >
              {result === "W" ? "W" : "L"}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="font-medium">{opponentLabel(match)}</span>
                <span className="font-mono text-sm tabular-nums">{scoreline(match)}</span>
              </span>
              <span className="mt-0.5 block text-sm text-muted-foreground">
                <span className="sr-only">{result === "W" ? "Win" : "Loss"}. </span>
                {formatLabel(match)} · {formatDate(match.playedOn)}
                {match.venue ? ` · ${match.venue}` : ""}
              </span>
            </span>
          </>
        );

        if (!linked) {
          return (
            <li
              key={match.id}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-3"
            >
              {row}
            </li>
          );
        }

        return (
          <li key={match.id}>
            <Link
              href={`/matches/${match.id}`}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-3 transition-colors hover:border-court/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {row}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
