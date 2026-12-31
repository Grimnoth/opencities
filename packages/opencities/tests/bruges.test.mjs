import assert from "node:assert/strict";
import { test } from "node:test";
import { crosses, factsIn, paintIn, stepsIn } from "../../../site/scripts/art/bruges-facades.mjs";
import { BRUGES, cutRoofs, everyMeter, isPicture, isWhole, pointed, ridgeBack, treetops, wallOf } from "../src/builder/bruges.mjs";
import { toGrid } from "../src/builder/brussels.mjs";
import bruges, { drawn, gentpoort, HIGH, LEVEL, LOW, once, tidy } from "../src/builder/cities/be-bruges.mjs";
import { project } from "../src/builder/geo.mjs";
import { photoKey } from "../src/builder/ground.mjs";
import { mostTreesIn } from "../src/builder/records.mjs";

const CENTER = [51.2087, 3.2243];

test("the map's square meters stand where Lambert's grid puts them, also at the edge", () => {
  const half = 400, kx = 111320 * Math.cos((CENTER[0] * Math.PI) / 180), wanted = new Set([0, half * 2 * half + half, half * 2 * half * 2 - 1]);
  let seen = 0;
  everyMeter(CENTER, half, (k, e, n) => {
    seen++;
    if (!wanted.has(k)) return;
    const c = k % (half * 2), r = Math.floor(k / (half * 2)), [x, y] = toGrid(CENTER[0] + (half - r - 0.5) / 111320, CENTER[1] + (c + 0.5 - half) / kx);
    assert.ok(Math.hypot(x - e, y - n) < 0.05);
  });
  assert.equal(seen, half * half * 4);
});

test("a download that was cut off or is an error in words doesn't count", () => {
  const tiff = Buffer.alloc(4_000_100); tiff.write("II");
  assert.ok(isWhole(tiff));
  assert.ok(!isWhole(tiff.subarray(0, 3_000_000)));
  assert.ok(!isWhole(Buffer.from("<ServiceException>busy</ServiceException>")));
  assert.ok(isPicture(Buffer.from([0xff, 0xd8, 1, 2, 0xff, 0xd9])));
  assert.ok(!isPicture(Buffer.from([0xff, 0xd8, 1, 2])));
});

test("the low town is one level, and only what is really high rises from it, without a step", () => {
  for (const z of [undefined, 2.8, 5.6, 7.8, 8.9]) assert.equal(drawn(z), LEVEL);
  assert.equal(drawn(LOW), LEVEL);
  assert.equal(drawn(HIGH), HIGH);
  assert.equal(drawn(14), 14);
  for (let z = LOW; z < HIGH; z += 0.1) assert.ok(drawn(z + 0.1) >= drawn(z) && drawn(z + 0.1) - drawn(z) < 0.5);
});

test("Bruges has its own photo entry and its own number of trees, and Brussels keeps its own", () => {
  assert.equal(photoKey("be", CENTER), "bruges");
  assert.equal(photoKey("be", [50.8467, 4.3525]), "be");
  assert.equal(mostTreesIn(CENTER), 60_000);
  assert.ok(BRUGES[0] < 51.188 && BRUGES[2] > 51.2294);
});

test("the supports of a bridge and bus shelters are no houses", () => {
  assert.deepEqual(tidy([{ id: 1, tags: { building: "yes", "bridge:support": "pier" } }, { id: 4, tags: { building: "yes", amenity: "shelter", shelter_type: "public_transport" } }, { id: 2, tags: { building: "house" } }, { id: 3 }]).map((b) => b.id), [2, 3]);
});

