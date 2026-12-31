import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { changed, middleOf, politely, questions, snapshotOf, thin, toRead } from "../scripts/realism/score.mjs";

const list = JSON.parse(readFileSync(new URL("../scripts/realism/landmarks.json", import.meta.url), "utf8"));
const gray = (n, spots = 0) => { const b = Buffer.alloc(64 * 40, n); b.fill(255, 0, spots); return b.toString("base64"); };
const [a, b, c] = ["a", "b", "c"].map((id) => ({ place: "fr/paris", id, name: id, city: "Paris", views: [1, 2] }));

test("each landmark is listed once, with its spots", () => {
  assert.equal(new Set(list.map((l) => `${l.place}/${l.id}`)).size, list.length);
  for (const l of list) assert.ok(l.name && l.city && l.views.length && l.views.every((v) => v.at.length === 2 && v.distance > 0), l.id);
});

test("each landmark has a photo that anybody may use, with its author and page", () => {
  for (const { id, photo } of list) {
    assert.match(photo?.license ?? "", /^(CC0|Public domain|CC BY(-SA)? [1-4]\.\d)/, id);
    assert.ok(photo.author && photo.page.startsWith("https://commons.wikimedia.org/wiki/File:"), id);
    if (photo.license.startsWith("CC BY")) assert.match(photo.licenseUrl, /^https?:\/\/creativecommons\.org\//, id);
  }
});

test("a photo is asked for again when Commons says to wait", async () => {
  const waits = [], answers = [{ status: 429, headers: new Headers({ "retry-after": "40" }) }, { status: 200, headers: new Headers() }];
  assert.equal((await politely("x", { ask: async () => answers.shift(), wait: async (s) => waits.push(s) })).status, 200);
  assert.deepEqual(waits, [3, 40, 3]);
});

test("only a landmark with a changed picture is read again", () => {
  assert.equal(changed(gray(100), gray(106)), 0, "a little more light is no change");
  const seen = { "fr/paris/a": [gray(100), gray(100)], "fr/paris/b": [gray(100), gray(100)] }, now = { "fr/paris/a": [gray(100), gray(100, 9)], "fr/paris/b": [gray(100), gray(100, 200)] };
  const scored = new Set(["fr/paris/a", "fr/paris/b", "fr/paris/c"]);
  assert.deepEqual(toRead([a, b, c], now, seen, scored), [b], "c has no pictures today");
  assert.deepEqual(toRead([a, b], now, seen, new Set()), [a, b], "the first round reads all");
});

test("three whole readings make a score, and the others keep theirs", () => {
  assert.equal(middleOf(["70", "90", "80"].map((score) => `{"score":${score}}`)), 80);
  for (const wrong of [[], ['{"score":1}'], ['{"score":1}', '{"score":2}', "no"], ['{"score":1}', '{"score":2}', '{"score":101}']]) assert.equal(middleOf(wrong), null);
  const last = { landmarks: [{ place: "fr/paris", id: "a", name: "a", score: 50, commit: "old" }] }, s = snapshotOf([a, b, c], last, new Map([["fr/paris/b", 60]]), { date: "2027-01-01", commit: "new" });
  assert.deepEqual(s.landmarks.map((l) => [l.id, l.score, l.commit]), [["a", 50, "old"], ["b", 60, "new"]]);
});

test("each reading is a question of its own, with the photo and every view", () => {
  const q = questions(a, 7, Buffer.from("p"), [Buffer.from("1"), Buffer.from("2")]);
  assert.deepEqual(q.map((x) => x.custom_id), ["7-0", "7-1", "7-2"]);
  assert.equal(q[0].params.messages[0].content.filter((x) => x.type === "image").length, 3);
});

test("old snapshots thin out to one a week", () => {
  const all = Array.from({ length: 100 }, (_, i) => ({ date: new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10) })), kept = thin(all);
  assert.ok(kept.length > 40 && kept.length < 50, String(kept.length));
  assert.deepEqual([kept[0], kept.at(-1)], [all[0], all.at(-1)]);
  assert.deepEqual(thin(kept), kept, "again changes nothing");
});
