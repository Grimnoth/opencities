// Tiruvalla's old landmarks: original shapes drawn from OpenStreetMap outlines and openly licensed photos.
// Run after each build of the place, from the repository's folder: node site/scripts/art/tiruvalla.mjs [name ...]
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, rect, round, shape } from "./tools.mjs";

const GRANITE = "stone #8d8579", DARK = "stone #3b3835", CREAM = "paint #e6d6a4", WHITE = "paint #e9e4d8", RED = "paint #a8432f", BLUE = "paint #3f6f9e", YELLOW = "paint #dfb552", TILE = "slate #96483a", OLD_TILE = "slate #7f5341", COPPER = "copper #7a5a42", WOOD = "plain #5c3226", TIMBER = "plain #a3632f", RACK = "plain #33292a", GOLD = "gold #c79a3c", LAMP = "lamp #e8b468", EARTH = "plain #b98552";
const { max, min } = Math;

/** The middle, width and depth of a block given by its west, east, north and south edges. */
const block = (west, east, north, south) => [(west + east) / 2, (north + south) / 2, east - west, south - north];

/** A tiled roof with four slopes. The ridge runs along the longer side. */
function hipped(s, roof, x, z, w, d, eave, ridge, over = 0.8) {
  const W = w + over * 2, D = d + over * 2, in_ = min(W, D) * 0.46;
  s.skin(roof, [rect(x, z, W, D, eave), rect(x, z, max(0.3, W - in_ * 2), max(0.3, D - in_ * 2), ridge)], { base: true });
}

/** A tiled roof with a gable at both ends. `along` is the ridge's direction, `end` the color of the gables, and `lean` moves the ridge's ends outward, as on Kerala's temples. */
function gabled(s, roof, x, z, w, d, eave, ridge, along, over = 0.9, { end = WOOD, lean = 0, under = true } = {}) {
  const [a, b, c, e] = rect(x, z, w + over * 2, d + over * 2, eave);
  if (along === "x") {
    const p = [a[0], ridge, z], q = [b[0], ridge, z], p2 = [a[0] - lean, ridge, z], q2 = [b[0] + lean, ridge, z];
    s.quad(roof, a, b, q2, p2); s.quad(roof, c, e, p2, q2); s.tri(end, b, c, q); s.tri(end, e, a, p);
  } else {
    const p = [x, ridge, a[2]], q = [x, ridge, c[2]], p2 = [x, ridge, a[2] + lean], q2 = [x, ridge, c[2] - lean];
    s.quad(roof, b, c, q2, p2); s.quad(roof, e, a, p2, q2); s.tri(end, a, b, p); s.tri(end, c, e, q);
  }
  if (under) s.quad(WOOD, a, e, c, b);
}

/** The usual roof of a Kerala temple: four slopes below, and a ridge with a small gable at each end above. */
function crowned(s, roof, x, z, w, d, eave, ridge, along, over = 0.9) {
  const W = w + over * 2, D = d + over * 2, half = (along === "x" ? D : W) / 2, cut = half * 0.42, mid = eave + (ridge - eave) * 0.42;
  s.skin(roof, [rect(x, z, W, D, eave), rect(x, z, W - cut * 2, D - cut * 2, mid)], { base: true });
  gabled(s, roof, x, z, W - cut * 2, D - cut * 2, mid, ridge, along, 0, { lean: 0.7, under: false });
}

/** Four sloping sides of a lower roof around a wall that goes on above it. */
const skirt = (s, roof, x, z, w, d, eave, top, over, inset) => s.skin(roof, [rect(x, z, w + over * 2, d + over * 2, eave), rect(x, z, w - inset * 2, d - inset * 2, top)], { base: true });

/** A straight wall between two points, with its faces outward, so the sun lights it. */
function wall(s, m, a, b, w, h) {
  const loose = shape();
  loose.bar(m, a, b, w, h);
  for (const [k, list] of loose.sets) for (let i = 0; i < list.length; i += 9) s.tri(k, list.slice(i, i + 3), list.slice(i + 6, i + 9), list.slice(i + 3, i + 6));
}

/** A finial of three rings. */
const finial = (s, x, z, y, h, m = GOLD, r = h * 0.28) => s.skin(m, [round(r * 0.6, y, 8, x, z), round(r, y + h * 0.3, 8, x, z), round(r * 0.45, y + h * 0.55, 8, x, z), round(r * 0.12, y + h, 8, x, z)], { base: true });

