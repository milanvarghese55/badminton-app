import type { Metadata } from "next";
import { Suspense } from "react";
import { CopyPageLink } from "@/components/copy-page-link";
import { MatchList } from "@/components/match-list";
import { StatsPanel } from "@/components/stats-panel";
import { formatTimestamp } from "@/lib/format";
import { getPublished } from "@/lib/profile-store";
import { computeStats } from "@/lib/stats";

type ProfileRoute = {
  params: Promise<{ handle: string }>;
};

export async function generateMetadata({ params }: ProfileRoute): Promise<Metadata> {
  const { handle } = await params;
  const published = await getPublished(handle);
  if (!published) {
    return { title: "Profile not found" };
  }
  const stats = computeStats(published.matches);
  return {
    title: published.profile.displayName,
    description: `${published.profile.displayName}'s badminton record is ${stats.wins}–${stats.losses}.`,
  };
}

export default function PublicProfilePage({ params }: ProfileRoute) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Opening profile…</p>}>
      <Published params={params} />
    </Suspense>
  );
}

async function Published({ params }: ProfileRoute) {
  const { handle } = await params;
  const published = await getPublished(handle);

  if (!published) {
    return (
      <div className="grid max-w-prose gap-3">
        <h1 className="font-heading text-4xl tracking-tight">No public profile</h1>
        <p className="text-muted-foreground">
          Nobody has published this link. Check the handle, or publish yours from the profile tab on the device where you log matches.
        </p>
      </div>
    );
  }

  const place = [published.profile.club, published.profile.city]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <p className="text-sm font-medium tracking-wide text-court uppercase">
            Shared profile
          </p>
          <h1 className="font-heading text-4xl tracking-tight text-balance sm:text-5xl">
            {published.profile.displayName}
          </h1>
          <p className="text-muted-foreground">
            @{published.profile.handle}
            {place ? ` · ${place}` : ""}
          </p>
        </div>
        <CopyPageLink />
      </div>
      <StatsPanel stats={computeStats(published.matches)} />
      <section className="grid gap-3">
        <h2 className="text-sm font-medium tracking-wide text-court uppercase">
          History
        </h2>
        <MatchList
          matches={published.matches}
          linked={false}
          empty="No matches on this public page yet."
        />
      </section>
      <p className="text-sm text-muted-foreground">
        Read-only copy
        {published.publishedAt
          ? ` · published ${formatTimestamp(published.publishedAt)}`
          : ""}
        . Scores can’t be edited here.
      </p>
    </div>
  );
}
