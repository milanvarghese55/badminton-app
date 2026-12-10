"use client";

import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function CopyPageLink() {
  return (
    <Button
      type="button"
      variant="outline"
      className="h-11 bg-card px-4"
      onClick={() => {
        void navigator.clipboard
          .writeText(window.location.href)
          .then(() => toast.success("Link copied."))
          .catch(() =>
            toast.error("Couldn't copy. Copy the address from the browser bar."),
          );
      }}
    >
      Copy link
    </Button>
  );
}
