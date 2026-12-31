// Rizal Monument, Manila: the granite obelisk, its sloping base, the bronze figures and the round terrace, compared with an openly licensed photo.
// Its sculptor, Richard Kissling, died in 1919: https://en.wikipedia.org/wiki/Richard_Kissling
// Run with: node site/scripts/art/manila-rizal-monument.mjs places/ph/manila
// GLB=/folder saves only the .glb.
import { box, lift, masonry, sides } from "./masonry.mjs";
import { kit, place } from "./manila-kit.mjs";

const GRANITE = "ashlar #b0aa9c", PALE = "stone #bdb7a8", EDGE = "stone #a39d90", RED = "stone #9a6f62", BRONZE = "metal #403b34", GOLD = "gold #b8954a", PAVE = "stone #b9b2a6", TAN = "stone #c9b59c";
const { cos, sin, PI } = Math, k = masonry(), { s } = k, q = kit(k);
// Meters toward the front and across it. OpenStreetMap maps the obelisk at MID, turned so that its front looks toward the bay.
const AT = [14.58179513, 120.9770205], MID = [0.565, -0.245], AXIS = 211.6, TOP = 12.7, FLOOR = 0.5;

// The round terrace: paving, a raised floor with steps on four sides, and stone balustrades between the steps.
const ring = (r, y, n = 48) => Array.from({ length: n }, (_, i) => [r * cos((i / n) * 2 * PI), y, -r * sin((i / n) * 2 * PI)]);
s.skin(PAVE, [ring(13.6, 0), ring(13.6, 0.08)]);
s.skin(TAN, [ring(7.4, 0.05), ring(7.4, FLOOR - 0.02)], { cap: false }); s.skin(PAVE, [ring(7.4, FLOOR - 0.02), ring(7.4, FLOOR)]);
for (let j = 0; j < 4; j++) {
  const turn = (j * PI) / 2, c = cos(turn), e = sin(turn), p = (x, y) => [x * c - y * e, x * e + y * c];
  for (let i = 0; i < 3; i++) s.skin(PAVE, [0.05, FLOOR - (i + 1) * 0.125].map((h) => lift([p(6.5, -2.6), p(8.3 + i * 0.4 - 0.4, -2.6), p(8.3 + i * 0.4 - 0.4, 2.6), p(6.5, 2.6)], h)));
  // One stretch of balustrade in each quarter, from step to step.
  const from = 0.41, to = PI / 2 - 0.41, n = 4, at = (t, r = 7.1) => { const a = turn + from + (to - from) * t; return [r * cos(a), r * sin(a)]; };
  for (let i = 0; i < n; i++) {
    const a = at(i / n), b = at((i + 1) / n), bar = (h, w, t) => s.bar(TAN, [a[0], h, -a[1]], [b[0], h, -b[1]], w, t);
    bar(FLOOR + 0.12, 0.42, 0.24); bar(FLOOR + 0.98, 0.42, 0.16);
    for (let m = 1; m < 6; m++) { const x = a[0] + ((b[0] - a[0]) * m) / 6, y = a[1] + ((b[1] - a[1]) * m) / 6; k.turned(TAN, x, y, [[0.08, FLOOR + 0.22], [0.13, FLOOR + 0.42], [0.06, FLOOR + 0.72], [0.09, FLOOR + 0.92]], 8); }
  }
  for (let i = 0; i <= n; i++) { const a = at(i / n), big = i % n ? 0.27 : 0.42; k.square(TAN, ...a, [[big, FLOOR], [big, FLOOR + 1.05], [big + 0.08, FLOOR + 1.08], [big + 0.08, FLOOR + 1.22]], ((turn + from + ((to - from) * i) / n) * 180) / PI); }
}

