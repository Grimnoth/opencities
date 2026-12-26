import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { titleOf } from "../src/lib/title.ts";

const words = (l, page) => { const w = JSON.parse(readFileSync(new URL(`../src/i18n/${l}.json`, import.meta.url), "utf8")); return { name: w.name, tagline: w.tagline, page: page && w[page] }; };
const chicago = { id: "us/chicago", name: "Chicago", region: "Illinois", country: "United States", kind: "city", names: { zh: { name: "芝加哥" } } };

test("the tab names the place or page on the screen, in the page's language", () => {
  assert.equal(titleOf("en", { place: chicago }, words("en")), "Chicago, Illinois in 3D | OpenCities");
  assert.equal(titleOf("zh", { place: chicago }, words("zh")), "芝加哥 | 开放城市");
  assert.equal(titleOf("en", { page: "explore" }, words("en", "explore")), "Explore cities in 3D | OpenCities");
  assert.equal(titleOf("es", { page: "use" }, words("es", "use")), `Usar en mi proyecto | ${words("es").name}`);
  assert.equal(titleOf("en", {}, words("en")), "OpenCities: Build our cities in 3D, together.");
});
