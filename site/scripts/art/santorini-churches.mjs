// Santorini's whitewashed churches and Oia's windmills, drawn from written descriptions. LESSONS.md in the place's folder lists the pages.
// node site/scripts/art/santorini-churches.mjs FOLDER writes one .glb for each, and puts them all on the map.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, masonry, sides } from "./masonry.mjs";

const { PI, cos, sin } = Math, WHITE = "paint #f3f1ea", BLUE = "paint #2456bd", PINK = "paint #dfb09a", BRONZE = "metal #6d5a36", GLASS = "glass #39495a", WOOD = "paint #2f5f93", THATCH = "paint #8d7a5b", SHADE = "paint #b9bcc2", STONE = "stone #cfc6b6", POLE = "paint #6b5743", CLOTH = "paint #ece6d6";
/** How far a wall goes down below the ground, so that nothing floats where the cliff falls away. */
const DEEP = -9;

/** What these churches share. Heights are above the ground at the model's spot. */
function island() {
  const k = masonry(), { s } = k, d = { k, s };
  /** Round-headed openings side by side, each `w` wide around its middle. */
  d.arch = (c, w, y0, y1, o = {}) => ({ u0: c - w / 2, u1: c + w / 2, y0, y1, arch: true, deep: 0.35, ...o });
  d.glazed = (f, m = GLASS) => (h, e) => k.pane(m, f, h.u0, h.u1, h.y0, h.y1, e);
  /** A box of whitewashed walls. `holes` lists the openings of each side: south, east, north and west. */
  d.block = (plan, y0, y1, holes = [], m = WHITE) => { const all = sides(plan); all.forEach((f, i) => k.wall(m, f, -f.long / 2, f.long / 2, y0, y1, 0, holes[i]?.(f) ?? [])); k.lid(m, plan, y1); return all; };
  /** A low rounded wall around a roof or terrace. */
  d.edge = (plan, y, h = 0.7, sidesOf = [0, 1, 2, 3], m = WHITE) => sides(plan).forEach((f, i) => sidesOf.includes(i) && k.block(m, f, -f.long / 2, f.long / 2, y, y + h, -0.3, 0));
  d.cross = (x, n, y, h = 1.3) => { s.bar(WHITE, [x, y, -n], [x, y + h, -n], 0.1); s.bar(WHITE, [x - h * 0.27, y + h * 0.68, -n], [x + h * 0.27, y + h * 0.68, -n], 0.1); };
  /** A dome on a round wall with small windows, and a cross on top. */
  d.dome = (x, n, r, y, wall, { m = BLUE, windows = 8, lantern = true } = {}) => {
    k.turned(WHITE, x, n, [[r + 0.02, y], [r + 0.02, y + wall - 0.25], [r + 0.22, y + wall - 0.2], [r + 0.22, y + wall]], 40);
    for (let i = 0; i < windows; i++) { const a = ((i + 0.5) / windows) * 2 * PI, t = [-sin(a), cos(a)], o = [cos(a), sin(a)], f = { at: (u, h, out) => [x + o[0] * (r + out) + t[0] * u, h, -(n + o[1] * (r + out) + t[1] * u)] }; k.pane(GLASS, f, -0.24, 0.24, y + wall * 0.25, y + wall * 0.7, 0.05); }
    k.turned(m, x, n, Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * (PI / 2); return [r * 1.03 * cos(a), y + wall + r * 1.02 * sin(a)]; }), 40);
    const top = y + wall + r * 1.02;
    if (lantern) k.turned(WHITE, x, n, [[0.3, top - 0.12], [0.3, top + 0.35], [0.16, top + 0.5]], 12);
    d.cross(x, n, top + (lantern ? 0.45 : -0.05));
  };
  /** A dome with short pegs on a tall eight-sided drum, which has a round-headed window on each side. */
  d.drum = (x, n, r, y, wall) => {
    const plan = Array.from({ length: 8 }, (_, i) => { const a = -PI / 2 - PI / 8 + (i * PI) / 4; return [x + r * cos(a), n + r * sin(a)]; }), top = y + wall, high = r * 0.82;
    d.block(plan, y, top, Array(8).fill((f) => [d.arch(0, r * 0.24, y + wall * 0.3, y + wall * 0.82, { deep: 0.25, fill: d.glazed(f, WOOD) })]));
    k.turned(BLUE, x, n, [[r * 0.95, top], ...Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * (PI / 2); return [r * 0.94 * cos(a), top + 0.12 + high * sin(a)]; })], 48);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, o = r * 0.94 * 0.8; s.box(BLUE, x + o * cos(a), -(n + o * sin(a)), 0.2, 0.2, top + high * 0.62, top + high * 0.74); }
    k.turned(WHITE, x, n, [[0.24, top + high], [0.24, top + high + 0.3], [0.1, top + high + 0.45]], 12);
    d.cross(x, n, top + high + 0.35, 1);
  };
  d.bell = (x, y, n, r = 0.32) => { k.turned(BRONZE, x, n, [[r, y - r * 1.7], [r * 0.75, y - r], [r * 0.6, y - r * 0.3], [r * 0.2, y]], 12); s.bar(BRONZE, [x, y, -n], [x, y + 0.3, -n], 0.07); };
  /** A square tower open on all four sides, with a bell inside. */
  d.belfry = (x, n, w, y0, y1, { m = WHITE, bell = 0.3 } = {}) => {
    const plan = box(x - w / 2, x + w / 2, n - w / 2, n + w / 2), h = y1 - y0;
    d.block(plan, y0, y1, Array(4).fill(() => [d.arch(0, w * 0.5, y0 + h * 0.18, y0 + h * 0.85, { deep: w * 0.16 })]), m);
    s.box(m, x, -n, w * 0.6, w * 0.6, y0, y0 + h * 0.18);
    k.ledge(m, plan, [[0, y1 - 0.2], [0.14, y1 - 0.12], [0.14, y1], [0, y1 + 0.02]]);
    d.bell(x, y0 + h * 0.74, n, bell);
  };
  /** A half-round roof running from one side of a plan to the other, east to west. */
  d.vault = (x0, x1, n, r, y, rise, m = WHITE) => {
    const at = (x, i) => { const a = (i / 16) * PI; return [x, y + rise * sin(a), -(n - r * cos(a))]; };
    for (let i = 0; i < 16; i++) { s.quad(m, at(x0, i), at(x1, i), at(x1, i + 1), at(x0, i + 1)); s.tri(m, [x1, y, -n], at(x1, i + 1), at(x1, i)); s.tri(m, [x0, y, -n], at(x0, i), at(x0, i + 1)); }
  };
  return d;
}

