import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { COUNTRY_ROOFS, lookOf, ownLook, roofTones, STYLES } from "../src/engine/styles.ts";
import { tilesOf } from "../src/engine/house-roofs.ts";
import { pitched } from "../src/engine/parts.ts";
import { checkOtherStyles, checkStyle, checkStyleName, withLook } from "../src/look.mjs";

const root = fileURLToPath(new URL("../../../places/", import.meta.url)), json = (f) => JSON.parse(readFileSync(f, "utf8"));
const list = (f) => readdirSync(f, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

test("every place has its own colors or a shared style, never the plain city's by accident", () => {
  const folders = list(root).flatMap((c) => list(join(root, c)).map((p) => join(root, c, p))).filter((f) => existsSync(join(f, "place.json")));
  assert.ok(folders.length > 100);
  for (const f of folders) {
    const place = withLook(f, json(join(f, "place.json")));
    assert.ok(place.look || Object.hasOwn(STYLES, place.style), `${place.id} names "${place.style}"`);
    assert.deepEqual(checkStyle(lookOf({ ...place, rock: undefined })), [], place.id);
  }
});
test("a place's own style.json wins, and its note stays out of the download", () => {
  const folder = mkdtempSync(join(tmpdir(), "look-")), { city } = STYLES;
  try {
    assert.equal(lookOf(withLook(folder, { style: "london" })), STYLES.london);
    assert.equal(lookOf({ style: "nowhere" }), city);
    writeFileSync(join(folder, "style.json"), JSON.stringify({ about: "Red sandstone.", ...city, road: "#111111" }));
    assert.deepEqual(lookOf(withLook(folder, { style: "petra" })), { ...city, road: "#111111" });
  } finally { rmSync(folder, { recursive: true }); }
});
test("window profiles travel with local palettes, even when the shared map uses a different key", () => {
  for (const id of ["us/boston", "ie/dublin", "nl/amsterdam", "dk/copenhagen", "gb/edinburgh", "tw/fengyuan"]) {
    const folder = join(root, id), place = withLook(folder, json(join(folder, "place.json")));
    const local = lookOf(place), tile = lookOf({ style: id, look: JSON.parse(JSON.stringify(place.look)) });
    assert.deepEqual(tile, local, id);
    assert.ok(local.front, id);
    assert.deepEqual(local.front, json(join(folder, "style.json")).front, id);
  }
  assert.equal(lookOf({ style: "london", look: STYLES.city }).front, undefined);
  assert.equal(lookOf({ style: "us/boston" }), STYLES.city);
});
test("a window profile needs all five measurements and only accepts a boolean balcony flag", () => {
  const { front } = STYLES.tokyo, check = (front) => checkStyle({ ...STYLES.city, front });
  assert.deepEqual(check(front), []);
  assert.deepEqual(check(STYLES.bordeaux.front), []);
  for (const field of ["bay", "inset", "sill", "frame", "brick"]) {
    const partial = { ...front };
    delete partial[field];
    assert.match(check(partial).join(), new RegExp(`front.*${field}`));
  }
  for (const change of [{ bay: 0 }, { inset: 0.5 }, { sill: 1 }, { frame: -2 }, { brick: Infinity }, { bay: "3" }, { balconies: 1 }, { frames: 0 }]) {
    assert.match(check({ ...front, ...change }).join(), new RegExp(`front.*${Object.keys(change)[0]}`));
  }
  for (const invalid of [null, [], "panel"]) assert.match(check(invalid).join(), /front.*object/);
});
test("a style.json is checked", () => {
  const { city } = STYLES;
  assert.deepEqual(checkStyle({ about: "Brick.", ...city }), []);
  for (const [change, said] of [[{ walls: ["#ffffff"] }, /walls.*six/], [{ road: "gray" }, /road.*color/], [{ road: undefined }, /road/], [{ glas: 1 }, /isn't a field/], [{ glass: "1" }, /glass.*number/], [{ country: 1 }, /true or false/]]) assert.match(checkStyle({ ...city, ...change }).join("; "), said);
  assert.match(checkStyle([])[0], /one style/);
});
test("a style of one place belongs in its own folder, and the check says where", () => {
  const petra = { id: "jo/petra", style: "petra" };
  assert.match(checkStyleName(petra, false, ["city", "petra"], ["jo/petra"])[0], /only this place.*places\/jo\/petra\/style\.json/);
  assert.match(checkStyleName(petra, false, ["city"], ["jo/petra"])[0], /no shared style.*places\/jo\/petra\/style\.json/);
  assert.deepEqual(checkStyleName(petra, true, ["city"], ["jo/petra"]), []);
  assert.match(checkStyleName({ ...petra, style: "city" }, true, ["city"], [])[0], /shared style/);
  assert.deepEqual(checkStyleName({ ...petra, style: "tokyo" }, false, ["tokyo"], ["a", "b"]), []);
  assert.deepEqual(checkStyleName({ ...petra, style: "city" }, false, ["city"], ["jo/petra"]), []);
});
test("a place that leaves a shared style names the place left alone on it", () => {
  const root = mkdtempSync(join(tmpdir(), "styles-")), [a, b] = ["a", "b"].map((x) => join(root, x));
  const put = (folder, id, style) => { mkdirSync(folder, { recursive: true }); writeFileSync(join(folder, "place.json"), JSON.stringify({ id, style })); };
  const other = (folders, left) => checkOtherStyles(folders, [a], new Set(left), ["city", "shared"]);
  try {
    put(a, "xx/a", "shared"); put(b, "xx/b", "shared");
    assert.deepEqual(other([a, b], ["shared"]), [], "both still use it");
    put(a, "xx/a", "a");
    assert.match(other([a, b], ["shared"]).join(), /b: after this change, only this place.*places\/xx\/b\/style\.json/);
    assert.equal(other([b], ["shared"]).length, 1, "the other place was deleted");
    assert.deepEqual(other([a, b], []), [], "no place left a style");
    writeFileSync(join(a, "place.json"), "{");
    assert.equal(other([a, b, join(root, "none")], ["shared"]).length, 1, "a missing or broken place.json doesn't stop it");
    put(b, "xx/b", "city");
    assert.deepEqual(other([a, b], ["city"]), [], "one place may use city alone");
  } finally { rmSync(root, { recursive: true }); }
});
test("a country's usual roofs go on any shared style, but never over a place's own colors or a park's", () => {
  const seoul = lookOf({ id: "kr/seoul", style: "tokyo" });
  assert.deepEqual({ ...seoul, ...STYLES.tokyo, clay: undefined }, { ...STYLES.tokyo, pitched: seoul.pitched, tanks: seoul.tanks, clay: undefined }, "only the roofs differ");
  assert.equal(seoul.roofs, COUNTRY_ROOFS.kr.roofs);
  assert.equal(lookOf({ id: "jp/tokyo", style: "tokyo" }), STYLES.tokyo);
  assert.equal(ownLook({ id: "jp/tokyo", style: "tokyo" }), undefined);
  assert.equal(lookOf({ id: "kr/seoul", style: "seoul", look: STYLES.city }), STYLES.city);
  assert.equal(lookOf({ id: "kr/seoraksan", style: "park" }), STYLES.park);
  assert.equal(lookOf({ id: "mx/leon", style: "tokyo" }).tiles, undefined, "flat roofs only");
  for (const [country, roofs] of Object.entries(COUNTRY_ROOFS)) assert.deepEqual(checkStyle(JSON.parse(JSON.stringify(lookOf({ id: `${country}/any`, style: "city" })))), [], country);
});
test("the shader gets six roof colors, and three keep the shares they always had", () => {
  assert.deepEqual(roofTones(["a", "b", "c"]), ["a", "a", "b", "b", "c", "c"]);
  assert.deepEqual(new Set(roofTones(["a", "b", "c", "d", "e"])).size, 5);
});
test("a style says how many low houses have a pitched roof", () => {
  const rows = Array.from({ length: 2000 }, (_, i) => [`w${i + 1}`, 12, 0, 0, 24, 0, 24, 16, 0, 16]), share = (look) => pitched(rows, tilesOf(look)).tiled.length / rows.length;
  assert.ok(Math.abs(share({ tiles: ["#5b5f62"] }) - 0.85) < 0.04);
  assert.ok(Math.abs(share({ tiles: ["#5b5f62"], pitched: 0.2 }) - 0.2) < 0.04);
});

test("a style can say how high its brick goes", () => {
  const { city, rockies } = STYLES;
  assert.deepEqual(checkStyle({ ...city, brickTo: 20 }), []);
  assert.match(checkStyle({ ...city, brickTo: 0 })[0], /"brickTo" must be a number of meters/);
  assert.equal(rockies.brickTo, 20);
});
