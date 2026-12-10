import type { Metadata } from "next";
import { Suspense } from "react";
import { MatchDetailScreen } from "@/components/match-detail";

export const metadata: Metadata = {
  title: "Match",
};

export default function MatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Opening match…</p>}>
      <MatchLoader params={params} />
    </Suspense>
  );
}

async function MatchLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MatchDetailScreen matchId={id} />;
}
