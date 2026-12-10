"use client";

import { Button } from "@/components/ui/button";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid max-w-prose gap-3">
      <h1 className="font-heading text-4xl tracking-tight">Something went wrong</h1>
      <p className="text-muted-foreground">
        The scorebook hit a snag. Matches already saved on this device should still be there.
      </p>
      <Button type="button" className="h-11 w-fit px-4" onClick={() => reset()}>
        Try again
      </Button>
    </div>
  );
}
