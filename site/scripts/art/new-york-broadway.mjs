// The plazas of Broadway in New York, where cars gave way to people: beside the Flatiron Building, and at Herald and Greeley Squares.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/new-york-broadway.mjs
// new-york-broadway.json has the outlines, the stone blocks and the trees from OpenStreetMap, in meters east and north of the place's center.
// The look is from openly licensed photos, listed in places/us/new-york/SOURCES.md. The map doesn't say where the planters, tables and umbrellas stand, so their spots are made up.
import { readFileSync } from "node:fs";
import { along, paver } from "./paving.mjs";
import { picture, roll, wrap } from "./ribbon.mjs";
import { fill, inside } from "./square.mjs";

const place = paver("places/us/new-york", "new-york-broadway.mjs"), data = JSON.parse(readFileSync(new URL("./new-york-broadway.json", import.meta.url), "utf8")), UP = 0.24;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), holds = ([x, y], P) => P.reduce((is, [a, b], i) => { const [c, d] = P[(i + 1) % P.length]; return (b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a ? !is : is; }, false);
const sides = (P) => P.map((p, i) => [p, P[(i + 1) % P.length]]);
/** How far a spot is from a side, and which way that side runs. */
const from = ([x, y], [a, b]) => { const e = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((x - a[0]) * e[0] + (y - a[1]) * e[1]) / (e[0] ** 2 + e[1] ** 2))); return [dist([x, y], [a[0] + t * e[0], a[1] + t * e[1]]), Math.atan2(e[1], e[0])]; };
const nearest = (p, squares) => squares.flatMap((q) => [q.outline, ...q.holes].flatMap(sides)).map((s) => from(p, s)).sort((a, b) => a[0] - b[0])[0];

// Asphalt with small tan stones rolled into it, and plain concrete in 1.5 m squares.
const looks = {
  gravel: [await picture({ long: 3, wide: 3, pixels: [768, 768], color(s, u) { const v = roll(Math.floor(s * 128), Math.floor(u * 128)), w = roll(Math.floor(s * 43) + 7, Math.floor(u * 43)); return [160, 147, 130].map((c) => c * (0.8 + 0.28 * v + 0.08 * w)); } }), "stone #998e80", "stone #968c7f"],
  concrete: [await picture({ long: 3, wide: 3, pixels: [768, 768], color(s, u) { const joint = Math.min(wrap(s, 1.5), wrap(u, 1.5)) < 0.015, v = roll(Math.floor(s * 100), Math.floor(u * 100)); return [156, 154, 149].map((c) => c * (joint ? 0.68 : 0.93 + 0.1 * v + 0.05 * (roll(Math.floor(s / 1.5), Math.floor(u / 1.5)) - 0.5))); } }), "stone #96948f", "stone #96948f"],
};

