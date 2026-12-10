export type Format = "singles" | "doubles";

export type GameScore = {
  yours: number;
  theirs: number;
};

export type MatchInput = {
  playedOn: string;
  format: Format;
  partner: string;
  opponents: string[];
  games: GameScore[];
  venue: string;
  note: string;
};

export type Match = MatchInput & {
  id: string;
  createdAt: string;
};

export type Profile = {
  displayName: string;
  handle: string;
  club: string;
  city: string;
};

export type Scorebook = {
  profile: Profile;
  matches: Match[];
  lastPublishedHandle: string | null;
  lastPublishedSnapshot: string | null;
};

export type PublishedProfile = {
  profile: Profile;
  matches: Match[];
  publishedAt: string;
};