/** Rows of square pillars around the edge of a floor. */
function pillars(s, m, x, z, w, d, y0, y1, step = 2.6, size = 0.42) {
  const nx = max(1, Math.round(w / step)), nz = max(1, Math.round(d / step));
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) if (i === 0 || j === 0 || i === nx || j === nz) s.box(m, x - w / 2 + (i * w) / nx, z - d / 2 + (j * d) / nz, size, size, y0, y1);
}

/** An open hall: a stone floor, pillars that are black below and cream above, and a tiled roof. */
function hall(s, [x, z, w, d], floor, eave, ridge, roof = OLD_TILE) {
  s.box(GRANITE, x, z, w, d, 0, floor);
  pillars(s, DARK, x, z, w - 0.8, d - 0.8, floor, floor + 1.3, 3, 0.5);
  pillars(s, CREAM, x, z, w - 0.8, d - 0.8, floor + 1.3, eave + 0.3, 3, 0.4);
  crowned(s, roof, x, z, w, d, eave, ridge, w > d ? "x" : "z", 0.8);
}

/** A wall of wooden racks with rows of small oil lamps, on a dark stone base. */
function racks(s, x, z, w, d, base, top) {
  s.box(DARK, x, z, w, d, 0, base);
  s.box(RACK, x, z, w - 0.6, d - 0.6, base, top);
  for (let y = base + 0.3; y < top - 0.15; y += 0.42) s.box(TIMBER, x, z, w - 0.44, d - 0.44, y, y + 0.09);
}

/** The gilded flagmast in its railing: rings all the way up, and a small canopy at the top. */
function flagmast(s, x, z, y, h) {
  s.box(DARK, x, z, 1.7, 1.7, y, y + 0.9);
  const rings = [round(0.6, y + 0.9, 10, x, z), round(0.26, y + 1.7, 10, x, z)], n = Math.round(h / 0.9);
  for (let i = 1; i < n; i++) { const up = y + 1.7 + ((h - 3.2) * i) / n, r = 0.25 - (0.07 * i) / n; rings.push(round(r, up, 10, x, z), round(r + 0.06, up + 0.06, 10, x, z), round(r, up + 0.12, 10, x, z)); }
  rings.push(round(0.18, y + h - 1.5, 10, x, z), round(0.42, y + h - 1.2, 10, x, z), round(0.24, y + h - 1.1, 10, x, z), round(0.24, y + h - 0.85, 10, x, z), round(0.62, y + h - 0.8, 10, x, z), round(0.1, y + h - 0.45, 10, x, z), round(0.05, y + h, 10, x, z));
  s.skin(GOLD, rings);
  s.box(GOLD, x - 0.55, z, 0.9, 0.12, y + h - 1.75, y + h - 1.6);
  for (const f of [-1, 1]) for (const up of [0.35, 1.15]) { s.box(GOLD, x, z + f * 1.6, 3.3, 0.08, y + up, y + up + 0.08); s.box(GOLD, x + f * 1.6, z, 0.08, 3.12, y + up, y + up + 0.08); }
  pillars(s, GOLD, x, z, 3.2, 3.2, y, y + 1.4, 0.46, 0.06);
}

/** A gatehouse of two floors over a passage. `along` is the direction in which people walk through. */
function gatehouse(s, x, z, wide, deep, along, y = 0) {
  const size = (w, d) => (along === "x" ? [d, w] : [w, d]), ridge = along === "x" ? "z" : "x", side = (wide - 3) / 2;
  for (const f of [-1, 1]) { const off = f * (1.5 + side / 2); s.box(CREAM, along === "x" ? x : x + off, along === "x" ? z + off : z, ...size(side, deep), y, y + 3.4); }
  s.box(WOOD, x, z, ...size(3.2, deep - 0.6), y + 2.9, y + 3.4);
  skirt(s, OLD_TILE, x, z, ...size(wide, deep), y + 3.2, y + 5.2, 1.1, 1.4);
  s.box(WOOD, x, z, ...size(wide - 3, deep - 3), y + 5, y + 6.5);
  crowned(s, OLD_TILE, x, z, ...size(wide - 3, deep - 3), y + 6.2, y + 8.8, ridge, 1);
}

