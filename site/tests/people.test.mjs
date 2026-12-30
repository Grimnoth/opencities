import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { BUILDERS, REVIEWERS } from "../src/lib/brand.ts";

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

test("the core builders each have a picture and LinkedIn, because the privacy page sends people there", () => {
  assert.equal(BUILDERS.length, 4);
  for (const p of BUILDERS) assert.ok(p.photo && p.linkedin, p.name);
});
