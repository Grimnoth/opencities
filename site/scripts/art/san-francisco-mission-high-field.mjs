// The athletic field and the yard behind Mission High School in San Francisco, and the level ground under them.
// The heights and edges come from the 2023 USGS 3DEP laser scan, and the pitches from OpenStreetMap. The look of the field was read by eye from an openly licensed photo, listed in places/us/san-francisco/SOURCES.md.
// In meters: x along 18th Street toward the east, n away from the street, and heights above the sea, as in san-francisco-mission-high.mjs.
//   node site/scripts/art/san-francisco-mission-high-field.mjs places/us/san-francisco GITHUB_USERNAME
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { facades, putModel } from "./facades.mjs";
import { box, lift, masonry } from "./masonry.mjs";

const [folder, by] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the San Francisco folder and a GitHub username.");
const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
if (place.id !== "us/san-francisco") throw new Error("Only for San Francisco.");

const SPOT = [-205, -4364], TURN = 4.5, { PI, cos, sin, round, floor } = Math, C = cos((TURN * PI) / 180), S = sin((TURN * PI) / 180);
/** The field and the lower yard: their edges and how high they lie. */
const FIELD = { x0: -75.5, x1: 34.8, n0: 46.6, n1: 98, y: 24.56 }, YARD = { x0: 34.8, x1: 83.6, n0: 44.5, n1: 97.6, y: 21.5 };

// ---- The ground: the map has a height every 32 m, so the field was a slope. These squares get one every 4 m. ----
{
  const N = 8, WEST = 190, EAST = 196, NORTH = 333, SOUTH = 335, { half, across } = scene.hills, cell = (2 * half) / (across - 1);
  // Keep the finer ground at the ends of the tunnels.
  let k0 = 0, h0 = 0;
  const { fine } = scene.hills, had = new Map((fine?.squares ?? []).map((s, n) => [(k0 += s), fine.steps.slice(n * N * N, (n + 1) * N * N).map((v) => (h0 += v))]));
  if (fine && fine.across !== N) throw new Error(`The finer squares here are cut into ${fine.across}, not ${N}.`);
  let sum = 0;
  const up = scene.hills.steps.map((v) => (sum += v)), before = had.has(NORTH * across + WEST), coarse = groundFrom({ ...scene.hills, fine: undefined });
  const level = (e, n) => { const dx = e - SPOT[0], dn = n - SPOT[1], x = dx * C + dn * S, y = -dx * S + dn * C; for (const q of [FIELD, YARD]) if (x > q.x0 && x < q.x1 - (q === FIELD ? 4.5 : 0) && y > q.n0 - 0.5 && y < q.n1) return q.y - 0.12; return x >= FIELD.x1 - 4.5 && x < YARD.x1 && y > YARD.n0 && y < YARD.n1 ? YARD.y - 0.12 : null; };
  const at = (i, j) => { const e = (i * cell) / N - half, n = half - (j * cell) / N; return round((level(e, n) ?? coarse([e * 2, n * 2])) * 10); };
  for (let r = NORTH; r <= SOUTH; r++) for (let c = WEST; c <= EAST; c++) had.set(r * across + c, Array.from({ length: N * N }, (_, q) => at(c * N + (q % N), r * N + floor(q / N))));
  const all = [...had].sort(([a], [b]) => a - b), change = (list) => { let last = 0; return list.map((v) => { const d = v - last; last = v; return d; }); };
  // Corners inside the group are shared by four finer squares, so they take the finer height too.
  if (!before) for (let r = NORTH + 1; r <= SOUTH; r++) for (let c = WEST + 1; c <= EAST; c++) up[r * across + c] = at(c * N, r * N);
  if (!before) { scene.hills = { ...scene.hills, steps: change(up), fine: { across: N, squares: change(all.map(([k]) => k)), steps: change(all.flatMap(([, v]) => v)) } }; writeFileSync(join(folder, "scene.json"), JSON.stringify(scene)); console.log(`${(EAST - WEST + 1) * (SOUTH - NORTH + 1)} squares of the ground around the school are finer.`); }
}

