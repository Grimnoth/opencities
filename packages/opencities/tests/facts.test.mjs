import assert from "node:assert/strict";
import test from "node:test";
import { readFacts } from "../src/engine/facts.ts";

const many = Object.fromEntries(Array.from({ length: 9000 }, (_, i) => [`w${i + 1}`, { name: `Haus "${i}",\n ü`, height: { value: i, source: "https://example.org/{a},b" } }]));

test("facts are read in short steps, and come out the same in the same order", async () => {
  const file = `{\n${Object.entries(many).map(([id, f]) => `${JSON.stringify(id)}:${JSON.stringify(f)}`).join(",\n")}\n}`, into = {};
  let rests = 0;
  await readFacts(file, into, async () => { rests++; });
  assert.ok(rests > 3, `${rests} rests`);
  assert.deepEqual(into, many);
  assert.deepEqual(Object.keys(into), Object.keys(many));
});

test("reading stops once the city is closed", async () => {
  const file = `{\n${Object.entries(many).map(([id, f]) => `${JSON.stringify(id)}:${JSON.stringify(f)}`).join(",\n")}\n}`, into = {};
  let closed = false;
  await readFacts(file, into, async () => { closed = true; }, () => closed);
  assert.ok(Object.keys(into).length > 0 && Object.keys(into).length < 3000, `${Object.keys(into).length} read`);
});

test("a file with another layout is read whole", async () => {
  for (const file of [JSON.stringify(many), JSON.stringify(many, null, 1), "{}"]) {
    const into = {};
    await readFacts(file, into, async () => {});
    assert.deepEqual(into, JSON.parse(file));
  }
  await assert.rejects(readFacts("<html>", {}, async () => {}));
});