/** Agios Spyridon and the Anastasi in Oia: two square churches under blue domes, side by side on one terrace over the caldera. */
function blueDomes() {
  const d = island(), { k } = d, door = (c) => (f) => [{ u0: c - 0.55, u1: c + 0.55, y0: 0.02, y1: 2.2, arch: true, deep: 0.3, fill: d.glazed(f, WOOD) }], windows = (...at) => (f) => at.map((c) => d.arch(c, 0.6, 2.2, 3.5, { fill: d.glazed(f) }));
  const low = (f) => [d.arch(0, 0.6, 1.4, 2.35, { fill: d.glazed(f, WOOD) })];
  // The terrace, with its wall down the cliff.
  const terrace = box(-11.6, 11.2, -6.4, 5.6);
  d.block(terrace, DEEP, 0); d.edge(terrace, 0, 0.75, [0, 1, 3]);
  // Agios Spyridon, on the east side: a low vaulted body, a tall drum, and an open bell tower on four round columns in the southeast.
  d.block(box(0.6, 8.8, -2.6, 2.6), 0, 2.5, [door(-3.5), low, () => [], door(0)]);
  d.vault(0.6, 8.8, 0, 2.6, 2.5, 1.7);
  d.block(box(1.7, 7.7, -3, 3), 0, 3.5, [(f) => [d.arch(0, 0.7, 1.4, 2.7, { fill: d.glazed(f, WOOD) })]]);
  d.drum(4.7, 0, 3, 3.5, 2.7);
  for (const [x, n] of [[-0.75, -0.75], [0.75, -0.75], [0.75, 0.75], [-0.75, 0.75]]) k.turned(WHITE, 9.5 + x, -4.3 + n, [[0.3, 0], [0.26, 2.1], [0.36, 2.16], [0.36, 2.3]], 16);
  d.belfry(9.5, -4.3, 2, 2.3, 4, { bell: 0.34 });
  { const plan = Array.from({ length: 8 }, (_, i) => { const a = -PI / 2 - PI / 8 + (i * PI) / 4; return [9.5 + 0.98 * cos(a), -4.3 + 0.98 * sin(a)]; });
    d.block(plan, 4, 5.7, Array(8).fill(() => [d.arch(0, 0.42, 4.35, 5.4, { deep: 0.2 })]));
    k.turned(BLUE, 9.5, -4.3, Array.from({ length: 11 }, (_, i) => [1.06 * cos((i / 10) * PI / 2), 5.7 + 1.25 * sin((i / 10) * PI / 2)]), 8);
    d.cross(9.5, -4.3, 6.9, 0.9); }
  // The Anastasi, with its pink bell tower.
  d.block(box(-9.8, -2.2, -2, 2.8), 0, 2.6, [door(-3.1), low, () => [], door(0)]);
  d.vault(-9.8, -2.2, 0.4, 2.4, 2.6, 1.6);
  d.block(box(-8.6, -3.2, -2.3, 3.1), 0, 3.8, [(f) => [d.arch(0, 0.7, 1.4, 2.8, { fill: d.glazed(f, WOOD) })]]);
  d.drum(-5.9, 0.4, 2.65, 3.8, 2.4);
  d.block(box(-3.5, -1.7, -5, -3.2), 0, 4.2, [], PINK);
  d.belfry(-2.6, -4.1, 1.8, 4.2, 6.6, { m: PINK });
  d.belfry(-2.6, -4.1, 1.2, 6.6, 8.2, { m: PINK, bell: 0.2 });
  k.turned(PINK, -2.6, -4.1, Array.from({ length: 7 }, (_, i) => [0.56 * cos((i / 6) * PI / 2), 8.2 + 0.6 * sin((i / 6) * PI / 2)]), 20);
  d.cross(-2.6, -4.1, 8.75, 0.8);
  return k;
}

