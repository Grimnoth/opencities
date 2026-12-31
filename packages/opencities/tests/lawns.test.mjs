import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { PHOTOS } from "../src/builder/ground.mjs";
import { paintLawns } from "../src/builder/lawns.mjs";

// 400 m to each side, so a pixel is 2 m. Corners are in half meters.
const size = 400, half = 400, box = (x, y, w, h = w) => [x, y, x + w, y, x + w, y + h, x, y + h].map((v) => v * 2);
const photoOf = (background) => sharp({ create: { width: size, height: size, channels: 3, background } }).png().toBuffer();
const reader = async (photo) => { const data = await sharp(photo).raw().toBuffer(); return (x, y) => [...data.subarray((Math.round((half - y) / 2) * size + Math.round((x + half) / 2)) * 3)].slice(0, 3); };
const near = (a, b, most = 3) => a.every((v, i) => Math.abs(v - b[i]) <= most);
/** Houses of 12 by 12 m, 30 m apart, around a spot. */
const houses = (x, y) => Array.from({ length: 49 }, (_, i) => [0, 20, ...box(x - 90 + (i % 7) * 30, y - 90 + Math.floor(i / 7) * 30, 12)]);

test("a lawn among houses gets the map's green, and a meadow keeps the photo's color", async () => {
  const khaki = [184, 176, 128], green = [box(-215, 180, 30), box(150, -250, 200)], lone = [0, 12, ...box(240, -150, 12)];
  const at = await reader(await paintLawns(await photoOf("#b8b080"), { green, buildings: [...houses(-200, 200), lone] }, { half, color: "#56793f" }));
  assert.ok(near(at(-200, 195), [0x56, 0x79, 0x3f]), String(at(-200, 195)));
  // The meadow, also right beside its lone farmhouse, and the ground between the houses.
  for (const [x, y] of [[250, -200], [246, -155], [-235, 200], [0, 0]]) assert.ok(near(at(x, y), khaki, 1), `${x} ${y}: ${at(x, y)}`);
});

test("houses just outside a photo count too", async () => {
  const lawn = { green: [box(370, -20, 25)], buildings: houses(500, 0) }, at = await reader(await paintLawns(await photoOf("#b8b080"), lawn, { half, color: "#56793f" }));
  assert.ok(at(390, -5)[0] < 150, String(at(390, -5)));
});

test("a pale bank gets the river's color in town, and stays as it is in the country", async () => {
  // A river 200 m wide runs north. The photo has a pale quay in the water beside its western bank.
  const photo = await sharp(await photoOf("#203c46")).composite([{ input: await sharp({ create: { width: 10, height: size, channels: 3, background: "#e0d8d0" } }).png().toBuffer(), left: 150, top: 0 }]).png().toBuffer();
  const at = await reader(await paintLawns(photo, { water: [box(-100, -500, 200, 1000)], buildings: houses(-190, 200) }, { half, color: "#56793f" }));
  assert.ok(at(-92, 200)[0] < 110, String(at(-92, 200)));
  assert.deepEqual(at(-92, -300), [0xe0, 0xd8, 0xd0]);
});

test("only Valdivia's photo asks for it", () => assert.deepEqual(Object.keys(PHOTOS).filter((k) => PHOTOS[k].lawns), ["cl"]));
