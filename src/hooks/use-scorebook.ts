"use client";

import { useEffect, useState } from "react";
import { emptyScorebook } from "@/lib/publish";
import { loadScorebook, subscribeScorebook } from "@/lib/storage";
import type { Scorebook } from "@/lib/types";

export function useScorebook() {
  const [book, setBook] = useState<Scorebook>(emptyScorebook);
  const [warning, setWarning] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const refresh = () => {
      const loaded = loadScorebook();
      setBook(loaded.book);
      setWarning(loaded.warning);
      setHydrated(true);
    };
    refresh();
    return subscribeScorebook(refresh);
  }, []);

  return { book, warning, hydrated, ready: true };
}