test("a building that is on the map twice is drawn once", () => {
  const ring = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => ({ lat: CENTER[0] + y / 111320, lon: CENTER[1] + x / (111320 * Math.cos((CENTER[0] * Math.PI) / 180)) }));
  const house = (id, at, tags = {}) => ({ type: "way", id, geometry: ring(...at), tags: { building: "yes", ...tags } }), ids = (...list) => once(list, CENTER, 200).map((b) => b.id);
  // Neighbors that share a wall, or overlap a little, both stay.
  assert.deepEqual(ids(house(1, [0, 0, 20, 20]), house(2, [20, 0, 40, 20]), house(3, [35, 0, 60, 20])), [1, 2, 3]);
  // The one with a name stays, in any order.
  assert.deepEqual(ids(house(1, [0, 0, 20, 20]), house(2, [0, 0, 20, 20], { name: "Mill" })), [2]);
  assert.deepEqual(ids(house(2, [0, 0, 20, 20], { name: "Mill" }), house(1, [0, 0, 20, 20])), [2]);
  // Shops that fill a whole center stay, and a club on the second floor of a school goes.
  assert.deepEqual(ids(house(1, [0, 0, 40, 20]), house(2, [0, 0, 20, 20], { name: "Shoes" }), house(3, [20, 0, 40, 20], { name: "Books" })), [2, 3]);
  assert.deepEqual(ids(house(1, [0, 0, 40, 20]), house(2, [0, 0, 20, 20], { name: "Club", level: "2" })), [1]);
  // A house in the courtyard of another isn't on top of it.
  const around = { type: "relation", id: 9, tags: { building: "yes" }, members: [{ role: "outer", geometry: ring(0, 0, 60, 60) }, { role: "inner", geometry: ring(15, 15, 45, 45) }] };
  assert.deepEqual(ids(around, house(1, [20, 20, 40, 40])), [9, 1]);
  // The bigger outline has a low wing more, so it stays and gets the name.
  const [left, ...rest] = once([house(1, [0, 0, 24, 20]), house(2, [0, 0, 20, 20], { name: "Clothes", building: "retail" })], CENTER, 200);
  assert.deepEqual([left.id, left.tags, rest.length], [1, { building: "retail", name: "Clothes" }, 0]);
});

test("the trees can be read without naming a box, as the plant shapes do", () => assert.equal(bruges.trees.read.length, 0));

test("a slim turret ends in a spire, and a real dome stays round", () => {
  const ring = (wide) => [[0, 0], [wide, 0], [wide, wide], [0, wide]].map(([n, e]) => ({ lat: 51.2 + n / 111320, lon: 3.22 + e / 69700 })), of = (wide, shape) => ({ geometry: ring(wide), tags: { "roof:shape": shape } });
  assert.deepEqual(pointed([of(5, "dome"), of(12, "dome"), of(5, "gabled"), { tags: { "roof:shape": "dome" } }]).map((s) => s.tags["roof:shape"]), ["pyramidal", "dome", "gabled", "dome"]);
});

test("only something high, green and highest around it is a treetop", () => {
  const n = 20, up = new Int16Array(n * n), leaf = new Uint8Array(n * n * 3).fill(60), k = 10 * n + 10;
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) up[k + j * n + i] = 90 - 5 * (Math.abs(i) + Math.abs(j));
  assert.deepEqual(treetops(up, leaf, n), []);
  for (let q = 0; q < n * n; q++) leaf[q * 3] = 180;
  assert.deepEqual(treetops(up, leaf, n), [k]);
});

/** Spots every meter over a house 6 m wide and 12 m deep, whose ridge runs north and stands 10 m high over gutters at 6 m. */
const RING = [[0, 0], [6, 0], [6, 12], [0, 12]], HOUSE = Array.from({ length: 72 }, (_, i) => { const x = (i % 6) + 0.5, y = Math.floor(i / 6) + 0.5; return [x, y, 6 + 4 * (1 - Math.abs(x - 3) / 3)]; });
test("a house with a gable on the street gets its measured ridge, turned away from the street", () => {
  const roof = ridgeBack(RING, HOUSE, 180);
  assert.ok(Math.abs(roof.eaves + roof.rise - 10) < 0.7 && Math.abs(roof.eaves - 6) < 0.8);
  assert.equal(roof.turn, 0);
  // A front as wide as the house is deep has its ridge along the shorter side.
  const wide = ridgeBack([[0, 0], [12, 0], [12, 8], [0, 8]], Array.from({ length: 96 }, (_, i) => { const x = (i % 12) + 0.5, y = Math.floor(i / 12) + 0.5; return [x, y, 5 + 6 * (1 - Math.abs(x - 6) / 6)]; }), 180);
  assert.equal(wide.turn, 1);
  assert.equal(ridgeBack(RING, HOUSE.map(([x, y]) => [x, y, 8]), 180), null);
});

