import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { BUILDERS, PEOPLE, REVIEWERS } from "../src/lib/brand.ts";

const everybody = [...BUILDERS, ...REVIEWERS];

test("everybody on the About page is there once, with links that work and a picture that exists", () => {
  assert.equal(new Set(everybody.map((p) => p.github.toLowerCase())).size, everybody.length);
  for (const { name, photo, ...pages } of everybody) {
    assert.ok(name.trim(), "a name");
    for (const [page, link] of Object.entries(pages)) assert.equal(new URL(link).protocol, "https:", `${name}, ${page}`);
    assert.match(pages.github, /^https:\/\/github\.com\/[\w-]+$/, name);
    if (pages.linkedin) assert.match(pages.linkedin, /^https:\/\/www\.linkedin\.com\/in\//, name);
    if (photo) assert.ok(existsSync(new URL(`../public${photo}`, import.meta.url)), `${name}: ${photo}`);
  }
});

test("the core builders each have a picture and LinkedIn", () => {
  assert.equal(BUILDERS.length, 5);
  for (const p of BUILDERS) assert.ok(p.photo && p.linkedin, p.name);
});

test("the privacy page sends people only to those who agreed to it", () => {
  assert.deepEqual(Object.values(PEOPLE.values), ["William Zhu", "Boxuan Zhou", "Ben Young", "Rafael Kovashikawa"]);
  for (const link of Object.values(PEOPLE.links)) assert.match(link, /^https:\/\/www\.linkedin\.com\/in\//);
});
