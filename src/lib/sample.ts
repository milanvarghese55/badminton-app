import type { Match } from "@/lib/types";

function shiftDate(base: Date, offset: number): string {
  const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function buildSampleMatches(today: Date): Match[] {
  const played = (offset: number) => shiftDate(today, offset);
  const stamp = (offset: number) => `${played(offset)}T15:00:00.000Z`;

  return [
    {
      id: "sample-mina-chen",
      playedOn: played(-1),
      format: "singles",
      partner: "",
      opponents: ["Mina Chen"],
      games: [
        { yours: 21, theirs: 15 },
        { yours: 19, theirs: 21 },
        { yours: 21, theirs: 17 },
      ],
      venue: "Hall B",
      note: "Long third game. She caught the lines on the backhand side.",
      createdAt: stamp(-1),
    },
    {
      id: "sample-club-doubles",
      playedOn: played(-4),
      format: "doubles",
      partner: "Jules Adeyemi",
      opponents: ["Nora Shah", "Eli Voss"],
      games: [
        { yours: 21, theirs: 19 },
        { yours: 21, theirs: 14 },
      ],
      venue: "Club night",
      note: "",
      createdAt: stamp(-4),
    },
    {
      id: "sample-owen-park",
      playedOn: played(-8),
      format: "singles",
      partner: "",
      opponents: ["Owen Park"],
      games: [
        { yours: 19, theirs: 21 },
        { yours: 21, theirs: 16 },
        { yours: 15, theirs: 21 },
      ],
      venue: "Court 2",
      note: "Flat lifts kept coming back.",
      createdAt: stamp(-8),
    },
    {
      id: "sample-priya-raman",
      playedOn: played(-12),
      format: "singles",
      partner: "",
      opponents: ["Priya Raman"],
      games: [
        { yours: 21, theirs: 11 },
        { yours: 21, theirs: 18 },
      ],
      venue: "Hall B",
      note: "",
      createdAt: stamp(-12),
    },
  ];
}
