import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildSampleMatches } from "./sample";
import { coerceScorebook, isHandle, parsePublishBody } from "./publish";

describe("handles", () => {
  it("accepts a short public slug", () => {
    assert.equal(isHandle("maya"), true);
    assert.equal(isHandle("mina-chen"), true);
    assert.equal(isHandle("ab"), false);
    assert.equal(isHandle("Mina"), false);
    assert.equal(isHandle("-maya"), false);
    assert.equal(isHandle("maya--chen"), false);
  });
});

describe("publish payload", () => {
  it("accepts a profile and the sample week", () => {
    const parsed = parsePublishBody({
      profile: {
        displayName: "Maya Chen",
        handle: "maya-chen",
        club: "Riverside",
        city: "Oakland",
      },
      matches: buildSampleMatches(new Date(2026, 9, 9)),
      previousHandle: "old-maya",
    });
    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.equal(parsed.profile.handle, "maya-chen");
      assert.equal(parsed.matches.length, 4);
      assert.equal(parsed.previousHandle, "old-maya");
    }
  });

  it("accepts a game the players stopped early", () => {
    const matches = buildSampleMatches(new Date(2026, 9, 9));
    matches[0] = {
      ...matches[0],
      games: [
        { yours: 15, theirs: 8 },
        { yours: 11, theirs: 6 },
      ],
    };
    const parsed = parsePublishBody({
      profile: { displayName: "Maya", handle: "maya", club: "", city: "" },
      matches,
    });
    assert.equal(parsed.ok, true);
  });

  it("rejects a level game", () => {
    const matches = buildSampleMatches(new Date(2026, 9, 9));
    matches[0] = {
      ...matches[0],
      games: [
        { yours: 15, theirs: 15 },
        { yours: 21, theirs: 18 },
      ],
    };
    const parsed = parsePublishBody({
      profile: { displayName: "Maya", handle: "maya", club: "", city: "" },
      matches,
    });
    assert.equal(parsed.ok, false);
  });
});

describe("saved scorebook", () => {
  it("keeps a book this app wrote", () => {
    const matches = buildSampleMatches(new Date(2026, 9, 9));
    const coerced = coerceScorebook({
      version: 1,
      profile: { displayName: "Maya", handle: "maya", club: "", city: "" },
      matches,
      lastPublishedHandle: "maya",
      lastPublishedSnapshot: "{\"profile\":{}}",
    });
    assert.equal(coerced.repaired, false);
    assert.equal(coerced.book.matches.length, 4);
    assert.equal(coerced.book.profile.handle, "maya");
  });

  it("writes a repaired book that reads back cleanly", () => {
    const matches = buildSampleMatches(new Date(2026, 9, 9));
    matches.push({
      ...matches[0],
      id: "sample-broken",
      games: [
        { yours: 10, theirs: 10 },
        { yours: 8, theirs: 4 },
      ],
    });
    const coerced = coerceScorebook({
      profile: { displayName: "Maya", handle: "maya", club: "", city: "" },
      matches,
      lastPublishedHandle: null,
      lastPublishedSnapshot: null,
    });
    const again = coerceScorebook({ version: 1, ...coerced.book });
    assert.equal(coerced.repaired, true);
    assert.equal(again.repaired, false);
    assert.equal(again.book.matches.length, 4);
  });

  it("drops a match with an illegal score", () => {
    const matches = buildSampleMatches(new Date(2026, 9, 9));
    matches[0] = {
      ...matches[0],
      games: [
        { yours: 6, theirs: 6 },
        { yours: 21, theirs: 18 },
      ],
    };
    const coerced = coerceScorebook({
      profile: { displayName: "Maya", handle: "maya", club: "", city: "" },
      matches,
      lastPublishedHandle: null,
      lastPublishedSnapshot: null,
    });
    assert.equal(coerced.repaired, true);
    assert.equal(coerced.book.matches.length, 3);
  });
});
