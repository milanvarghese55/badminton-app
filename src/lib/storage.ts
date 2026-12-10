import { coerceScorebook, emptyScorebook } from "@/lib/publish";
import type { Scorebook } from "@/lib/types";

const KEY = "courtbook.v1";
const EVENT = "courtbook:change";

function write(book: Scorebook, notify: boolean) {
  window.localStorage.setItem(KEY, JSON.stringify({ version: 1, ...book }));
  if (notify) window.dispatchEvent(new Event(EVENT));
}

export function loadScorebook(): { book: Scorebook; warning: string | null } {
  if (typeof window === "undefined") {
    return { book: emptyScorebook(), warning: null };
  }
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { book: emptyScorebook(), warning: null };
    const coerced = coerceScorebook(JSON.parse(raw));
    if (coerced.repaired) write(coerced.book, false);
    return {
      book: coerced.book,
      warning: coerced.repaired
        ? "Some saved matches couldn't be read, so they were left out of the book."
        : null,
    };
  } catch {
    const book = emptyScorebook();
    try {
      write(book, false);
    } catch {
      return {
        book,
        warning:
          "This browser blocked local storage, so matches can't be saved on this device.",
      };
    }
    return {
      book,
      warning:
        "Saved data on this device couldn't be read, so the book was reset.",
    };
  }
}

export function saveScorebook(book: Scorebook, notify = true) {
  write(book, notify);
}

export function subscribeScorebook(onChange: () => void) {
  const handler = () => onChange();
  window.addEventListener(EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