// The base: a body with cut corners, and a narrower block standing out on the front and the back.
const body = (w, d) => { const c = w * 0.36; return [[d, -w + c], [d, w - c], [d - c, w], [-d + c, w], [-d, w - c], [-d, -w + c], [-d + c, -w], [d - c, -w]]; }, block = (w, d) => box(-d, d, -w, w);
const courses = (plan, list) => { for (let i = 0; i + 1 < list.length; i++) { const [w, d, y] = list[i], [v, e, z] = list[i + 1]; s.skin(GRANITE, [lift(plan(w, d), y), lift(plan(v + 0.03, e + 0.03), z - 0.04), lift(plan(v - 0.02, e - 0.02), z - 0.04), lift(plan(v - 0.02, e - 0.02), z)], { cap: false }); } };
for (const [plan, w, d] of [[body, 2.95, 2.6], [block, 1.95, 3.1]]) {
  const f = plan === body ? [[1, 0], [0.92, 0.72], [0.845, 1.42], [0.77, 2.1], [0.7, 2.8]] : [[1, 0], [0.9, 0.72], [0.8, 1.42], [0.7, 2.1], [0.6, 2.8]], h = (y) => FLOOR + 0.3 + y * 0.85, small = f.at(-1)[0];
  s.skin(RED, [lift(plan(w + 0.15, d + 0.15), FLOOR), lift(plan(w + 0.15, d + 0.15), FLOOR + 0.3)]);
  courses(plan, f.map(([v, y]) => [w * v, d * (1 - (1 - v) * 0.85), h(y)]));
  const a = w * small, b = d * (1 - (1 - small) * 0.85);
  s.skin(PALE, [lift(plan(a - 0.05, b - 0.05), h(2.8)), lift(plan(a - 0.08, b - 0.08), h(3.0)), lift(plan(a - 0.2, b - 0.2), h(3.05)), lift(plan(a - 0.22, b - 0.22), h(3.72))], { cap: false });
  s.skin(EDGE, [lift(plan(a - 0.23, b - 0.23), h(3.7)), lift(plan(a, b), h(3.8)), lift(plan(a, b), h(3.95)), lift(plan(a - 0.1, b - 0.1), h(4))]);
}
const DECK = FLOOR + 0.3 + 3.4;
// The bronze plate on the front.
{ const f = sides(box(-1, 1, -1, 1))[1], tip = { ...f, at: (u, y, d) => [2.55 + (2.7 - y) * 0.33 + d, y, -u] }; k.slab(GOLD, tip, [[-0.8, 2.1], [0.8, 2.1], [0.8, 2.7], [-0.8, 2.7]], -0.05, 0.1); k.slab(BRONZE, tip, [[-0.75, 2.15], [0.75, 2.15], [0.75, 2.65], [-0.75, 2.65]], 0, 0.12); }

// The obelisk in three pieces, with its three stars.
const wide = (y) => 0.76 + ((y - DECK) / (TOP - 0.4 - DECK)) * (0.55 - 0.76);
for (const [a, b] of [[DECK, 7.6], [7.63, 10.1], [10.13, TOP - 0.4]]) k.square(PALE, 0, 0, [[wide(a), a], [wide(b), b]]);
k.square(EDGE, 0, 0, [[wide(7) - 0.03, 7], [wide(11) - 0.03, 11]]); k.square(PALE, 0, 0, [[0.55, TOP - 0.4], [0.01, TOP]]);
{
  const f = sides(box(-0.57, 0.57, -0.57, 0.57))[1], star = (r) => Array.from({ length: 10 }, (_, i) => { const t = PI / 2 + (i * PI) / 5, v = i % 2 ? r * 0.42 : r; return [v * cos(t), v * sin(t)]; });
  for (const [u, y] of [[0, 11.95], [-0.32, 11.65], [0.32, 11.65]]) k.slab(GOLD, f, star(0.14).map(([a, b]) => [a + u, b + y]), -0.02, 0.07);
}

