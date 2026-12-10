import { validateGames } from "@/lib/scoring";
import type {
  Format,
  GameScore,
  Match,
  Profile,
  Scorebook,
} from "@/lib/types";

const HANDLE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ID = /^[a-zA-Z0-9-]{8,80}$/;
const CREATED = /^\d{4}-\d{2}-\d{2}T[\d:.+-Z]+$/;

export function isHandle(value: string): boolean {
  return (
    value.length >= 3 && value.length <= 24 && HANDLE.test(value)
  );
}

export function isIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1970 || year > 2100) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function emptyProfile(): Profile {
  return { displayName: "", handle: "", club: "", city: "" };
}

export function emptyScorebook(): Scorebook {
  return {
    profile: emptyProfile(),
    matches: [],
    lastPublishedHandle: null,
    lastPublishedSnapshot: null,
  };
}

export function snapshot(book: Pick<Scorebook, "profile" | "matches">): string {
  return JSON.stringify({ profile: book.profile, matches: book.matches });
}

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (text.length > max) return null;
  return text;
}

export type ProfileErrors = Partial<Record<keyof Profile, string>>;

export function validateProfile(profile: Profile): ProfileErrors {
  const errors: ProfileErrors = {};
  if (!profile.displayName.trim()) {
    errors.displayName = "Add the name you play under.";
  } else if (profile.displayName.trim().length > 40) {
    errors.displayName = "Keep your name to 40 characters.";
  }
  const handle = profile.handle.trim().toLowerCase();
  if (!handle) {
    errors.handle = "Add a handle for the public link.";
  } else if (!isHandle(handle)) {
    errors.handle =
      "Use 3–24 letters, numbers, or single hyphens. No spaces.";
  }
  if (profile.club.trim().length > 40) {
    errors.club = "Keep the club name to 40 characters.";
  }
  if (profile.city.trim().length > 40) {
    errors.city = "Keep the city to 40 characters.";
  }
  return errors;
}

export function normalizeProfile(profile: Profile): Profile {
  return {
    displayName: profile.displayName.trim(),
    handle: profile.handle.trim().toLowerCase(),
    club: profile.club.trim(),
    city: profile.city.trim(),
  };
}

function isGame(value: unknown): value is GameScore {
  if (!value || typeof value !== "object") return false;
  const game = value as GameScore;
  return (
    Number.isInteger(game.yours) &&
    Number.isInteger(game.theirs) &&
    game.yours >= 0 &&
    game.theirs >= 0 &&
    game.yours <= 99 &&
    game.theirs <= 99
  );
}

export function isStoredMatch(value: unknown): value is Match {
  if (!value || typeof value !== "object") return false;
  const match = value as Match;
  if (typeof match.id !== "string" || !ID.test(match.id)) return false;
  if (typeof match.createdAt !== "string" || !CREATED.test(match.createdAt)) {
    return false;
  }
  if (match.createdAt.length > 40) return false;
  if (match.format !== "singles" && match.format !== "doubles") return false;
  if (!isIsoDate(match.playedOn)) return false;
  if (typeof match.partner !== "string" || typeof match.venue !== "string") {
    return false;
  }
  if (typeof match.note !== "string") return false;
  if (match.partner.length > 40 || match.venue.length > 80 || match.note.length > 280) {
    return false;
  }
  if (!Array.isArray(match.opponents) || !Array.isArray(match.games)) return false;
  if (match.format === "singles") {
    if (match.partner !== "") return false;
    if (match.opponents.length !== 1) return false;
  } else if (match.opponents.length !== 2 || match.partner.trim() === "") {
    return false;
  }
  if (
    match.opponents.some(
      (name) => typeof name !== "string" || name.trim() === "" || name.length > 40,
    )
  ) {
    return false;
  }
  if (!match.games.every(isGame)) return false;
  return validateGames(match.games) === null;
}

