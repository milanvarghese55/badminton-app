import { streakLabel, type Stats } from "@/lib/stats";

export function StatsPanel({ stats }: { stats: Stats }) {
  const record =
    stats.played === 0 ? "0–0" : `${stats.wins}–${stats.losses}`;

  return (
    <section className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium tracking-wide text-court uppercase">
            Record
          </h2>
          <p className="font-heading text-5xl tracking-tight tabular-nums">
            {record}
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          {stats.played === 0
            ? "No matches yet"
            : `${stats.played} ${stats.played === 1 ? "match" : "matches"} · ${stats.winRate}% wins`}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        <Stat label="Games" value={`${stats.gamesFor}–${stats.gamesAgainst}`} />
        <Stat label="Points" value={`${stats.pointsFor}–${stats.pointsAgainst}`} />
        <Stat label="Streak" value={streakLabel(stats.streak)} />
      </dl>
      {stats.form.length > 0 ? (
        <div className="grid gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">
            Recent form, oldest to newest
          </h3>
          <ol className="flex flex-wrap gap-1.5" aria-label="Recent form">
            {stats.form.map((item) => (
              <li
                key={item.id}
                aria-label={item.result === "W" ? "Win" : "Loss"}
                className={
                  item.result === "W"
                    ? "grid size-8 place-items-center rounded-full bg-court text-xs font-semibold text-primary-foreground"
                    : "grid size-8 place-items-center rounded-full bg-loss text-xs font-semibold text-primary-foreground"
                }
              >
                {item.result}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted px-3 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}