// Rizal in a long coat, a book in his left hand.
{
  const x = 1.35, z = DECK, at = (a, h, b) => [x + a, z + h, -b];
  k.turned(BRONZE, x, 0, [[0.62, z], [0.55, z + 0.12]], 10);
  for (const e of [-1, 1]) { s.bar(BRONZE, at(0.05, 0.1, e * 0.17), at(0, 1.3, e * 0.13), 0.24); s.bar(BRONZE, at(0.16, 0.12, e * 0.2), at(-0.1, 0.12, e * 0.18), 0.2); }
  k.turned(BRONZE, x - 0.04, 0, [[0.38, z + 0.95], [0.36, z + 1.4], [0.31, z + 1.8], [0.37, z + 2.25], [0.36, z + 2.42], [0.16, z + 2.55], [0.11, z + 2.6], [0.11, z + 2.68]], 12);
  k.turned(BRONZE, x + 0.02, 0, [[0.1, z + 2.62], [0.17, z + 2.74], [0.18, z + 2.88], [0.13, z + 3], [0.02, z + 3.04]], 10);
  s.bar(BRONZE, at(0, 2.35, 0.42), at(0.05, 1.85, 0.5), 0.2); s.bar(BRONZE, at(0.05, 1.85, 0.5), at(0.34, 1.9, 0.2), 0.17); s.bar(BRONZE, at(0.36, 1.82, 0.2), at(0.36, 2.02, 0.2), 0.26, 0.08);
  s.bar(BRONZE, at(0, 2.35, -0.42), at(-0.02, 1.8, -0.5), 0.2); s.bar(BRONZE, at(-0.02, 1.8, -0.5), at(0.1, 1.35, -0.5), 0.16);
}
// A mother with a child on one side and a man with a book and a child on the other, both seated, and two boys behind.
for (const e of [-1, 1]) {
  const y = e * 1.3, z = DECK, at = (a, h, b) => [a, z + h, -(y + e * b)];
  k.turned(BRONZE, 0.1, y, [[0.55, z], [0.5, z + 0.35], [0.36, z + 0.62], [0.32, z + 0.9], [0.34, z + 1.08], [0.1, z + 1.2]], 10);
  k.turned(BRONZE, 0.16, y - e * 0.06, [[0.08, z + 1.16], [0.16, z + 1.3], [0.15, z + 1.45], [0.02, z + 1.56]], 9);
  s.bar(BRONZE, at(0.2, 0.55, 0), at(0.62, 0.6, 0.05), 0.3); s.bar(BRONZE, at(0.62, 0.6, 0.05), at(0.66, 0, 0.05), 0.26); s.bar(BRONZE, at(0.1, 1, 0.3), at(0.45, 0.75, 0.1), 0.15);
  if (e < 0) s.bar(BRONZE, at(0.4, 0.78, -0.2), at(0.46, 0.86, 0.28), 0.22); else s.bar(BRONZE, at(0.5, 0.75, 0), at(0.62, 1, 0.05), 0.4, 0.07);
  k.turned(BRONZE, -1.3, e * 0.4, [[0.2, z], [0.2, z + 0.6], [0.24, z + 1], [0.1, z + 1.12], [0.14, z + 1.25], [0.03, z + 1.42]], 8);
}
k.turn(AXIS);
k.move(MID[0], 0, -MID[1]);

await place(k, {
  id: "rizal-monument", name: "Rizal Monument", building: "r18787903", at: AT, source: "https://www.openstreetmap.org/relation/18787903", open: true,
  notes: "Height 12.7 m, from OpenStreetMap and Wikipedia's page on the monument. The spot, the direction and the rings of paving and steps around it are OpenStreetMap's. The base, the obelisk, the stars, the figures, the balustrade and the colors follow a photo by Mike Gonzalez on Wikimedia Commons (CC BY-SA 3.0), used only as a reference for shape and color. Figures are kept simple. The back, the width of the terrace and the height of its floor are estimated.",
});
