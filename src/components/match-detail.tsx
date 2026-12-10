"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  formatDate,
  formatLabel,
  opponentLabel,
  scoreline,
} from "@/lib/format";
import { countGameWins } from "@/lib/scoring";
import { loadScorebook, saveScorebook } from "@/lib/storage";
import { resultOf } from "@/lib/stats";
import { useScorebook } from "@/hooks/use-scorebook";
import { MissingMatch } from "@/components/match-form";
import { cn } from "cn";
import { useRouter } from "next/navigation";

export function MatchDetailScreen({ matchId }: { matchId: string }) {
  const router = useRouter();
  const { book, hydrated } = useScorebook();
  const [confirming, setConfirming] = useState(false);

  if (!hydrated) {
    return <p className="text-muted-foreground">Opening match…</p>;
  }

  const match = book.matches.find((item) => item.id === matchId);
  if (!match) return <MissingMatch />;

  const result = resultOf(match);
  const [won, lost] = countGameWins(match.games);
  const you = book.profile.displayName || "You";

  function remove() {
    const current = loadScorebook().book;
    saveScorebook({
      ...current,
      matches: current.matches.filter((item) => item.id !== matchId),
    });
    toast.success("Match deleted from this device.");
    router.push("/");
  }

  return (
    <article className="grid gap-6">
      <div className="grid gap-2">
        <Link href="/" className="text-sm font-medium text-court hover:underline">
          Back to scorebook
        </Link>
        <p className="text-sm font-medium tracking-wide text-court uppercase">
          {result === "W" ? "Win" : "Loss"} · {won}–{lost} games
        </p>
        <h1 className="font-heading text-4xl tracking-tight text-balance">
          {opponentLabel(match)}
        </h1>
        <p className="text-muted-foreground">
          {formatLabel(match)} · {formatDate(match.playedOn)}
          {match.venue ? ` · ${match.venue}` : ""}
        </p>
      </div>

      <ol className="grid gap-2">
        {match.games.map((game, index) => {
          const yoursWon = game.yours > game.theirs;
          return (
            <li
              key={`${match.id}-${index}`}
              className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3"
            >
              <span className="text-sm text-muted-foreground">Game {index + 1}</span>
              <span className="font-mono text-2xl tabular-nums">
                <span className={yoursWon ? "text-court" : "text-muted-foreground"}>
                  {game.yours}
                </span>
                <span className="px-2 text-muted-foreground">–</span>
                <span className={!yoursWon ? "text-loss" : "text-muted-foreground"}>
                  {game.theirs}
                </span>
              </span>
              <span className="text-sm">{yoursWon ? you : "Them"}</span>
            </li>
          );
        })}
      </ol>

      <p className="font-mono text-lg tabular-nums">{scoreline(match)}</p>

      {match.note ? (
        <blockquote className="border-l-2 border-gold pl-4 text-foreground">
          {match.note}
        </blockquote>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Link
          href={`/matches/${match.id}/edit`}
          className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
        >
          Edit match
        </Link>
        <Button
          type="button"
          variant="destructive"
          className="h-11 px-4"
          onClick={() => setConfirming(true)}
        >
          Delete match
        </Button>
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this match?"
        description="It leaves the scorebook on this device. A public profile keeps showing it until you publish again."
        confirmLabel="Delete match"
        onConfirm={remove}
      />
    </article>
  );
}
