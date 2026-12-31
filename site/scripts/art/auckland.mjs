// Draws the Harbour Bridge of Auckland and three of its old landmarks: the War Memorial Museum, the Ferry Building and the Town Hall. It also names the hills.
//   node site/scripts/art/auckland.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as ferry-building, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone. Run all of it again after "npm run new", which takes the models off the map.
// Outlines and heights are measured in the laser scan of 2024 from Toitū Te Whenua LINZ, which has a height every meter (CC BY 4.0). Windows, columns, ornaments and colors are estimated from openly licensed photos on Wikimedia Commons, which LESSONS.md lists. No drawing or model was copied.
// Each building has axes of its own: x runs along it, n is to the left of that, and heights are meters above the sea until the end.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, abs, cos, hypot, max, min, round: near, sin } = Math;
const GLASS = "glass #39434a", IRON = "metal #4a4f50";

/** The shared tools, with bars whose faces point outward, and a few more shapes. */
function tools() {
  const k = masonry(), { s } = k, unit = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(b.map((v, i) => v - a[i])), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (p, i, j) => p.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(a, x, y), at(a, i, j), at(b, i, j), at(b, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(b, i, j))); s.quad(m, ...c.map(([i, j]) => at(a, i, j)));
  };
  return Object.assign(k, {
    /** Upright walls over any plan, and a flat top. */
    mass(m, plan, y0, y1, top = m) { s.skin(m, [y0, y1].map((y) => lift(plan, y)), { cap: false }); k.lid(top, plan, y1); },
    /** Glass behind an opening, with upright and level bars. */
    lights: (bars = 1, rows = 1, m = "paint #e8e4d8", glass = GLASS, wide = 0.1) => (h, e) => {
      const f = h.side0; k.pane(glass, f, h.u0, h.u1, h.y0, h.y1, e + 0.01);
      for (let i = 1; i <= bars; i++) { const u = h.u0 + ((h.u1 - h.u0) * i) / (bars + 1); k.block(m, f, u - wide / 2, u + wide / 2, h.y0, h.y1, e + 0.01, e + 0.1); }
      for (let i = 1; i <= rows; i++) { const y = h.y0 + ((h.y1 - h.y0) * i) / (rows + 1); k.block(m, f, h.u0, h.u1, y - wide / 2, y + wide / 2, e + 0.01, e + 0.09); }
    },
    /** A wall whose openings know their side. */
    front(m, f, u0, u1, y0, y1, d, holes = []) { k.wall(m, f, u0, u1, y0, y1, d, holes.map((h) => ({ deep: 0.35, ...h, side0: f }))); },
    /** A band that stands out from a side. */
    band(m, f, u0, u1, y0, y1, out, d = 0) { k.block(m, f, u0, u1, y0, y1, d, d + out); },
    /** A raised arch around an opening, `r` its half width and `y` where it springs. */
    arch(m, f, u, y, r, wide = 0.35, out = 0.15, d = 0, n = 14) { k.hoop(m, f, [u, y], [[r + wide, d], [r + wide, d + out], [r, d + out], [r, d]], n, 0, 0.5); },
    /** A column that gets thinner toward the top, with a base and a capital. */
    column(m, x, n, y0, y1, r, count = 14, base = true) { k.turned(m, x, n, [...(base ? [[r * 1.3, y0], [r * 1.3, y0 + r * 0.5]] : []), [r, y0 + (base ? r * 0.6 : 0)], [r * 0.96, y0 + (y1 - y0) * 0.4], [r * 0.82, y1 - r * 1.1], [r * 1.25, y1 - r * 0.45]], count); const cap = box(x - r * 1.3, x + r * 1.3, n - r * 1.3, n + r * 1.3); k.mass(m, cap, y1 - r * 0.45, y1); k.lid(m, cap, y1 - r * 0.45, true); },
    /** A block that is also seen from behind, such as a parapet. */
    solid(m, f, u0, u1, y0, y1, d0, d1) { k.block(m, f, u0, u1, y0, y1, d0, d1); s.quad(m, f.at(u1, y0, d0), f.at(u0, y0, d0), f.at(u0, y1, d0), f.at(u1, y1, d0)); },
    pole(x, n, y0, y1, m = "paint #e8e6e0") { k.turned(m, x, n, [[0.12, y0], [0.06, y1], [0.16, y1 + 0.05], [0.16, y1 + 0.3], [0, y1 + 0.4]], 8); },
  });
}
/** Openings spread evenly over part of a wall. */
const spread = (u0, u1, n, w, y0, y1, o = {}) => Array.from({ length: n }, (_, i) => { const u = u0 + ((u1 - u0) * (i + 0.5)) / n; return { u0: u - w / 2, u1: u + w / 2, y0, y1, ...o }; });
const at = (us, w, y0, y1, o = {}) => us.map((u) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, ...o }));