export function coerceScorebook(raw: unknown): {
  book: Scorebook;
  repaired: boolean;
} {
  if (!raw || typeof raw !== "object") {
    return { book: emptyScorebook(), repaired: true };
  }
  const record = raw as Partial<Scorebook> & { profile?: Partial<Profile> };
  let repaired = false;
  const profile = emptyProfile();
  const source = record.profile;
  if (source && typeof source === "object") {
    const displayName = cleanText(source.displayName, 40);
    const handle = cleanText(source.handle, 24);
    const club = cleanText(source.club, 40);
    const city = cleanText(source.city, 40);
    profile.displayName = displayName ?? "";
    profile.handle =
      handle && isHandle(handle.toLowerCase()) ? handle.toLowerCase() : "";
    profile.club = club ?? "";
    profile.city = city ?? "";
    if (
      displayName === null ||
      (source.handle && profile.handle !== String(source.handle).trim().toLowerCase()) ||
      club === null ||
      city === null
    ) {
      repaired = true;
    }
  } else if (source !== undefined) {
    repaired = true;
  }

  const matches: Match[] = [];
  if (Array.isArray(record.matches)) {
    const seen = new Set<string>();
    for (const item of record.matches) {
      if (!isStoredMatch(item) || seen.has(item.id)) {
        repaired = true;
        continue;
      }
      seen.add(item.id);
      matches.push(item);
    }
  } else if (record.matches !== undefined) {
    repaired = true;
  }

  let lastPublishedHandle: string | null = null;
  if (typeof record.lastPublishedHandle === "string" && isHandle(record.lastPublishedHandle)) {
    lastPublishedHandle = record.lastPublishedHandle;
  } else if (record.lastPublishedHandle) {
    repaired = true;
  }

  let lastPublishedSnapshot: string | null = null;
  if (
    typeof record.lastPublishedSnapshot === "string" &&
    record.lastPublishedSnapshot.length <= 500_000
  ) {
    lastPublishedSnapshot = record.lastPublishedSnapshot;
  } else if (record.lastPublishedSnapshot) {
    repaired = true;
  }

  return {
    book: { profile, matches, lastPublishedHandle, lastPublishedSnapshot },
    repaired,
  };
}

export type ParsedPublish =
  | {
      ok: true;
      profile: Profile;
      matches: Match[];
      previousHandle: string | null;
    }
  | { ok: false; error: string };

export function parsePublishBody(body: unknown): ParsedPublish {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Send your profile and matches to publish." };
  }
  const record = body as {
    profile?: Partial<Profile>;
    matches?: unknown;
    previousHandle?: unknown;
  };
  if (!record.profile || typeof record.profile !== "object") {
    return { ok: false, error: "Add a name and handle before publishing." };
  }

  const profile: Profile = {
    displayName: cleanText(record.profile.displayName, 40) ?? "",
    handle: (cleanText(record.profile.handle, 24) ?? "").toLowerCase(),
    club: cleanText(record.profile.club, 40) ?? "",
    city: cleanText(record.profile.city, 40) ?? "",
  };
  if (
    cleanText(record.profile.displayName, 40) === null ||
    cleanText(record.profile.club ?? "", 40) === null ||
    cleanText(record.profile.city ?? "", 40) === null
  ) {
    return { ok: false, error: "Shorten the profile text and try again." };
  }
  const profileErrors = validateProfile(profile);
  const firstError = Object.values(profileErrors)[0];
  if (firstError) return { ok: false, error: firstError };

  if (!Array.isArray(record.matches)) {
    return { ok: false, error: "Matches need to be a list." };
  }
  if (record.matches.length > 300) {
    return { ok: false, error: "Publish up to 300 matches at a time." };
  }

  const matches: Match[] = [];
  const seen = new Set<string>();
  for (const item of record.matches) {
    if (!isStoredMatch(item)) {
      return {
        ok: false,
        error: "One of the matches has a score that isn't a finished game.",
      };
    }
    if (seen.has(item.id)) {
      return { ok: false, error: "Two matches share the same id." };
    }
    seen.add(item.id);
    matches.push(item);
  }

  let previousHandle: string | null = null;
  if (record.previousHandle !== undefined && record.previousHandle !== null) {
    if (
      typeof record.previousHandle !== "string" ||
      !isHandle(record.previousHandle)
    ) {
      return { ok: false, error: "The previous link isn't a valid handle." };
    }
    previousHandle = record.previousHandle;
  }

  return { ok: true, profile, matches, previousHandle };
}

export function isFormat(value: string): value is Format {
  return value === "singles" || value === "doubles";
}
