// Calpe's station on line 9 of the TRAM: the old white and ochre building, the small one north of it, the shelter on the platform, and the colors of its trains.
// Run with: node site/scripts/art/calpe-station.mjs places/es/calpe GITHUB_USERNAME. Run it again after a rebuild of the place or `npm run trains`, because it stands on the platform that the command lays, and repaints the trains.
// The outline of the building and the platforms are from OpenStreetMap. Colors, doors and windows follow photos, and all heights, the small building's size and the shelter are estimated from them.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { shape } from "./tools.mjs";
import { house, put, town } from "./calpe-kit.mjs";

const { atan2, hypot, PI, sin } = Math, [folder, by] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the place's folder and your GitHub username.");
const { read, ground, flat, spot } = town(folder);
const WHITE = "paint #f1efe9", OCHRE = "paint #dcae72", STONE = "ashlar #c99f62", BLUE = "paint #1f50b5", DEEP = "paint #173c8c", GLASS = "glass #41556a", TILE = "tile #cf8448", DARK = "tile #b0652f", STEEL = "metal #565b5f", ROOF = "metal #6a5f55", WOOD = "wood #b8652f", SIGN = "paint #e7e8ea", RED = "paint #c8352c", INK = "paint #3b3f45", PAVE = "concrete #b9afa1", LAMP = "lamp #f6ead0";

// Way 385846268, from its southwest corner counterclockwise.
const [sw, se, ne, nw] = [[38.6498614, 0.03301], [38.6498686, 0.0330879], [38.6500033, 0.0330684], [38.6499961, 0.0329891]].map(flat);
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], S = mid(sw, se), N = mid(nw, ne), C = mid(S, N), turn = atan2(N[1] - S[1], N[0] - S[0]), L = hypot(N[0] - S[0], N[1] - S[1]) / 2, W = (hypot(se[0] - sw[0], se[1] - sw[1]) + hypot(ne[0] - nw[0], ne[1] - nw[1])) / 4;
// The top of the platform beside the building, above the street that the model stands on.
const rails = read("rails.json"), top = (() => { let a = [0, 0, 0], best = [Infinity, 0]; for (const list of rails.platforms) { a = [0, 0, 0]; for (let i = 0; i + 2 < list.length; i += 3) { a = a.map((v, j) => v + list[i + j]); const far = hypot(a[0] / 10 - sw[0], a[1] / 10 - sw[1]); if (far < best[0]) best = [far, a[2] / 10]; } } return best[1]; })(), FLOOR = top - ground(C);
console.log(`The building is ${(L * 2).toFixed(1)} by ${(W * 2).toFixed(1)} m, and the platform lies ${FLOOR.toFixed(2)} m above the street.`);

/** A window or door: an ochre frame, blue joinery and panes. */
function opening(w, x, wide, y0, y1, door) {
  w.rect(OCHRE, x - wide / 2 - 0.3, x + wide / 2 + 0.3, door ? y0 : y0 - 0.32, y1 + 0.36, 0.07);
  w.arch(BLUE, x, wide, y0, y1, 0.14, 0.09); for (const k of [-1, 1]) { const a = x + k * wide * 0.25, half = wide * 0.18, sill = door ? y0 + 0.85 : y0 + 0.12; w.rect(GLASS, a - half, a + half, sill, y1 - 0.72, 0.11); w.rect(GLASS, a - half, a + half, y1 - 0.62, y1 - 0.16, 0.11); if (door) w.rect(DEEP, a - half, a + half, y0 + 0.12, y0 + 0.72, 0.11); }
}
/** A low building with a tiled gable roof along `u`, ochre corners, and blue boards along its gables. */
function hall(s, at, long, wide, eave, ridge, base, foot = 0) {
  const h = house(s, at, turn, C), Y = (y) => y + foot, g = (eave - ridge) / wide, over = 0.55, drop = g * 0.45;
  h.block(WHITE, -long, long, -wide, wide, Y(-0.6), Y(eave)); h.block(STONE, -long - 0.06, long + 0.06, -wide - 0.06, wide + 0.06, Y(-1), Y(base));
  for (const side of ["left", "right"]) { const w = h.wall(side, wide); w.rect(OCHRE, -long, long, Y(eave - 0.42), Y(eave), 0.09); for (const x of [-1, 1]) for (let y = base; y < eave - 0.5; y += 0.62) w.rect(OCHRE, ...(x < 0 ? [-long, -long + 0.45] : [long - 0.45, long]), Y(y), Y(y + 0.32), 0.06), w.rect(OCHRE, ...(x < 0 ? [-long, -long + 0.62] : [long - 0.62, long]), Y(y + 0.32), Y(Math.min(y + 0.62, eave - 0.42)), 0.06); }
  for (const side of ["front", "back"]) {
    const w = h.wall(side, long), k = side === "front" ? 1 : -1, u = k * (long + over); w.panel(WHITE, [[-wide, Y(eave)], [wide, Y(eave)], [0, Y(ridge)]], 0); w.disc(OCHRE, 0, Y(eave + (ridge - eave) * 0.18), 0.42, 0.07); w.disc(WHITE, 0, Y(eave + (ridge - eave) * 0.18), 0.27, 0.09);
    for (const x of [-1, 1]) { w.rect(OCHRE, ...(x < 0 ? [-wide, -wide + 0.5] : [wide - 0.5, wide]), Y(base), Y(eave), 0.05);
      // The blue boards, with their little spire and the brackets under them
      const e = [u, x * (wide + 0.45), Y(eave + drop - 0.1)], r = [u, 0, Y(ridge - 0.1)]; h.bar(BLUE, e, r, 0.09, 0.34); h.bar(BLUE, [k * long, x * wide * 0.96, Y(eave - 0.5)], [u, x * wide * 0.96, Y(eave - 0.02)], 0.1); h.bar(BLUE, [u, x * wide * 0.3, Y(ridge - 0.75)], [u, 0, Y(ridge - 0.75)], 0.08, 0.12); }
    h.bar(BLUE, [u, 0, Y(ridge - 0.95)], [u, 0, Y(ridge + 0.55)], 0.13);
  }
  const E = long + over, V = wide + 0.45, y = Y(eave + drop) + 0.12, t = Y(ridge) + 0.12;
  h.tiles(TILE, DARK, [-E, -V, y], [E, -V, y], [E, 0, t], [-E, 0, t]); h.tiles(TILE, DARK, [E, V, y], [-E, V, y], [-E, 0, t], [E, 0, t]); h.bar(DARK, [-E, 0, t + 0.05], [E, 0, t + 0.05], 0.26, 0.16);
  return h;
}

