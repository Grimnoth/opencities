import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { LINKEDIN_PAGE, X_NAME, X_PAGE } from "../src/lib/brand.ts";
import { lengthOnX, wordsOnX, xPost } from "../src/lib/post.ts";

const folder = new URL("../src/i18n/", import.meta.url), once = (s) => s.split(X_NAME).length - 1;
test("a post on X ends with our name, once, and then the link", () => {
  const url = new URL(xPost("Ana put Porto on OpenCities, the open-source 3D map.", "https://opencities.dev/contributors/ana/porto"));
  assert.equal(url.origin + url.pathname, "https://x.com/intent/post");
  assert.deepEqual([...url.searchParams], [["text", "Ana put Porto on OpenCities, the open-source 3D map. via @Open_Cities"], ["url", "https://opencities.dev/contributors/ana/porto"]]);
  assert.equal(X_PAGE, `https://x.com/${X_NAME.slice(1)}`); assert.match(LINKEDIN_PAGE, /^https:\/\/www\.linkedin\.com\/company\//);
});
test("a post fits on X in every language, also with a long name", () => {
  for (const f of readdirSync(folder)) for (const place of ["Rome", "Sault Ste. Marie and the Thousand Islands ".repeat(9), "東京".repeat(150)]) {
    const words = wordsOnX(JSON.parse(readFileSync(new URL(f, folder)))["tour.told"].replace("{place}", place));
    assert.ok(lengthOnX(words) + 24 <= 280, `${f}: ${lengthOnX(words)}`); assert.equal(once(words), 1); assert.ok(words.endsWith(` via ${X_NAME}`) && !words.startsWith("@"));
  }
});
test("X counts Chinese letters twice", () => assert.equal(lengthOnX("ab 東京 é"), 9));
