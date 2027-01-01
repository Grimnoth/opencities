// The black and white "piano key" paving of Lincoln Road in Miami Beach, from Lenox Avenue to Washington Avenue, with the rims of its planters.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/miami-beach-lincoln-road.mjs
// Drawn after openly licensed photos on Wikimedia Commons, listed in places/us/miami-beach/SOURCES.md. The planters are the map's own.
import { ShapeUtils, Vector2 } from "three";
import { along, paver } from "./paving.mjs";

const place = paver("places/us/miami-beach", "miami-beach-lincoln-road.mjs"), { scene } = place;
// The middle of the mall, between the walkways that OpenStreetMap draws along both rows of shops, from Lenox to Washington.
const middle = along([[25.790468, -80.139911], [25.790528, -80.13767], [25.790557, -80.136512], [25.790618, -80.134285], [25.790647, -80.133119], [25.79066, -80.132044]].map(place.flat)), HALF = 8.5, KEY = 0.914, UP = 0.08;

/** The nearest spot of the middle line: how far along it, and how far to its right. Good enough for a street that hardly bends. */
const from = ([x, y]) => { let best = [0, Infinity]; for (let s = 0; s <= middle.long; s += 0.5) { const [a, b] = middle.at(s, 0), d = Math.hypot(x - a, y - b); if (d < Math.abs(best[1])) best = [s, d]; } const [r, t] = middle.at(best[0], 1), [a, b] = middle.at(best[0], 0); return [best[0], (x - a) * (r - a) + (y - b) * (t - b)]; };
const spots = (flat, first) => Array.from({ length: Math.floor((flat.length - first) / 2) }, (_, i) => [flat[first + i * 2] / 2, flat[first + 1 + i * 2] / 2]);

// Where a street with cars crosses, the keys stop at its sidewalk, which the site draws 4 m wide.
const gaps = [];
for (const [wide, ...line] of scene.roads) {
  const p = spots(line, 0);
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b] = [p[i], p[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
    for (let k = 0; k <= n; k++) { const [x, y] = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]; const [p0, p1] = [middle.at(0, 0), middle.at(middle.long, 0)]; if (x < p0[0] - 15 || x > p1[0] + 15 || Math.abs(y - (p0[1] + p1[1]) / 2) > 25) continue; const [s, u] = from([x, y]); if (Math.abs(u) < HALF) gaps.push([s - wide / 2 - 4.5, s + wide / 2 + 4.5]); }
  }
}
const open = (s) => gaps.every(([a, b]) => s < a || s > b), keys = Array.from({ length: Math.floor(middle.long / KEY) }, (_, i) => i).filter((i) => open(i * KEY) && open((i + 1) * KEY)), runs = [];
for (const i of keys) if (runs.at(-1)?.[1] === i) runs.at(-1)[1] = i + 1; else runs.push([i, i + 1]);
const planters = scene.green.map((g) => spots(g, 0)).filter((ring) => ring.every(([x, y]) => { const [a, b] = [middle.at(0, 0), middle.at(middle.long, 0)]; return x > a[0] && x < b[0] && y > a[1] - 30 && y < b[1] + 30; })).map((ring) => ({ ring, spots: ring.map(from) })).filter(({ spots: q }) => q.every(([s, u]) => Math.abs(u) < HALF + 3 && open(s)));
console.log(`${runs.length} blocks with ${keys.length} keys, and ${planters.length} planters.`);

const PIECES = 2, half = middle.long / PIECES;
for (let k = 0; k < PIECES; k++) {
  const mine = (s) => Math.min(PIECES - 1, Math.floor(s / half)) === k;
  await place.model({
    at: middle.at((k + 0.5) * half, 0), id: `lincoln-road-${k + 1}`, name: "Lincoln Road", building: "w1028137797",
    notes: `Half ${k + 1} of ${PIECES} of Lincoln Road's black and white "piano key" paving, from Lenox to Washington Avenue. The pattern is from openly licensed photos on Wikimedia Commons. Each key is taken as 3 feet wide, and the paved middle as 17 m, estimated from people and shopfronts in the photos. The planters stand where OpenStreetMap has them. Their white rims and plants are simple, and lower than the real ones, because people walk across them. Left out: the pavilions, fountains and cafe tables, and the block west of Lenox, which has stone waves.`,
  }, ({ near, far, put }) => {
    const quad = (to, paint, s0, s1, u0, u1, h) => { const c = [[s0, u0], [s1, u0], [s1, u1], [s0, u1]].map(([s, u]) => put(...middle.at(s, u), h)); to.tri(paint, c[0], c[3], c[2]); to.tri(paint, c[0], c[2], c[1]); };
    for (const i of keys) if (mine(i * KEY)) for (let j = 0; j < 4; j++) quad(near, i % 2 ? "concrete #dedbd2" : "concrete #4b4b49", i * KEY, (i + 1) * KEY, -HALF + (HALF / 2) * j, -HALF + (HALF / 2) * (j + 1), UP);
    for (const [a, b] of runs) { const s0 = Math.max(a * KEY, k * half), s1 = Math.min(b * KEY, (k + 1) * half), n = Math.ceil((s1 - s0) / 12); for (let i = 0; i < n; i++) quad(far, "concrete #96948f", s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n, -HALF, HALF, 0.2); }
    for (const { ring, spots: q } of planters) if (mine(q[0][0])) {
      // People can step across a planter, so its plants lie no higher than their shoes.
      const c = ring.map(([x, y]) => new Vector2(x, y)), turn = ShapeUtils.isClockWise(c) ? -1 : 1, rim = 0.25;
      for (const t of ShapeUtils.triangulateShape(c, [])) { const p = t.map((i) => put(...ring[i], 0.12)); near.tri("planting #55713e", ...(turn > 0 ? p : [p[0], p[2], p[1]])); }
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 0.05) return;
        const n = [((b[1] - a[1]) / l) * turn, (-(b[0] - a[0]) / l) * turn], o = (p, m) => [p[0] + n[0] * m, p[1] + n[1] * m], wall = (p, r, h0, h1) => { const v = [put(...p, h0), put(...r, h0), put(...r, h1), put(...p, h1)]; for (const f of [[0, 1, 2], [0, 2, 3]]) near.tri("paint #e8e6df", ...(turn > 0 ? f : [f[0], f[2], f[1]]).map((j) => v[j])); };
        wall(o(a, 0.15), o(b, 0.15), 0, rim); wall(o(b, -0.15), o(a, -0.15), 0.1, rim);
        const v = [put(...o(a, 0.15), rim), put(...o(b, 0.15), rim), put(...o(b, -0.15), rim), put(...o(a, -0.15), rim)];
        for (const f of [[0, 1, 2], [0, 2, 3]]) near.tri("paint #e8e6df", ...(turn > 0 ? f : [f[0], f[2], f[1]]).map((j) => v[j]));
      });
    }
  });
}
for (const [a, b] of runs) for (const u of [-5.6, 0, 5.6]) if ((b - a) * KEY > 7) place.hold(middle, a * KEY + 2.9, b * KEY - 2.9, u, 2.9, UP - 0.015);
place.finish("Paving of Lincoln Road");