test("a roof is measured in parts, and walls get the color that the inventory names", () => {
  // An L: a front house 8 m high and a flat back wing of 4 m.
  const half = 40, n = half * 2, up = new Int16Array(n * n), { from } = project(CENTER), ring = [[0, 0], [20, 0], [20, 16], [12, 16], [12, 40], [0, 40]];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const x = c + 0.5 - half, y = half - r - 0.5; if (x > 0 && x < 10 && y > 0 && y < 8) up[r * n + c] = Math.round(10 * (5 + 3 * (1 - Math.abs(y - 4) / 4))); else if (x > 0 && x < 6 && y >= 8 && y < 20) up[r * n + c] = 40; }
  const house = { type: "way", id: 7, tags: { building: "house", height: "8" }, geometry: [...ring, ring[0]].map(from) }, church = { ...house, id: 8, tags: { building: "church", height: "8" } };
  const say = [], give = { up, n, half, center: CENTER, paint: () => "#a65f45", facades: { w7: [2, 0, "w", 180] } };
  assert.equal(cutRoofs([house], give, (s) => say.push(s)), 1);
  assert.ok(house.official.pieces.length >= 2);
  assert.ok(house.official.pieces.every((p) => p.walls === wallOf("w", 7) && p.ring.at(-1)[0] === p.ring[0][0]));
  assert.ok(Math.abs(Number(house.tags.height) - 8) < 0.8);
  cutRoofs([church], give);
  assert.equal(church.official, undefined);
});

test("the inventory's words say which gable stands on the street", () => {
  assert.equal(stepsIn("Verankerde, bakstenen trapgevel (8 treden + topstuk) op natuurstenen plint."), 8);
  assert.equal(stepsIn("Diephuis met witbeschilderde trapgevel onder zadeldak."), 1);
  assert.equal(stepsIn("Lijstgevel van 1857 in plaats van een trapgevel."), 0);
  assert.equal(stepsIn("De achtergevel is een verankerde bakstenen trapgevel."), 0);
  assert.equal(stepsIn("Uitkragende gootlijst onderbroken door dakvenster met trapgevel."), 0);
  // Gables at the side, at the back or on something else.
  for (const text of ["Breedhuis met zijtrapgevels.", "Zijgevel: verankerde en witbeschilderde bakstenen gevel, uitgewerkt als trapgevel.", "De later beschilderde en rechts deels verbouwde achtergevel is een trapgevel.", "Breedhuis onder zadeldak gevat tussen twee trapgevels.", "Tuinhuisje met trapgevel.", "Lijstgevel met als trapgevels uitgewerkte dakvensters."]) assert.equal(stepsIn(text), 0, text);
  // Gables that are gone.
  for (const text of ["Verbouwing van trapgevel tot lijstgevel in 1850.", "Lijstgevel van 1860, vervangt een trapgevel.", "Tot 1886 met trapgevel.", "Links, was tot circa 1844 een trapgevel.", "In 1840 wordt de trapgevel verbouwd tot lijstgevel.", "In de 19de eeuw nog voorzien van een centrale trapgevel.", "Oorspronkelijk met trapgevel."]) assert.equal(stepsIn(text), 0, text);
  // An old gable doesn't hide the one of today, and both sides of a corner can have one.
  assert.equal(stepsIn("Diephuis, vervangt in 1929 een lager huis met trapgevel. Heden enkelhuis met bakstenen trapgevel (7 treden + topstuk)."), 7);
  assert.equal(stepsIn("Lijstgevels gevat tussen vooruitspringende trapgevels."), 1);
  assert.equal(stepsIn("Trapgevel op verbouwde begane grond."), 1);
  assert.deepEqual(factsIn("Diephuis van twee traveeën (nok loodrecht op de straat). Witbeschilderde trapgevel (7 treden + topstuk)."), [1, 7, "w"]);
  assert.deepEqual(factsIn("Breedhuis met bakstenen lijstgevel."), [2, 0, "m"]);
  assert.equal(paintIn("Bepleisterde lijstgevel."), "p");
  assert.equal(wallOf("", 3), "");
});

test("a ridge tells whether a gable can look at a street", () => {
  // Six by twelve meters, with the ridge along the longer side, which runs north.
  const house = (turn) => [[20, 0, 3, 6, turn, 4, "", "", 1, "w1", 0, 0, 12, 0, 12, 24, 0, 24]];
  assert.ok(!crosses(house(0), 180) && !crosses(house(0), 20));
  assert.ok(crosses(house(0), 90) && crosses(house(1), 180));
  assert.ok(!crosses(house(1), 270) && !crosses([], 90));
});

test("the drawbridge at the Gentpoort lies level with its street, and no other bridge is touched", () => {
  const at = gentpoort(null, LEVEL);
  assert.equal(at(527066420, 0, 0), 0);
  assert.equal(at("266685036", 0, 0), 0);
  assert.equal(at(17698772, 0, 0), undefined);
});