const s = shape(), EAVE = 4.7, h = hall(s, C, L, W, EAVE, 6.75, 0.85);
// The street side, seen from the east: a window, the door and a window, with ochre strips between them.
const street = h.wall("right", W), DOOR = 0.42;
for (const x of [-L * 0.33, L * 0.36]) street.rect(OCHRE, x - 0.19, x + 0.19, 0.85, EAVE - 0.4, 0.06);
opening(street, -L * 0.66, 1.35, 1.35, 3.35); opening(street, L * 0.68, 1.2, 1.35, 3.35); opening(street, 0.1, 1.15, DOOR, 3.15, true); h.block(STONE, -0.8, 1, -W - 0.65, -W, -0.6, DOOR - 0.2); h.block(STONE, -0.7, 0.9, -W - 0.35, -W, 0, DOOR);
// The name boards stay empty, because logos and names stay out.
const sign = (w, x, y, wide = 1.7) => w.rect(SIGN, x - wide / 2, x + wide / 2, y, y + 0.55, 0.06);
sign(street, 0.1, 3.62); street.rect(LAMP, -1.5, -1.2, 3.9, 4.05, 0.2);
// The platform side: three doors onto the platform, under the same frames. No photo shows them all.
const inner = h.wall("left", W); for (const x of [-L * 0.62, 0, L * 0.62]) opening(inner, x, 1.15, FLOOR, FLOOR + 2.35, true); sign(inner, L * 0.31, FLOOR + 2.2, 1.6);
// The south gable has two windows and a lamp, and the north one the same.
for (const [side, k] of [["back", 1], ["front", -1]]) { const w = h.wall(side, L); for (const x of [-W * 0.42, W * 0.42]) opening(w, x, 0.95, 1.35, 3.35); sign(w, 0, 3.75, 1.5); h.bar(STEEL, [-k * L, 0.9, 4.75], [-k * (L + 0.8), 0.9, 5], 0.07); h.block(LAMP, ...[-k * (L + 0.95), -k * (L + 0.6)].sort((a, b) => a - b), 0.72, 1.08, 4.72, 4.95); }
// The small building north of it, with a yard wall between the two on the street side.
const far = L + 13.2, small = [C[0] + (N[0] - C[0]) * (far / L), C[1] + (N[1] - C[1]) * (far / L)], low = ground(small) - ground(C), hs = hall(s, small, 3.6, 2.3, 4.1, 5.45, 0.6, low), yard = hs.wall("right", 2.3), gate = hs.wall("left", 2.3);
opening(yard, 0.4, 1.05, low + 0.2, low + 2.5, true); opening(gate, 0, 1.05, FLOOR, FLOOR + 2.05, true); for (const side of ["front", "back"]) opening(hs.wall(side, 3.6), 0, 0.85, FLOOR + 0.35, FLOOR + 1.85);
h.block(OCHRE, L, far - 3.6, -W + 0.2, -W + 0.45, -0.6, 1.0); h.block(WHITE, L, far - 3.6, -W + 0.24, -W + 0.41, 1.0, 1.9); h.block(OCHRE, L, far - 3.6, -W + 0.16, -W + 0.49, 1.9, 2.02); const fence = h.wall("right", W - 0.2); for (let u = L + 1.4; u < far - 4.4; u += 2.1) { fence.arch(OCHRE, u, 1.5, 0.95, 1.85, 0.45, 0.03); fence.arch(STEEL, u, 1.2, 1.0, 1.78, 0.4, 0.05); }

