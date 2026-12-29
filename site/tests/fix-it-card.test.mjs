import assert from "node:assert/strict";
import test from "node:test";
import { act, blank, reportOf } from "../src/lib/fix-it-card.ts";
import { parse } from "../src/lib/fix-it.ts";

const id = "00000000-0000-4000-8000-000000000001", spot = (x, y = 500) => ({ x, y, on: "w1", lat: 38.7, lon: -9.1 });
const run = (...acts) => acts.reduce(act, blank(id)), place = (tag, x) => ({ do: "place", tag, spot: spot(x) }), tags = (c) => c.marks.map((m) => m.tag);

test("tags go on the card, and a fourth is refused", () => {
  const three = run(place("broken", 100), place("shape", 200), place("name", 300));
  assert.deepEqual(tags(three), ["broken", "shape", "name"]);
  assert.equal(act(three, place("other", 400)), three);
});
test("a mark moves and keeps its number, and the others move up when one goes", () => {
  const three = run(place("broken", 100), place("shape", 200), place("name", 300)), [a, b] = three.marks;
  const moved = act(three, { do: "move", key: b.key, spot: spot(900) });
  assert.deepEqual([tags(moved), moved.marks[1].x], [["broken", "shape", "name"], 900]);
  const two = act(moved, { do: "remove", key: a.key });
  assert.deepEqual(tags(two), ["shape", "name"]);
  // A new one never takes over the place of one that is gone.
  const again = act(two, place("other", 50));
  assert.equal(new Set(again.marks.map((m) => m.key)).size, 3);
  assert.ok(!again.marks.some((m) => m.key === a.key));
});
test("an empty card can't be sent, and nothing moves while one is on its way", () => {
  assert.equal(run({ do: "send" }).step, "tagging");
  const sending = run(place("broken", 100), { do: "send" });
  assert.equal(sending.step, "sending");
  for (const a of [place("shape", 200), { do: "move", key: sending.marks[0].key, spot: spot(900) }, { do: "remove", key: sending.marks[0].key }, { do: "send" }]) assert.equal(act(sending, a), sending);
});
test("after a failure the same card goes out again", () => {
  const first = run(place("broken", 100), { do: "send" }), failed = act(first, { do: "failed", often: true });
  assert.deepEqual([failed.step, failed.often], ["failed", true]);
  const again = act(failed, { do: "send" });
  assert.deepEqual([again.step, again.id, again.marks], ["sending", id, first.marks]);
  assert.equal(act(again, { do: "sent" }).step, "sent");
});
test("only a card on its way can arrive or fail", () => {
  const card = run(place("broken", 100));
  assert.equal(act(card, { do: "sent" }), card); assert.equal(act(card, { do: "failed", often: false }), card);
});
test("what the page sends is what the server reads", () => {
  const card = run({ do: "place", tag: "place", spot: { x: 333.4, y: 1000.4, on: "x/1", lat: 38.70000012345, lon: -9.1 } }, place("shape", 20));
  const eye = { lat: 38.712345678, lon: -9.13, y: 120.4567, facing: 3.14159265, tilt: -0.4123 }, sent = reportOf(card, "pt/lisbon", eye, "not a commit");
  assert.deepEqual(parse(JSON.parse(JSON.stringify(sent)), new Set(["pt/lisbon"])), sent);
  assert.deepEqual(sent.marks[0], { tag: "place", x: 333, y: 1000, on: "", lat: 38.7, lon: -9.1 });
  assert.deepEqual([sent.version, sent.eye.lat], ["", 38.712346]);
  assert.equal(reportOf(card, "pt/lisbon", eye, "a".repeat(40)).version, "a".repeat(40));
});