const MID = [(FIELD.x0 + FIELD.x1) / 2, (FIELD.n0 + FIELD.n1) / 2], spot = [SPOT[0] + MID[0] * C - MID[1] * S, SPOT[1] + MID[0] * S + MID[1] * C], p = project(place.center), { lat, lon } = p.from(spot.map((v) => v * 2)), foot = groundFrom(scene.hills)(spot.map((v) => v * 2));

// The turf, 10 pixels to the meter, seen from above with north at the top: football lines in white, soccer lines in yellow, and a golden bear in the middle.
const W = FIELD.x1 - FIELD.x0, H = FIELD.n1 - FIELD.n0, Q = 10, X = (x) => ((x - FIELD.x0) * Q).toFixed(1), Y = (n) => ((FIELD.n1 - n) * Q).toFixed(1), line = (x0, n0, x1, n1, color = "#e9ede4", w = 1.6) => `<line x1="${X(x0)}" y1="${Y(n0)}" x2="${X(x1)}" y2="${Y(n1)}" stroke="${color}" stroke-width="${w}"/>`, rect = (x0, n0, x1, n1, color, w) => `<rect x="${X(x0)}" y="${Y(n1)}" width="${(x1 - x0) * Q}" height="${(n1 - n0) * Q}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const x0 = -69.5, x1 = 27.5, n0 = 50, n1 = 95.5, cx = (x0 + x1) / 2, cn = (n0 + n1) / 2, yards = Array.from({ length: 17 }, (_, i) => cx + (i - 8) * 4.572), marks = Array.from({ length: 81 }, (_, i) => cx + (i - 40) * 0.9144), soccer = "#c9bb52";
const turf = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${round(W * Q)}" height="${round(H * Q)}"><rect width="100%" height="100%" fill="#49683a"/>${Array.from({ length: 26 }, (_, i) => `<rect x="${i * 4.572 * Q}" width="${2.286 * Q}" height="100%" fill="#4f7040" opacity="0.6"/>`).join("")}
<path d="M0 0H${X(-57)}Q${X(-58)} ${Y(86)} ${X(-68)} ${Y(83)}H0Z" fill="#8b6f52"/>
${rect(x0, n0 + 1.5, x1, n1 - 1.5, soccer, 1.2)}${line(cx, n0 + 1.5, cx, n1 - 1.5, soccer, 1.2)}<circle cx="${X(cx)}" cy="${Y(cn)}" r="91" fill="none" stroke="${soccer}" stroke-width="1.2"/>${rect(x0, cn - 16, x0 + 13, cn + 16, soccer, 1.2)}${rect(x1 - 13, cn - 16, x1, cn + 16, soccer, 1.2)}
${rect(x0, n0, x1, n1, "#eef1ea", 2.6)}${yards.map((x) => line(x, n0, x, n1)).join("")}${marks.map((x) => [n0 + 0.4, cn - 6.5, cn + 6, n1 - 1].map((n) => line(x, n, x, n + 0.6, "#dfe5da", 1)).join("")).join("")}
${yards.map((x, i) => { const v = 40 - Math.abs(i - 8) * 5; return i % 2 || v < 10 ? "" : [[n0 + 7, 0], [n1 - 7, 180]].map(([n, a]) => `<text x="${X(x)}" y="${Y(n)}" transform="rotate(${a} ${X(x)} ${Y(n)})" font-family="Liberation Sans, Arial, sans-serif" font-weight="700" font-size="19" fill="#eef1ea" text-anchor="middle" dominant-baseline="central">${String(v).split("").join("&#160;")}</text>`).join(""); }).join("")}
<g transform="translate(${X(cx)} ${Y(cn)}) rotate(90) scale(1.35)" stroke="#4a3517" stroke-width="3" stroke-linejoin="round"><path d="M-34 10L-42 30H-54L-48 6ZM38 8L48 30H36L26 12Z" fill="#b98f2c"/><path d="M-66-4C-62-13-54-19-45-22L-42-30C-37-33-32-30-31-25C-20-36-4-34 8-29C28-30 50-27 59-14C65-6 64 5 62 13L68 30H52L46 15C38 12 32 13 27 14L28 30H13L9 15C0 17-8 17-14 14L-12 30H-28L-31 12C-37 9-41 5-45 3C-52 5-62 5-66-4Z" fill="#dcb23c"/><path d="M-50-11h4" fill="none"/></g></svg>`)).png({ palette: true, colours: 64 }).toBuffer();