/** The church above Firostefani with three bells in a stepped wall, and a blue dome. */
function threeBells() {
  const d = island(), { k } = d, wall = (f, w, d0, d1, y0, steps) => steps.forEach(([half, y1], i) => k.block(WHITE, f, -half, half, i ? steps[i - 1][1] : y0, y1, d0, d1));
  const plan = box(-6.6, 7, -5.2, 5.2), windows = (...at) => (f) => at.map((c) => d.arch(c, 0.8, 2.6, 4.4, { fill: d.glazed(f) }));
  d.block(box(-8.8, 8.8, -9, 9), DEEP, 0); d.edge(box(-8.8, 8.8, -9, 9), 0, 0.8, [0, 2, 3]);
  d.block(plan, 0, 5.8, [windows(-4, 0, 4), windows(0), windows(-4, 0, 4), (f) => [d.arch(0, 1.5, 0.02, 3, { fill: d.glazed(f, WOOD) })]]);
  d.vault(-6.6, 7, 0, 4.2, 5.8, 1.7); d.edge(plan, 5.8, 0.4);
  d.dome(1.4, 0, 3.5, 6.6, 2);
  // The bells hang in an open wall over the front, two below and one above.
  const f = sides(box(-7.4, -6.6, -3.2, 3.2))[3], back = sides(box(-7.4, -6.6, -3.2, 3.2))[1];
  wall(f, 0, -0.8, 0, 0, [[3.2, 6]]);
  for (const g of [f, back]) {
    k.wall(WHITE, g, -3.2, 3.2, 6, 9, 0, [-1.5, 1.5].map((c) => d.arch(c, 1.6, 6.5, 8.6, { deep: 0.4 })));
    k.wall(WHITE, g, -1.6, 1.6, 9, 11.6, 0, [d.arch(0, 1.5, 9.3, 11.2, { deep: 0.4 })]);
  }
  for (const [half, y0, y1] of [[3.2, 6, 9], [1.6, 9, 11.6]]) for (const u of [-half, half]) k.s.quad(WHITE, ...(u < 0 ? [f.at(u, y0, -0.8), f.at(u, y0, 0), f.at(u, y1, 0), f.at(u, y1, -0.8)] : [f.at(u, y0, 0), f.at(u, y0, -0.8), f.at(u, y1, -0.8), f.at(u, y1, 0)]));
  k.block(WHITE, f, -3.35, 3.35, 9, 9.18, -0.95, 0.15); k.block(WHITE, f, -1.75, 1.75, 11.6, 11.78, -0.95, 0.15);
  d.bell(-7, 8.1, -1.5, 0.45); d.bell(-7, 8.1, 1.5, 0.45); d.bell(-7, 10.8, 0, 0.42);
  d.cross(-7, 0, 11.7, 1.2);
  return k;
}

