"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { localIsoDate } from "@/lib/format";
import { gameError, validateGames } from "@/lib/scoring";
import { isIsoDate } from "@/lib/publish";
import { loadScorebook, saveScorebook } from "@/lib/storage";
import type { Format, GameScore, Match, MatchInput } from "@/lib/types";
import { useScorebook } from "@/hooks/use-scorebook";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "cn";

const controlClass = "h-11 bg-card px-3 md:text-base";

type Pair = { yours: string; theirs: string };

type FieldKey =
  | "playedOn"
  | "partner"
  | "opponent1"
  | "opponent2"
  | "game1"
  | "game2"
  | "game3"
  | "venue"
  | "note";

type ReadPair =
  | { state: "empty" }
  | { state: "partial" }
  | { state: "invalid"; message: string }
  | { state: "valid"; game: GameScore };

function readPair(pair: Pair): ReadPair {
  const yours = pair.yours.trim();
  const theirs = pair.theirs.trim();
  if (!yours && !theirs) return { state: "empty" };
  if (!yours || !theirs) return { state: "partial" };
  if (!/^\d{1,2}$/.test(yours) || !/^\d{1,2}$/.test(theirs)) {
    return { state: "invalid", message: "Scores are whole numbers from 0 to 99." };
  }
  const game = { yours: Number(yours), theirs: Number(theirs) };
  const message = gameError(game.yours, game.theirs);
  if (message) return { state: "invalid", message };
  return { state: "valid", game };
}

function pairsFrom(match: Match | null): [Pair, Pair, Pair] {
  const at = (index: number): Pair => ({
    yours: match?.games[index] ? String(match.games[index].yours) : "",
    theirs: match?.games[index] ? String(match.games[index].theirs) : "",
  });
  return [at(0), at(1), at(2)];
}

export function NewMatchScreen() {
  const router = useRouter();

  return (
    <MatchForm
      heading="Log a match"
      lede="Best of 3. Stop a game at any score you both agree on. The side ahead takes it."
      submitLabel="Save match"
      initial={null}
      onSave={(input) => {
        const book = loadScorebook().book;
        const match: Match = {
          ...input,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        };
        saveScorebook({ ...book, matches: [...book.matches, match] });
        router.push(`/matches/${match.id}`);
      }}
    />
  );
}

export function EditMatchScreen({ matchId }: { matchId: string }) {
  const router = useRouter();
  const { book, hydrated } = useScorebook();

  if (!hydrated) {
    return <p className="text-muted-foreground">Opening match…</p>;
  }

  const match = book.matches.find((item) => item.id === matchId);
  if (!match) return <MissingMatch />;

  return (
    <MatchForm
      key={match.id}
      heading="Edit match"
      lede="Fix the scorecard. The public page keeps the old one until you publish again."
      submitLabel="Save changes"
      initial={match}
      onSave={(input) => {
        const current = loadScorebook().book;
        saveScorebook({
          ...current,
          matches: current.matches.map((item) =>
            item.id === match.id ? { ...item, ...input } : item,
          ),
        });
        router.push(`/matches/${match.id}`);
      }}
    />
  );
}

