// Newcastle's Central Station, drawn for the map. Usage, from the main folder: node site/scripts/art/newcastle-station.mjs places/gb/newcastle-and-gateshead
// The curved train shed, whose vaults all follow circles around one point, the long front and the portico are measured from the Environment Agency's 1 m laser scan and OpenStreetMap's outline.
// Arches, windows, ironwork and colors are read from open photos on Wikimedia Commons and Geograph.
import { BLACK, DARK, GLASS, LEAD, SLATE, STONE, TRIM, put, sides, stonework } from "./durham-kit.mjs";

// Meters east and north of a spot in the station, and heights above the sea until the end
const FROM = [54.9686, -1.6172], GROUND = 36, FOOT = 33, { PI, cos, sin, hypot, max, floor, round } = Math;
const k = stonework(), { s } = k, xyz = ([x, y], h) => [x, h, -y], mix = (a, b, t) => a + (b - a) * t;
const ROOF = "metal #7b8488", SKY = "paint #b9c4c6", UNDER = "paint #cfcabb", IRON = "paint #5d6d6f", CREAM = "paint #d8d1bd", SCREEN = "paint #6f7d80";

// ---------- The train shed ----------
const CENTER = [71.6, -198.4], at = (r, a) => [CENTER[0] + r * cos((a * PI) / 180), CENTER[1] + r * sin((a * PI) / 180)];
const list = (l) => (a) => { if (a >= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (a >= l[i][0]) return mix(l[i - 1][1], l[i][1], (l[i - 1][0] - a) / (l[i - 1][0] - l[i][0])); return l.at(-1)[1]; };
/** The valleys between the vaults, by angle: how far each lies from the middle of the circles. */
const LINES = [[[134, 232.6], [125, 232.2], [105, 231.2], [81.5, 231.6]], [[134, 217], [125, 215.8], [105, 213.6], [81.5, 213.4]], [[134, 196.4], [125, 194.4], [105, 192.6], [81.5, 192.5]], [[134, 177.6], [125, 176.4], [105, 174.8], [81.5, 174]]].map(list);
/** How far across a vault, and how much of its rise: nearly a pointed arch. */
const PROFILE = [[0, 0], [0.12, 0.34], [0.25, 0.58], [0.38, 0.8], [0.5, 1], [0.62, 0.8], [0.75, 0.58], [0.88, 0.34], [1, 0]];
/** One vault between two lines of spots: slates or glass above, boards below, iron ribs, and a raised strip of glass on the ridge. */
function vault(north, south, low, high, { ribs = 2, caps = [true, true], light = [2, 2] } = {}) {
  const quad = (m, ...p) => s.quad(m, ...p.toReversed());
  const n = north.length - 1, P = (i, [t, h], up = 0) => { const p = [mix(north[i][0], south[i][0], t), mix(north[i][1], south[i][1], t)]; return xyz(p, low + (high - low) * h + up); };
  for (let i = 0; i < n; i++) for (let j = 0; j + 1 < PROFILE.length; j++) {
    const [a, b] = [PROFILE[j], PROFILE[j + 1]], m = j === 2 || j === 5 ? SKY : ROOF;
    quad(m, P(i, b), P(i, a), P(i + 1, a), P(i + 1, b)); quad(m === SKY ? SKY : UNDER, P(i, a, -0.25), P(i, b, -0.25), P(i + 1, b, -0.25), P(i + 1, a, -0.25));
  }
  for (let i = 0; i <= n; i += ribs) for (let j = 0; j + 1 < PROFILE.length; j++) k.bar(IRON, P(i, PROFILE[j], -0.45), P(i, PROFILE[j + 1], -0.45), 0.2, 0.42);
  for (let i = light[0]; i < n - light[1]; i++) { const w = 0.07, a = [0.5 - w, 0.88], b = [0.5, 1], c = [0.5 + w, 0.88]; quad(SKY, P(i, b, 0.75), P(i, a, 0.55), P(i + 1, a, 0.55), P(i + 1, b, 0.75)); quad(SKY, P(i, c, 0.55), P(i, b, 0.75), P(i + 1, b, 0.75), P(i + 1, c, 0.55)); quad(IRON, P(i, a, 0.55), P(i, a, -0.1), P(i + 1, a, -0.1), P(i + 1, a, 0.55)); quad(IRON, P(i, c, -0.1), P(i, c, 0.55), P(i + 1, c, 0.55), P(i + 1, c, -0.1)); }
  // Glazed screens close the ends above the trains.
  for (const [i, on] of [[0, caps[0]], [n, caps[1]]]) if (on) for (let j = 0; j + 1 < PROFILE.length; j++) {
    const [a, b] = [PROFILE[j], PROFILE[j + 1]], bottom = ([t]) => { const q = P(i, [t, 0]); return [q[0], low - 0.9 + 2.6 * sin(PI * t), q[2]]; }, q = [bottom(a), bottom(b), P(i, b), P(i, a)]; const o = i ? [1, 0] : [-1, 0], shift = (p, d) => [p[0] + o[0] * d, p[1], p[2]]; s.quad(SCREEN, ...q.map((p) => shift(p, i ? 0.05 : -0.05))); s.quad(SCREEN, ...q.toReversed().map((p) => shift(p, i ? -0.05 : 0.05)));
    k.bar(CREAM, P(i, a), P(i, b), 0.34, 0.5); k.bar(CREAM, bottom(a), bottom(b), 0.3, 0.3); if (j) k.bar(CREAM, bottom(a), P(i, a), 0.16);
  }
}
const N = 36, angle = (i) => mix(133.2, 82, i / N), arc = (line, a = 0, b = N) => Array.from({ length: b - a + 1 }, (_, i) => at(line(angle(a + i)), angle(a + i)));
vault(arc(LINES[0]), arc(LINES[1]), 45, 49.6, {}); vault(arc(LINES[1]), arc(LINES[2]), 45, 51.4, {}); vault(arc(LINES[2]), arc(LINES[3]), 45, 49.7, {});
// The straight vault of the 1890s on the south side, and the small one that fills the gap
const S = Array.from({ length: 33 }, (_, i) => i / 32), north = S.map((t) => [mix(-53.2, 82.6, t), mix(-72, -30.4, t)]), south = S.map((t) => [mix(-46, 89, t), mix(-94.4, -53, t)]); vault(north, south, 45, 51.9, {});
const small = (r) => Array.from({ length: 15 }, (_, i) => at(r(mix(124.6, 91.4, i / 14)), mix(124.6, 91.4, i / 14))); vault(small(list([[125, 172], [105, 173.6], [91, 173.4]])), small(list([[125, 164.6], [105, 158.6], [91, 166]])), 44.8, 50.4, { light: [0, 0] });
{ const gap = [...arc(LINES[3]), ...north.toReversed()]; k.lid(LEAD, gap.toReversed(), 44.95); k.lid(UNDER, gap.toReversed(), 44.75, true); }
// Cast-iron columns along the valleys, with brackets that spread to both sides
const column = (c, top, d = [1, 0]) => { k.turned(CREAM, ...c, [[0.42, FOOT], [0.42, GROUND + 0.9], [0.27, GROUND + 1.1], [0.23, top - 1.7], [0.36, top - 1.5], [0.42, top - 1.3]], 8); for (const w of [-1, 1]) { let last; for (let j = 0; j <= 4; j++) { const t = (j / 4) * (PI / 2), p = xyz([c[0] + d[0] * w * 2.3 * (1 - cos(t)), c[1] + d[1] * w * 2.3 * (1 - cos(t))], top - 1.6 + 1.25 * sin(t)); if (last) k.bar(IRON, last, p, 0.14, 0.22); last = p; } } };
for (const [q, line] of LINES.entries()) for (let i = q ? 1 : 0; i < N; i += 2) if (q || i > 30) { const a = angle(i), r = (a * PI) / 180; column(at(line(a), a), 45, [cos(r), sin(r)]); }
for (let i = 1; i < 32; i += 2) { column(north[i], 45, [0.29, -0.96]); }
// Girders in the valleys, and the brick wall with blind arches along the south side
for (const line of LINES.slice(1)) for (let i = 0; i < N; i++) k.bar(IRON, xyz(at(line(angle(i)), angle(i)), 44.7), xyz(at(line(angle(i + 1)), angle(i + 1)), 44.7), 0.4, 0.7);
{ const f = sides([[-46, -94.4], [89, -53], [88.6, -52], [-46.3, -93.4]])[0], L = f.long / 2, n = 22, w = f.long / n; k.wall(STONE, f, -L, L, FOOT - 6, 45.2, 0, Array.from({ length: n }, (_, i) => k.blind(f, -L + w * (i + 0.5), 4.2, 37.4, 42.6, { back: i % 2 ? "glass #55626a" : DARK, mould: 0.2 }))); k.block(TRIM, f, -L, L, 44.6, 45.3, -0.9, 0.3); for (const e of [-1, 1]) k.block(STONE, f, e * L - (e > 0 ? 0.5 : 0), e * L + (e > 0 ? 0 : 0.5), FOOT - 6, 45.2, -0.5, 0.05); s.quad(STONE, f.at(L, FOOT, -0.4), f.at(-L, FOOT, -0.4), f.at(-L, 45, -0.4), f.at(L, 45, -0.4)); }

// ---------- The front ----------
const round_ = (f, u, w, a, b, o = {}) => k.norman(f, u, w, a, b, { fill: GLASS, mould: 0.24, ...o });
/** The offices on both sides of the portico: square windows, then half-round ones between carved rounds. */
function wing(plan, bays, top, fronts, tall = false) {
  for (const [i, f] of sides(plan).entries()) {
    const L = f.long / 2, n = fronts[i] ?? 0, w = n ? f.long / n : 0, u = (j) => -L + w * (j + 0.5), holes = [];
    for (let j = 0; j < n; j++) { for (const o of [-0.24, 0.24]) holes.push(k.window(f, u(j) + o * w, 1.25, 37.6, 40.4, { rows: 2, lights: 2, bar: "paint #e0dccf", thick: 0.07 })); holes.push(round_(f, u(j), 2.7, 43.2, 45.9, { deep: 0.4 })); }
    k.wall(STONE, f, -L, L, FOOT, top - 1.6, 0, holes);
    if (n) for (let j = 0; j <= n; j++) { const c = -L + w * j; if (j && j < n) { k.hoop(TRIM, f, [c, 45], [[0.75, 0], [0.75, 0.14], [0.55, 0.14], [0.55, 0.02]], 14); k.hoop(DARK, f, [c, 45], [[0.55, 0.03], [0.02, 0.03]], 14); } }
    for (const [y, o, h] of [[37, 0.2, 0.5], [41.6, 0.22, 0.4], [42.4, 0.14, 0.24], [47.4, 0.2, 0.35]]) k.string(f, -L - 0.1, L + 0.1, y, o, h);
    k.mould(TRIM, f, -L - 0.4, L + 0.4, [[0, top - 2.5], [0.25, top - 2.4], [0.65, top - 1.9], [0.75, top - 1.6], [0, top - 1.55]]); if (n) k.row(TRIM, f, -L, L, 0.9, 0.36, top - 2.3, top - 1.95, 0, 0.5);
    k.solid(STONE, f, -L, L, top - 1.6, top, -0.5, 0.02); k.block(TRIM, f, -L, L, top - 0.15, top + 0.08, -0.56, 0.1);
  }
  k.lid(LEAD, plan, top - 0.7); if (!tall) { const [a, b, c, d] = plan, m = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)], [p, q] = [m(a, d, 0.5), m(b, c, 0.5)], [e, g, h, j] = [m(a, d, 0.12), m(b, c, 0.12), m(b, c, 0.88), m(a, d, 0.88)]; s.quad(SLATE, xyz(e, top - 0.6), xyz(g, top - 0.6), xyz(q, top + 1.9), xyz(p, top + 1.9)); s.quad(SLATE, xyz(h, top - 0.6), xyz(j, top - 0.6), xyz(p, top + 1.9), xyz(q, top + 1.9)); for (const [x, y, z] of [[e, p, j], [h, q, g]]) s.tri(STONE, xyz(x, top - 0.6), xyz(y, top + 1.9), xyz(z, top - 0.6)); }
}
/** A plan [along, across] beside the station's front, whose line runs from the west end to the east. */
const D = [0.952, 0.306], O = [-94.5, 5.5], plan = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]].map(([u, v]) => [O[0] + D[0] * u - D[1] * v, O[1] + D[1] * u + D[0] * v]);
wing(plan(9.6, 56, -11, 1.2), 9, 50.2, { 2: 8, 3: 0 }); wing(plan(-0.4, 9.8, -13, 2.4), 2, 52.2, { 2: 2, 3: 2 }, true);
wing(plan(122, 167.4, -11, 1.4), 9, 50.6, { 2: 8 }); wing(plan(166.8, 179.8, -16, 2.6), 2, 52.4, { 2: 2, 1: 2 }, true); wing(plan(56, 122, -9, 2), 1, 51.6, {}, true);
// The portico: seven tall arches to the street and one at each end, between pairs of flat columns
{
  const p = plan(56.8, 120.9, 0, 20.2), top = 52.8, [y0, spring] = [36.1, 43.2];
  for (const [i, f] of sides(p).entries()) {
    if (i === 0) continue; const L = f.long / 2, front = i === 2, n = front ? 7 : 1, w = front ? (f.long - 5) / 7 : f.long, u = (j) => (front ? -L + 2.5 + w * (j + 0.5) : 0), A = front ? 5.2 : 7;
    const arch = (c, wide, high) => k.norman(f, c, wide, y0, high, { deep: 1.5, mould: 0.45, fill: "glass #2f3940", bar: false });
    k.wall(STONE, f, -L, L, FOOT, 48.4, 0, [...Array.from({ length: n }, (_, j) => arch(u(j), A, spring + A / 2)), ...(front ? [] : [-7.4, 7.4].map((c) => arch(c, 2.2, 41.8)))]);
    // Glazing bars and a door in every arch
    for (let j = 0; j < n; j++) { const c = u(j), r = A / 2; k.block(BLACK, f, c - r, c + r, 41, 41.35, -1.5, -1.3); k.block(BLACK, f, c - r, c + r, spring - 0.1, spring + 0.15, -1.5, -1.3); for (const o of [-0.33, 0, 0.33]) k.block(BLACK, f, c + o * A - 0.07, c + o * A + 0.07, y0, spring + r * 0.9 * cos(o * 2.6), -1.5, -1.35); k.block(TRIM, f, c - 0.42, c + 0.42, spring + r - 0.15, spring + r + 1, 0, 0.4); }
    const posts = front ? Array.from({ length: 8 }, (_, j) => -L + 2.5 + w * j) : [-L + 1.6, -4.9, 4.9, L - 1.6]; posts.forEach((c, j) => { const two = front && j > 0 && j < 7 ? [-0.72, 0.72] : [-0.85, 0.85]; for (const o of two) { k.block(STONE, f, c + o - 0.5, c + o + 0.5, FOOT, 38, 0, 0.5); k.block(TRIM, f, c + o - 0.42, c + o + 0.42, 38, 46.6, 0, 0.32); k.block(TRIM, f, c + o - 0.55, c + o + 0.55, 46.6, 47.4, 0, 0.45); } });
    for (const [y, o, h] of [[37.9, 0.45, 0.3], [spring - 0.1, 0.12, 0.4], [47.6, 0.5, 0.45]]) if (y !== spring - 0.1) k.string(f, -L - 0.1, L + 0.1, y, o, h);
    k.mould(TRIM, f, -L - 1, L + 1, [[0.05, 48.3], [0.35, 48.5], [0.4, 49], [1.1, 49.4], [1.25, 49.9], [0, 50.05]]); k.row(TRIM, f, -L - 0.4, L + 0.4, 1, 0.42, 48.6, 49.2, 0, 0.85);
    k.solid(STONE, f, -L + 0.2, L - 0.2, 50, top - 0.3, -0.7, -0.15); k.solid(TRIM, f, -L + 0.1, L - 0.1, top - 0.35, top, -0.8, -0.02); for (let c = -L + 2.5; c < L - 2 && front; c += w / 2) k.block(TRIM, f, c - 0.3, c + 0.3, 50.1, top - 0.3, -0.2, -0.02);
    // The clocks
    for (const c of front ? [-L + 4.6] : [0]) { k.block("paint #56738f", f, c - 1.5, c + 1.5, 49.9, 53.2, -0.3, 0.35); k.hoop("lamp #eee9da", f, [c, 51.5], [[1.15, 0.42], [0.02, 0.42]], 24); k.hoop(BLACK, f, [c, 51.5], [[1.24, 0.38], [1.24, 0.46], [1.1, 0.46]], 24); k.bar(BLACK, f.at(c, 51.5, 0.46), f.at(c + 0.5, 51.85, 0.46), 0.1, 0.05); k.bar(BLACK, f.at(c, 51.5, 0.46), f.at(c - 0.1, 52.4, 0.46), 0.08, 0.05); }
  }
  k.lid(LEAD, p, 50.3); const inner = plan(62, 115.6, 3, 17); for (const f of sides(inner)) k.wall(DARK, f, -f.long / 2, f.long / 2, 50.2, 51.4); k.lid(SKY, inner, 51.4);
}
// Chimneys on the wings
for (const u of [16, 27, 38, 49, 128, 139, 150, 161]) { const [a, b, c, d] = plan(u - 1.3, u + 1.3, -5.6, -4.2), [x, y] = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; for (const f of sides([a, b, c, d])) { k.wall(STONE, f, -f.long / 2, f.long / 2, 50, 54.4); k.block(TRIM, f, -f.long / 2 - 0.12, f.long / 2 + 0.12, 54, 54.4, 0, 0.14); } k.lid(DARK, [a, b, c, d], 54.4); for (const o of [-0.7, 0, 0.7]) k.turned("terracotta #a2775a", x + D[0] * o, y + D[1] * o, [[0.17, 54.4], [0.13, 55.1]], 6); }

console.log("station", k.count()); k.move(0, -GROUND, 0);
await put(k.save(), process.argv[2] ?? "places/gb/newcastle-and-gateshead", { id: "newcastle-central-station", name: "Newcastle Central Station", building: "w28872801", replaces: ["w163744861"], at: FROM, open: true, notes: "Drawn in code by site/scripts/art/newcastle-station.mjs. The vaults, the front, the portico and all heights are measured from the scan and OpenStreetMap's outline. Arches, windows, columns and the end screens are read from open photos, and their sizes are estimated." });
