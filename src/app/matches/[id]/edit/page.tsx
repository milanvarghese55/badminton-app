import type { Metadata } from "next";
import { Suspense } from "react";
import { EditMatchScreen } from "@/components/match-form";

export const metadata: Metadata = {
  title: "Edit match",
};

export default function EditMatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Opening match…</p>}>
      <EditLoader params={params} />
    </Suspense>
  );
}

async function EditLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditMatchScreen matchId={id} />;
}
