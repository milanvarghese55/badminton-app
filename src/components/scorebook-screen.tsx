"use client";

import Link from "next/link";
import { toast } from "sonner";
import { MatchList } from "@/components/match-list";
import { Button, buttonVariants } from "@/components/ui/button";
import { buildSampleMatches } from "@/lib/sample";
import { loadScorebook, saveScorebook } from "@/lib/storage";
import { computeStats } from "@/lib/stats";
import { useScorebook } from "@/hooks/use-scorebook";
import { cn } from "cn";

export function ScorebookScreen() {
  const { book, warning } = useScorebook();
  const stats = computeStats(book.matches);
  const title = book.profile.displayName || "Your scorebook";

  function loadSample() {
    const current = loadScorebook().book;
    if (current.matches.length > 0) return;
    saveScorebook({ ...current, matches: buildSampleMatches(new Date()) });
    toast.success("Sample week added. Mina, Jules, Owen, and Priya are fictional.");
  }

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <p className="text-sm font-medium tracking-wide text-court uppercase">
            Scorebook
          </p>
          <h1 className="font-heading text-4xl tracking-tight sm:text-5xl">{title}</h1>
          <p className="max-w-prose text-muted-foreground">
            {stats.played === 0
              ? "Matches stay on this device until you publish a profile."
              : `${stats.wins} ${stats.wins === 1 ? "win" : "wins"} and ${stats.losses} ${stats.losses === 1 ? "loss" : "losses"}. The public page updates when you publish.`}
          </p>
        </div>
        {book.matches.length > 0 ? (
          <Link
            href="/matches/new"
            className={cn(buttonVariants(), "h-11 px-4 text-base")}
          >
            Log a match
          </Link>
        ) : null}
      </div>

      {warning ? (
        <p role="status" className="rounded-xl border border-gold/50 bg-gold/15 px-3 py-2 text-sm">
          {warning}
        </p>
      ) : null}

      {book.matches.length === 0 ? (
        <section className="grid justify-items-center gap-4 rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center">
          <CourtSketch />
          <div className="grid gap-1">
            <h2 className="font-heading text-2xl">The book is empty</h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              Log the match you just played, or load a sample week to see how a shared profile reads.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/matches/new" className={cn(buttonVariants(), "h-11 px-4")}>
              Log a match
            </Link>
            <Button type="button" variant="outline" className="h-11 px-4" onClick={loadSample}>
              Load a sample week
            </Button>
          </div>
        </section>
      ) : (
        <section className="grid gap-3">
          <h2 className="text-sm font-medium tracking-wide text-court uppercase">
            History
          </h2>
          <MatchList
            matches={book.matches}
            linked
            empty="No matches yet."
          />
        </section>
      )}
    </div>
  );
}

function CourtSketch() {
  return (
    <div
      aria-hidden="true"
      className="relative h-24 w-40 rounded-md border-2 border-court/50"
    >
      <div className="absolute inset-x-3 top-1/2 border-t-2 border-court/50" />
      <div className="absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2 border-2 border-court/50" />
      <div className="absolute inset-y-3 left-1/2 border-l-2 border-court/40" />
    </div>
  );
}
