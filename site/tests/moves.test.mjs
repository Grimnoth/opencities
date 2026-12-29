import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { MOVES } from "../src/lib/moves.ts";

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
const all = [read("app/globals.css"), ...readdirSync(new URL("../src/components", import.meta.url)).filter((f) => /\.tsx?$/.test(f)).map((f) => read(`components/${f}`))].join("\n");

test("every transition on the list works from there", () => {
  for (const name of Object.keys(MOVES)) assert.ok(all.includes(`(--move-${name})`), `${name} is on the list but nothing reads it`);
});
