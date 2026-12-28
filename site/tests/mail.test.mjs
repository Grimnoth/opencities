import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { LANGUAGES, textIn } from "../src/lib/language.ts";
import { letter, weeklyLetter } from "../src/lib/mail.ts";

const words = (l) => textIn(JSON.parse(readFileSync(new URL(`../src/i18n/${l}.json`, import.meta.url), "utf8")), l), site = "https://x.test";
const live = (l, city = "Lisbon") => letter(words(l), "live", city, { go: `${site}/lisbon?at=1,2,0,0`, stop: `${site}/wish?w=a&k=b&stop=1`, site, place: "pt/lisbon" });

test("the email about a live city shows its picture, its streets and the way off the list", () => {
  const m = live("en");
  assert.equal(m.subject, "Your wish is here: Lisbon is live");
  for (const x of [`${site}/places/pt/lisbon/preview.jpg`, `${site}/lisbon?at=1,2,0,0`, `${site}/wish?w=a&amp;k=b&amp;stop=1`]) assert.ok(m.html.includes(x), x);
  assert.ok(m.text.includes(`${site}/wish?w=a&k=b&stop=1`));
});
test("the email that asks to confirm has no wish and no city picture", () => {
  const m = letter(words("en"), "confirm", "Lisbon", { go: `${site}/wish?w=a`, stop: `${site}/wish?w=a&stop=1`, site });
  assert.equal(m.subject, "Want an email when Lisbon is live?"); assert.ok(!m.html.includes("preview.jpg")); assert.ok(!m.html.includes("Your wish"));
});
test("a name can't bring its own code into an email", () => { const { html } = live("en", '<img src="x">'); assert.ok(!html.includes('<img src="x">')); });
test("the pictures are ours and exist, and every language fills its gaps", () => {
  for (const l of Object.keys(LANGUAGES)) {
    const { html, subject, text } = live(l), pictures = [...html.matchAll(/src="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(!/\{\w+\}|undefined/.test(html + subject + text), l); assert.equal(pictures.length, 3);
    for (const p of pictures) { assert.ok(p.startsWith(`${site}/`), p); if (p.includes("/brand/")) assert.ok(existsSync(new URL(`../public${p.slice(site.length)}`, import.meta.url)), p); }
  }
});
const week = { at: Date.parse("2026-12-28T15:00:00Z"), places: ["cn/chengdu", "kr/seoul", "us/provo", "gb/brighton"].map((id) => ({ id, name: id.split("/")[1], where: id === "us/provo" ? "Utah" : "" })), people: ["ana", "ben", "cy", "dee", "eve"].map((user, i) => ({ user, count: 9 - i })), wanted: [{ name: "Nairobi", people: 41 }] };
const weekly = (l, w = week) => weeklyLetter(words(l), w, { site, stop: `${site}/wish?w=a&k=b&stop=1` });
test("OpenCities Weekly shows new places, contributors and wanted cities, with pictures from our own site only", () => {
  for (const l of Object.keys(LANGUAGES)) {
    const m = weekly(l), pictures = [...m.html.matchAll(/src="([^"]+)"/g)].map((x) => x[1]);
    assert.ok(!/\{\w+\}|undefined|postcard/i.test(m.html + m.subject + m.text), l); assert.ok(m.subject.startsWith("OpenCities Weekly: "), l);
    assert.equal(pictures.length, 9); assert.ok(pictures.every((p) => p.startsWith(`${site}/`)), l); assert.ok(m.html.includes("stop=1") && m.text.includes("stop=1"));
  }
  const { subject, html } = weekly("en");
  assert.equal(subject, "OpenCities Weekly: chengdu, seoul and more new places"); for (const x of ["Utah", "Contributions: 9", "Thank you also to dee and eve.", "Nairobi", "December 28, 2026"]) assert.ok(html.includes(x), x);
});
test("a quiet week has no empty parts", () => {
  const m = weekly("en", { ...week, places: week.places.slice(0, 1), people: [], wanted: [] });
  assert.equal(m.subject, "OpenCities Weekly: chengdu"); for (const x of ["More new places", "top contributors", "Most wanted"]) assert.ok(!m.html.includes(x), x);
});