/** The Orthodox cathedral in Fira, built again after the earthquake of 1956: a large white church with a dome, an arcade in front and a square bell tower. */
function cathedral() {
  const d = island(), { k } = d, tall = (...at) => (f) => at.map((c) => d.arch(c, 1.3, 3.6, 7.6, { fill: d.glazed(f) })), body = box(-8.6, 8.6, -9.6, 9.6);
  d.block(body, 0, 9.6, [tall(-4, 0, 4), tall(-6, 6), tall(-4, 0, 4), tall(-6, 0, 6)]);
  k.ledge(WHITE, body, [[0, 9.1], [0.25, 9.3], [0.25, 9.6], [0, 9.62]]); d.edge(body, 9.6, 0.6);
  // Round apse toward the east.
  k.turned(WHITE, 8.2, 0, [[2.8, 0], [2.8, 7], [2.95, 7.1], [2.95, 7.3], [2.2, 8.3], [0.9, 8.9], [0.01, 9]], 32);
  k.turned(WHITE, 0, 0, [[5.9, 9.6], [5.9, 10.2]], 8);
  d.dome(0, 0, 4.9, 10.2, 2.6, { m: WHITE, windows: 12 });
  for (const [x, n] of [[-6.4, -7.2], [-6.4, 7.2], [6.4, -7.2], [6.4, 7.2]]) d.dome(x, n, 1.35, 9.6, 0.9, { m: WHITE, windows: 6, lantern: false });
  // The bell tower, on the northwest corner.
  const [x, n] = [-11.4, 7.4];
  d.block(box(x - 1.9, x + 1.9, n - 1.9, n + 1.9), 4.6, 11);
  k.ledge(WHITE, box(x - 1.9, x + 1.9, n - 1.9, n + 1.9), [[0, 10.7], [0.2, 10.85], [0.2, 11], [0, 11.02]]);
  d.belfry(x, n, 3.6, 11, 15.4, { bell: 0.6 }); d.belfry(x, n, 2.8, 15.4, 19, { bell: 0.45 });
  k.turned(WHITE, x, n, Array.from({ length: 9 }, (_, i) => [1.35 * cos((i / 8) * PI / 2), 19 + 1.5 * sin((i / 8) * PI / 2)]), 24);
  d.cross(x, n, 20.4, 1.4);
  k.turn(5.6);
  // The arcades around it and around the courtyard on its south side, where OpenStreetMap has them.
  const outer = [[-17, 13], [-15.6, -1.7], [-12.3, -37.8], [17, -35.1], [12.5, 15.2]], court = [[-8.8, -14.7], [10.3, -13.2], [12.1, -30.6], [-7.3, -32.3]], high = 4.6;
  const arcade = (f, y0) => { const n = Math.round(f.long / 3.6); return k.wall(WHITE, f, -f.long / 2, f.long / 2, y0, high, 0, Array.from({ length: n }, (_, i) => d.arch((i - (n - 1) / 2) * (f.long / n), 2.3, 0.05, 3.7, { deep: 0.9, fill: (h, e) => k.pane(SHADE, f, h.u0, h.u1, h.y0, h.y1, e) }))); };
  for (const [ring, y0] of [[outer, DEEP / 3], [court, 0]]) { sides(ring).forEach((f) => { arcade(f, y0); k.block(WHITE, f, -f.long / 2, f.long / 2, high, high + 0.7, -0.3, 0); }); }
  k.lid(WHITE, [...outer, outer[0], ...court, court[0]], high);
  k.lid(STONE, [...court].reverse(), 0.06);
  return k;
}