/** What no source shows: a plain block on its map outline, one floor high, without a roof shape, doors or colors. */
const PLAIN = "paint #d5cdbd";
const plain = (s, [x, z, w, d], h = 3.2) => s.box(PLAIN, x, z, w, d, 0, h);

/** Ways through a model on foot: how wide and how high, then its two ends in meters east and south of the model's own spot. */
const passages = ([lat, lon], list) => list.map(([width, height, ...ends]) => ({ width, height, ends: ends.map(([x, z]) => [lat - z / 111320, lon + x / (111320 * Math.cos((lat * Math.PI) / 180))].map((n) => Math.round(n * 1e7) / 1e7)) }));

/** The ground around Sreevallabha Temple, in meters above or below its middle. The yard falls about 3 m from west to east. */
const SREEVALLABHA = [9.37371, 76.56262];
const slope = (() => {
  const read = (file) => JSON.parse(readFileSync(`places/in/tiruvalla/${file}.json`, "utf8")), ground = groundFrom(read("scene").hills), [x0, y0] = project(read("place").center).exact({ lat: SREEVALLABHA[0], lon: SREEVALLABHA[1] }), foot = ground([x0, y0]);
  return (x, z) => ground([x0 + x * 2, y0 - z * 2]) - foot;
})();

/** Draws a building as if on flat ground, then sets it on the slope: its floor at the ground's usual height under it, and its foot down to the lowest ground. */
function standing(s, west, east, north, south, draw) {
  const loose = shape(), under = [];
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) under.push(slope(west + ((east - west) * i) / 8, north + ((south - north) * j) / 8));
  const floor = under.reduce((a, b) => a + b, 0) / under.length, foot = min(...under) - 0.3;
  draw(loose);
  for (const [m, list] of loose.sets) for (let i = 0; i < list.length; i += 9) s.tri(m, ...[0, 3, 6].map((k) => [list[i + k], list[i + k + 1] < 0.01 ? foot : list[i + k + 1] + floor, list[i + k + 2]]));
}
/** A plain block on the slope. */
const plainStanding = (s, b) => standing(s, b[0] - b[2] / 2, b[0] + b[2] / 2, b[1] - b[3] / 2, b[1] + b[3] / 2, (o) => plain(o, b));

/** Under the whole roof of the open hall behind Sreevallabha Temple's east gate, so people go in and out on every side. The wall needs this too, because its outline covers the whole yard. */
const THROUGH_HALL = [[14, 4, [56, -0.6], [48.2, -0.6]]];