function draw(plain) {
  const k = masonry(), s = k.s, w = facades(k, plain, {}), at = ([x, n], y) => [x, y, -n], concrete = "concrete #b3ada2", yard = "concrete #8d8f8e", steel = "metal #8f9496", yellow = "paint #e0b92c", white = "paint #ecebe4", green = "lawn #49683a", court = "paint #6f7f74", low = FIELD.y - 5.2;
  const id = k.addPicture(turf, "lawn #4c6c3d", false), { x0: a, x1: b, n0: c, n1: d, y } = FIELD;
  // From far away the ground would show through the turf, so the light shape stands a little higher.
  if (plain) s.quad(green, at([a, c], y + 0.9), at([b, c], y + 0.9), at([b, d], y + 0.9), at([a, d], y + 0.9));
  else { const N = 6, f = { at: (u, v) => [a + (u + 0.5) * W, y, -(c + (v + 0.5) * H)] }; for (let i = 0; i < N; i++) k.picture(id, f, [0, 0], 0, [[i / N - 0.5, -0.5], [(i + 1) / N - 0.5, -0.5], [(i + 1) / N - 0.5, 0.5], [i / N - 0.5, 0.5]], [1, 1]); }
  s.skin(concrete, [lift(box(a, b, c, d), low), lift(box(a, b, c, d), y)], { cap: false });
  // The lower yard, with its two basketball courts
  const q = YARD; k.lid(yard, box(q.x0, q.x1, q.n0, q.n1), q.y + (plain ? 2.6 : 0)); s.skin(concrete, [lift(box(q.x0, q.x1, q.n0, q.n1), q.y - 2.4), lift(box(q.x0, q.x1, q.n0, q.n1), q.y)], { cap: false });
  const strip = (u0, v0, u1, v1, t = 0.06, m = white, h = q.y + 0.05) => { const L = Math.hypot(u1 - u0, v1 - v0), x = (-(v1 - v0) / L) * t, n = ((u1 - u0) / L) * t; s.quad(m, at([u0 - x, v0 - n], h), at([u1 - x, v1 - n], h), at([u1 + x, v1 + n], h), at([u0 + x, v0 + n], h)); };
  for (const [e, f, g, h] of [[36.4, 46.2, 48.4, 67], [36.4, 74.8, 48.4, 95]]) {
    k.lid(court, box(e, g, f, h), q.y + (plain ? 2.7 : 0.03)); if (plain) continue;
    const m = (e + g) / 2, o = (f + h) / 2; for (const [i, j, r, t] of [[e, f, g, f], [g, f, g, h], [g, h, e, h], [e, h, e, f], [e, o, g, o]]) strip(i, j, r, t);
    for (let i = 0; i < 20; i++) { const [r, t] = [i, i + 1].map((z) => (z * PI) / 10); strip(m + 1.8 * cos(r), o + 1.8 * sin(r), m + 1.8 * cos(t), o + 1.8 * sin(t)); }
    for (const z of [-1, 1]) { const n = z < 0 ? f : h; for (const x of [-1.8, 1.8]) strip(m + x, n, m + x, n - z * 5.8); strip(m - 1.8, n - z * 5.8, m + 1.8, n - z * 5.8); s.bar(steel, at([m, n + z * 0.6], q.y), at([m, n + z * 0.6], q.y + 3.3), 0.14); s.bar(steel, at([m, n + z * 0.6], q.y + 3.2), at([m, n - z * 0.9], q.y + 3.3), 0.1); const v = lift(box(m - 0.9, m + 0.9, n - z * 0.95 - 0.03, n - z * 0.95 + 0.03), q.y + 2.9); s.skin(white, [v, v.map(([x, h, t]) => [x, h + 1.05, t])], { bottom: true }); k.turned("metal #c65a2c", m, n - z * 1.25, [[0.23, q.y + 3.03], [0.23, q.y + 3.07]], 12); }
  }
  // Fences of steel posts and rails. The one toward Dolores Street is higher, to stop the balls.
  const fence = (p, r, y0, high, pitch = 3) => { const L = Math.hypot(r[0] - p[0], r[1] - p[1]), n = Math.max(1, round(L / pitch)), mid = (t) => [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]; if (plain) return; for (let i = 0; i <= n; i++) s.bar(steel, at(mid(i / n), y0), at(mid(i / n), y0 + high), 0.07); for (const h of [0.08, high / 2, high]) s.bar(steel, at(p, y0 + h), at(r, y0 + h), 0.045); for (let h = 0.4; h < high; h += 0.4) s.bar(steel, at(p, y0 + h), at(r, y0 + h), 0.014); };
  fence([a + 0.2, c + 0.2], [a + 0.2, d - 0.2], y, 3); fence([a + 0.2, d - 0.2], [b - 0.2, d - 0.2], y, 3); fence([b - 0.2, d - 0.2], [b - 0.2, c + 0.2], y, 2.4); fence([q.x1 - 0.2, q.n0 + 4], [q.x1 - 0.2, q.n1 - 0.2], q.y, 3); fence([q.x1 - 0.2, q.n1 - 0.2], [q.x0, q.n1 - 0.2], q.y, 3);
  if (!plain) for (let i = 0; i < 6; i++) { const n = cn - 14 + i * 5.6; s.bar(steel, at([b - 0.5, n], y), at([b - 0.5, n], y + 8.5), 0.12); }
  // A yellow goal at each end, with a white soccer goal under it
  for (const [x, z] of [[x0 - 0.6, 1], [x1 + 0.6, -1]]) {
    for (const e of [-1, 1]) { const n = cn + e * 3.55; s.bar(yellow, at([x, n], y), at([x, n], y + 9.2), 0.16); s.bar(yellow, at([x, n], y), at([x, n], y + 1.9), 0.42); } s.bar(yellow, at([x, cn - 3.55], y + 3.05), at([x, cn + 3.55], y + 3.05), 0.16);
    const g = x + z * 0.9; for (const e of [-1, 1]) { const n = cn + e * 3.2; s.bar(white, at([g, n], y), at([g, n], y + 2.44), 0.12); if (!plain) { s.bar(white, at([g, n], y + 2.44), at([g - z * 0.9, n], y + 2.3), 0.07); s.bar(white, at([g - z * 0.9, n], y + 2.3), at([g - z * 1.9, n], y + 0.05), 0.07); s.bar(white, at([g - z * 1.9, n], y + 0.05), at([g, n], y + 0.05), 0.07); } } s.bar(white, at([g, cn - 3.2], y + 2.44), at([g, cn + 3.2], y + 2.44), 0.12); if (!plain) s.bar(white, at([g - z * 1.9, cn - 3.2], y + 0.05), at([g - z * 1.9, cn + 3.2], y + 0.05), 0.07);
  }
  // The backstop in the northwest corner, and benches along the sides
  if (!plain) { for (const [i, j, r, t] of [[-74.5, 88, -74.5, 94.5], [-74.5, 94.5, -72, 97], [-72, 97, -65.5, 97]]) fence([i, j], [r, t], y, 5.5, 2.4); for (const [x, n] of [[-45, 97], [-25, 97], [5, 97], [-40, 48.3], [-5, 48.3]]) { k.lid("metal #b9bcbc", box(x - 2.4, x + 2.4, n - 0.16, n + 0.16), y + 0.45); for (const e of [-2.1, 0, 2.1]) s.bar(steel, at([x + e, n], y), at([x + e, n], y + 0.44), 0.08); } }
  k.move(-MID[0], -foot, MID[1]); k.turn(TURN);
  for (const [m, list] of s.sets) if (!list.every(Number.isFinite)) throw new Error(`Broken corners in ${m}`);
  return k.save();
}

await putModel(folder, draw, {
  script: "san-francisco-mission-high-field.mjs", used: "Athletic field of Mission High School", id: "mission-high-school-field", name: "Mission High School Athletic Field", building: "w25050341", at: [lat, lon], by, open: true, land: true,
  notes: "The edges of the field and the yard, and their heights, come from the 2023 USGS laser scan and OpenStreetMap. The turf, goals and fences were read by eye from an openly licensed photo. The spacing of the lines, the lines on the courts and the fences on the north side are estimates, and the bear in the middle is a simple drawing. Built by site/scripts/art/san-francisco-mission-high-field.mjs. See SOURCES.md.",
});