/** One of Oia's old windmills: a round white tower, a cone of thatch, and twelve spars joined by a rope with small sails. */
function windmill(facing) {
  const d = island(), { k, s } = d;
  k.turned(WHITE, 0, 0, [[2.75, DEEP / 2], [2.75, 0], [2.45, 5.6], [2.6, 5.7], [2.6, 5.9]], 32);
  k.turned(THATCH, 0, 0, [[2.75, 5.8], [2.6, 6.2], [0.15, 8.5]], 32);
  const a = (facing * PI) / 180, o = [sin(a), cos(a)], t = [cos(a), -sin(a)], hub = 6.7, at = (r, q, out) => [o[0] * out + t[0] * r * cos(q), hub + r * sin(q), -(o[1] * out + t[1] * r * cos(q))];
  s.bar(POLE, at(0, 0, 1), at(0, 0, 4.6), 0.28);
  for (let i = 0; i < 12; i++) {
    const q = (i / 12) * 2 * PI, next = ((i + 1) / 12) * 2 * PI;
    s.bar(POLE, at(0, 0, 3.5), at(4.3, q, 3.5), 0.11); s.bar(POLE, at(4.2, q, 3.5), at(4.2, next, 3.5), 0.04); s.bar(POLE, at(4.2, q, 3.5), at(0, 0, 4.6), 0.03);
    const [p0, p1, p2] = [at(1.6, q, 3.52), at(4.15, q, 3.52), at(3.4, q + 0.28, 3.6)]; s.tri(CLOTH, p0, p1, p2); s.tri(CLOTH, p0, p2, p1);
  }
  const door = { at: (u, y, out) => [o[1] * u - o[0] * (2.72 + out), y, -(-o[0] * u - o[1] * (2.72 + out))] };
  k.block(WOOD, door, -0.5, 0.5, 0, 1.9, -0.4, 0.05);
  return k;
}

const out = process.argv[2]; if (!out) throw new Error("Say which folder to write to.");
const source = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/santorini-churches.mjs", ours = { by: "andyszy", credit: "OpenCities contributors", license: "MIT", source };
const LIST = [
  ["blue-domes", blueDomes(), { building: "n1429157867", name: "Blue Domes of Oia", at: [36.46119, 25.37569], notes: "Two churches side by side: Agios Spyridon from 1867, with a second blue dome on its bell tower in the southeast, and the Anastasi from 1865, with a pink bell tower. Written descriptions give the domes, colors and towers. Sizes, windows and the terrace are estimated, and so is which side the Anastasi stands on." }],
  ["three-bells", threeBells(), { building: "w427340520", at: [36.423257, 25.428344], name: "Three Bells of Fira", notes: "Written descriptions give the white walls, the blue dome and the open wall with three bells. Heights, windows and which way it faces are estimated." }],
  ["cathedral", cathedral(), { building: "w627035634", at: [36.416944, 25.431853], name: "Orthodox Cathedral of Fira", replaces: ["r8728508"], notes: "OpenStreetMap gives the plan with its courtyard, and written descriptions the white walls, the arches, the dome and the square bell tower. Heights, the color of the dome, the smaller domes and the corner where the tower stands are estimated." }],
  ["windmill", windmill(215), { building: "w343142292", at: [36.461642, 25.372294], name: "Windmill of Oia", notes: "The spot is mapped. The shape follows the usual Cycladic windmill, and its height and the way its sails face are estimated." }],
  ["windmill-2", windmill(230), { building: "w1445218338", at: [36.461498, 25.372333], id: "windmill-of-oia-2", name: "Windmill of Oia", notes: "The spot is mapped. The shape follows the usual Cycladic windmill, and its height and the way its sails face are estimated." }],
];
for (const [name, k, o] of LIST) { const file = join(out, `${name}.glb`); writeFileSync(file, k.save()); await addLandmark("places/gr/santorini", file, { ...ours, ...o }, console.log); }
