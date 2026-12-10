import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { countGameWins, gameError, isValidGame, validateGames } from "./scoring";

describe("game scores", () => {
  it("accepts a regulation finish and an early stop", () => {
    assert.equal(isValidGame(21, 19), true);
    assert.equal(isValidGame(21, 20), true);
    assert.equal(isValidGame(15, 8), true);
    assert.equal(isValidGame(7, 3), true);
    assert.equal(isValidGame(30, 27), true);
  });

  it("rejects a level score", () => {
    assert.equal(
      gameError(11, 11),
      "A game can't finish level. The side ahead takes it.",
    );
  });

  it("rejects a score past 99", () => {
    assert.equal(gameError(100, 90), "Keep each score to 99 or less.");
  });

  it("rejects a negative or fractional score", () => {
    assert.equal(gameError(-1, 5), "Scores can't be negative.");
    assert.equal(gameError(1.5, 0), "Scores are whole numbers.");
  });

  it("gives an early stop to the side that is ahead", () => {
    assert.equal(isValidGame(1, 0), true);
    assert.equal(
      validateGames([
        { yours: 15, theirs: 8 },
        { yours: 11, theirs: 6 },
      ]),
      null,
    );
    assert.deepEqual(
      countGameWins([
        { yours: 15, theirs: 8 },
        { yours: 6, theirs: 11 },
        { yours: 15, theirs: 13 },
      ]),
      [2, 1],
    );
  });
});

describe("best of 3", () => {
  it("finishes in two games when one side sweeps", () => {
    assert.equal(
      validateGames([
        { yours: 21, theirs: 15 },
        { yours: 21, theirs: 18 },
      ]),
      null,
    );
  });

  it("requires a deciding game at 1–1", () => {
    assert.match(
      validateGames([
        { yours: 21, theirs: 15 },
        { yours: 18, theirs: 21 },
      ]) ?? "",
      /deciding game/,
    );
  });

  it("accepts a 2–1 match and rejects a third game after 2–0", () => {
    assert.equal(
      validateGames([
        { yours: 21, theirs: 15 },
        { yours: 19, theirs: 21 },
        { yours: 21, theirs: 17 },
      ]),
      null,
    );
    assert.match(
      validateGames([
        { yours: 21, theirs: 12 },
        { yours: 21, theirs: 14 },
        { yours: 21, theirs: 10 },
      ]) ?? "",
      /already over/,
    );
  });
});
