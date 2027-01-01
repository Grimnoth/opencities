import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const ENGINE = new URL("../src/engine/", import.meta.url);
const code = readdirSync(ENGINE, { recursive: true }).filter((f) => /\.(ts|mjs)$/.test(f)).map((f) => readFileSync(new URL(f, ENGINE), "utf8")).join("\n");

/** The names that shaders ask for and nobody sets. three.js sets those that start with USE_. */
const unset = (text) => {
  const asked = new Set([...text.matchAll(/#ifn?def\s+(\w+)|\bdefined\s*\(\s*(\w+)\s*\)/g)].map((m) => m[1] ?? m[2]));
  return [...asked].filter((name) => !name.startsWith("USE_") && !new RegExp(`\\b${name}["']?\\s*:|\\bdefines!?\\.${name}\\s*=|#define\\s+${name}\\b`).test(text));
};

test("every switch that a shader asks for is set somewhere", () => {
  assert.deepEqual(unset(code), []);
  // A pit's floor lies under the sea, so the sea has to know that there are pits.
  assert.deepEqual(unset(code.replaceAll("{ SUNKEN: 1 }", "{}")), ["SUNKEN"]);
});