const LANDMARKS = {
  // The shrines and halls inside the compound. Meters east and south of 9.37371, 76.56262, from the outlines on OpenStreetMap. Heights are measured from photos, against the people in them.
  "sreevallabha-temple"() {
    const all = shape();
    // The yard slopes, so each building stands at its own height. The cloister and the entrance hall are joined and share one.
    standing(all, -41.5, 13.1, -21.5, 20.4, (s) => {
      // No photo shows the sanctum, so it is a plain round block on its outline, no higher than the cloister that hides it.
      s.skin(PLAIN, [round(8, 0, 40, -20.5, -0.1), round(8, 3.2, 40, -20.5, -0.1)]);
      // The cloister around it: dark racks of oil lamps under a low roof with a cream edge. Photos show its south, north and east sides. The west side is part of the same outline and is taken to be like them.
      for (const b of [block(-41.5, -35.6, -21.4, 20.4), block(-35.6, 5.5, 14.5, 20.4), block(-35.6, 5.3, -21.5, -16)]) {
        const [x, z, w, d] = b;
        racks(s, x, z, w, d, 0.7, 2.8);
        s.box(CREAM, x, z, w + 1.4, d + 1.4, 2.7, 3);
        s.skin(CREAM, [rect(x, z, w + 0.9, d + 0.9, 3), rect(x, z, max(0.4, w - 2.6), max(0.4, d - 2.6), 3.9)]);
      }
      // The small upper floor on the corner of the cloister.
      { const [x, z, w, d] = block(-1.6, 4.6, 14.9, 20); s.box(CREAM, x, z, w - 0.8, d - 0.8, 3.4, 4.8); crowned(s, OLD_TILE, x, z, w, d, 4.7, 7.6, "x", 0.6); }
      // The hall in front of the sanctum and three small shrines, which no photo shows.
      for (const b of [block(-11.4, -2.9, -4.8, 3.9), block(-14.3, -11.5, -14.3, -10.8), block(-9.1, -4.1, -14.1, -6.2), block(-33.9, -29.6, -2.6, 2)]) plain(s, b);
      // The entrance hall: a steep lower roof, a band of carved wood, and an upper roof with gables to the north, south and east.
      for (const [b, along] of [[block(1.8, 9.6, -10, 11.4), "z"], [block(5, 13.1, -5.4, 5.2), "x"]]) {
        const [x, z, w, d] = b;
        racks(s, x, z, w, d, 0.8, 2.2);
        skirt(s, TILE, x, z, w, d, 1.9, 5, 1.3, 1.1);
        s.box(WOOD, x, z, w - 2, d - 2, 4.8, 5.8);
        s.skin(WOOD, [rect(x, z, w - 2, d - 2, 5.8), rect(x, z, w - 0.2, d - 0.2, 6.5)]);
        crowned(s, TILE, x, z, w, d, 6.3, 9, along, 0.4);
      }
      for (const z of [-9, 0.7, 10.4]) finial(s, 5.7, z, 8.9, 0.9, WOOD);
      finial(s, 11.4, -0.1, 8.9, 0.9, WOOD);
      // The low roofs that join it to the cloister.
      for (const z of [-13.3, 13.2]) gabled(s, TILE, 4.2, z, 3.6, 5.4, 2.9, 4.6, "z", 0.5);
    });
    // The long porch: a cream parapet, wooden bars, and one plain roof with a gable of boards to the east.
    standing(all, 13.1, 26.7, -5.6, 3.6, (s) => {
      const [x, z, w, d] = block(13.1, 26.7, -5.6, 3.6);
      s.box(GRANITE, x, z, w, d, 0, 0.3);
      for (const f of [-1, 1]) { s.box(CREAM, x, z + f * (d / 2 - 0.2), w, 0.3, 0.3, 1.2); for (const y of [1.6, 2, 2.4]) s.box(WOOD, x, z + f * (d / 2 - 0.2), w, 0.12, y, y + 0.1); }
      for (let i = 0; i <= 6; i++) for (const f of [-1, 1]) s.box(CREAM, x - w / 2 + 0.2 + (i * (w - 0.4)) / 6, z + f * (d / 2 - 0.2), 0.36, 0.36, 0.3, 3.1);
      for (let i = 1; i < 30; i++) for (const f of [-1, 1]) s.box(WOOD, x - w / 2 + (i * w) / 30, z + f * (d / 2 - 0.2), 0.1, 0.1, 1.2, 2.7);
      gabled(s, OLD_TILE, x, z, w, d, 2.6, 6.7, "x", 0.9, { end: TIMBER });
    });
    standing(all, 28.8, 32, -2.5, 0.7, (s) => flagmast(s, 30.4, -0.9, 0, 14));
    // The bell between two posts.
    standing(all, 23.2, 25.1, -9.6, -9.2, (s) => {
      for (const x of [23.4, 24.9]) s.box(CREAM, x, -9.4, 0.42, 0.42, 0, 4.9);
      s.box(WOOD, 24.15, -9.4, 2, 0.16, 4.7, 4.9);
      s.skin(DARK, [round(0.32, 3.9, 10, 24.15, -9.4), round(0.2, 4.4, 10, 24.15, -9.4)], { base: true });
      gabled(s, TILE, 24.15, -9.4, 1.8, 1.6, 4.9, 6, "x", 0.4);
    });
    // The tower around Garuda's pillar: a cross of black pillars, three roofs with a gable on each side, and the gilded figure on top.
    standing(all, 36.4, 48, -6.3, 5.3, (s) => {
      const [x, z] = [42.2, -0.5], cross = (w, d, y0, y1, m) => { s.box(m, x, z, w, d, y0, y1); s.box(m, x, z, d, w, y0, y1); };
      const roofs = (w, d, eave, ridge, over) => { crowned(s, TILE, x, z, w, d, eave, ridge, "x", over); crowned(s, TILE, x, z, d, w, eave, ridge - 0.02, "z", over); };
      cross(11.6, 4.4, 0, 0.6, DARK); s.box(DARK, x, z, 7.8, 8.3, 0, 0.6);
      cross(11.5, 4.3, 0.6, 0.9, CREAM); s.box(CREAM, x, z, 7.7, 8.2, 0.6, 0.9);
      cross(11.6, 4.4, 0.9, 1.1, RED); s.box(RED, x, z, 7.8, 8.3, 0.9, 1.1);
      for (const f of [-1, 1]) for (const g of [-1, 1]) for (const [a, b] of [[5.4, 1.8], [1.8, 5.4], [3.5, 3.6]]) s.skin(DARK, [round(0.34, 1.1, 8, x + f * a, z + g * b), round(0.22, 1.7, 8, x + f * a, z + g * b), round(0.2, 3.7, 8, x + f * a, z + g * b)]);
      s.skin(CREAM, [rect(x, z, 5, 5, 1.1), rect(x, z, 3.8, 3.8, 3.9)]);
      skirt(s, TILE, x, z, 7.8, 8.3, 3.5, 5.3, 0.6, 1.9);
      roofs(11.4, 3.8, 3.5, 5.7, 0.6);
      s.box(CREAM, x, z, 3.9, 3.9, 5, 7); s.box(WOOD, x, z, 4, 4, 5.9, 6.2);
      skirt(s, TILE, x, z, 3.9, 3.9, 6.6, 8, 1.4, 0.5);
      roofs(5, 1.6, 6.9, 8.2, 0.3);
      s.box(CREAM, x, z, 2.9, 2.9, 7.8, 9.4);
      s.skin(TILE, [rect(x, z, 5.6, 5.6, 9), rect(x, z, 0.9, 0.9, 11)], { base: true });
      roofs(3.6, 1.3, 9.4, 10.6, 0.3);
      s.skin(GRANITE, [round(0.42, 10.6, 12, x, z), round(0.4, 11.5, 12, x, z), round(0.75, 11.7, 12, x, z)]);
      s.box(DARK, x, z, 1.7, 1.7, 11.7, 11.95);
      // A seated figure with its wings half open, kept simple.
      s.skin(GOLD, [round(0.62, 11.95, 12, x, z), round(0.55, 12.25, 12, x, z), round(0.3, 12.4, 12, x, z), round(0.36, 12.8, 12, x, z), round(0.12, 13, 12, x, z), round(0.2, 13.15, 12, x, z), round(0.15, 13.35, 12, x, z), round(0.03, 13.6, 12, x, z)]);
      for (const f of [-1, 1]) s.tri(GOLD, [x - 0.1, 12.4, z + f * 0.3], [x - 0.1, 12.45, z + f * 0.85], [x - 0.1, 12.95, z + f * 0.8]);
    });
    // The open hall east of it.
    standing(all, 48.6, 53.6, -6.2, 5, (s) => hall(s, block(48.6, 53.6, -6.2, 5), 0.1, 3.3, 6.2));
    // The other halls in the yard, which no photo shows clearly.
    for (const b of [block(-50.6, -45.8, -5.9, 4.3), block(-26, -16.4, 34.3, 41.8), block(-59, -46.5, 33.6, 38.1), block(29, 33.8, -45.7, -39.2), block(25.9, 36.9, -51.3, -45.7), block(33.1, 47.8, 32.8, 40.9), block(47.8, 56.1, 28.5, 44.9)]) plainStanding(all, b);
    return {
      s: all, at: SREEVALLABHA, fit: true, building: "w684832328", name: "Sreevallabha Temple",
      gates: passages(SREEVALLABHA, THROUGH_HALL),
      replaces: "w389563820,w684832324,w684832325,w684832326,w684832327,w684832329,w684832330,w684832331,w684832296,w684832297,w684832294,w637014562,w684832293,w637014558",
      notes: "The outlines are OpenStreetMap's. The porch, the entrance hall, the flagmast and Garuda's tower are measured from openly licensed photos, to about 1 m. No photo shows the round sanctum, the halls and shrines around it or the outer halls, so those are plain blocks on their outlines. The cloister's west side is taken to be like the other three.",
    };
  },

  // The wall around the compound, about 172 m on each side, with the gatehouse of two floors in the east. No photo shows the other sides, so they are plain wall, with an opening in the west, where the map has a path. It is a model of its own, so the temple's page stays close to the temple.
  "sreevallabha-wall"() {
    const s = shape(), y = 3.7, w = 0.6;
    const corners = [[-105.6, 84.1 * -1], [63.4, -84.7], [66.5, 88.5], [-108, 90]], gates = [null, [64.7, 0.3, 5], null, [-107, -0.7, 2]];
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % 4], [gx, gz, half] = gates[i] ?? [], [near, next] = gates[i] ? [[gx, gz - half], [gx, gz + half]].sort((p, q) => Math.hypot(p[0] - a[0], p[1] - a[1]) - Math.hypot(q[0] - a[0], q[1] - a[1])) : [];
      for (const [p, q] of near ? [[a, near], [next, b]] : [[a, b]]) {
        // In pieces of at most 20 m that follow the ground, with upright ends, and their foot 0.6 m below it.
        const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 20), at = (k) => [0, 1].map((j) => p[j] + ((q[j] - p[j]) * k) / n);
        for (let k = 0; k < n; k++) {
          const [a, b] = [at(k), at(k + 1)], [ya, yb] = [slope(...a), slope(...b)], o = shape();
          wall(o, CREAM, [a[0], y / 2 - 0.3, a[1]], [b[0], y / 2 - 0.3, b[1]], w, y + 0.6);
          wall(o, RED, [a[0], y + 0.1, a[1]], [b[0], y + 0.1, b[1]], w + 0.3, 0.2);
          for (const [m, list] of o.sets) for (let i = 0; i < list.length; i += 9) s.tri(m, ...[0, 3, 6].map((e) => { const [x, h, z] = list.slice(i + e, i + e + 3); return [x, h + (Math.hypot(x - a[0], z - a[1]) < Math.hypot(x - b[0], z - b[1]) ? ya : yb), z]; }));
        }
      }
    });
    standing(s, 61.2, 71.4, -5.2, 5.8, (o) => gatehouse(o, 64.7, 0.3, 11, 7, "x"));
    // Google Open Buildings has a small building in the middle of the north and the south wall. No photo shows them, so they are plain blocks on those outlines.
    for (const b of [block(-24.4, -18.7, -88.2, -83.7), block(-24.7, -18.9, 84.4, 88.5)]) plainStanding(s, b);
    // The painted porch in front of the east gate, on the road. Its figures are left out.
    standing(s, 61.2, 71.4, -5.2, 5.8, (s) => {
      for (const z of [-3.4, 4]) { s.box(YELLOW, 70.6, z, 1.3, 1.3, 0, 3.6); s.box(BLUE, 70.6, z, 1.5, 1.5, 0, 0.5); s.box(RED, 70.6, z, 1.5, 1.5, 3.3, 3.6); }
      s.box(BLUE, 69.8, 0.3, 3.2, 9.6, 3.6, 5); s.box(YELLOW, 69.8, 0.3, 3.3, 7.8, 3.8, 4.8); s.box(RED, 69.8, 0.3, 4, 10.6, 5, 5.25); s.box(WHITE, 69.8, 0.3, 3.4, 9.8, 5.25, 5.6);
      for (const z of [-2.4, 3]) { s.box(YELLOW, 70.4, z, 1, 1, 5.6, 6.7); s.box(RED, 70.4, z, 1.3, 1.3, 6.7, 6.85); finial(s, 70.4, z, 6.85, 0.6); }
      s.box(RED, 70.4, 0.3, 1, 1.9, 5.6, 7); s.box(BLUE, 70.4, 0.3, 0.9, 1.4, 7, 8.4); s.skin(GOLD, [rect(70.4, 0.3, 1, 1.7, 8.4), rect(70.4, 0.3, 0.3, 0.6, 9)], { base: true });
    });
    return { s, at: SREEVALLABHA, fit: true, building: "w389556426", name: "Sreevallabha Temple wall", hollow: true, gates: passages(SREEVALLABHA, [[2.9, 4, [74, 0.3], [59, 0.3]], [2.9, 4, [-114, -0.7], [-100, -0.7]], ...THROUGH_HALL]), notes: "The wall's line is from OpenStreetMap. Its height, about 3.7 m, is judged against a person in one openly licensed photo, to about 1 m, and its thickness is not known. The east gatehouse and its porch are drawn from photos. No photo shows the other three sides, so they are plain wall, with an opening in the west, where the map has a path, and plain blocks where Google Open Buildings has a small building in the north and the south wall." };
  },

  // The old temple at Kaviyoor, on its low hill. The map has only the compound's edge, so the plan inside comes from Google's open building outlines, and the shapes from photos. Meters east and south of 9.3964, 76.61084.
  "kaviyoor-temple"() {
    const s = shape(), y = 0.35, axis = 0, road = -2.3, rise = (y - road) / 20;
    // The level yard on the hilltop, with a wall along its edge. The stairs climb to it from the road in the east, which lies about 2.6 m lower.
    const edge = (k, up) => [[-54 + k, up, 25.5 - k], [44 - k, up, 31.5 - k], [44 - k, up, -26 + k], [-60 + k, up, -30 + k]];
    // It stands upright, because people on the site can walk up a leaning wall.
    s.skin("stone #9a6a4c", [edge(0, -5), edge(0, y)], { cap: false });
    s.quad(EARTH, ...edge(0, y));
    const rim = edge(0.3, y);
    rim.forEach((a, i) => {
      const b = rim[(i + 1) % 4], parts = i === 1 ? [[a, [a[0], y, axis + 5.6]], [[a[0], y, axis - 5.6], b]] : [[a, b]];
      for (const [p, q] of parts) { wall(s, CREAM, [p[0], y + 0.7, p[2]], [q[0], y + 0.7, q[2]], 0.4, 1.4); wall(s, RED, [p[0], y + 1.5, p[2]], [q[0], y + 1.5, q[2]], 0.6, 0.2); }
    });
    // Twenty steps, with a sloping cream wall on both sides.
    for (let i = 0; i < 20; i++) s.box(i % 2 ? GRANITE : "stone #7c756b", 44 + 0.18 + i * 0.36, axis, 0.36, 11, -4, y - i * rise);
    for (const f of [-1, 1]) {
      const z = axis + f * 5.75, [n, m] = [z - 0.25, z + 0.25], a = 44, b = 51.6, end = road + 0.85;
      s.quad(CREAM, [a, -4, m], [b, -4, m], [b, end, m], [a, y + 0.85, m]); s.quad(CREAM, [b, -4, n], [a, -4, n], [a, y + 0.85, n], [b, end, n]);
      s.quad(RED, [a, y + 0.85, m], [b, end, m], [b, end, n], [a, y + 0.85, n]); s.quad(RED, [b, -4, m], [b, -4, n], [b, end, n], [b, end, m]);
      // The red pillar at the foot of it, which also keeps people from walking up the sloping wall.
      s.box(RED, b + 0.2, z, 0.8, 0.8, -4, road + 1.5);
    }
    const lifted = shape();
    // The gatehouse at the top of the stairs, with a gabled porch.
    gatehouse(lifted, 39, axis, 13, 7, "x");
    gabled(lifted, OLD_TILE, 42.6, axis, 2.6, 4.4, 2.9, 5.7, "x", 0.5, { end: WOOD });
    for (const f of [-1, 1]) lifted.box(DARK, 43.4, axis + f * 2, 0.4, 0.4, 0, 3);
    // Two small stalls beside it.
    for (const f of [-1, 1]) { const z = axis + f * 10; lifted.box(f > 0 ? RED : CREAM, 41, z, 3, 3, 0, 2.4); lifted.skin(OLD_TILE, [rect(41, z, 4.2, 4.2, 2.3), rect(41, z, 0.2, 0.2, 3.9)], { base: true }); }
    // The pavilion behind the gate, the flagmast and the lamp pillar.
    hall(lifted, block(14.6, 31, axis - 4, axis + 4), 0.3, 3.2, 6);
    flagmast(lifted, 8.6, axis, 0, 14.5);
    lifted.box(GRANITE, 11.5, axis + 7, 1.9, 1.9, 0, 0.9);
    lifted.skin(DARK, [0.9, 1.1, ...Array.from({ length: 9 }, (_, i) => [1.45, 1.5, 1.58, 1.62].map((v) => v + i * 0.55)).flat(), 6.7].map((up, i, all) => round(i === 0 ? 0.55 : i === all.length - 1 ? 0.04 : i > 1 && [1, 2].includes((i - 2) % 4) ? 0.62 - i * 0.008 : 0.13, up, 10, 11.5, axis + 7)));
    // The cloister: racks of lamps on all four sides, under one red roof with a small gable on each corner.
    const [west, east, north, south] = [-37, -0.6, axis - 13.6, axis + 13.6], wing = 5;
    for (const [b, along] of [[block(west, west + wing, north, south), "z"], [block(east - wing, east, north, south), "z"], [block(west + wing, east - wing, north, north + wing), "x"], [block(west + wing, east - wing, south - wing, south), "x"]]) {
      const [x, z, w, d] = b;
      racks(lifted, x, z, w, d, 0.9, 3.6);
      if (along === "z") hipped(lifted, TILE, x, z, w, d, 3.2, 5.5, 1); else gabled(lifted, TILE, x, z, w + 4, d, 3.2, 5.5, "x", 1);
    }
    for (const x of [west + 1, east - 1]) for (const z of [north + 1, south - 1]) { crowned(lifted, TILE, x, z, 2.6, 2.6, 4.2, 6, "x", 0.5); finial(lifted, x, z, 5.8, 0.9, WOOD); }
    // The entrance: two gables, one above the other, in front of a taller hall across the axis.
    lifted.box(DARK, 1.6, axis, 5.4, 8, 0, 0.9);
    for (const f of [-1, 1]) for (const g of [1.7, 3.4]) lifted.box(DARK, 3.9, axis + f * g, 0.42, 0.42, 0.9, 3);
    skirt(lifted, TILE, 1, axis, 6, 8, 2.7, 4.9, 1, 1.8);
    gabled(lifted, TILE, 0.4, axis, 5.4, 4.6, 4.5, 7, "x", 0.6, { end: BLUE, lean: 0.4 });
    gabled(lifted, TILE, 3.6, axis, 2.2, 3, 3.2, 4.9, "x", 0.4, { end: BLUE });
    { const [x, z, w, d] = block(-9, -3, axis - 7.6, axis + 7.6); lifted.box(WOOD, x, z, w, d, 0, 6.3); crowned(lifted, TILE, x, z, w, d, 6, 8.9, "z", 1.1); for (const k of [-6, 0, 6]) finial(lifted, x, z + k, 8.8, 1, WOOD); }
    // No photo and no outline shows the sanctum inside the cloister, so it is left out.
    // The long tiled building along the north side.
    { const [x, z, w, d] = block(-48.8, 3.2, -21.4, -16.4); lifted.box(RED, x, z, w, d, 0, 0.5); lifted.box(CREAM, x, z, w - 0.8, d - 0.8, 0.5, 2.6); lifted.box(BLUE, x, z, w - 0.72, d - 0.72, 1.7, 2.3); gabled(lifted, OLD_TILE, x, z, w, d, 2.3, 5.2, "x", 0.8, { end: CREAM }); }
    // Two halls in the south of the yard and a small one in the north. The outlines show them, the photos don't.
    for (const b of [block(7, 27, 10.6, 22), block(28.4, 39.2, 13, 21), block(39.4, 42.4, -18, -14.5)]) plain(lifted, b);
    for (const [m, list] of lifted.sets) for (let i = 0; i < list.length; i += 9) s.tri(m, ...[0, 3, 6].map((k) => [list[i + k], list[i + k + 1] + y, list[i + k + 2]]));
    return {
      s, at: [9.3964, 76.61084], building: "w36494136", name: "Kaviyoor Mahadeva Temple", fit: true,
      notes: "OpenStreetMap has only the edge of the compound. The plan inside it follows Google Open Buildings, to a few meters, and the shapes and heights are drawn from openly licensed photos. No source shows the sanctum inside the cloister, so it is left out. The two halls in the south and a small one in the north are plain blocks on their outlines.",
    };
  },
};

const out = mkdtempSync(join(tmpdir(), "tiruvalla-"));
for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(LANDMARKS)) {
  const { s, at, building, replaces, hollow, gates, fit, name: title, notes } = LANDMARKS[name](), file = join(out, `${name}.glb`);
  writeFileSync(file, glb(s));
  await addLandmark("places/in/tiruvalla", file, { building, name: title, at, by: "rajivjc", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/tiruvalla.mjs", license: "MIT", notes, ...(replaces && { replaces: replaces.split(",") }), ...(hollow && { hollow }), ...(gates && { gates }), ...(fit && { terrainFit: fit }) }, console.log);
}
