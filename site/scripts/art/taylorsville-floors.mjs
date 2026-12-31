// Lets people walk on the grounds of the Taylorsville Utah Temple and up the stairs from 4700 South. The paving lies a little higher than the map's own ground, so without this people would sink into it.
// It writes `floors` in scene.json. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node site/scripts/art/taylorsville-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { inHole, level, LOTWELL, map, mapGround, SEA, SITE, STAIRS, WELL } from "./taylorsville.mjs";
import { inside } from "./temple-kit.mjs";

const file = new URL("../../../places/us/taylorsville/scene.json", import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { abs, hypot, max, round } = Math, { east, north } = mapGround(), WIDE = 1.6, floors = [], at = (x, y, h) => [round((east + x) * 2), round((north + y) * 2), round((SEA + h) * 20) / 10];
/** Drops the spots between which the floor is straight, to within 3 cm. */
const thin = (l) => { if (l.length < 3) return l; const [a, b] = [l[0], l.at(-1)]; let far = 0, k = 0; l.forEach(([x, z], i) => { const d = abs(z - (a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]))); if (d > far) [far, k] = [d, i]; }); return far < 0.03 ? [a, b] : [...thin(l.slice(0, k + 1)).slice(0, -1), ...thin(l.slice(k))]; };
const steps = (x, y) => x > -0.2 && x < 5 && y > 41.6 && y < 53.6;
for (let y = -97.4 + WIDE / 2; y < 63; y += WIDE) {
  let line = [], last = null; const end = () => { if (line.length > 2) floors.push([round(WIDE * 20) / 10, ...thin(line).flatMap(([x, z]) => at(x, y, z))]); line = []; };
  for (let x = -142.5; x <= 74.5; x += 0.5) { const v = inside([x, y], SITE) && !inside([x, y], map.temple) && !inHole(x, y) && !steps(x, y) ? level(x, y) + 0.1 : null; if (v === null || (last !== null && abs(v - last) > 0.35)) end(); if (v !== null) line.push([x, v]); last = v; } end();
}
const [a, b] = STAIRS.flights, X = STAIRS.x, run = (y0, z0, y1, z1) => floors.push([round((STAIRS.wide + 0.4) * 20) / 10, ...at(X, y0, z0), ...at(X, y1, z1)]);
run(41, a.top + 0.08, a.from, a.top + 0.06); run(a.from, a.top + 0.06, a.to, a.low + 0.06); run(a.to, a.low + 0.06, b.from, b.top + 0.06); run(b.from, b.top + 0.06, b.to, b.low + 0.06); run(b.to, b.low + 0.06, 57.2, b.low + 0.06);
// The two stairwells: each flight and landing, so the map doesn't draw its own stairs over the model's.
for (const { floor } of [WELL, LOTWELL]) for (const f of floor.slice(0, 3)) { const [a0, b0, c0, d0] = f, half = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2]], [u, v] = abs(a0[2] - c0[2]) > 0.1 ? [half(a0, b0), half(c0, d0)] : [half(a0, d0), half(b0, c0)], wide = abs(a0[2] - c0[2]) > 0.1 ? hypot(b0[0] - a0[0], b0[1] - a0[1]) : hypot(d0[0] - a0[0], d0[1] - a0[1]); floors.push([round(max(1, wide) * 20) / 10, ...at(u[0], u[1], u[2] + 0.04), ...at(v[0], v[1], v[2] + 0.04)]); }
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
