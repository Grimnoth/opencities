import assert from "node:assert/strict";
import test from "node:test";
import { boardAddress, boardAsked, EACH, pageAddress, pageAsked, pagesIn } from "../src/lib/paging.ts";

test("twelve people fit on a page", () => {
  assert.equal(EACH, 12);
  assert.deepEqual([0, 1, 12, 13, 24, 25].map(pagesIn), [0, 1, 1, 2, 2, 3]);
});
test("an address opens its page, and a wrong one opens the nearest", () => {
  assert.deepEqual([null, "", "1", "2", "3", "9", "0", "-1", "2.5", "two"].map((p) => pageAsked(p, 30)), [0, 0, 0, 1, 2, 2, 0, 0, 0, 0]);
  assert.equal(pageAsked("2", 0), 0);
});
test("the first page keeps the short address", () => {
  assert.equal(pageAddress("/contributors", 0), "/contributors");
  assert.equal(pageAddress("/contributors/leaderboard", 1), "/contributors/leaderboard?page=2");
});
test("an address of the leaderboard opens the same page, ranking and person again", () => {
  const path = "/contributors/leaderboard", known = ["land", "reach"], people = Array.from({ length: 30 }, (_, i) => `user${i}`), listOf = () => people;
  assert.equal(boardAddress(path, "land", 0, null, "land"), path);
  assert.equal(boardAddress(path, "land", 1, null, "land"), `${path}?page=2`);
  assert.equal(boardAddress(path, "reach", 1, null, "land"), `${path}?by=reach&page=2`);
  // Whose row it is says enough: their page can change.
  assert.equal(boardAddress(path, "reach", 1, "user13", "land"), `${path}?by=reach#user13`);
  assert.deepEqual(boardAsked("?page=2", "", known, listOf), { by: "land", page: 1, user: null });
  assert.deepEqual(boardAsked("", "#user13", known, listOf), { by: "land", page: 1, user: "user13" });
  assert.deepEqual(boardAsked("?by=reach&page=9", "#nobody", known, listOf), { by: "reach", page: 2, user: null });
  assert.deepEqual(boardAsked("?by=other", "", known, listOf), { by: "land", page: 0, user: null });
});