/** Everything that stands on a plaza. `turn` is an angle from east toward north, and lengths are in meters. `stop` hears the outline of each thing that people bump into, a little inside its edge. They bump into the light version, and step onto anything lower than 60 cm, so there each stands at least `TALL` over the paving. */
const TALL = 0.75;
function kit({ near, far, put, stop }) {
  const spot = ([x, y], turn) => (a, b, h) => put(x + a * Math.cos(turn) - b * Math.sin(turn), y + a * Math.sin(turn) + b * Math.cos(turn), h);
  const ring = (at, r, h, n = 10) => Array.from({ length: n }, (_, k) => at(r * Math.cos((2 * k * Math.PI) / n), r * Math.sin((2 * k * Math.PI) / n), h));
  return {
    /** A rough block of granite: a box whose corners are all a little off. */
    block(p, turn, i) {
      const at = spot(p, turn), long = 1.25 + 0.5 * roll(i, 1), deep = 0.65 + 0.2 * roll(i, 2), high = 0.5 + 0.18 * roll(i, 3), color = ["#8f8c87", "#a09b93", "#85837f"][Math.floor(3 * roll(i, 4))], off = (k, h) => 0.09 * (roll(i * 9 + k, h) - 0.5);
      const layer = (h, z, s) => [[-1, -1], [-0.2, -1.04], [1, -1], [1, 1], [0.2, 1.05], [-1, 1]].map(([a, b], k) => at((a * long * s) / 2 + off(k, z), (b * deep * s) / 2 + off(k, z + 5), h + (z ? off(k, z + 11) : 0)));
      near.skin(`concrete ${color}`, [layer(-0.05, 0, 1), layer(UP + high * 0.55, 1, 1.02), layer(UP + high, 2, 0.88)]);
      far.skin(`stone ${color}`, [layer(0, 0, 1), layer(UP + Math.max(high, TALL), 2, 1.03)]);
      stop([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => moved(p, turn, a * (long / 2 - 0.1), b * (deep / 2 - 0.1))));
    },
    /** A round pot of 1.1 m with a shrub in it. */
    planter(p, i) {
      const at = spot(p, 6 * roll(i, 21)), pot = ["#b3a48f", "#a99a86", "#8d8a84"][Math.floor(3 * roll(i, 22))], green = ["#4f6b39", "#5c7a40", "#48603a"][Math.floor(3 * roll(i, 23))], tall = 0.55 + 0.5 * roll(i, 24);
      near.skin(`concrete ${pot}`, [[0.38, UP - 0.02], [0.5, UP + 0.45], [0.55, UP + 0.68], [0.6, UP + 0.7], [0.6, UP + 0.8], [0.5, UP + 0.8], [0.5, UP + 0.72]].map(([r, h]) => ring(at, r, h, 14)), { cap: false });
      near.skin("planting #4a3b2c", [ring(at, 0.5, UP + 0.72, 14), ring(at, 0.45, UP + 0.74, 14)]);
      const leaf = (r, h, k) => ring(at, r, h, 11).map((v, j) => v.map((c, m) => c + 0.17 * (roll(i * 7 + j, k * 3 + m) - 0.5)));
      near.skin(`planting ${green}`, [leaf(0.36, UP + 0.72, 1), leaf(0.6, UP + 0.72 + tall * 0.4, 2), leaf(0.5, UP + 0.72 + tall * 0.75, 3), leaf(0.2, UP + 0.74 + tall, 4)]);
      stop(round(p, 0.6));
      far.skin(`stone ${pot}`, [ring(at, 0.45, 0, 6), ring(at, 0.6, UP + 0.8, 6)]); far.skin(`plain ${green}`, [ring(at, 0.5, UP + 0.8, 6), ring(at, 0.3, UP + 0.74 + tall, 6)]);
    },
    /** A small round table with folding chairs around it, and an umbrella over some of them. */
    table(p, i, shade) {
      const turn = 6 * roll(i, 31), at = spot(p, turn), iron = "metal #2b2c2e", n = 2 + Math.floor(2.4 * roll(i, 32));
      near.skin(iron, [ring(at, 0.36, UP + 0.71), ring(at, 0.36, UP + 0.74)], { base: true });
      near.skin(iron, [ring(at, 0.24, UP - 0.02, 8), ring(at, 0.24, UP + 0.02, 8), ring(at, 0.03, UP + 0.04, 8), ring(at, 0.03, UP + 0.71, 8)], { cap: false });
      for (let k = 0; k < n; k++) {
        const c = turn + (2 * Math.PI * (k + 0.25 * roll(i, 40 + k))) / n, away = 0.68 + 0.18 * roll(i, 50 + k), o = [p[0] + away * Math.cos(c), p[1] + away * Math.sin(c)], seat = spot(o, c);
        const slab = (a0, a1, b, h0, h1, t) => near.skin(iron, [0, t].map((d) => [[a0, -b, h0], [a1, -b, h1], [a1, b, h1], [a0, b, h0]].map(([x, y, h]) => (h0 === h1 ? seat(x, y, h + d) : seat(x + (h === h0 ? 0 : 0), y, h)))), { base: true });
        slab(-0.2, 0.2, 0.2, UP + 0.44, UP + 0.44, 0.025);
        for (const b of [-0.19, 0.19]) { near.bar(iron, seat(-0.18, b, UP), seat(0.2, b, UP + 0.45), 0.025); near.bar(iron, seat(0.2, b, UP), seat(0.16, b, UP + 0.45), 0.025); near.bar(iron, seat(0.18, b, UP + 0.45), seat(0.27, b, UP + 0.84), 0.025); }
        for (const h of [0.6, 0.7, 0.8]) near.bar(iron, seat(0.22 + (h - 0.6) * 0.2, -0.19, UP + h), seat(0.22 + (h - 0.6) * 0.2, 0.19, UP + h), 0.05, 0.015);
      }
      // Its chairs stop people too.
      stop(round(p, 0.85)); far.skin("plain #3a3b3c", [ring(at, 0.62, 0, 8), ring(at, 0.62, UP + TALL, 8)]);
      if (!shade) return;
      const o = spot(p, 0.4), square = (r, h) => ring(o, r, h, 8);
      near.bar("metal #d8d6d0", o(0, 0, UP), o(0, 0, UP + 2.75), 0.045); near.skin("concrete #b9b6b0", [ring(o, 0.33, UP - 0.02, 12), ring(o, 0.33, UP + 0.07, 12)]);
      for (const s of [near, far]) { s.skin(`${s === near ? "paint" : "plain"} ${shade}`, [square(1.45, UP + 2.02), square(1.45, UP + 2.2), square(0.06, UP + 2.8)]); s.skin(`${s === near ? "paint" : "plain"} ${shade}`, [square(0.05, UP + 2.74).reverse(), square(1.43, UP + 2.18).reverse()], { cap: false }); }
    },
  };
}

