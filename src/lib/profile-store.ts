import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { cache } from "react";
import { connection } from "next/server";
import { isHandle, parsePublishBody } from "@/lib/publish";
import type { Match, Profile, PublishedProfile } from "@/lib/types";

const filePath = path.join(process.cwd(), "data", "profiles.json");

type Database = Record<string, PublishedProfile>;

async function readAll(): Promise<Database> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as Database;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    return {};
  }
}

async function writeAll(database: Database) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const temporary = `${filePath}.tmp`;
  await fs.writeFile(temporary, JSON.stringify(database, null, 2));
  await fs.rename(temporary, filePath);
}

export const getPublished = cache(async (handle: string): Promise<PublishedProfile | null> => {
  await connection();
  if (!isHandle(handle)) return null;
  const database = await readAll();
  const entry = database[handle];
  if (!entry) return null;
  const parsed = parsePublishBody(entry);
  if (!parsed.ok || parsed.profile.handle !== handle) return null;
  return {
    profile: parsed.profile,
    matches: parsed.matches,
    publishedAt: typeof entry.publishedAt === "string" ? entry.publishedAt : "",
  };
});

export async function savePublished(
  profile: Profile,
  matches: Match[],
  previousHandle: string | null,
) {
  const database = await readAll();
  const publishedAt = new Date().toISOString();
  database[profile.handle] = { profile, matches, publishedAt };
  if (previousHandle && previousHandle !== profile.handle) {
    delete database[previousHandle];
  }
  await writeAll(database);
  return database[profile.handle];
}