/** A clock face: white, with twelve marks and two hands. */
const clock = () => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><circle cx="128" cy="128" r="127" fill="#f3efe2"/><circle cx="128" cy="128" r="118" fill="none" stroke="#2c2a27" stroke-width="5"/>${Array.from({ length: 12 }, (_, i) => `<rect x="121" y="18" width="14" height="34" fill="#2c2a27" transform="rotate(${i * 30} 128 128)"/>`).join("")}<rect x="122" y="66" width="12" height="70" fill="#2c2a27" transform="rotate(305 128 128)"/><rect x="124" y="36" width="8" height="100" fill="#2c2a27" transform="rotate(50 128 128)"/><circle cx="128" cy="128" r="9" fill="#2c2a27"/></svg>`);
const round = (r, n = 24) => Array.from({ length: n }, (_, i) => [r * cos((i / n) * 2 * PI), r * sin((i / n) * 2 * PI)]);

// ---------------------------------------------------------------- the Ferry Building
/** x runs east along Quay Street and n toward the harbor. The long sides are at n = -5.5 and 8.6. */
function ferry(png) {
  const k = tools(), { s } = k, BRICK = "brick #9c5140", CREAM = "paint #dcb877", TRIM = "paint #e3c284", GREY = "stone #85837f", ROOF = "clay #7c4a3b", DARK = "metal #3c3f41", face = k.addPicture(png, "paint", true);
  const W = -34.9, E = 27.9, S = -5.5, N = 8.6, mid = (W + E) / 2, B = 1.5, plan = box(W, E, S, N), ring = sides(plan), sash = k.lights(1, 2), small = k.lights(1, 1), fan = k.lights(3, 1), G = 3.1;
  /** What all four sides share: gray stone at the foot, cream ground floor, brick above, a deep ledge, a low top floor and a parapet. */
  const wall = (f, holes, low) => {
    const h = f.long / 2;
    k.front(CREAM, f, -h - 0.12, h + 0.12, B, 9.9, 0.12, low); k.front(BRICK, f, -h, h, 9.9, 23.5, 0, holes);
    k.block(GREY, f, -h - 0.3, h + 0.3, B, G + 0.9, 0.12, 0.3);
    for (let y = G + 1.7; y < 9.4; y += 0.85) for (const [a, b] of low.length ? gaps(-h, h, low.filter((o) => o.y1 > y && o.y0 < y)) : [[-h, h]]) k.block(TRIM, f, a, b, y, y + 0.62, 0.12, 0.2);
    for (const [y0, y1, o] of [[9.5, 10, 0.35], [17.7, 18.7, 0.25], [18.7, 19.2, 0.55], [19.2, 19.8, 0.95], [22.1, 22.6, 0.4], [23.1, 23.55, 0.2]]) k.band(TRIM, f, -h - (o > 0.5 ? o * 0.9 : 0), h + (o > 0.5 ? o * 0.9 : 0), y0, y1, o);
    k.row(TRIM, f, -h, h, 0.8, 0.36, 18.75, 19.15, 0.5, 0.85);
  };
  const gaps = (a, b, list) => { const out = []; let u = a; for (const o of [...list].sort((p, q) => p.u0 - q.u0)) { if (o.u0 > u + 0.05) out.push([u, o.u0]); u = max(u, o.u1); } if (b > u + 0.05) out.push([u, b]); return out; };
  /** A window with a cream frame, and a small gable or arch over it. */
  const frame = (f, u, y0, y1, w, hood) => {
    for (const e of [-1, 1]) k.block(TRIM, f, u + e * (w / 2 + 0.2) - 0.2, u + e * (w / 2 + 0.2) + 0.2, y0, y1, 0, 0.18);
    k.block(TRIM, f, u - w / 2 - 0.5, u + w / 2 + 0.5, y0 - 0.3, y0, 0, 0.3); k.block(TRIM, f, u - w / 2 - 0.4, u + w / 2 + 0.4, y1, y1 + 0.35, 0, 0.2);
    if (hood === "arch") k.slab(TRIM, f, round(w / 2 + 0.55, 16).filter(([, y]) => y > -1e-6).map(([a, b]) => [u + a, y1 + 0.35 + b * 0.7]), 0, 0.38);
    if (hood === "gable") k.slab(TRIM, f, [[u - w / 2 - 0.7, y1 + 0.35], [u + w / 2 + 0.7, y1 + 0.35], [u, y1 + 1.35]], 0, 0.38);
  };
  /** A round column standing against a wall, two floors tall. */
  const post = (f, u) => { const [x, , z] = f.at(u, 0, 0.32); k.column(TRIM, x, -z, 10, 17.7, 0.42, 10); };
  /** The two long sides. Two cream bays under great arches, seven windows between them, and brick ends. */
  for (const j of [0, 2]) {
    const f = ring[j], ends = [-28.6, -25, 25, 28.6], bays = [-18.4, 18.4], row = [-11.2, -5.6, 0, 5.6, 11.2], street = j === 0;
    const up = [...ends, ...row.filter((u) => !(street && u === 0))];
    wall(f, [...at(up, 1.3, 10.6, 13.6, { fill: sash }), ...at(up, 1.2, 15, 17, { fill: small }), ...at(up, 1.2, 20, 21.6, { fill: small })], [
      ...at(bays, 3.6, G, 8.6, { arch: true, deep: 0.8, fill: street ? k.lights(0, 0, TRIM, "glass #22282b") : fan }), ...at(ends, 1.1, 5, 7.8, { fill: small }), ...at(street ? row.filter((u) => u) : row, street ? 2.4 : 3.8, street ? 4.6 : G + 0.4, street ? 8 : 8.7, { arch: true, deep: 0.5, fill: fan }), ...(street ? at([0], 2.6, G, 7.6, { arch: true, deep: 0.8, fill: k.lights(1, 1, "wood #4c3a2c") }) : []),
    ]);
    for (const u of up) { frame(f, u, 10.6, 13.6, 1.3, abs(u) > 20 ? "" : "gable"); frame(f, u, 15, 17, 1.2, ""); }
    for (const u of [-13.4, -9, -7.8, -3.4, -2.2, 2.2, 3.4, 7.8, 9, 13.4]) post(f, u);
    for (const u of bays) {
      // A cream bay stands a little out from the brick. Its arch breaks through the ledge into the top floor.
      const r = 3.3, y = 19.8;
      k.front(CREAM, f, u - 4.2, u + 4.2, 9.9, 19.2, 0.35, [...at([u - 1.75, u, u + 1.75], 1.35, 15, 17, { fill: small, deep: 0.3 }), ...at([u - 1.75, u, u + 1.75], 1.35, 10.6, 13.6, { fill: sash, deep: 0.3 })]);
      for (const e of [-1, 1]) { const h = u + e * 4.2; s.quad(CREAM, f.at(h, 9.9, e < 0 ? 0 : 0.35), f.at(h, 9.9, e < 0 ? 0.35 : 0), f.at(h, 19.2, e < 0 ? 0.35 : 0), f.at(h, 19.2, e < 0 ? 0 : 0.35)); for (let v = 10.2; v < 17.4; v += 0.95) k.block(TRIM, f, h - 0.5, h + 0.5, v, v + 0.7, 0.35, 0.5); }
      k.block(TRIM, f, u - 2.7, u + 2.7, 13.7, 14.3, 0.35, 0.65); k.slab(TRIM, f, [[u - 1.6, 14.2], [u + 1.6, 14.2], [u, 15]], 0.3, 0.6);
      k.slab(CREAM, f, round(r, 24).filter(([, v]) => v > -1e-6).map(([a, b]) => [u + a, y + b * 0.86]), 0, 0.45); k.arch(TRIM, f, u, y - 0.1, r - 0.1, 0.8, 0.9, 0, 18); k.pane(GLASS, f, u - 1.2, u + 1.2, 20.1, 21.6, 0.48); for (const v of [-1.2, -0.4, 0.4, 1.2]) k.block(TRIM, f, u + v - 0.07, u + v + 0.07, 20, 21.7, 0.45, 0.6);
    }
    if (street) {
      // The middle of the street side has a gable and a small balcony over the door.
      k.front(CREAM, f, -2, 2, 9.9, 19.2, 0.3, [...at([0], 1.5, 10.6, 13.8, { fill: sash, deep: 0.25 }), ...at([0], 1.4, 15, 17, { fill: small, deep: 0.25 })]);
      k.front(CREAM, f, -2.4, 2.4, 19.8, 22.6, 0.4, at([0], 1.4, 20, 21.8, { arch: true, fill: small, deep: 0.35 })); k.slab(TRIM, f, [[-3, 22.6], [3, 22.6], [0, 24.4]], -0.4, 0.8); k.block(TRIM, f, -2.2, 2.2, 8.7, 9.1, 0.12, 1.5); k.block(TRIM, f, -2.2, 2.2, 9.1, 9.9, 1.3, 1.5);
    }
  }
  // The two narrow ends, with four columns and a round window.
  for (const j of [1, 3]) {
    const f = ring[j], sidesOf = [-5.3, 5.3];
    wall(f, [...at(sidesOf, 1.3, 10.5, 13.3, { fill: sash }), ...at(sidesOf, 1.2, 15, 17, { fill: small }), ...at([0], 1.4, 10.4, 13.2, { fill: sash }), ...at(sidesOf, 1.1, 20.1, 21.5, { fill: small }), ...at([0], 2.8, 20, 21.6, { arch: true, rise: 1.4, fill: fan })], [...at([-4.4, 4.4], 3.6, 5.6, 8.7, { arch: true, rise: 1.8, deep: 0.5, fill: fan }), ...at([0], 1.5, G, 7.9, { arch: true, deep: 0.6, fill: k.lights(1, 1, TRIM, "glass #dedbd2") })]);
    for (const u of sidesOf) { frame(f, u, 10.5, 13.3, 1.3, "arch"); frame(f, u, 15, 17, 1.2, ""); frame(f, u, 20.1, 21.5, 1.1, ""); }
    frame(f, 0, 10.4, 13.2, 1.4, "gable"); for (const u of [-3.15, -1.95, 1.95, 3.15]) post(f, u); k.block(BRICK, f, -3.7, 3.7, 9.9, 17.7, 0, 0.1);
    k.hoop(TRIM, f, [0, 16.1], [[1.15, 0], [1.15, 0.3], [0.75, 0.3], [0.75, 0.12]], 20); k.slab(GLASS, f, round(0.78, 20).map(([a, b]) => [a, 16.1 + b]), 0, 0.14); k.arch(TRIM, f, 0, 20.2, 1.45, 0.35, 0.35, 0, 14);
    k.block(TRIM, f, -2, 2, 22.55, 23.2, 0, 0.3);
  }
  // The glass strip under the eaves, and the low roof.
  const strip = grow(plan, -0.9); s.skin("glass #56646a", [23.4, 24.6].map((y) => lift(strip, y)), { cap: false }); k.lid(CREAM, plan, 23.5);
  for (const f of sides(strip)) k.row(CREAM, f, -f.long / 2, f.long / 2, 2.6, 0.5, 23.5, 24.6, 0, 0.1);
  k.ledge("wood #6d3a33", plan, [[-0.9, 24.5], [0.55, 24.6], [0.55, 24.95]]);
  s.skin(ROOF, [lift(grow(plan, 0.55), 24.95), lift(box(W + 4.6, E - 4.6, 0.2, 3.4), 27.5)], { cap: false }); k.lid("metal #8d8d89", box(W + 4.6, E - 4.6, 0.2, 3.4), 27.5);
  // The tower: brick, then the clocks, then an open-looking stage and a pointed roof.
  const T = [-3.5, -2.9], tower = (a) => box(T[0] - a, T[0] + a, T[1] - a, T[1] + a), eight = (a, c) => [[-a, -c], [-c, -a], [c, -a], [a, -c], [a, c], [c, a], [-c, a], [-a, c]].map(([x, n]) => [T[0] + x, T[1] + n]);
  s.skin(BRICK, [23, 29].map((y) => lift(tower(3.6), y)), { cap: false });
  for (const f of sides(tower(3.6))) {
    k.front(BRICK, f, -3.6, 3.6, 29, 32, 0); for (const e of [-1, 1]) k.block(TRIM, f, e * 3 - 0.6, e * 3 + 0.6, 28.4, 32, 0, 0.25);
    k.picture(face, f, [0, 30.7], 0.32, round(1.35), [2.7, 2.7]); k.hoop(TRIM, f, [0, 30.7], [[1.85, 0], [1.85, 0.42], [1.35, 0.42], [1.35, 0.3]], 24);
    k.block(TRIM, f, -1.7, 1.7, 28.5, 29, 0, 0.35); k.arch(TRIM, f, 0, 31.6, 1.7, 0.5, 0.75, 0, 12);
  }
  k.ledge(TRIM, tower(3.6), [[0, 31.7], [0.35, 31.9], [0.75, 32.2], [0.75, 32.6], [0, 32.9]]); k.lid(TRIM, tower(3.6), 32.9);
  s.skin(CREAM, [32.8, 39].map((y) => lift(eight(3, 2.1), y)), { cap: false });
  for (const f of sides(tower(3))) {
    k.pane("glass #2b3236", f, -0.65, 0.65, 34.3, 37, 0.03); frame(f, 0, 34.3, 37, 1.3, "gable");
    for (const u of [-1.75, 1.75]) { const [x, , z] = f.at(u, 0, 0.3); k.column(TRIM, x, -z, 33, 38.4, 0.32, 8); }
  }
  k.ledge(TRIM, eight(3, 2.1), [[0, 38.3], [0.35, 38.5], [0.35, 38.9], [0.85, 39.3], [0.85, 39.7], [0.2, 40]]);
  const top = (a, y) => lift(eight(a, a * 0.7), y); s.skin(CREAM, [top(3.2, 39.9), top(3, 40.9), top(1.2, 45.4), top(1.25, 45.7), top(0.9, 46.2)]); k.turned(IRON, T[0], T[1], [[1, 46.2], [1.15, 46.9], [1.05, 46.9], [0.9, 46.3]], 8); k.pole(T[0], T[1], 46, 52.6);
  // A plain terrace with a roof on the harbor side. It is recent.
  for (const x of spread(-27, 13.5, 8, 0.2, 0, 0).map((h) => (h.u0 + h.u1) / 2)) for (const [y0, y1] of [[1, 12.2]]) s.bar(DARK, [x, y0, -13.2], [x, y1, -13.2], 0.22);
  k.mass(DARK, box(-27, 13.5, N + 0.1, 13.4), 9, 9.35); k.mass(DARK, box(-19, 13.5, N + 0.1, 13.4), 12.1, 12.35); s.bar(DARK, [-27, 10.3, -13.3], [13.5, 10.3, -13.3], 0.08);
  return { k, lower: G };
}

// ---------------------------------------------------------------- the Town Hall
/** A wedge with a round tip and a clock tower behind it. n runs along the west side toward the tip, and x to the right of that. Heights are those of the scan. */
function hall(png) {
  const k = tools(), { s } = k, STONE = "stone #e4dcc6", TRIM = "stone #efe8d5", BASE = "stone #5d5a57", ROOF = "slate #6b7074", FLAT = "metal #a3a8a8", RED = "wood #7c3a36", face = k.addPicture(png, "paint", true), sash = k.lights(1, 1, RED, GLASS, 0.12), lead = k.lights(2, 4, "metal #4b4a45"), B = 18.4, FOOT = 24.4, TOP = 35.2, RAIL = 36.6;
  const line = (a, b) => sides([a, b, [0, 0]])[0], turned = (plan, [x, n], a) => plan.map(([p, q]) => [x + p * cos(a) - q * sin(a), n + p * sin(a) + q * cos(a)]);
  /** The band over the dark stone, the ledge under the parapet, and an open railing. */
  const bands = (f, u0, u1, rail = true) => {
    k.band(TRIM, f, u0, u1, FOOT - 0.1, FOOT + 0.35, 0.2); k.band(TRIM, f, u0, u1, 32.1, 32.5, 0.25); k.band(TRIM, f, u0, u1, TOP - 0.7, TOP - 0.35, 0.4); k.band(TRIM, f, u0, u1, TOP - 0.35, TOP, 0.85); k.row(TRIM, f, u0, u1, 0.7, 0.3, TOP - 1, TOP - 0.7, 0, 0.35);
    if (rail) { k.solid(TRIM, f, u0, u1, TOP, TOP + 0.3, -0.35, 0.1); k.solid(TRIM, f, u0, u1, RAIL - 0.22, RAIL, -0.35, 0.1); const n = near((u1 - u0) / 0.6); for (let i = 0; i < n; i++) { const u = u0 + ((u1 - u0) * (i + 0.5)) / n; k.solid(TRIM, f, u - 0.13, u + 0.13, TOP + 0.3, RAIL - 0.22, -0.25, 0); } }
  };
  /** A window with a sill and a small gable or flat hood. */
  const frame = (f, u, y0, y1, w, hood, d = 0) => {
    for (const e of [-1, 1]) k.block(TRIM, f, u + e * (w / 2 + 0.17) - 0.17, u + e * (w / 2 + 0.17) + 0.17, y0, y1, d, d + 0.14);
    k.block(TRIM, f, u - w / 2 - 0.45, u + w / 2 + 0.45, y0 - 0.28, y0, d, d + 0.26); k.block(TRIM, f, u - w / 2 - 0.4, u + w / 2 + 0.4, y1, y1 + 0.3, d, d + 0.24);
    if (hood) k.slab(TRIM, f, [[u - w / 2 - 0.6, y1 + 0.3], [u + w / 2 + 0.6, y1 + 0.3], [u, y1 + 1.05]], d, d + 0.34);
  };
  /** One long side. Two bays under an arch stand forward, with six between them and plainer ones behind. `c` turns meters from the tip into a spot on the side. */
  const long = (f, c, bays, halls, end) => {
    const h = f.long / 2, lo = (a, b) => [min(c(a), c(b)), max(c(a), c(b))], pair = (u) => [u - 0.62, u + 0.62], row = Array.from({ length: 6 }, (_, i) => c(bays[0] + 3.4 + ((bays[1] - bays[0] - 6.8) * (i + 0.5)) / 6)), all = [...row, ...bays.map(c)];
    const doors = [...row, ...halls].map((u) => ({ u0: u - 0.6, u1: u + 0.6, y0: 21.6, y1: 23.7, arch: true, deep: 0.5, fill: k.lights(0, 0, RED, "glass #2a2523") }));
    k.front(BASE, f, -h, h, B, FOOT, 0.35, doors); s.quad(BASE, f.at(-h, FOOT, 0.35), f.at(h, FOOT, 0.35), f.at(h, FOOT, 0), f.at(-h, FOOT, 0));
    k.front(STONE, f, -h, h, FOOT, TOP, 0, [...at(all, 1.2, 25.2, 27.5, { fill: sash }), ...at(all, 1.2, 29, 31.6, { fill: sash }), ...at(row.flatMap(pair), 0.75, 32.9, 34, { fill: k.lights(0, 0, RED) }), ...at(halls, 1.7, 28.4, 32.2, { arch: true, fill: k.lights(1, 3, RED) }).map((o) => ({ ...o, y1: 31.9 }))]);
    for (const u of row) { frame(f, u, 25.2, 27.5, 1.2, true); frame(f, u, 29, 31.6, 1.2, false); }
    for (const u of halls) { k.arch(TRIM, f, u, 31.05, 0.85, 0.35, 0.2); k.block(TRIM, f, u - 1.2, u + 1.2, 28.1, 28.4, 0, 0.25); }
    for (let i = 0; i < halls.length - 1; i++) { const u = (halls[i] + halls[i + 1]) / 2; k.block(STONE, f, u - 0.45, u + 0.45, FOOT + 0.3, TOP - 0.7, 0, 0.22); }
    bands(f, ...lo(0, end)); if (f.long > end + 0.5) { const [a, b] = lo(end, f.long); k.band(TRIM, f, a, b, TOP - 0.35, TOP, 0.5); k.band(TRIM, f, a, b, FOOT - 0.1, FOOT + 0.35, 0.2); }
    for (const v of bays) {
      const u = c(v), w = 3.3, out = 0.9, a = u - w, b = u + w;
      k.front(BASE, f, a, b, B, FOOT, out + 0.2, at([u], 1.7, 20.6, 23.8, { arch: true, deep: 0.5, fill: k.lights(1, 1, RED, "wood #7c3a36") }));
      k.front(STONE, f, a, b, FOOT, 37.6, out, [...at([u], 1.4, 25.2, 27.6, { fill: sash }), ...at([u], 1.4, 29, 31.8, { fill: sash }), ...at([u], 1.6, 33.1, 34.9, { arch: true, fill: k.lights(1, 0, RED) })]);
      for (const [q, r] of [[a, -1], [b, 1]]) { const p = (y, d) => f.at(q, y, d), z = (m, y0, y1, d) => (r > 0 ? s.quad(m, p(y0, d), p(y0, 0), p(y1, 0), p(y1, d)) : s.quad(m, p(y0, 0), p(y0, d), p(y1, d), p(y1, 0))); z(BASE, B, FOOT, out + 0.2); z(STONE, FOOT, 37.6, out); for (let y = FOOT + 0.6; y < 33.4; y += 0.9) k.block(TRIM, f, q - r * 0.8 - 0.4, q - r * 0.8 + 0.4, y, y + 0.7, out, out + 0.13); }
      k.block(TRIM, f, a - 0.1, b + 0.1, FOOT - 0.1, FOOT + 0.35, out, out + 0.35); frame(f, u, 25.2, 27.6, 1.4, true, out); frame(f, u, 29, 31.8, 1.4, false, out); k.block(TRIM, f, u - 1.3, u + 1.3, 28, 28.7, out, out + 0.8);
      for (const e of [-1, 1]) k.block(TRIM, f, u + e * 2.55 - 0.85, u + e * 2.55 + 0.85, TOP - 1.9, TOP - 1.3, out, out + 0.7);
      k.arch(TRIM, f, u, TOP - 1.4, 1.75, 0.6, 0.65, out, 16); k.solid(TRIM, f, a - 0.35, b + 0.35, 36.9, 37.4, 0, out + 0.6); k.solid(STONE, f, a + 0.9, b - 0.9, 37.4, 39.2, -0.5, out); k.solid(TRIM, f, a + 0.6, b - 0.6, 39.2, 39.6, -0.7, out + 0.3); k.solid(TRIM, f, u - 1.1, u + 1.1, 39.6, 40, -0.5, out);
      s.quad(STONE, f.at(b, 35, 0), f.at(a, 35, 0), f.at(a, 37.4, 0), f.at(b, 37.4, 0));
    }
  };
  // The two long sides, the back and the south-east corner.
  const W = -14.5, tip = [-3, 46.5], corner = [31, -23.1], west = line([W, 46.1], [W, -57]), east = line(corner, tip);
  long(west, (v) => v - west.long / 2, [9, 43.6], [...Array.from({ length: 2 }, (_, i) => 48.8 + i * 3.4), ...Array.from({ length: 9 }, (_, i) => 57.5 + i * 4.9)].map((v) => v - west.long / 2), 55);
  long(east, (v) => east.long / 2 - v, [6.5, 41], Array.from({ length: 7 }, (_, i) => east.long / 2 - 47.5 - i * 4.4), 77);
  const back = [[31, -23.1], [33.1, -27.4], [34.7, -31], [12.2, -41.8], [11.7, -47.1], [-14.5, -57]].reverse(), edge = back.slice(1).map((b, i) => line(back[i], b));
  edge.forEach((f) => { const h = f.long / 2; k.front(BASE, f, -h, h, B, FOOT, 0.2); k.front(STONE, f, -h, h, FOOT, TOP, 0, f.long > 20 ? spread(-h + 1, h - 1, near(f.long / 4.6), 1.2, 28.6, 31.4, { fill: sash }) : []); k.band(TRIM, f, -h, h, TOP - 0.35, TOP, 0.4); k.solid(STONE, f, -h, h, TOP, RAIL, -0.4, 0); });
  // The round tip: gray stone, round windows, columns with tall windows between them, and a railing on top.
  const C = [-8.6, 41.2], R = 7.6, a0 = 0.756, a1 = PI - 0.72, n = 16, arc = Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return i === 0 ? tip : i === n ? [W, 46.1] : [C[0] + R * cos(a), C[1] + R * sin(a)]; }), bend = arc.slice(1).map((b, i) => line(arc[i], b));
  bend.forEach((f, i) => {
    const h = f.long / 2 + 0.02; k.pane(BASE, f, -h - 0.02, h + 0.02, B, 22.4, 0.35); k.pane(STONE, f, -h, h, 22.4, TOP, 0); k.block(TRIM, f, -h - 0.02, h + 0.02, 22.3, 22.7, 0, 0.45); k.block(TRIM, f, -h, h, 25.6, 26, 0, 0.4); k.block(TRIM, f, -h, h, 33.2, 33.8, 0, 0.75); bands(f, -h - 0.05, h + 0.05);
    if (i % 3 === 2 && i < 15) { k.pane("glass #39434a", f, -0.42, 0.42, 27, 31.4, 0.05); for (const u of [-0.42, 0, 0.42]) k.block(TRIM, f, u - 0.05, u + 0.05, 27, 31.4, 0, 0.1); k.slab("glass #39434a", f, round(0.45, 14).map(([x, y]) => [x, 24.3 + y]), 0, 0.12); }
  });
  for (let i = 1; i < 16; i += 3) for (const j of i === 1 || i === 13 ? [i - 0.55, i + 0.45] : [i - 0.05]) { const a = a0 + ((a1 - a0) * j) / n, r = R + 0.42; k.column(TRIM, C[0] + r * cos(a), C[1] + r * sin(a), 26, 33.2, 0.4, 12); }
  // Roofs: flat ones behind the railing, the round one over the council room, and the two halls.
  const plan = [...arc.slice(0, -1), [W, 46.1], ...back]; k.lid(FLAT, plan, 35.4);
  k.mass(STONE, [[-14.3, 31.5], [4.2, 31.5], [-1.7, 43.6], [-14.3, 43.6]], 35.3, 38.4, FLAT); k.mass(STONE, [[W + 1, 4], [15.8, 4], [3.6, 29], [W + 1, 29]], 35.3, 36.9, FLAT);
  s.skin("metal #8f9a9b", [[9.6, 36.9], [9.6, 37.6], [0.5, 40.8], [0.4, 41.3], [0.1, 41.5]].map(([r, y]) => lift(round(r, 24).map(([x, q]) => [x - 0.8, q + 11.5]), y)));
  const pitched = (m, low, y0, high, y1) => { s.skin(m, [lift(low, y0), lift(high, y1)], { cap: false }); k.lid(m, high, y1); };
  pitched(ROOF, [[W + 0.4, -41.5], [8, -41.5], [8, -8.6], [W + 0.4, -8.6]], 35.4, [[-2.2, -41.4], [-1.8, -41.4], [-1.8, -11], [-2.2, -11]], 42.1); s.tri(ROOF, [W + 0.4, 35.4, 41.5], [8, 35.4, 41.5], [-2, 42.1, 41.4]);
  pitched(ROOF, [[-13, -56], [8, -48], [8, -41.4], [-13, -41.4]], 35.4, [[-2.2, -49], [-1.8, -49], [-1.8, -41.4], [-2.2, -41.4]], 39); pitched(ROOF, [[-11.5, -8.8], [7, -8.8], [4.5, 2], [-9, 2]], 35.4, [[-2.2, -8.8], [-1.8, -8.8], [-1.8, -3], [-2.2, -3]], 38.7);
  for (const q of [-13, -20, -29, -38]) { k.mass(TRIM, box(-2.8, -1.2, q - 0.8, q + 0.8), 41, 43.3); k.ledge(TRIM, box(-2.8, -1.2, q - 0.8, q + 0.8), [[0, 43], [0.25, 43.1], [0.25, 43.4], [-0.75, 43.9]]); }
  const d = [0.4385, -0.8987], o = [0.8987, 0.4385], P = (t, v) => [17.5 + d[0] * t + o[0] * v, -9 + d[1] * t + o[1] * v]; pitched(ROOF, [P(24, -7), P(24, 6), P(-6, 6), P(-6, -7)], 35.3, [P(18.6, -0.1), P(18.6, 0.1), P(0, 0.1), P(0, -0.1)], 38);
  // The tower.
  const T = [-8.7, 42.8], turn = (13 * PI) / 180, tower = (a) => turned(box(-a, a, -a, a), T, turn), eight = (a, c) => turned([[-a, -c], [-c, -a], [c, -a], [a, -c], [a, c], [c, a], [-c, a], [-a, c]], T, turn), ball = (x, q, y, r) => k.turned(TRIM, x, q, [[r * 0.4, y - r * 1.4], [r * 0.4, y - r * 0.8], [r, y], [r * 0.7, y + r * 0.7], [0, y + r]], 8);
  k.mass(STONE, tower(3), 35.3, 40, TRIM);
  for (const f of sides(tower(3))) {
    k.front(STONE, f, -3, 3, 40, 47.6, 0, [...at([0], 0.6, 41.4, 42.4), ...at([-1.35, 0, 1.35], 0.95, 44.7, 46.9, { fill: k.lights(1, 1), deep: 0.3 })]);
    for (let y = 36; y < 42.6; y += 0.6) k.band(TRIM, f, -3.06, 3.06, y, y + 0.48, 0.06); for (const u of [-2.75, 2.75]) for (let y = 44; y < 47; y += 0.6) k.block(TRIM, f, u - 0.3, u + 0.3, y, y + 0.46, 0, 0.1);
    k.block(TRIM, f, -1.9, 1.9, 43.2, 43.5, 0, 0.75); k.block(TRIM, f, -1.9, 1.9, 43.5, 44.5, 0.5, 0.75); k.row(TRIM, f, -3, 3, 1, 0.35, 42.7, 43.2, 0, 0.5); for (const u of [-1.95, -0.68, 0.68, 1.95]) k.block(TRIM, f, u - 0.14, u + 0.14, 44.6, 47, 0, 0.22);
  }
  k.ledge(TRIM, tower(3), [[0, 47], [0.3, 47.2], [0.3, 47.6], [0.8, 48], [0.8, 48.4], [0, 48.7]]); k.lid(TRIM, tower(3), 48.6); s.skin(STONE, [48.6, 53.4].map((y) => lift(tower(2.7), y)), { cap: false }); k.lid(TRIM, tower(2.7), 53.4);
  for (const f of sides(tower(2.7))) {
    k.picture(face, f, [0, 51], 0.16, round(1.5), [3, 3]); k.hoop(TRIM, f, [0, 51], [[1.85, 0], [1.85, 0.3], [1.5, 0.3], [1.5, 0.12]], 24);
    for (const u of [-2.3, 2.3]) k.block(TRIM, f, u - 0.32, u + 0.32, 48.7, 52.9, 0, 0.35); k.block(TRIM, f, -2.95, 2.95, 52.9, 53.3, 0, 0.5); k.slab(TRIM, f, [[-2.9, 53.3], [2.9, 53.3], [0, 54.6]], -0.5, 0.45);
  }
  for (const [x, q] of tower(3.1)) { ball(x, q, 49.6, 0.42); } for (const [x, q] of tower(2.6)) ball(x, q, 54.3, 0.36);
  s.skin(STONE, [53.3, 57.6].map((y) => lift(eight(2.3, 1.15), y)), { cap: false });
  for (const f of sides(eight(2.3, 1.15))) { k.pane("glass #2b3236", f, -0.42, 0.42, 54.6, 56.4, 0.03); k.slab("glass #2b3236", f, round(0.42, 12).map(([x, y]) => [x, 56.4 + y]), 0, 0.03); k.arch(TRIM, f, 0, 56.4, 0.42, 0.18, 0.14, 0, 8); }
  for (const [x, q] of eight(2.42, 1.2)) { k.column(TRIM, x, q, 54, 57.4, 0.26, 8); } for (const [x, q] of eight(2.6, 1.3)) ball(x, q, 58.7, 0.28);
  k.ledge(TRIM, eight(2.3, 1.15), [[0, 57.3], [0.35, 57.5], [0.35, 57.8], [0.65, 58], [0.65, 58.3], [-0.3, 58.5]]); k.lid(TRIM, eight(2.3, 1.15), 58.4);
  k.turned("copper #8fb5a6", ...T, [[2, 58.3], [1.95, 59.2], [1.6, 60.2], [1, 60.9], [0.45, 61.3], [0.4, 62], [0.6, 62.1], [0, 62.5]], 16); k.pole(...T, 62, 69.5);
  for (const [x, q] of [[-14.6, 41.4], [-0.9, 42.3], [-13.4, 2.4], [14.5, 9.2]]) k.pole(x, q, 38, 46);
  return { k, lower: 19.5 };
}

// ---------------------------------------------------------------- the War Memorial Museum
/** x runs east and n north, toward the harbor. The front is symmetric around x = 0. */
function museum() {
  const k = tools(), { s } = k, STONE = "stone #d3cab6", TRIM = "stone #ddd5c3", FLAT = "stone #b9b8b2", DOOR = "wood #8a5a2b", FRAME = "metal #4c6458", B = 75, G = 77.6, bronze = k.lights(1, 2, FRAME, GLASS, 0.14);
  /** Two floors of tall windows in bays, a carved band under the ledge, and a parapet. */
  const bays = (f, u0, u1, n, top, { y = G } = {}) => {
    const lows = spread(u0, u1, n, 1.7, y + 1.8, y + 5.2, { fill: bronze }), highs = spread(u0, u1, n, 1.7, y + 7.7, y + 11.2, { fill: bronze }), k1 = y + 11.8;
    k.front(STONE, f, u0, u1, B, top, 0, [...lows, ...highs]);
    k.band(TRIM, f, u0, u1, B, y + 1, 0.25);
    for (const h of [...lows, ...highs]) k.block(TRIM, f, h.u0 - 0.25, h.u1 + 0.25, h.y0 - 0.35, h.y0, 0, 0.22);
    for (const h of lows) k.block(TRIM, f, (h.u0 + h.u1) / 2 - 0.35, (h.u0 + h.u1) / 2 + 0.35, h.y1 + 0.7, h.y1 + 1.4, 0, 0.1);
    for (let i = 0; i <= n; i++) { const u = min(u1 - 0.55, max(u0 + 0.55, u0 + ((u1 - u0) * i) / n)); k.block(TRIM, f, u - 0.55, u + 0.55, y + 1, k1, 0, 0.16); }
    k.band(TRIM, f, u0, u1, k1, k1 + 0.8, 0.22); k.row(TRIM, f, u0, u1, 1.2, 0.55, k1 + 0.85, k1 + 1.75, 0, 0.14); k.band(TRIM, f, u0, u1, k1 + 1.8, k1 + 2.1, 0.45); k.band(TRIM, f, u0, u1, k1 + 2.1, k1 + 2.5, 0.8);
    k.band(TRIM, f, u0, u1, top - 0.35, top, 0.12);
  };
  // The front wings.
  for (const e of [-1, 1]) {
    const X = e > 0 ? [18.6, 43.4] : [-43.4, -18.6], plan = box(...X, 34.6, 52.5), r = sides(plan);
    bays(r[2], -12.4, 12.4, 5, 95.2); bays(r[e > 0 ? 1 : 3], -8.95, 8.95, 3, 95.2); k.pane(STONE, r[0], -12.4, 12.4, B, 95.2, 0); k.lid(FLAT, plan, 94.8);
    k.mass(STONE, box(...(e > 0 ? [18.6, 37] : [-37, -18.6]), 39.6, 47.2), 94.7, 97, FLAT);
    for (const f of [r[2], r[e > 0 ? 1 : 3]]) k.solid(TRIM, f, -f.long / 2, f.long / 2, 94.8, 95.2, -0.5, 0);
  }
  // The high blocks over the entrance, each with a crest of small upright tiles.
  const crest = (plan, y) => { for (const f of sides(plan)) { k.band(TRIM, f, -f.long / 2, f.long / 2, y - 0.5, y, 0.35); const n = near(f.long / 0.9); for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * f.long; k.solid(TRIM, f, u - 0.2, u + 0.2, y, y + 0.55, -0.1, 0.2); } } };
  k.mass(STONE, box(-19.2, 19.2, 35.4, 50.4), 90, 100.6, FLAT); crest(box(-19.2, 19.2, 35.4, 50.4), 100.6);
  k.mass(STONE, box(-11.2, 11.2, 33.6, 54.2), 90, 101.5, FLAT); crest(box(-11.2, 11.2, 33.6, 54.2), 101.5);
  s.skin("glass #7d8a8c", [lift(box(-6.8, 6.8, 40, 49), 101.4), lift(box(-6.2, 6.2, 43, 46), 102.6)]);
  // The porch: eight fluted columns, the carved band as plain blocks, and the wall with the inscription, which is left out.
  const wall = sides(box(-19, 19, 40, 52.9))[2]; k.front(STONE, wall, -19, 19, B, 95.4, 0, [...at([0], 3, 78.6, 84.6, { deep: 0.6, fill: k.lights(1, 3, DOOR, "wood #8a5a2b", 0.2) }), ...at([-4.2, 4.2], 1.4, 78.6, 81.6, { deep: 0.5, fill: k.lights(0, 1, DOOR, "wood #8a5a2b", 0.16) }), ...at([-8.4, -4.2, 0, 4.2, 8.4], 2.6, 86.6, 89.4, { deep: 0.5, fill: bronze }), ...at([-17.3, 17.3], 0.7, 84.6, 88.6, { deep: 0.4, fill: k.lights(0, 0) })]);
  for (const f of sides(box(-19, 19, 40, 52.9)).filter((_, i) => i !== 2 && i)) k.pane(STONE, f, -6.45, 6.45, B, 95.4, 0);
  k.band(TRIM, wall, -19, 19, 95, 95.45, 0.15); k.lid(FLAT, box(-19, 19, 40, 52.9), 95.3);
  for (let i = 0; i < 8; i++) k.column(TRIM, (i - 3.5) * 4, 56.7, 78.6, 90.4, 1, 20, false);
  const lintel = box(-15.4, 15.4, 52.9, 58.2), f = sides(lintel); k.lid(TRIM, lintel, 90.4, true); s.skin(TRIM, [90.4, 92.3].map((y) => lift(lintel, y)), { cap: false });
  for (const j of [1, 2, 3]) { const h = f[j].long / 2; k.pane(STONE, f[j], -h, h, 92.3, 95.4, 0); k.band(TRIM, f[j], -h, h, 91.7, 92, 0.12); k.row(TRIM, f[j], -h, h, 2, 0.7, 92.1, 93.1, 0, 0.12); k.band(TRIM, f[j], -h - 0.4, h + 0.4, 93.2, 93.6, 0.5); k.band(TRIM, f[j], -h - 0.8, h + 0.8, 93.6, 94.1, 0.9); }
  k.mass(STONE, box(-15, 15, 52.9, 57.8), 94, 97.1, FLAT); crest(box(-15, 15, 52.9, 57.8), 97.1); k.lid(TRIM, grow(lintel, 0.7), 94.1);
  // Steps up to the porch.
  k.mass("stone #a9a69d", box(-19, 19, 52.5, 58.6), B, 78.6); for (let i = 0; i < 5; i++) k.mass("stone #a9a69d", box(-15.4, 15.4, 58.6, 59 + i * 0.42), B, 78.3 - i * 0.28);
  for (const e of [-1, 1]) { k.mass(TRIM, box(e * 17.2 - 1.8, e * 17.2 + 1.8, 58.6, 61.2), B, 78.7); k.pole(e * 10, 53, 101.5, 109); }
  // The long sides of 1929, with nine bays, and behind them the rear of 1960, whose windows are plain.
  for (const e of [-1, 1]) {
    const outer = e > 0 ? [28, 38.6] : [-38.6, -28], r = sides(box(...outer, -7.2, 34.6)), g = r[e > 0 ? 1 : 3]; bays(g, -20.9, 20.9, 9, 92.8 + 0.5); k.lid(FLAT, box(...outer, -7.2, 34.6), 92.8); k.pane(STONE, r[0], -5.3, 5.3, B, 93.3, 0);
    k.mass(STONE, box(...(e > 0 ? [22, 34.4] : [-34.4, -22]), -7.2, 34.6), 88, 94.5, FLAT); k.mass(STONE, box(...(e > 0 ? [22, 37.4] : [-37.4, -22]), -12.4, -7.2), B, 94.5, FLAT);
    const back = e > 0 ? [28, 38.6] : [-38.6, -28], q = sides(box(...back, -36.4, -12.4)), p = q[e > 0 ? 1 : 3]; k.front(STONE, p, -12, 12, B, 93, 0, [...spread(-12, 12, 5, 1.7, G + 1.8, G + 5.2, { fill: bronze }), ...spread(-12, 12, 5, 1.7, G + 7.7, G + 11.2, { fill: bronze })]); k.band(TRIM, p, -12, 12, 91.4, 91.9, 0.5); k.lid(FLAT, box(...back, -36.4, -12.4), 92.8); k.pane(STONE, q[2], -5.3, 5.3, B, 93, 0); k.mass(STONE, box(...(e > 0 ? [20, 34.4] : [-34.4, -20]), -36.4, -12.4), 88, 94.5, FLAT);
    k.mass(STONE, box(...(e > 0 ? [26, 39.4] : [-39.4, -26]), -48.6, -36.4), B, 94.5, FLAT); k.ledge(TRIM, box(...(e > 0 ? [26, 39.4] : [-39.4, -26]), -48.6, -36.4), [[0, 91.3], [0.5, 91.6], [0.5, 92], [0, 92]]);
  }
  // The round end, and plain blocks in what was the courtyard.
  const bend = Array.from({ length: 25 }, (_, i) => { const a = PI + (i / 24) * PI; return [28.6 * cos(a), -42.6 + 28.2 * sin(a)]; }); k.mass(STONE, bend, B, 94.5, FLAT); k.ledge(TRIM, bend, [[0, 91.3], [0.5, 91.6], [0.5, 92], [0, 92]]);
  for (const g of sides(bend).slice(3, 21)) for (const y of [G + 1.8, G + 7.7]) { k.pane(GLASS, g, -0.85, 0.85, y, y + 3.4, 0.04); k.block(TRIM, g, -1.1, 1.1, y - 0.35, y, 0, 0.2); }
  k.mass(STONE, box(-22, 22, -16, -5.6), B, 96.4, FLAT); k.mass(STONE, box(-22, 22, -42.6, -16), B, 94.5, FLAT); k.mass(STONE, box(-22, 22, -5.6, 8), B, 93.4, FLAT); k.mass(STONE, box(-22, 22, 8, 23), B, 89.8, FLAT); k.mass(STONE, box(-28, 28, 23, 35.4), B, 96.6, FLAT);
  s.skin("copper #7fa091", [[8, 96.6], [7.4, 98.4], [5, 99.6], [0.2, 100.2]].map(([r, y]) => lift(round(r, 24).map(([x, n]) => [x, n + 29]), y))); 
  // The dome of 2006 over the rear, as a plain low curve.
  s.skin("copper #857468", [[23, 97.6], [21, 99.4], [17, 101.3], [11, 102.9], [5, 103.8], [0.2, 104]].map(([r, y]) => lift(round(r, 36).map(([x, n]) => [x, n - 38.4]), y))); s.skin("glass #6f8a90", [94.4, 97.6].map((y) => lift(round(23, 36).map(([x, n]) => [x, n - 38.4]), y)), { cap: false }); k.mass("glass #6f8a90", box(-4.4, 4.4, -18, -5.6), 94.4, 99.8, FLAT);
  return { k, lower: 77.4 };
}

// ---------------------------------------------------------------- the Harbour Bridge
/** Steps between known spots. */
const step = (list, x) => { let i = 0; while (i < list.length - 2 && x > list[i + 1][0]) i++; const [[a, p], [b, q]] = [list[i], list[i + 1]], t = max(0, min(1, (x - a) / (b - a))); return p + (q - p) * t; };
/** The road's middle line: meters along the bridge from the middle of its main span toward Northcote, meters to the left of that, and height above the sea. All are measured in the scan. */
const ROAD = [[-820, 0, 8.4], [-775, 0, 10.7], [-700, 0, 14.5], [-604, 0, 19.3], [-508, 0, 24.1], [-412, 0, 28.9], [-316, 0, 33.7], [-220, 0, 38.5], [-160, 0, 41.5], [-124, 0, 43.2], [-94, 0, 44.4], [-64, 0, 45.2], [-34, 0, 45.7], [-4, 0, 45.9], [32, 0, 45.8], [56, 0, 45.6], [80, 0, 45], [104, 0, 44.2], [128, 0, 43.1], [152, 0, 42.1], [176, 0, 40.9], [224, 0, 38.4], [272, 0, 35.9], [320, 0, 33.5], [380, 0, 30.5], [440, 0, 27.5], [500, 0, 24.6], [560, 0, 21.6], [608, 0, 19.3], [636, 0, 17.9], [664, 2, 16.6], [690, 4, 15.6], [718, 9, 14.2], [746, 16, 12.6], [767, 23, 11.7], [785, 31, 11.1], [803, 39, 10.7]];
/** A plain steel truss with one roadway inside it and a plain beam along each side for the others. The designers are protected still, so its cross-bracing, the shape of its girders and its real piers are left out on purpose. x runs from the city toward Northcote. */
function harbour() {
  const k = tools(), { s } = k, STEEL = "metal #8e938f", BOX = "paint #adafa8", STONE = "concrete #a59c88", P = 7.35, DECK = 46, deck = (x) => step(ROAD.map(([a, , y]) => [a, y]), x);
  const top = [[0, 64.2], [24.4, 64], [48.8, 63.2], [61, 62.4], [73.2, 61.2], [85.4, 59.7], [97.6, 57.6], [109.8, 55.3], [122, 52.4], [134.2, 49.5], [146.4, 46.9], [158.6, 44.4], [170.8, 41.2]], foot = [[-700, 5.4], [-616, 7], [-510, 9], [-405, 11.5], [-299, 14.5], [-122, 22], [-110, 29], [-98, 34], [-86, 37.2], [-73, 39.5], [-61, 41], [-37, 42.3], [37, 42.3], [61, 41], [73, 39.5], [86, 37.2], [98, 34], [110, 29], [122, 22], [292, 17.6]];
  const low = (x) => step(foot, x), road = (x) => deck(x) - 1.3, ends = [-700, -616, -510, -405, -299, -122, 122, 292], nodes = ends.slice(1).flatMap((b, i) => { const a = ends[i], n = 2 * near((b - a) / 25); return Array.from({ length: n }, (_, j) => a + ((b - a) * j) / n); }).concat(292);
  const plan = (a, b, c, d) => box(a, b, c, d), bar = (x0, y0, x1, y1, w, h) => { for (const n of [-P, P]) s.bar(STEEL, [x0, y0, n], [x1, y1, n], w, h); };
  // Under the road: chords, posts and slanted bars, and bars between the two sides.
  nodes.forEach((x, i) => {
    const y = low(x), r = road(x); if (r - y > 2.2) { bar(x, y, x, r, 0.45); for (const z of [y, r]) s.bar(STEEL, [x, z, -P], [x, z, P], 0.4); }
    if (!i) return; const w = nodes[i - 1], v = low(w), q = road(w); bar(w, v, x, y, 0.9, 1.1); bar(w, q, x, r, 0.7, 0.9); if (max(r - y, q - v) > 2.2) { if (i % 2) bar(w, v, x, r, 0.6); else bar(w, q, x, y, 0.6); }
  });
  // Over the road, in the middle.
  for (let i = -14; i <= 14; i++) {
    const x = i * 12.2, y = step(top, abs(x)), r = road(x), w = x - 12.2, v = step(top, abs(w)); if (i > -14 && i < 14) bar(x, r, x, y, 0.5); if (y - r > 7) s.bar(STEEL, [x, y, -P], [x, y, P], 0.45);
    if (i === -14) continue; bar(w, v, x, y, 0.9, 1); if (min(y - r, v - road(w)) > 0.9) { if (i % 2 === 0) bar(w, v, x, r, 0.6); else bar(w, road(w), x, y, 0.6); }
  }
  // The beams along both sides.
  const cuts = nodes, DEEP = 4;
  cuts.slice(1).forEach((x, i) => {
    const w = cuts[i], at = (q, n, down) => [q, deck(q) - down, -n];
    for (const e of [-1, 1]) {
      const face = (m, a, b) => { const [p, q, r, t] = [at(w, e * a[0], a[1](w)), at(x, e * a[0], a[1](x)), at(x, e * b[0], b[1](x)), at(w, e * b[0], b[1](w))]; if (e < 0) s.quad(m, p, q, r, t); else s.quad(m, q, p, t, r); }, up = () => 0.45, down = () => DEEP;
      face(BOX, [18.3, down], [18.3, up]); face(BOX, [8.4, down], [18.3, down]); face(BOX, [8.4, up], [8.4, down]); face("concrete #6f716f", [18.3, up], [8.4, up]);
    }
    s.quad("concrete #6f716f", at(w, -8.4, 0.45), at(x, -8.4, 0.45), at(x, 8.4, 0.45), at(w, 8.4, 0.45)); s.quad(STEEL, at(w, 8.4, 1), at(x, 8.4, 1), at(x, -8.4, 1), at(w, -8.4, 1));
  });
  // The piers: a wall with a wider beam on it, and posts under the side beams.
  for (const x of ends) {
    const y = low(x) - 0.6, main = abs(x) === 122, h = main ? 6.5 : 2.8, t = main ? 3.2 : 2.3, base = x > 200 ? 8 : -3; k.mass(STONE, plan(x - t, x + t, -9.5, 9.5), base, y - h);
    k.mass(STONE, plan(x - t, x + t, -17.6, 17.6), y - h, y);
    for (const e of [-1, 1]) for (const n of [10.2, 15.8]) k.mass(BOX, plan(x - 0.6, x + 0.6, min(e * (n - 0.5), e * (n + 0.5)), max(e * (n - 0.5), e * (n + 0.5))), y, deck(x) - DEEP + 0.1);
  }
  // A model can reach 500 m from its own spot, so that spot is halfway between the two ends.
  k.move(204, 0, 0);
  return { k, lower: DECK };
}

const PLACE = new URL("../../../places/nz/auckland", import.meta.url).pathname, SOURCE = "https://github.com/linz/elevation";
/** A spot in a building's own axes, `turn` degrees counterclockwise from east, as latitude and longitude. */
const spot = ([lat, lon], turn, [x, n]) => { const a = (turn * PI) / 180; return [lat + (x * sin(a) + n * cos(a)) / 111320, lon + (x * cos(a) - n * sin(a)) / (111320 * cos((lat * PI) / 180))]; };
export const MODELS = {
  "auckland-war-memorial-museum": { name: "Auckland War Memorial Museum", building: "w23906678", at: spot([-36.86068, 174.77782], -0.5, [-0.9, 0]), turn: -0.5, zero: [0, 0], draw: museum, notes: "Drawn in code by site/scripts/art/auckland.mjs. Its plan and heights are measured in the laser scan of 2024 from Toitū Te Whenua LINZ, which has a height every meter. Windows, columns, ornaments, colors and flagpoles are estimated from openly licensed photos. The rear of 1960 and the dome of 2006 are recent, so they are plain shapes, and the carved scenes and inscriptions are left out." },
  "ferry-building": { name: "Ferry Building", building: "w23904427", at: [-36.84302, 174.76692], turn: -18, zero: [0, 0], draw: ferry },
  "auckland-town-hall": { name: "Auckland Town Hall", building: "w23904006", at: [-36.85288, 174.76327], turn: -45.5, zero: [0, 0], draw: hall },
  "auckland-harbour-bridge": { name: "Auckland Harbour Bridge", building: "w302049182", at: [-36.82931328, 174.74652578], turn: 62.16, zero: [-204, 0], draw: harbour, road: { height: 46, width: 36, ends: [[-702, 0], [294, 0]], along: ROAD }, notes: "A plain truss drawn in code by site/scripts/art/auckland.mjs. The road, the top of the truss and the width are measured in the laser scan of 2024 from Toitū Te Whenua LINZ. The lengths of the main span (243.8 m) and of the bridge's two parts are from Engineering New Zealand's page, read on 30 December 2026. The other piers and the colors are estimated. The design, by Gilbert Roberts (died 1978) and William Brown (died 2005) of Freeman Fox and Partners, is still protected, so the cross-bracing, the shape of the girders and the real piers are left out." },
};

/** The volcanoes and other hills on this map, with their names as OpenStreetMap writes them, Māori first. "npm run new" takes only a part of them, by their English names. [name, latitude, longitude, height in meters above the sea on the map, how many Wikipedias have a page about it on Wikidata's list] The last number says from how far away its name shows, and a hill with 0 has no label. */
export const HILLS = [["Maungawhau / Mount Eden", -36.8780727, 174.7644566, 196, 6], ["Ōhinerau / Mount Hobson", -36.8782873, 174.7874497, 143, 3], ["Te Kōpuke / Tītīkōpuke / Mount Saint John", -36.8837561, 174.7805691, 126, 5], ["Takarunga / Mount Victoria", -36.8264673, 174.7989258, 81, 5], ["Maungarahiri / Little Rangitoto", -36.8754511, 174.8096764, 75, 1], ["Maungaūika / North Head", -36.8277095, 174.8123571, 65, 3], ["Takaroro / Mount Cambria", -36.824611, 174.8019581, 30, 2], ["Pukekawa", -36.8580745, 174.7756602, 0, 1], ["Constitution Hill", -36.8503513, 174.7731629, 0, 0]];
/** Writes those names on the map. */
export function nameHills(file) {
  const scene = JSON.parse(fs.readFileSync(file, "utf8")), { center } = JSON.parse(fs.readFileSync(file.replace(/scene\.json$/, "place.json"), "utf8")), kx = 111320 * cos((center[0] * PI) / 180);
  scene.peaks = HILLS.map(([name, lat, lon, up, fame]) => [name, near((lon - center[1]) * kx * 2), near((lat - center[0]) * 111320 * 2), up, fame]); fs.writeFileSync(file, JSON.stringify(scene));
  return scene.peaks.length;
}

if (process.argv[1]?.endsWith("auckland.mjs")) {
  const [folder, only] = process.argv.slice(2);
  if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
  const { default: sharp } = await import("sharp");
  if (!process.env.DRAW_ONLY) console.log(`${nameHills(`${PLACE}/scene.json`)} hills have their names.`);
  for (const [id, o] of Object.entries(MODELS)) {
    if (only && only !== id) continue;
    const { k, lower } = o.draw(await sharp(clock()).png().toBuffer()); k.lower(lower); k.turn(o.turn);
    const file = `${folder}/${id}.glb`; fs.writeFileSync(file, k.save());
    let n = 0, high = 0; for (const p of k.s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
    console.log(`${id}: ${near(n)} triangles, ${k.s.sets.size} colors, ${high.toFixed(1)} m tall`);
    const notes = o.notes ?? "Drawn in code by site/scripts/art/auckland.mjs. Its plan and heights are measured in the laser scan of 2024 from Toitū Te Whenua LINZ, which has a height every meter. Windows, ornaments, colors and the flagpole are estimated from openly licensed photos.";
    // Heights of a road count from the map's zero, half a meter below the sea.
    const fine = (q) => q.map((v) => near(v * 1e6) / 1e6), road = o.road && { ...o.road, height: o.road.height + 0.5, ends: o.road.ends.map((q) => fine(spot(o.at, o.turn, q))), along: o.road.along.map(([x, n, y]) => [...fine(spot(o.at, o.turn, [x, n])), near((y + 0.5) * 100) / 100]) };
    if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, ...(road && { road }), name: o.name, building: o.building, replaces: o.replaces, at: spot(o.at, o.turn, o.zero), by: "trxphxle", credit: "Toitū Te Whenua LINZ, Auckland Part 1 LiDAR 1 m (2024)", source: SOURCE, license: "CC-BY-4.0", notes }, console.log);
  }
}
