import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildSampleMatches } from "./sample";
import { validateGames } from "./scoring";
import { computeStats } from "./stats";

describe("stats", () => {
  it("reads the sample week as three wins and a two-win streak", () => {
    const matches = buildSampleMatches(new Date(2026, 9, 9));
    for (const match of matches) {
      assert.equal(validateGames(match.games), null);
    }

    const stats = computeStats(matches);
    assert.equal(stats.played, 4);
    assert.equal(stats.wins, 3);
    assert.equal(stats.losses, 1);
    assert.equal(stats.winRate, 75);
    assert.deepEqual(
      stats.form.map((item) => item.result),
      ["W", "L", "W", "W"],
    );
    assert.deepEqual(stats.streak, { result: "W", count: 2 });
    assert.equal(stats.gamesFor, 7);
    assert.equal(stats.gamesAgainst, 3);
  });

  it("starts from an empty book", () => {
    const stats = computeStats([]);
    assert.equal(stats.played, 0);
    assert.equal(stats.winRate, null);
    assert.equal(stats.streak, null);
    assert.deepEqual(stats.form, []);
  });
});
