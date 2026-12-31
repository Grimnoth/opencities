import assert from "node:assert/strict";
import { test } from "node:test";
import { makersOf, roomFor } from "../scripts/makers.mjs";

/** Stands in for `place.mjs`: it takes as long as it is told, and can fail or stop its thread. */
const CODE = `export async function makePlace({ id, wait = 0, fail, stop, sharp }) {
  if (stop) process.exit(3);
  await new Promise((go) => setTimeout(go, wait));
  if (fail) throw new Error(fail);
  return { files: new Map([["a.json", id], ["b.webp", Buffer.from([0, 255, 7])]]), facts: { id, sharp: typeof sharp } };
}`;
const around = async (many, work) => { const makers = makersOf(CODE, many); try { await work(makers); } finally { await makers.close(); } };

test("more places than threads all come out as they were made, each for the one that asked", () => around(3, async ({ make }) => {
  const ids = Array.from({ length: 20 }, (_, i) => `aa/${i}`), all = await Promise.all(ids.map((id, i) => make({ id, wait: (i * 7) % 11 })));
  assert.deepEqual(all.map((m) => [m.files.get("a.json"), m.facts.id]), ids.map((id) => [id, id]));
  assert.deepEqual([[...all[0].files.get("b.webp")], all[0].facts.sharp], [[0, 255, 7], "function"]);
}));

test("they are made side by side", () => around(4, async ({ make }) => {
  await Promise.all([1, 2, 3, 4].map((id) => make({ id })));
  const from = Date.now();
  await Promise.all([1, 2, 3, 4].map((id) => make({ id, wait: 400 })));
  assert.ok(Date.now() - from < 1200, "one after another takes 1.6 seconds");
}));

test("a place that can't be made says why, and the others go on, also after a thread stopped", () => around(1, async ({ make }) => {
  const all = await Promise.allSettled([make({ id: "aa/one", fail: "No scene" }), make({ id: "aa/two" }), make({ id: "aa/three", stop: true }), make({ id: "aa/four" })]);
  assert.deepEqual(all.map((r) => r.reason?.message ?? r.value.facts.id), ["No scene", "aa/two", "The thread that made aa/three stopped with 3", "aa/four"]);
}));

test("it takes no more places at once than fit into the memory, and always one", () => {
  assert.deepEqual([[4, 16e9], [8, 8e9], [2, 64e9], [4, 1e9]].map(([cores, memory]) => roomFor({ cores, memory })), [4, 2, 2, 1]);
});