function MatchForm({
  heading,
  lede,
  submitLabel,
  initial,
  onSave,
}: {
  heading: string;
  lede: string;
  submitLabel: string;
  initial: Match | null;
  onSave: (input: MatchInput) => void;
}) {
  const [playedOn, setPlayedOn] = useState(initial?.playedOn ?? "");
  const [format, setFormat] = useState<Format>(initial?.format ?? "singles");
  const [partner, setPartner] = useState(initial?.partner ?? "");
  const [opponents, setOpponents] = useState<[string, string]>([
    initial?.opponents[0] ?? "",
    initial?.opponents[1] ?? "",
  ]);
  const [pairs, setPairs] = useState<[Pair, Pair, Pair]>(pairsFrom(initial));
  const [venue, setVenue] = useState(initial?.venue ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const first = readPair(pairs[0]);
  const second = readPair(pairs[1]);
  const third = readPair(pairs[2]);
  const split = isSplit(first, second);
  const swept = isSweep(first, second);
  const showThird = split || third.state !== "empty";
  const preview = previewText(first, second, third, swept, split);

  function updatePair(index: 0 | 1 | 2, side: keyof Pair, value: string) {
    setPairs((current) => {
      const next = [...current] as [Pair, Pair, Pair];
      next[index] = { ...next[index], [side]: value.replace(/[^\d]/g, "").slice(0, 2) };
      return next;
    });
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Partial<Record<FieldKey, string>> = {};
    const day = playedOn || localIsoDate(new Date());
    if (!isIsoDate(day)) nextErrors.playedOn = "Pick the day you played.";
    if (format === "doubles" && !partner.trim()) {
      nextErrors.partner = "Add your partner.";
    } else if (partner.trim().length > 40) {
      nextErrors.partner = "Keep the name to 40 characters.";
    }
    if (!opponents[0].trim()) nextErrors.opponent1 = "Add an opponent.";
    else if (opponents[0].trim().length > 40) {
      nextErrors.opponent1 = "Keep the name to 40 characters.";
    }
    if (format === "doubles") {
      if (!opponents[1].trim()) nextErrors.opponent2 = "Add the second opponent.";
      else if (opponents[1].trim().length > 40) {
        nextErrors.opponent2 = "Keep the name to 40 characters.";
      }
    }
    if (venue.trim().length > 80) nextErrors.venue = "Keep the court to 80 characters.";
    if (note.trim().length > 280) nextErrors.note = "Keep the note to 280 characters.";

    assignGameError(nextErrors, "game1", first, "Enter game 1.");
    assignGameError(nextErrors, "game2", second, "Enter game 2.");
    if (swept && third.state !== "empty") {
      nextErrors.game3 = "This match ended in two games. Clear the third score.";
    } else if (split) {
      assignGameError(nextErrors, "game3", third, "Add the deciding game.");
    }

    const games: GameScore[] = [];
    if (first.state === "valid") games.push(first.game);
    if (second.state === "valid") games.push(second.game);
    if (split && third.state === "valid") games.push(third.game);
    if (!nextErrors.game1 && !nextErrors.game2 && !nextErrors.game3) {
      const structure = validateGames(games);
      if (structure) nextErrors.game1 = structure;
    }

    setErrors(nextErrors);
    const firstInvalid = (
      [
        "playedOn",
        "partner",
        "opponent1",
        "opponent2",
        "game1",
        "game2",
        "game3",
        "venue",
        "note",
      ] as const
    ).find((key) => nextErrors[key]);
    if (firstInvalid) {
      document.getElementById(fieldId(firstInvalid))?.focus();
      return;
    }

    onSave({
      playedOn: day,
      format,
      partner: format === "doubles" ? partner.trim() : "",
      opponents:
        format === "doubles"
          ? [opponents[0].trim(), opponents[1].trim()]
          : [opponents[0].trim()],
      games,
      venue: venue.trim(),
      note: note.trim(),
    });
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-8">
      <div className="grid gap-2">
        <Link href="/" className="text-sm font-medium text-court hover:underline">
          Back to scorebook
        </Link>
        <h1 className="font-heading text-4xl tracking-tight">{heading}</h1>
        <p className="max-w-prose text-muted-foreground">{lede}</p>
      </div>

      <section className="grid gap-4">
        <h2 className="text-sm font-medium tracking-wide text-court uppercase">
          Who played
        </h2>
        <div role="radiogroup" aria-label="Match format" className="grid grid-cols-2 gap-2">
          {(["singles", "doubles"] as const).map((option) => (
            <Button
              key={option}
              type="button"
              variant={format === option ? "default" : "outline"}
              className="h-11"
              aria-pressed={format === option}
              onClick={() => setFormat(option)}
            >
              {option === "singles" ? "Singles" : "Doubles"}
            </Button>
          ))}
        </div>
        {format === "doubles" ? (
          <Field id="partner" label="Your partner" error={errors.partner}>
            <Input
              id="partner"
              value={partner}
              onChange={(event) => setPartner(event.target.value)}
              placeholder="Jules Adeyemi"
              maxLength={40}
              className={controlClass}
              aria-invalid={Boolean(errors.partner)}
              autoComplete="name"
            />
          </Field>
        ) : null}
        <Field
          id="opponent1"
          label={format === "doubles" ? "Opponent 1" : "Opponent"}
          error={errors.opponent1}
        >
          <Input
            id="opponent1"
            value={opponents[0]}
            onChange={(event) =>
              setOpponents([event.target.value, opponents[1]])
            }
            placeholder="Mina Chen"
            maxLength={40}
            className={controlClass}
            aria-invalid={Boolean(errors.opponent1)}
            autoComplete="off"
          />
        </Field>
        {format === "doubles" ? (
          <Field id="opponent2" label="Opponent 2" error={errors.opponent2}>
            <Input
              id="opponent2"
              value={opponents[1]}
              onChange={(event) =>
                setOpponents([opponents[0], event.target.value])
              }
              placeholder="Eli Voss"
              maxLength={40}
              className={controlClass}
              aria-invalid={Boolean(errors.opponent2)}
              autoComplete="off"
            />
          </Field>
        ) : null}
      </section>

      <section className="grid gap-4">
        <div className="grid gap-1">
          <h2 className="text-sm font-medium tracking-wide text-court uppercase">
            Games
          </h2>
          <p className="text-sm text-muted-foreground">
            End the game whenever you decide. 21–19, 15–8, and 7–3 all count. A level score does not.
          </p>
        </div>
        <GameRow
          index={0}
          label="Game 1"
          pair={pairs[0]}
          yourSide={format === "doubles" ? "Your side" : "You"}
          theirSide={format === "doubles" ? "Their side" : "Them"}
          error={errors.game1}
          onChange={(side, value) => updatePair(0, side, value)}
        />
        <GameRow
          index={1}
          label="Game 2"
          pair={pairs[1]}
          yourSide={format === "doubles" ? "Your side" : "You"}
          theirSide={format === "doubles" ? "Their side" : "Them"}
          error={errors.game2}
          onChange={(side, value) => updatePair(1, side, value)}
        />
        {showThird ? (
          <GameRow
            index={2}
            label="Deciding game"
            pair={pairs[2]}
            yourSide={format === "doubles" ? "Your side" : "You"}
            theirSide={format === "doubles" ? "Their side" : "Them"}
            error={errors.game3}
            onChange={(side, value) => updatePair(2, side, value)}
          />
        ) : null}
        <p aria-live="polite" className="text-sm font-medium text-court">
          {preview}
        </p>
      </section>

      <section className="grid gap-4">
        <h2 className="text-sm font-medium tracking-wide text-court uppercase">
          When and where
        </h2>
        <Field
          id="playedOn"
          label="Date"
          error={errors.playedOn}
          hint="Leave blank for today."
        >
          <Input
            id="playedOn"
            type="date"
            value={playedOn}
            onChange={(event) => setPlayedOn(event.target.value)}
            className={controlClass}
            aria-invalid={Boolean(errors.playedOn)}
          />
        </Field>
        <Field id="venue" label="Court or hall" error={errors.venue} optional>
          <Input
            id="venue"
            value={venue}
            onChange={(event) => setVenue(event.target.value)}
            placeholder="Hall B"
            maxLength={80}
            className={controlClass}
            aria-invalid={Boolean(errors.venue)}
          />
        </Field>
        <Field id="note" label="Note" error={errors.note} optional>
          <Textarea
            id="note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="What decided it?"
            maxLength={280}
            className="min-h-24 bg-card px-3 py-2 md:text-base"
            aria-invalid={Boolean(errors.note)}
          />
        </Field>
      </section>

      <Button type="submit" className="h-11 px-4 text-base sm:w-fit">
        {submitLabel}
      </Button>
    </form>
  );
}

function GameRow({
  index,
  label,
  pair,
  yourSide,
  theirSide,
  error,
  onChange,
}: {
  index: number;
  label: string;
  pair: Pair;
  yourSide: string;
  theirSide: string;
  error?: string;
  onChange: (side: keyof Pair, value: string) => void;
}) {
  const yoursId = index === 0 ? "game1" : index === 1 ? "game2" : "game3";
  return (
    <fieldset className="grid gap-2 rounded-2xl border border-border bg-card p-3">
      <legend className="px-1 text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
        <div className="grid gap-1.5">
          <Label htmlFor={yoursId}>{yourSide}</Label>
          <Input
            id={yoursId}
            inputMode="numeric"
            value={pair.yours}
            onChange={(event) => onChange("yours", event.target.value)}
            aria-invalid={Boolean(error)}
            className="h-12 bg-background text-center font-mono text-lg tabular-nums md:text-lg"
          />
        </div>
        <span aria-hidden="true" className="pb-3 text-muted-foreground">
          –
        </span>
        <div className="grid gap-1.5">
          <Label htmlFor={`${yoursId}-theirs`}>{theirSide}</Label>
          <Input
            id={`${yoursId}-theirs`}
            inputMode="numeric"
            value={pair.theirs}
            onChange={(event) => onChange("theirs", event.target.value)}
            aria-invalid={Boolean(error)}
            className="h-12 bg-background text-center font-mono text-lg tabular-nums md:text-lg"
          />
        </div>
      </div>
      {error ? (
        <p id={`${yoursId}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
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
      ) : hint ? (
        <p className="text-sm text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

function fieldId(key: FieldKey): string {
  if (key === "game1" || key === "game2" || key === "game3") return key;
  return key;
}

function assignGameError(
  errors: Partial<Record<FieldKey, string>>,
  key: "game1" | "game2" | "game3",
  pair: ReadPair,
  emptyMessage: string,
) {
  if (pair.state === "valid") return;
  if (pair.state === "invalid") errors[key] = pair.message;
  else errors[key] = emptyMessage;
}

function isSplit(first: ReadPair, second: ReadPair): boolean {
  if (first.state !== "valid" || second.state !== "valid") return false;
  const firstYours = first.game.yours > first.game.theirs;
  const secondYours = second.game.yours > second.game.theirs;
  return firstYours !== secondYours;
}

function isSweep(first: ReadPair, second: ReadPair): boolean {
  if (first.state !== "valid" || second.state !== "valid") return false;
  const firstYours = first.game.yours > first.game.theirs;
  const secondYours = second.game.yours > second.game.theirs;
  return firstYours === secondYours;
}

function previewText(
  first: ReadPair,
  second: ReadPair,
  third: ReadPair,
  swept: boolean,
  split: boolean,
): string {
  if (!swept && !split) return "";
  if (swept && third.state !== "empty") {
    return "This match ended in two games.";
  }
  if (swept && first.state === "valid") {
    return first.game.yours > first.game.theirs
      ? "You win in two games."
      : "You lose in two games.";
  }
  if (split && third.state !== "valid") return "One game each. Add the deciding game.";
  if (
    split &&
    third.state === "valid" &&
    first.state === "valid" &&
    second.state === "valid"
  ) {
    const yours = [first.game, second.game, third.game].filter(
      (game) => game.yours > game.theirs,
    ).length;
    return yours === 2 ? "You win 2–1." : "You lose 2–1.";
  }
  return "";
}

export function MissingMatch() {
  return (
    <div className="grid gap-3">
      <h1 className="font-heading text-4xl tracking-tight">Match not in this book</h1>
      <p className="text-muted-foreground">
        That scorecard isn’t saved on this device.
      </p>
      <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "h-11 w-fit px-4")}>
        Back to scorebook
      </Link>
    </div>
  );
}