const moved = ([x, y], turn, a, b) => [x + a * Math.cos(turn) - b * Math.sin(turn), y + a * Math.sin(turn) + b * Math.cos(turn)], round = (p, r) => Array.from({ length: 8 }, (_, k) => moved(p, (k * Math.PI) / 4, r, 0));

const parts = [
  { key: "flatiron", id: "flatiron-plazas", name: "Flatiron Public Plazas", building: "w264645706", at: [-335, -2000], shade: "#e8b53a", rooms: { w474864229: 5.2, r14877917: 6, w530038747: 6 },
    line: [[-372, -2125], [-308, -1868]], notes: "The plazas of Broadway from 22nd to 25th Street, beside the Flatiron Building. Their outlines and each block of granite are from OpenStreetMap. The tan paving, planters, tables and yellow umbrellas are as in openly licensed photos of 2017 to 2025, but the map doesn't say where the planters and tables stand, so their spots are made up. Sizes are estimated. Left out: the lawn, kiosks, clock, signs and the posts along the bike lanes." },
  { key: "herald", id: "herald-square-plazas", name: "Herald Square and Greeley Square plazas", building: "w265301722", at: [-222, -1140], shade: "#31508f", rooms: { r15001528: 6, w1121932360: 0, r15004229: 6 },
    line: [[-262, -1275], [-190, -1005]], notes: "The plazas of Broadway from 32nd to 35th Street, with the two small parks beside them. Their outlines and each block of granite are from OpenStreetMap. The paving, planters, tables and blue umbrellas are as in openly licensed photos of 2022 and 2023, but the map doesn't say where the planters and tables stand, so their spots are made up. Sizes are estimated. Left out: the monuments, fences, kiosks, lamps and table tennis tables." },
];
// Houses of the map near a plaza, whose walls can stand a little inside its outline.
const pairs = (v) => Array.from({ length: Math.floor(v.length / 2) }, (_, i) => [v[2 * i] / 2, v[2 * i + 1] / 2]), houses = [...place.scene.buildings.map((b) => pairs(b.slice(2))), ...place.scene.parts.map((b) => pairs(b.slice(typeof b[9] === "string" || b[9] === 0 ? 10 : 11)))];
for (const part of parts) {
  const { squares, blocks, trees } = data[part.key], line = along(part.line);
  await place.model({ at: part.at, id: part.id, name: part.name, building: part.building, notes: part.notes }, (to) => {
    const { block, planter, table } = kit(to), taken = [...blocks, ...trees], close = houses.filter((h) => h.some((p) => dist(p, part.at) < 200)), walled = (p, room) => close.some((h) => holds(p, h) || sides(h).some((s) => from(p, s)[0] < room));
    let i = part.key.length;
    for (const { outline, holes, look } of squares) { const [image, edge, plain] = looks[look]; fill(to, outline, holes, image, line, { up: UP, edge, plain }); }
    for (const p of blocks) block(p, nearest(p, squares)[1], i++);
    // Planters stand in a row 1 m inside the edge, where the map has no blocks. None at a corner, so people can pass.
    for (const { outline, holes, id } of squares) if (part.rooms[id]) for (const [a, b] of sides(outline)) {
      const l = dist(a, b), n = Math.floor((l - 3) / 3.4);
      for (let k = 0; k <= n; k++) for (const side of [1, -1]) {
        const t = (l - n * 3.4) / 2 + k * 3.4, p = [a[0] + ((b[0] - a[0]) * t - side * (b[1] - a[1])) / l, a[1] + ((b[1] - a[1]) * t + side * (b[0] - a[0])) / l];
        if (!holds(p, outline) || holes.some((h) => holds(p, h) || sides(h).some((s) => from(p, s)[0] < 3)) || taken.some((q) => dist(p, q) < 2.6) || walled(p, 0.9) || roll(i, 60) < 0.28) { i++; continue; }
        planter(p, i++); taken.push(p);
      }
    }
    for (const { outline, holes, id } of squares) if (part.rooms[id]) {
      const step = part.rooms[id];
      for (let s = 1; s < line.long; s += step) for (let u = -45; u < 45; u += step) {
        i++;
        const p = line.at(s, u + (roll(i, 70) - 0.5) * 1.6), d = nearest(p, [{ outline, holes }])[0];
        if (!holds(p, outline) || holes.some((h) => holds(p, h)) || d < 2.6 || taken.some((q) => dist(p, q) < 2.8) || walled(p, 2.2) || roll(i, 71) < 0.2) continue;
        table(p, i, roll(i, 72) < 0.6 && part.shade); taken.push(p);
      }
    }
  });
  for (const { outline, holes } of squares) for (let u = -60; u <= 60; u += 2.4) for (const [a, b] of inside(outline, holes, line, u, 0.25)) if (b - a > 2.2) place.hold(line, a + 0.8, b - 0.8, u, 1.8, UP - 0.01);
}
place.finish("Paving, stone blocks, planters and tables of Broadway's plazas");
