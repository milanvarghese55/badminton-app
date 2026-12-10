"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { MatchList } from "@/components/match-list";
import { StatsPanel } from "@/components/stats-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useScorebook } from "@/hooks/use-scorebook";
import {
  isHandle,
  normalizeProfile,
  snapshot,
  validateProfile,
  type ProfileErrors,
} from "@/lib/publish";
import { loadScorebook, saveScorebook } from "@/lib/storage";
import { computeStats } from "@/lib/stats";
import type { Profile } from "@/lib/types";

const controlClass = "h-11 bg-card px-3 md:text-base";

export function ProfileScreen() {
  const { book, warning } = useScorebook();
  const [draft, setDraft] = useState<Profile | null>(null);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const profileDraft = (dirty ? draft : null) ?? book.profile;

  if (!profileDraft) {
    return (
      <p role="status" className="text-muted-foreground">
        Opening your profile…
      </p>
    );
  }

  const activeProfile = profileDraft;
  const normalized = normalizeProfile(activeProfile);
  const preview = { ...book, profile: normalized };
  const currentSnapshot = snapshot(preview);
  const inSync =
    book.lastPublishedSnapshot !== null &&
    book.lastPublishedSnapshot === currentSnapshot;
  const publicPath = book.lastPublishedHandle
    ? `/p/${book.lastPublishedHandle}`
    : "";
  const stats = computeStats(book.matches);

  function update(patch: Partial<Profile>) {
    setDraft((current) => {
      const base = (dirty ? current : null) ?? book?.profile;
      if (!base) return current;
      return { ...base, ...patch };
    });
    setDirty(true);
    setPublishError(null);
  }

  function saveLocal(profile: Profile) {
    const current = loadScorebook().book;
    const next = { ...current, profile };
    saveScorebook(next);
    setDraft(null);
    setDirty(false);
    return next;
  }

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const profile = normalizeProfile(activeProfile);
    const nextErrors = validateProfile(profile);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    saveLocal(profile);
    toast.success("Profile saved on this device.");
  }

  async function publish() {
    const profile = normalizeProfile(activeProfile);
    const nextErrors = validateProfile(profile);
    setErrors(nextErrors);
    setPublishError(null);
    if (Object.keys(nextErrors).length > 0) return;

    const saved = saveLocal(profile);
    if (snapshot(saved) === saved.lastPublishedSnapshot && saved.lastPublishedHandle) {
      await copy(`${window.location.origin}/p/${saved.lastPublishedHandle}`);
      return;
    }

    setPublishing(true);
    try {
      const response = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          matches: saved.matches,
          previousHandle: saved.lastPublishedHandle,
        }),
      });
      const payload = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !payload.url) {
        setPublishError(
          payload.error ??
            "Profile is saved on this device, but the public page didn’t update.",
        );
        return;
      }
      const published = {
        ...saved,
        profile,
        lastPublishedHandle: profile.handle,
        lastPublishedSnapshot: snapshot({ profile, matches: saved.matches }),
      };
      saveScorebook(published);
      setDirty(false);
      await copy(`${window.location.origin}${payload.url}`);
    } catch {
      setPublishError(
        "Profile is saved on this device, but the public page didn’t update.",
      );
    } finally {
      setPublishing(false);
    }
  }

  function clearMatches() {
    const current = loadScorebook().book;
    saveScorebook({ ...current, matches: [] });
    setClearing(false);
    toast.success("Matches cleared on this device.");
  }

  const buttonLabel = publishing
    ? "Publishing…"
    : inSync
      ? "Copy link"
      : book.lastPublishedSnapshot
        ? "Update public page"
        : "Publish and copy link";

  return (
    <div className="grid gap-8">
      <div className="grid gap-2">
        <p className="text-sm font-medium tracking-wide text-court uppercase">
          Profile
        </p>
        <h1 className="font-heading text-4xl tracking-tight sm:text-5xl">
          {normalized.displayName || "Your profile"}
        </h1>
        <p className="max-w-prose text-muted-foreground">
          This is the page other people can open. Matches stay on this device until you publish.
        </p>
      </div>

      {warning ? (
        <p role="status" className="rounded-xl border border-gold/50 bg-gold/15 px-3 py-2 text-sm">
          {warning}
        </p>
      ) : null}

      <form onSubmit={save} noValidate className="grid gap-4">
        <h2 className="text-sm font-medium tracking-wide text-court uppercase">
          Player
        </h2>
        <Field id="displayName" label="Name" error={errors.displayName}>
          <Input
            id="displayName"
            value={activeProfile.displayName}
            onChange={(event) => update({ displayName: event.target.value })}
            placeholder="Maya Chen"
            maxLength={40}
            className={controlClass}
            aria-invalid={Boolean(errors.displayName)}
            autoComplete="name"
          />
        </Field>
        <Field
          id="handle"
          label="Handle"
          error={errors.handle}
          hint={
            isHandle(normalized.handle)
              ? `Public link: /p/${normalized.handle}`
              : "3–24 letters, numbers, or hyphens. This becomes the link."
          }
        >
          <Input
            id="handle"
            value={activeProfile.handle}
            onChange={(event) =>
              update({
                handle: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
              })
            }
            placeholder="maya-chen"
            maxLength={24}
            className={controlClass}
            aria-invalid={Boolean(errors.handle)}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="club" label="Club" error={errors.club} optional>
            <Input
              id="club"
              value={activeProfile.club}
              onChange={(event) => update({ club: event.target.value })}
              placeholder="Riverside"
              maxLength={40}
              className={controlClass}
              aria-invalid={Boolean(errors.club)}
            />
          </Field>
          <Field id="city" label="City" error={errors.city} optional>
            <Input
              id="city"
              value={activeProfile.city}
              onChange={(event) => update({ city: event.target.value })}
              placeholder="Oakland"
              maxLength={40}
              className={controlClass}
              aria-invalid={Boolean(errors.city)}
            />
          </Field>
        </div>
        <Button type="submit" variant="outline" className="h-11 w-fit px-4">
          Save on this device
        </Button>
      </form>

      <section className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-medium tracking-wide text-court uppercase">
          Share
        </h2>
        <p className="text-sm text-muted-foreground">
          {inSync
            ? "The public page matches this scorebook."
            : book.lastPublishedSnapshot
              ? "The public page is behind what you have here."
              : "Not on a public page yet."}
        </p>
        {publicPath ? (
          <Input
            readOnly
            value={publicPath}
            aria-label="Public profile link"
            className={controlClass}
            onFocus={(event) => event.currentTarget.select()}
          />
        ) : null}
        {publishError ? (
          <p role="alert" className="text-sm text-destructive">
            {publishError}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            className="h-11 px-4"
            disabled={publishing}
            onClick={() => void publish()}
          >
            {buttonLabel}
          </Button>
          {book.lastPublishedHandle && inSync ? (
            <a
              href={`/p/${book.lastPublishedHandle}`}
              className="inline-flex h-11 items-center rounded-lg px-2 text-sm font-medium text-court hover:underline"
            >
              View public page
            </a>
          ) : null}
        </div>
      </section>

      <StatsPanel stats={stats} />

      <section className="grid gap-3">
        <h2 className="text-sm font-medium tracking-wide text-court uppercase">
          History
        </h2>
        <MatchList
          matches={book.matches}
          linked
          empty="Log a match and it will show up here and on the public page after you publish."
        />
      </section>

      {book.matches.length > 0 ? (
        <div>
          <Button
            type="button"
            variant="destructive"
            className="h-11"
            onClick={() => setClearing(true)}
          >
            Clear all matches
          </Button>
        </div>
      ) : null}

      <ConfirmDialog
        open={clearing}
        onOpenChange={setClearing}
        title="Clear every match?"
        description="Your name and handle stay on this device. The public page updates only when you publish again."
        confirmLabel="Clear matches"
        onConfirm={clearMatches}
      />
    </div>
  );
}

async function copy(url: string) {
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Link copied.");
  } catch {
    toast.error("Published. Select the link and copy it yourself.");
  }
}

function Field({
  id,
  label,
  error,
  hint,
  optional,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>
        {label}
        {optional ? <span className="font-normal text-muted-foreground"> optional</span> : null}
      </Label>
      {children}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : (
        hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null
      )}
    </div>
  );
}