// On the platform: the shelter with its bent roof, benches, lamps and an empty name board. People walk among them.
const p = shape(), q = house(p, C, turn), back = W - 0.1, front = W + 1.75, u0 = L + 1.2, u1 = L + 8.6, up = (v) => FLOOR + 2.55 + 0.42 * sin(((v - back + 0.4) / (front - back + 0.9)) * PI * 0.72);
for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / 4) { q.bar(STEEL, [u, back + 0.15, FLOOR - 0.1], [u, back + 0.15, up(back + 0.15)], 0.12); q.bar(STEEL, [u, front - 0.45, FLOOR - 0.1], [u, front - 0.45, up(front - 0.45)], 0.1); for (let k = 0; k < 6; k++) { const v = (i) => back - 0.4 + ((front - back + 0.9) * i) / 6; q.bar(STEEL, [u, v(k), up(v(k)) - 0.04], [u, v(k + 1), up(v(k + 1)) - 0.04], 0.09); } }
for (let k = 0; k < 6; k++) { const v = (i) => back - 0.4 + ((front - back + 0.9) * i) / 6, [a, b] = [v(k), v(k + 1)], r = (o) => [q.P(u0 - 0.3, a, up(a) + o), q.P(u1 + 0.3, a, up(a) + o), q.P(u1 + 0.3, b, up(b) + o), q.P(u0 - 0.3, b, up(b) + o)]; p.quad(ROOF, ...r(0.06)); p.quad(ROOF, ...r(0).reverse()); }
for (let k = 0; k < 4; k++) { const a = u0 + ((u1 - u0) * k) / 4 + 0.12, b = u0 + ((u1 - u0) * (k + 1)) / 4 - 0.12; q.block(GLASS, a, b, back + 0.12, back + 0.17, FLOOR + 0.3, FLOOR + 2.1); }
const bench = (u, v) => { for (let i = 0; i < 4; i++) q.block(WOOD, u - 0.95, u + 0.95, v + 0.1 + i * 0.12, v + 0.19 + i * 0.12, FLOOR + 0.42, FLOOR + 0.47); for (let i = 0; i < 4; i++) q.bar(WOOD, [u - 0.95, v + 0.04 - i * 0.03, FLOOR + 0.55 + i * 0.12], [u + 0.95, v + 0.04 - i * 0.03, FLOOR + 0.55 + i * 0.12], 0.04, 0.09); for (const k of [-0.75, 0.75]) { q.bar(STEEL, [u + k, v + 0.08, FLOOR], [u + k, v + 0.02, FLOOR + 0.92], 0.06); q.bar(STEEL, [u + k, v + 0.5, FLOOR], [u + k, v + 0.5, FLOOR + 0.44], 0.06); } };
bench(L + 3, back + 0.3); bench(L + 6.7, back + 0.3); bench(far + 1.6, back - 0.9);
for (const u of [-L - 9, far + 8]) { q.bar(STEEL, [u, W + 0.5, FLOOR - 0.2], [u, W + 0.5, FLOOR + 4.2], 0.13); q.block(LAMP, u - 0.2, u + 0.2, W + 0.3, W + 1, FLOOR + 4.12, FLOOR + 4.24); }
for (const u of [-L - 3.4]) { for (const k of [-0.9, 0.9]) q.bar(STEEL, [u + k, W + 0.35, FLOOR - 0.1], [u + k, W + 0.35, FLOOR + 2.5], 0.09); q.block(SIGN, u - 1, u + 1, W + 0.32, W + 0.38, FLOOR + 1.85, FLOOR + 2.45); }

const notes = "Drawn in code by site/scripts/art/calpe-station.mjs. The building's outline and the platforms are from OpenStreetMap. The colors, doors and windows follow photos, and the contributor compared the result with the openly licensed ones at https://commons.wikimedia.org/wiki/Category:Calp_train_station. All heights are estimated from the photos, and so are the small building north of it, the wall between the two, the shelter and the benches.";
await put(folder, s, { id: "calpe-station", name: "Estación de Calpe", building: "w385846268", by, at: spot(C), notes });
await put(folder, p, { id: "calpe-station-platform", name: "Estación de Calpe", building: "w385846268", partly: true, open: true, by, at: spot(C), notes });

// Line 9's trains: pale gray sides, dark glass, orange doors, an orange line along the bottom and a dark gray front. The map gives only the line's own gray.
for (const car of Object.values(rails.cars)) Object.assign(car, { paint: ["#e6e7e6", "#dcdedd", "#4b4f53", "#b4b8ba"], low: "#e07428", doors: "#e07428", ...(car.nose && { front: "#5b6064" }) });
writeFileSync(join(folder, "rails.json"), `${JSON.stringify(rails)}\n`);
