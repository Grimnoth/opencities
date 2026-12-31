// Draws the four old churches of Zurich: Grossmünster, Fraumünster, St. Peter and Predigerkirche.
//   node site/scripts/art/zurich.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as fraumunster, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone. Run it again after "npm run new", which takes the models off the map.
// Walls, eaves, ridges and towers are measured in the national laser scan of 2024 (swissSURFACE3D Raster, 0.5 m, from swisstopo). Windows, ornaments and colors are estimated from openly licensed photos on Wikimedia Commons, which LESSONS.md of the place lists.
// Each church has its own axes: x runs along the nave toward the choir, y to the left of it, and heights count from the ground at its front. All plans are [x, y] in meters.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { bow, box, grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, cos, sin, hypot, abs, max } = Math, LOW = -4;
const GLASS = "glass #39424b", GOLD = "gold #cfa544", BLACK = "paint #24262a", DARK = "slate #45474a";

/** The shared tools, with bars whose faces point outward, as in munich.mjs, and what these churches share. */
function kit() {
  const k = masonry(), { s } = k, unit = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(b.map((v, i) => v - a[i])), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (p, i, j) => p.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(a, x, y), at(a, i, j), at(b, i, j), at(b, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(b, i, j))); s.quad(m, ...c.map(([i, j]) => at(a, i, j)));
  };
  const P = (x, y, h) => [x, h, -y];
  Object.assign(k, {
    P,
    /** A flat piece of roof, seen from above and, where it reaches past a wall, from below. */
    slope(m, ...spots) {
      const q = spots.map((p) => P(...p)), n = cross(q[1].map((v, i) => v - q[0][i]), q[2].map((v, i) => v - q[0][i])), l = n[1] < 0 ? [...q].reverse() : q;
      for (let i = 1; i + 1 < l.length; i++) { s.tri(m, l[0], l[i], l[i + 1]); s.tri(m, ...[l[0], l[i + 1], l[i]].map(([x, h, z]) => [x, h - 0.08, z])); }
    },
    /** A ridge or a hip, covered with its own tiles. */
    edge(m, a, b, w = 0.35) { s.bar(m, P(...a), P(...b), w, 0.2); },
    /** An arched window, dark behind its bars. `lights` is how many parts it has, and `rise` over half its width makes it pointed. */
    window(u, y0, w, h, { rise, lights = 1, deep = 0.45, trim, glass = GLASS, slats = false, lattice = false } = {}) {
      return { u0: u - w / 2, u1: u + w / 2, y0, y1: y0 + h, deep, arch: true, rise: rise ?? w / 2, trim, fill(o, e, f) {
        const top = o.y1 - o.rise, r = w / 2, shape = [[o.u0, y0], [o.u1, y0], ...Array.from({ length: 11 }, (_, i) => { const [a, b] = bow(r, o.rise, 1 - i / 10); return [u + a, top + b]; })];
        k.slab(glass, f, shape, e - 0.05, e);
        for (let i = 1; i < lights; i++) { const x = o.u0 + (w * i) / lights; k.block(trim, f, x - 0.07, x + 0.07, y0, top + o.rise * (rise > r ? 0.45 : 0.6), e, e + 0.16); }
        if (lights > 1) { k.hoop(trim, f, [u, top + o.rise * 0.36], [[w * 0.2, e], [w * 0.2, e + 0.16], [w * 0.12, e + 0.16], [w * 0.12, e]], 12); for (let i = 0; i < lights; i++) k.hoop(trim, f, [o.u0 + (w * (i + 0.5)) / lights, top - 0.1], [[(w / lights) * 0.5, e], [(w / lights) * 0.5, e + 0.14], [(w / lights) * 0.36, e + 0.14], [(w / lights) * 0.36, e]], 8, 0, 0.5); }
        if (slats) for (let y = y0 + 0.3; y < top - 0.2; y += 0.45) k.block(DARK, f, o.u0 + 0.05, o.u1 - 0.05, y, y + 0.12, e, e + 0.12);
        // Slanted bars that cross each other, cut off at the frame.
        if (lattice) for (const d of [-1, 1]) for (let c = -h; c < h * 1.4; c += 1.25) { const spot = (x) => [x, y0 + c + d * (x - u) * 1.15], high = (x) => top + (abs(x - u) < r ? Math.sqrt(max(0, r * r - (x - u) ** 2)) * (o.rise / r) : 0); let from = null, to = null; for (let i = 0; i <= 24; i++) { const x = o.u0 + (w * i) / 24, [, y] = spot(x); if (y >= y0 && y <= high(x)) { from ??= x; to = x; } } if (to > from) s.bar(trim, f.at(...spot(from), e + 0.12), f.at(...spot(to), e + 0.12), 0.17, 0.14); }
      } };
    },
    /** A wall over a whole side, with its openings and a stone frame around each. */
    front(m, f, y0, y1, holes = [], d = 0) {
      const h = f.long / 2;
      k.wall(m, f, -h, h, y0, y1, d, holes.map((o) => ({ ...o, fill: (q, e) => o.fill?.({ ...o, ...q }, e, f) })));
      for (const o of holes) if (o.trim) { const r = (o.u1 - o.u0) / 2, c = (o.u0 + o.u1) / 2, top = o.y1 - o.rise, at = Array.from({ length: 9 }, (_, i) => bow(r, o.rise, i / 8)), out = Array.from({ length: 9 }, (_, i) => bow(r + 0.24, o.rise + 0.24, i / 8)); for (let i = 0; i < 8; i++) s.quad(o.trim, f.at(c + at[i][0], top + at[i][1], d + 0.05), f.at(c + at[i + 1][0], top + at[i + 1][1], d + 0.05), f.at(c + out[i + 1][0], top + out[i + 1][1], d + 0.05), f.at(c + out[i][0], top + out[i][1], d + 0.05)); for (const e of [-1, 1]) k.block(o.trim, f, e < 0 ? o.u0 - 0.24 : o.u1, e < 0 ? o.u0 : o.u1 + 0.24, o.y0, top, d, d + 0.05); k.block(o.trim, f, o.u0 - 0.35, o.u1 + 0.35, o.y0 - 0.22, o.y0, d, d + 0.16); }
    },
    /** A ledge on a side with a row of small round arches hanging under it, as on Romanesque churches. */
    arches(m, f, u0, u1, y, { pitch = 0.95, tall = 0.7, out = 0.16, ledge = true } = {}) {
      const n = max(1, Math.round((u1 - u0) / pitch)), w = (u1 - u0) / n;
      for (let i = 0; i < n; i++) { const c = u0 + (i + 0.5) * w, r = w * 0.36, at = Array.from({ length: 7 }, (_, j) => [c - r * cos((j / 6) * PI), y - tall + 0.28 + r * sin((j / 6) * PI)]); k.pane(m, f, c - w / 2, c - r, y - tall, y, out); k.pane(m, f, c + r, c + w / 2, y - tall, y, out); s.quad(m, f.at(c - w / 2, y - tall, 0), f.at(c - r, y - tall, 0), f.at(c - r, y - tall, out), f.at(c - w / 2, y - tall, out)); s.quad(m, f.at(c + r, y - tall, 0), f.at(c + w / 2, y - tall, 0), f.at(c + w / 2, y - tall, out), f.at(c + r, y - tall, out)); for (let j = 0; j < 6; j++) { s.quad(m, f.at(...at[j], out), f.at(...at[j + 1], out), f.at(at[j + 1][0], y, out), f.at(at[j][0], y, out)); s.quad(m, f.at(...at[j], 0), f.at(...at[j + 1], 0), f.at(...at[j + 1], out), f.at(...at[j], out)); } k.pane(m, f, c - r, c - r, y - tall, y, out); }
      if (ledge) k.block(m, f, u0, u1, y, y + 0.35, 0, out + 0.18);
    },
    /** A clock without a glass, `r` meters from its middle to its rim: a ring with Roman numerals around an open middle. The hands stand at ten past ten. */
    clock(f, [u, y], r, { ring = BLACK, middle, gold = GOLD, inner = 0.68, d = 0.2, open = false } = {}) {
      const at = (a, q, o) => f.at(u + q * r * sin(a), y + q * r * cos(a), o), disc = (m, q, o, n = 40) => { for (let i = 0; i < n; i++) s.tri(m, f.at(u, y, o), at(((i + 1) / n) * 2 * PI, q, o), at((i / n) * 2 * PI, q, o)); };
      if (!open) disc(ring, 1, d); k.hoop(gold, f, [u, y], [[r * 1.02, 0], [r * 1.02, d + 0.06], [r * 0.975, d + 0.06], [r * 0.975, d]], 40); if (!open) disc(middle, inner, d + 0.03); k.hoop(gold, f, [u, y], [[r * (inner + 0.02), d], [r * (inner + 0.02), d + 0.08], [r * (inner - 0.02), d + 0.08], [r * (inner - 0.02), d]], 40);
      const line = (a, [x0, q0], [x1, q1], w, m = gold, o = d + 0.07) => { const p = (x, q) => [x * cos(a) + q * sin(a), q * cos(a) - x * sin(a)], [b, c] = [p(x0, q0), p(x1, q1)], l = hypot(c[0] - b[0], c[1] - b[1]), n = [(-(c[1] - b[1]) / l) * (w / 2), ((c[0] - b[0]) / l) * (w / 2)], e = ([i, j], g) => f.at(u + (i + g * n[0]) * r, y + (j + g * n[1]) * r, o); s.quad(m, e(b, -1), e(c, -1), e(c, 1), e(b, 1)); };
      const lo = inner + 0.05, hi = 0.94, NUMBERS = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
      NUMBERS.forEach((text, i) => {
        const wide = [...text].map((c) => (c === "I" ? 0.055 : 0.13)), a = (i / 12) * 2 * PI; let x = -wide.reduce((p, q) => p + q, 0) / 2;
        [...text].forEach((c, j) => { const w = wide[j], m = x + w / 2, e = w * 0.36; if (c === "I") line(a, [m, lo], [m, hi], 0.032); if (c === "V") { line(a, [m - e, hi], [m, lo], 0.036); line(a, [m + e, hi], [m, lo], 0.022); } if (c === "X") { line(a, [m - e, hi], [m + e, lo], 0.036); line(a, [m + e, hi], [m - e, lo], 0.022); } x += w; });
      });
      line((10 / 60) * 2 * PI, [0, -0.16], [0, 0.86], 0.04, gold, d + 0.2); line(((10 + 1 / 6) / 12) * 2 * PI, [0, -0.12], [0, 0.56], 0.065, gold, d + 0.16); k.hoop(gold, f, [u, y], [[r * 0.06, d], [r * 0.05, d + 0.24], [0.001, d + 0.24]], 12);
    },
    /** A small dormer on a roof: a dark opening under its own little roof, looking along [dx, dy]. */
    dormer(roof, x, y, h, [dx, dy], w = 1.2, tall = 1.1, deep = 1.5) {
      const t = [-dy, dx], q = (a, b, z) => [x + t[0] * a + dx * b, y + t[1] * a + dy * b, h + z], r = w / 2;
      s.quad("wood #54362a", P(...q(-r, 0, 0)), P(...q(r, 0, 0)), P(...q(r, 0, tall)), P(...q(-r, 0, tall)));
      for (const e of [-1, 1]) { k.slope(roof, q(e * (r + 0.2), 0.25, tall - 0.1), q(0, 0.25, tall + 0.6), q(0, -deep, tall + 0.6), q(e * (r + 0.2), -deep, tall - 0.1)); const c = [P(...q(e * r, 0, 0)), P(...q(e * r, 0, tall)), P(...q(e * r, -deep, tall)), P(...q(e * r, -deep, 0))]; s.quad("wood #54362a", ...(e < 0 ? c : [...c].reverse())); }
      s.tri("wood #54362a", P(...q(-r, 0, tall)), P(...q(r, 0, tall)), P(...q(0, 0, tall + 0.6)));
    },
    /** Posts and rails on a side. */
    railing(m, f, u0, u1, y0, y1, d) { k.block(m, f, u0, u1, y0, y0 + 0.35, d - 0.25, d); k.block(m, f, u0, u1, y1 - 0.3, y1, d - 0.3, d + 0.05); k.row(m, f, u0, u1, 0.62, 0.3, y0 + 0.35, y1 - 0.3, d - 0.2, d - 0.05);
      const back = (a, b, y2, y3, e) => s.quad(m, f.at(b, y2, e), f.at(a, y2, e), f.at(a, y3, e), f.at(b, y3, e)), n = max(1, Math.round((u1 - u0) / 0.62)), w = (u1 - u0) / n; back(u0, u1, y0, y0 + 0.35, d - 0.25); back(u0, u1, y1 - 0.3, y1, d - 0.3); for (let i = 0; i < n; i++) back(u0 + (i + 0.5) * w - 0.15, u0 + (i + 0.5) * w + 0.15, y0 + 0.35, y1 - 0.3, d - 0.2); },
    eight: (x, y, r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * PI; return [x + (r / cos(PI / 8)) * cos(a), y + (r / cos(PI / 8)) * sin(a)]; }),
  });
  return k;
}

function grossmunster() {
  const k = kit(), { s, P } = k, WALL = "ashlar #b9b09b", TOWER = "flood #b9b09b", TRIM = "stone #c4bba7", CROWN = "stone #c9c8c1", DOME = "lead #7b7d80", ROOF = "tile #75604f", CLAY = "tile #7b6252";
  const ridge = 28.8, mid = -6.8, at = (y) => ridge - abs(y - mid) * 1.02;
  // ---- The two towers ----
  const LEVELS = [8, 15.8, 26, 34.2, 40.1];
  for (const south of [true, false]) {
    const plan = south ? box(-25.3, -16.9, -19.7, -11.3) : box(-25.3, -16.9, -1.7, 6.7), c = [(plan[0][0] + plan[1][0]) / 2, (plan[0][1] + plan[2][1]) / 2], fs = sides(plan), open = south ? [0, 3] : [2, 3];
    fs.forEach((f, i) => {
      const seen = open.includes(i), h = f.long / 2, holes = [k.window(0, 27.9, 2.5, 5, { rise: 2.3, lights: 2, deep: 0.8, trim: TRIM, slats: true }), k.window(0, 35.7, 1.8, 3.4, { rise: 1.6, lights: 2, deep: 0.7, trim: TRIM, slats: true })];
      if (seen) for (const y of [10.4, 18.4]) holes.push({ u0: -0.2, u1: 0.2, y0: y, y1: y + 2.6, deep: 0.5, fill: (o, e, g) => k.pane(BLACK, g, o.u0, o.u1, o.y0, o.y1, e) });
      if (seen) holes.push(k.window(0, 4.1, 1, 2.7, { deep: 0.6, trim: TRIM }));
      k.front(TOWER, f, LOW, 40.1, holes);
      // The flat strips at the corners, with small arches between them.
      for (const e of [-1, 1]) k.block(TOWER, f, e < 0 ? -h : h - 1.05, e < 0 ? -h + 1.05 : h, LOW, 26, 0, 0.16);
      for (const y of LEVELS.slice(0, 3)) k.arches(TRIM, f, -h + 1.05, h - 1.05, y - 0.35, { out: 0.14 });
      for (const y of [33.9, 39.8]) k.arches(TRIM, f, -h + 1.3, h - 1.3, y - 0.35, { pitch: 0.62, tall: 0.6, out: 0.12, ledge: false });
      // Above, bundles of thin shafts under small gables.
      for (const [y0, y1] of [[26.3, 33.4], [34.5, 39.3]]) for (const e of [-1, 1]) {
        const u = e * (h - 0.62); k.block(TOWER, f, u - 0.62, u + 0.62, y0, y1 - 0.9, 0, 0.22); for (const o of [-0.4, 0, 0.4]) k.block(TRIM, f, u + o - 0.09, u + o + 0.09, y0, y1 - 0.9, 0.2, 0.42);
        k.slab(TRIM, f, [[u - 0.7, y1 - 0.9], [u + 0.7, y1 - 0.9], [u + 0.22, y1 - 0.2], [u, y1 + 0.6], [u - 0.22, y1 - 0.2]], 0, 0.45);
      }
      // The stone panels under the bell windows.
      for (const [y, w] of [[26.4, 3], [34.6, 2.2]]) { k.block(TRIM, f, -w / 2, w / 2, y, y + 0.16, 0, 0.3); k.block(TRIM, f, -w / 2, w / 2, y + 0.9, y + 1.1, 0, 0.34); for (let j = 0; j < 5; j++) { const a = -w / 2 + (w * j) / 5, b = a + w / 5; s.bar(TRIM, f.at(a, y + 0.16, 0.16), f.at(b, y + 0.9, 0.16), 0.1); s.bar(TRIM, f.at(b, y + 0.16, 0.16), f.at(a, y + 0.9, 0.16), 0.1); } }
    });
    for (const y of LEVELS.slice(0, 4)) k.ledge(TRIM, plan, [[0.1, y - 0.1], [0.42, y + 0.12], [0.42, y + 0.28], [0.1, y + 0.5]]);
    k.ledge(TRIM, plan, [[0.1, 39.7], [0.65, 40.1], [0.65, 40.4], [0.3, 40.5]]); k.lid(TRIM, grow(plan, 0.6), 40.45);
    for (const f of sides(grow(plan, 0.32))) { const h = f.long / 2; k.railing(TRIM, f, -h + 0.5, h - 0.5, 40.45, 42.3, 0); for (const e of [-1, 1]) k.block(TRIM, f, e < 0 ? -h : h - 0.6, e < 0 ? -h + 0.6 : h, 40.4, 42.5, -0.6, 0.06); }
    // The crown of 1787: eight sides that lean in, with pointed panels between ribs, under a dome.
    const R = [[3.35, 40.45], [3.3, 45], [3.12, 47.6], [2.86, 49.4]], half = (y) => { for (let i = 1; i < R.length; i++) if (y <= R[i][1]) return R[i - 1][0] + ((R[i][0] - R[i - 1][0]) * (y - R[i - 1][1])) / (R[i][1] - R[i - 1][1]); return R.at(-1)[0]; };
    s.skin(CROWN, R.map(([r, y]) => lift(k.eight(...c, r), y)), { cap: false });
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * 2 * PI, b = (i / 8) * 2 * PI, rib = (y, o = 0) => { const r = half(y) / cos(PI / 8) + o; return P(c[0] + r * cos(a), c[1] + r * sin(a), y); }, face = (x, y, o = 0.05) => { const r = half(y) + o; return P(c[0] + r * cos(b) - x * sin(b), c[1] + r * sin(b) + x * cos(b), y); };
      for (const [p, q] of [[40.5, 45], [45, 47.6], [47.6, 49.5]]) s.bar(CROWN, rib(p, 0.1), rib(q, 0.1), 0.42, 0.5);
      s.quad("lead #a3a6a6", face(-0.62, 41.4), face(0.62, 41.4), face(0.62, 46), face(-0.62, 46)); s.tri("lead #a3a6a6", face(-0.62, 46), face(0.62, 46), face(0, 47.3));
      for (const e of [-1, 1]) { s.bar(CROWN, face(e * 0.72, 41.2, 0.1), face(e * 0.72, 46, 0.1), 0.16, 0.2); s.bar(CROWN, face(e * 0.98, 45.6, 0.16), face(e * 0.42, 47.4, 0.2), 0.18, 0.24); s.bar(CROWN, face(e * 0.42, 47.4, 0.2), face(0, 49.2, 0.26), 0.16, 0.2); }
      s.bar(CROWN, face(-1.05, 49.5, 0.12), face(1.05, 49.5, 0.12), 0.24, 0.3); s.bar(CROWN, face(-1.05, 50.8, -0.02), face(1.05, 50.8, -0.02), 0.22, 0.26);
      for (const e of [-1, 0, 1]) { s.bar(CROWN, face(e * 0.7 - 0.33, 49.6, 0.06), face(e * 0.7 + 0.33, 50.7, 0), 0.11); s.bar(CROWN, face(e * 0.7 + 0.33, 49.6, 0.06), face(e * 0.7 - 0.33, 50.7, 0), 0.11); }
    }
    s.skin(DOME, [[2.86, 49.4], [2.74, 50.8]].map(([r, y]) => lift(k.eight(...c, r), y)), { cap: false });
    k.turned(DOME, ...c, [[2.86, 50.8], [2.78, 52], [2.5, 53.3], [2.02, 54.6], [1.4, 55.7], [0.7, 56.4], [0.28, 56.8]], 24);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, l = [[2.92, 50.8], [2.84, 52], [2.56, 53.3], [2.08, 54.6], [1.46, 55.7], [0.76, 56.4]]; for (let j = 0; j + 1 < l.length; j++) s.bar(DOME, P(c[0] + l[j][0] * cos(a), c[1] + l[j][0] * sin(a), l[j][1]), P(c[0] + l[j + 1][0] * cos(a), c[1] + l[j + 1][0] * sin(a), l[j + 1][1]), 0.14); }
    k.turned(CROWN, ...c, [[0.3, 56.6], [0.16, 57.6], [0.14, 59]], 8); k.turned(GOLD, ...c, [[0.15, 59], [0.5, 59.4], [0.55, 59.8], [0.2, 60.3], [0.32, 60.6], [0.1, 61], [0.05, 62]], 8);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * PI + PI / 4; k.turned(GOLD, c[0] + 0.6 * cos(a), c[1] + 0.6 * sin(a), [[0.02, 59.1], [0.16, 59.4], [0.1, 59.9], [0.02, 60.3]], 6); }
    // Charlemagne sits high on the south tower and looks toward the lake.
    if (south) { const f = fs[0]; k.block(TRIM, f, -0.8, 0.8, 23.4, 23.8, 0, 1.2); k.block(TRIM, f, -0.5, 0.5, 22.7, 23.4, 0, 0.8); k.turned(TRIM, c[0], plan[0][1] - 0.65, [[0.62, 23.8], [0.6, 24.8], [0.42, 25.5], [0.38, 26.1], [0.16, 26.3], [0.24, 26.6], [0.2, 26.9]], 8); k.turned(GOLD, c[0], plan[0][1] - 0.65, [[0.26, 26.85], [0.3, 27.1], [0.02, 27.15]], 8); }
  }
  // ---- The front between them ----
  { const [f] = sides([[-25.1, -1.7], [-25.1, -11.3], [-17, -11.3], [-17, -1.7]]), h = f.long / 2;
    k.front(WALL, f, LOW, 21.5, [k.window(0, 10.8, 3.3, 7.9, { lattice: true, deep: 0.7, trim: TRIM }), k.window(-2.5, 3.6, 1.2, 3.6, { deep: 0.6, trim: TRIM }), k.window(2.5, 3.6, 1.2, 3.6, { deep: 0.6, trim: TRIM })]);
    k.arches(TRIM, f, -h, h, 7.65); k.arches(TRIM, f, -h, -2.3, 15.45); k.arches(TRIM, f, 2.3, h, 15.45); k.arches(TRIM, f, -h, h, 21, { ledge: false }); k.block(TRIM, f, -h, h, 21.1, 21.5, 0, 0.4);
    k.slope(ROOF, [-25.7, -1.7, 21.45], [-25.7, -11.3, 21.45], [-16.8, -11.3, 25.3], [-16.8, -1.7, 25.3]); }
  // ---- Nave, choir and aisles ----
  const EAVE = at(0.3), n0 = -16.9, n1 = 20.7, n2 = 29.8, nave = box(n0, n1, -13.4, 0.3), choir = box(n1, n2, -12.5, -2.2);
  const [ns, , nn] = sides(nave), pairs = (f, from, to, y0, y1) => { const out = []; for (let i = 0; i < 6; i++) { const u = from + ((to - from) * (i + 0.5)) / 6; for (const e of i % 5 ? [-0.85, 0.85] : [0]) out.push(k.window(u + e, y0, 1, y1 - y0, { deep: 0.4 })); } return out; };
  for (const f of [ns, nn]) { k.front(WALL, f, 12, EAVE, pairs(f, -f.long / 2 + 1, f.long / 2 - 1, 16.9, 20.1)); for (let i = 0; i < 6; i++) { const w = f.long / 6; k.arches(TRIM, f, -f.long / 2 + i * w + 0.35, -f.long / 2 + (i + 1) * w - 0.35, EAVE - 0.25, { pitch: 0.8, tall: 0.6, ledge: false }); k.block(WALL, f, -f.long / 2 + i * w - 0.3, -f.long / 2 + i * w + 0.3, 14, EAVE, 0, 0.16); } }
  for (const [e, f] of [[-1, sides(choir)[0]], [1, sides(choir)[2]]]) { k.front(WALL, f, LOW, at(e < 0 ? -12.5 : -2.2), [k.window(0, 14, 1.1, 5, { trim: TRIM })]); k.arches(TRIM, f, -f.long / 2 + 0.6, f.long / 2 - 0.6, at(e < 0 ? -12.5 : -2.2) - 0.3, { ledge: false }); }
  // The flat east end, with three tall windows, a slit and a cross in the gable.
  { const f = sides(choir)[1], h = f.long / 2;
    k.front(WALL, f, LOW, 21.8, [k.window(0, 8, 1.7, 11, { deep: 0.7, trim: TRIM }), k.window(-2.5, 8, 1.3, 9.4, { deep: 0.7, trim: TRIM }), k.window(2.5, 8, 1.3, 9.4, { deep: 0.7, trim: TRIM }), k.window(-2.2, 1.2, 1, 1.7, { deep: 0.6, trim: TRIM }), k.window(2.2, 1.2, 1, 1.7, { deep: 0.6, trim: TRIM })]);
    const low = at(-12.5), top = [[-h, 21.8], [h, 21.8], [h, at(-2.2)], [mid + 7.35, ridge + 0.3], [-h, low]]; k.slab(WALL, f, top, -0.5, 0); k.arches(TRIM, f, -h + 0.8, h - 0.8, 6.9); k.arches(TRIM, f, -h + 0.8, h - 0.8, 21.2);
    for (const e of [-1, 1]) k.block(WALL, f, e < 0 ? -h : h - 0.8, e < 0 ? -h + 0.8 : h, LOW, 21.8, 0, 0.18);
    k.pane(BLACK, f, 0.3, 0.8, 22.8, 25, 0.03); k.pane(BLACK, f, 0.43, 0.67, 26.1, 27.5, 0.03); k.pane(BLACK, f, 0, 1.1, 26.7, 26.95, 0.03); }
  // The long roof, its gable over the front,.
  for (const [y, from, to] of [[0.75, n0 + 0.02, n1], [-13.85, n0 + 0.02, n1], [-1.8, n1, n2 + 0.35], [-12.95, n1, n2 + 0.35]]) k.slope(CLAY, [from, y, at(y)], [to, y, at(y)], [to, mid, ridge], [from, mid, ridge]);
  k.edge(CLAY, [n0, mid, ridge + 0.08], [n2 + 0.35, mid, ridge + 0.08]); for (const y of [0.5, -13.6]) k.edge("copper #5b5a52", [n0, y, at(y) - 0.25], [n1, y, at(y) - 0.25], 0.22);
  { const [f] = sides([[n0, 0.3], [n0, -13.4], [n1, -13.4], [n1, 0.3]]), c = f.long / 2; k.slab("ashlar #9d8577", f, [[-c, EAVE], [c, at(-13.4)], [0.3, ridge]], -0.4, 0); k.pane(BLACK, f, -0.35, 0.95, 25.7, 27.3, 0.03); }
  { const f = sides(box(n1 - 0.4, n1, -13.4, 0.3))[1]; for (const [a, b] of [[-13.4, -12.5], [-2.2, 0.3]]) { const m = -6.55; k.slab(WALL, f, [[a - m, LOW], [b - m, LOW], [b - m, at(b)], [a - m, at(a)]], -0.4, 0); } }
  // Aisles under leaning roofs: five bays on the south side, with a portal in the second.
  const aisle = (f, y, bays, door) => { const holes = [], w = f.long / bays; for (let i = 0; i < bays; i++) { const u = -f.long / 2 + (i + 0.5) * w; holes.push(k.window(u, 9.2, 1.1, 3.6, { deep: 0.4 })); if (i === door) holes.push(k.window(u, 5.6, 1.1, 1.1, { deep: 0.4 }), k.window(u, 0, 1.9, 4.4, { deep: 0.9, trim: TRIM, glass: "wood #3f342b" })); else holes.push(k.window(u, 2.6, 1.1, 4.1, { deep: 0.4 })); } k.front(WALL, f, LOW, y, holes); for (let i = 0; i <= bays; i++) k.block(WALL, f, Math.max(-f.long / 2, -f.long / 2 + i * w - 0.3), Math.min(f.long / 2, -f.long / 2 + i * w + 0.3), LOW, y, 0, 0.18); for (let i = 0; i < bays; i++) k.arches(TRIM, f, -f.long / 2 + i * w + 0.3, -f.long / 2 + (i + 1) * w - 0.3, 7.65); k.block(TRIM, f, -f.long / 2, f.long / 2, y - 0.3, y, 0, 0.35); };
  const sa = box(n0, 10.6, -19.8, -13.4), na = box(n0, 4.6, 0.3, 6.3);
  aisle(sides(sa)[0], 13.7, 5, 1); aisle(sides(na)[2], 13.8, 4, 2);
  k.slope(ROOF, [n0, -20.2, 13.6], [10.8, -20.2, 13.6], [10.8, -13.4, 16.2], [n0, -13.4, 16.2]); k.slope(ROOF, [n0, 6.8, 13.7], [4.8, 6.8, 13.7], [4.8, 0.3, 16.1], [n0, 0.3, 16.1]);
  for (const [f, a, b] of [[sides(sa)[1], 13.7, 16.1], [sides(na)[1], 16, 13.8]]) k.slab(WALL, f, [[-f.long / 2, LOW], [f.long / 2, LOW], [f.long / 2, b], [-f.long / 2, a]], -0.4, 0);
  // The chapels beside the choir, and the round end of the southern one.
  const sc = box(10.6, 24.6, -20, -12.6), nc = box(4.6, n1, 0.3, 3.7); k.front(WALL, sides(sc)[0], LOW, 9.3, [-4.2, 0, 4.2].map((u) => k.window(u, 3, 1.1, 4.4, { trim: TRIM }))); k.arches(TRIM, sides(sc)[0], -7, 7, 8.9, { ledge: false }); k.slope(ROOF, [10.6, -20.4, 9.2], [24.9, -20.4, 9.2], [24.9, -12.6, 12.4], [10.6, -12.6, 12.4]);
  { const f = sides(sc)[1], h = f.long / 2; k.slab(WALL, f, [[-h, LOW], [h, LOW], [h, 12.3], [-h, 9.3]], -0.5, 0); k.pane(BLACK, f, 0.5, 0.7, 9.6, 10.4, 0.03); k.pane(BLACK, f, 0.25, 0.95, 9.9, 10.1, 0.03); k.arches(TRIM, f, -h, h, 7.4, { ledge: false }); }
  { const N = 12, r = 3.2, c = [24.5, -16.1], q = Array.from({ length: N + 1 }, (_, i) => { const a = -PI / 2 + (i / N) * PI; return [c[0] + r * cos(a), c[1] + r * sin(a)]; }), all = sides([...q, c]).slice(0, N); all.forEach((f, i) => { k.pane(WALL, f, -f.long / 2, f.long / 2, LOW, 6.9, 0); k.arches(TRIM, f, -f.long / 2, f.long / 2, 6.5, { pitch: 0.85 }); if (i === 6) k.pane(BLACK, f, -0.35, 0.35, 3.6, 5.4, 0.03); }); for (let i = 0; i < N; i++) { const o = (p) => [c[0] + (p[0] - c[0]) * 1.12, c[1] + (p[1] - c[1]) * 1.12, 6.85]; k.slope("tile #8a8478", o(q[i]), o(q[i + 1]), [c[0], c[1], 9.3]); } }
  k.front(WALL, sides(nc)[2], LOW, 16.1, []); k.slab(WALL, sides(nc)[1], [[-1.7, LOW], [1.7, LOW], [1.7, 16.1], [-1.7, 17.4]], -0.4, 0); k.slope(ROOF, [4.6, 4, 16], [n1 + 0.2, 4, 16], [n1 + 0.2, 0.3, 17.5], [4.6, 0.3, 17.5]);
  // The slim red spire over the choir.
  { const c = [22, mid], RED = "paint #8e2a2f", WOOD = "paint #7d6a48", e = (r, y) => lift(k.eight(...c, r), y); s.skin(RED, [e(1.05, 27.6), e(1.05, 30.4)]); s.skin(WOOD, [e(1.3, 30.4), e(1.3, 30.8)]); s.skin(BLACK, [e(0.7, 30.8), e(0.7, 33.6)]); s.skin(WOOD, [e(1.2, 33.4), e(1.3, 33.8)]);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, b = (i / 8) * 2 * PI, q = (r, y, w = a) => P(c[0] + r * cos(w), c[1] + r * sin(w), y); s.bar(WOOD, q(1.2, 30.8), q(1.2, 33.5), 0.2); s.bar(WOOD, q(1.2, 31.7), q(1.2, 31.7, a + PI / 4), 0.12); s.tri(RED, q(1.3, 33.8, b - PI / 8), q(1.3, 33.8, b + PI / 8), q(1.05, 35.6, b)); k.turned(GOLD, c[0] + 1.15 * cos(b), c[1] + 1.15 * sin(b), [[0.03, 35.3], [0.14, 35.6], [0.03, 35.9]], 6); k.turned(GOLD, c[0] + 1.35 * cos(a), c[1] + 1.35 * sin(a), [[0.03, 33.6], [0.16, 34], [0.03, 34.5]], 6); }
    s.skin(RED, [e(1.2, 33.8), e(0.8, 36.6), e(0.55, 41), e(0.3, 47), e(0.08, 52.6)]); k.turned(GOLD, ...c, [[0.05, 52.5], [0.24, 52.9], [0.05, 53.3], [0.04, 55.6]], 8); s.bar(GOLD, P(c[0] - 0.1, c[1], 55), P(c[0] + 0.8, c[1], 55), 0.05, 0.45); }
  return k;
}

function fraumunster() {
  const k = kit(), { s, P } = k, WALL = "ashlar #bdb5a3", TOWER = "flood #a69d8b", TRIM = "stone #c9c1b0", ROOF = "tile #77604f", HIP = "tile #97563f", GREEN = "copper #67ab9c", mid = -4;
  // ---- The tower, with a clock on each side that reaches up into the copper ----
  const plan = box(2, 10.4, 1.4, 9.8), c = [6.2, 5.6], gable = [[-4.2, 37.6], [4.2, 37.6], [3.3, 38.9], [2.4, 40.6], [1.6, 42.4], [0.85, 44.4], [0.35, 46.2], [0, 47.2], [-0.35, 46.2], [-0.85, 44.4], [-1.6, 42.4], [-2.4, 40.6], [-3.3, 38.9], [-4.2, 37.6]];
  sides(plan).forEach((f, i) => {
    const slit = (y) => ({ u0: -0.17, u1: 0.17, y0: y, y1: y + 1.8, deep: 0.5, fill: (o, e, g) => k.pane(BLACK, g, o.u0, o.u1, o.y0, o.y1, e) }), seen = [slit(21.4)]; if (i === 2) seen.push(slit(4.5), slit(10.5), slit(15.5)); if (i === 1) seen.push(slit(14.5));
    k.front(TOWER, f, LOW, 37.6, [k.window(0, 28.2, 2.1, 5.6, { rise: 1.8, lights: 2, deep: 0.8, trim: TRIM, slats: true }), ...seen]);
    k.slab(TOWER, f, gable.slice(0, -1), -0.35, 0); k.clock(f, [0, 38.5], 2.95, { middle: "stone #a39a88", inner: 0.7 });
    // Each gable's roof runs straight back into the spire.
    for (let j = 0; j + 1 < gable.length; j++) if (j > 0) { const a = gable[j], b = gable[j + 1]; s.bar(GREEN, f.at(...a, 0.02), f.at(...b, 0.02), 0.3, 0.45); s.quad(GREEN, f.at(...a, -4.1), f.at(...b, -4.1), f.at(...b, 0.1), f.at(...a, 0.1)); }
  });
  for (const y of [8.6, 18, 26]) k.ledge(TRIM, plan, [[0, y - 0.1], [0.28, y + 0.1], [0.28, y + 0.25], [0, y + 0.45]]);
  // The spire has eight sides.
  const ring = (w, r, y) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, q = Math.max(abs(cos(a)), abs(sin(a))), z = Math.max(...Array.from({ length: 8 }, (_, j) => cos(a - ((j + 0.5) / 8) * 2 * PI))); const d = w ? w / q : r / z; return P(c[0] + d * cos(a), c[1] + d * sin(a), y); });
  s.skin(GREEN, [ring(0, 2.5, 39), ring(0, 2.3, 44.6), ring(0, 2.12, 47.6), ring(0, 1.95, 50), ring(0, 1.5, 54.6), ring(0, 1.05, 60), ring(0, 0.7, 66), ring(0, 0.38, 72.4), ring(0, 0.08, 78.6)]);
  k.turned(GOLD, ...c, [[0.05, 77.9], [0.26, 78.2], [0.26, 78.5], [0.05, 78.8], [0.04, 80]], 8); s.bar(GOLD, P(c[0] - 0.1, c[1], 79.5), P(c[0] + 0.9, c[1], 79.5), 0.05, 0.5);
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = (o, z) => P(c[0] + x * o, c[1] + y * o, z); s.bar(GREEN, q(4.1, 37.7), q(4.8, 37.4), 0.4, 0.45); s.bar(GREEN, q(4.8, 37.4), q(5.15, 38), 0.35, 0.4); s.bar(GREEN, q(4.4, 37.7), q(4.75, 38.7), 0.2, 0.25); }
  // ---- Choir and transept, under steep tiled roofs ----
  const hang = 0.45, C = { x0: 8, x1: 20.4, y0: -12.6, y1: 2.6, eave: 19, top: 26.6 }, T = { x0: -8.7, x1: 10.4, y0: -19.2, y1: 10.6, eave: 19.1, top: 27.4 }, tx = 0.9;
  { const [f0, f1, f2] = sides(box(C.x0, C.x1, C.y0, C.y1)), h = f1.long / 2, tall = (u, y1) => k.window(u, 3.6, 1.35, y1 - 3.6, { deep: 0.6, trim: TRIM });
    k.front(WALL, f1, LOW, C.eave, [tall(-3, 14), tall(0, 16.4), tall(3, 14)]); k.arches(TRIM, f1, -h + 1.4, h - 1.4, 18.3, { ledge: false }); for (const f of [f0, f2]) { k.front(WALL, f, LOW, C.eave, [k.window(3.2, 10.6, 0.9, 4.2, { trim: TRIM })]); k.arches(TRIM, f, -f.long / 2 + 0.6, f.long / 2 - 1.4, 18.3, { ledge: false }); }
    for (const e of [-1, 1]) { k.block(WALL, f1, e < 0 ? -h : h - 1.3, e < 0 ? -h + 1.3 : h, LOW, C.eave, 0, 0.2); k.slab(WALL, f1, e < 0 ? [[-h - 0.2, LOW], [-h + 1.3, LOW], [-h + 1.3, 9], [-h - 0.2, 9]] : [[h - 1.3, LOW], [h + 0.2, LOW], [h + 0.2, 9], [h - 1.3, 9]], 0, 0.35); }
    k.ledge(TRIM, box(C.x0, C.x1, C.y0, C.y1), [[0, 18.6], [0.4, 18.95], [0.4, 19.1]]);
    const [x1, y0, y1, e] = [C.x1 + hang, C.y0 - hang, C.y1 + hang, C.eave], tip = [15.6, (C.y0 + C.y1) / 2, C.top], back = [tx, (C.y0 + C.y1) / 2, C.top]; k.slope(ROOF, [x1, y0, e], [x1, y1, e], tip); k.slope(ROOF, [tx, y0, e], [x1, y0, e], tip, back); k.slope(ROOF, [x1, y1, e], [tx, y1, e], back, tip); for (const y of [y0, y1]) k.edge(HIP, [x1, y, e + 0.05], [...tip.slice(0, 2), C.top + 0.08]); k.edge(HIP, tip, back);
    for (const y of [-7.6, -2.4]) k.dormer(ROOF, 18.4, y, 21.6, [1, 0]); for (const [y, d] of [[-9.4, -1], [-0.7, 1]]) k.dormer(ROOF, 14, y, 22.4, [0, d]); }
  { const b = box(T.x0, T.x1, T.y0, T.y1), [f0, f1, f2, f3] = sides(b), rose = { deep: 0.5, trim: TRIM }; k.front(WALL, f0, LOW, T.eave, [k.window(0, 14.6, 1, 2.4, rose)]); k.front(WALL, f1, LOW, T.eave, []); k.front(WALL, f2, LOW, T.eave, [k.window(4.2, 6.5, 4.2, 9.6, { rise: 3.4, lights: 3, deep: 0.7, trim: TRIM }), k.window(4.2, -0.3, 3, 4.6, { rise: 2.2, deep: 0.8, trim: TRIM, glass: "wood #3b332c" })]); k.front(WALL, f3, 9, T.eave, []);
    for (const f of [f0, f1, f2]) k.arches(TRIM, f, -f.long / 2 + 0.6, f.long / 2 - 0.6, 18.4, { ledge: false }); k.ledge(TRIM, b, [[0, 18.7], [0.4, 19.05], [0.4, 19.2]]);
    const [x0, x1, y0, y1, e] = [T.x0 - hang, T.x1 + hang, T.y0 - hang, T.y1 + hang, T.eave], a = [tx, y0 + 7.6, T.top], d = [tx, y1 - 7.4, T.top]; k.slope(ROOF, [x0, y0, e], [x1, y0, e], a); k.slope(ROOF, [x0, y1, e], [x1, y1, e], d); k.slope(ROOF, [x0, y0, e], [x0, y1, e], d, a); k.slope(ROOF, [x1, y0, e], [x1, y1, e], d, a);
    for (const [p, q] of [[[x0, y0], a], [[x1, y0], a], [[x0, y1], d], [[x1, y1], d]]) k.edge(HIP, [...p, e + 0.05], q); k.edge(HIP, a, d); k.dormer(ROOF, tx, -17, 21.4, [0, -1]); k.dormer(ROOF, 6.6, -14.4, 22, [1, 0]); }
  // ---- The nave and its aisles ----
  { const w = 7, top = 27.3, eave = 19.6, x0 = -38.6, x1 = T.x0, b = box(x0, x1, mid - w, mid + w), [f0, , f2, f3] = sides(b), h = f0.long / 2, bays = 6, many = (y, l, wd, rise) => Array.from({ length: bays }, (_, i) => k.window(-h + (2 * h * (i + 0.5)) / bays, y, wd, l, { rise, lights: 2, deep: 0.5, trim: TRIM }));
    for (const f of [f0, f2]) { k.front(WALL, f, 9, eave, many(14.4, 4.2, 2, 1.7)); k.block(TRIM, f, -h, h, eave - 0.3, eave, 0, 0.35); }
    // The front of 1912, with one large window over a door.
    k.front(WALL, f3, LOW, eave, [k.window(0, 7.6, 4.4, 10.6, { rise: 3.8, lights: 4, deep: 0.8, trim: TRIM }), k.window(0, -0.3, 2.8, 5, { rise: 2, deep: 0.9, trim: TRIM, glass: "wood #3b332c" })]); k.slab(WALL, f3, [[-w, eave], [w, eave], [0, top + 0.5]], -0.5, 0); for (let i = -4; i <= 4; i++) { const y1 = 25.6 - abs(i) * 0.95; k.slab(DARK, f3, [[i * 0.95 - 0.2, 20.4], [i * 0.95 + 0.2, 20.4], [i * 0.95 + 0.2, y1 - 0.4], [i * 0.95, y1], [i * 0.95 - 0.2, y1 - 0.4]], 0, 0.04); }
    for (const e of [-1, 1]) { s.bar(TRIM, f3.at(e * (w + 0.3), eave - 0.1, -0.2), f3.at(0, top + 0.5, -0.2), 0.7, 0.3); k.block(WALL, f3, e * (w - 0.7) - 0.7, e * (w - 0.7) + 0.7, LOW, 16.5, 0, 0.7); k.slope(ROOF, [x0 + 0.3, mid + e * (w + hang), eave - 0.1], [x1 + 5, mid + e * (w + hang), eave - 0.1], [tx, mid, top], [x0 + 0.3, mid, top]); }
    k.edge(HIP, [x0 + 0.3, mid, top + 0.08], [tx, mid, top + 0.08]);
    for (const [y0, y1, low, high, side] of [[mid + w, 7.7, 10.7, 13.6, 2], [-17, mid - w, 9, 12.9, 0]]) { const from = side ? x0 + 0.6 : -27, f = sides(box(from, x1, y0, y1))[side], l = f.long / 2, n = side ? 6 : 3; k.front(WALL, f, LOW, low, Array.from({ length: n }, (_, i) => k.window(-l + (2 * l * (i + 0.5)) / n, 3, 2.2, 5.6, { rise: 1.9, lights: 2, deep: 0.5, trim: TRIM }))); for (let i = 0; i <= n; i++) { const u = Math.min(l - 0.45, Math.max(-l + 0.45, -l + (2 * l * i) / n)); k.block(WALL, f, u - 0.45, u + 0.45, LOW, low - 1.6, 0, 0.95); s.quad(TRIM, f.at(u - 0.45, low - 1.6, 0.95), f.at(u + 0.45, low - 1.6, 0.95), f.at(u + 0.45, low - 0.5, 0), f.at(u - 0.45, low - 0.5, 0)); } const out = side ? y1 + 0.4 : y0 - 0.4, inn = side ? y0 : y1; k.slope(ROOF, [from, out, low - 0.1], [x1, out, low - 0.1], [x1, inn, high], [from, inn, high]); const g = sides(box(from, x1, y0, y1))[3], d = g.long / 2; k.slab(WALL, g, [[-d, LOW], [d, LOW], [d, side ? high : low], [-d, side ? low : high]], -0.4, 0); } }
  // ---- The low porch between choir and tower ----
  { const b = box(10.4, 16.8, 2.6, 9.6), [, f1, f2] = sides(b), door = (w, h) => k.window(0, -0.2, w, h, { rise: w * 0.8, deep: 0.7, lights: 3, trim: TRIM }); k.front(WALL, f1, LOW, 8.2, [door(3, 6)]); k.front(WALL, f2, LOW, 8.2, [door(3, 6)]); const e = 8.15, a = [10.4, 2.6, 13.2], d = [11.8, 2.6, 13.2]; k.slope(ROOF, [10.4, 10, e], [17.2, 10, e], d, a); k.slope(ROOF, [17.2, 10, e], [17.2, 2.6, e], d); k.edge(ROOF, [17.2, 10, e + 0.05], d); }
  return k;
}

function stPeter() {
  const k = kit(), { s, P } = k, WALL = "plaster #ddd8cb", TOWER = "flood #c2bdb0", TRIM = "stone #bdb6a6", ROOF = "tile #87705b", SPIRE = "slate #514a48", GREEN = "copper #6fa294";
  const box1 = box(17.1, 27.4, -6.6, 3.7), c = [22.25, -1.45];
  // ---- The tower, with the largest clocks ----
  sides(box1).forEach((f) => {
    const slot = (y, w, h) => ({ u0: -w / 2, u1: w / 2, y0: y, y1: y + h, deep: 0.5, trim: null, fill: (o, e, g) => { k.pane(GLASS, g, o.u0, o.u1, o.y0, o.y1, e); k.block(TRIM, g, -0.05, 0.05, o.y0, o.y1, e, e + 0.12); } });
    k.front(TOWER, f, LOW, 41.6, [k.window(0, 33.3, 2, 5, { rise: 1.6, lights: 2, deep: 0.8, trim: TRIM, slats: true }), slot(25.6, 0.9, 2.2), slot(16, 0.7, 1.8)]);
    // The clock is a ring, so the bell window stands open in its middle.
    const at = [0, 36.1], r = 4.35; k.hoop("paint #3b4450", f, at, [[r, 0], [r, 0.2], [r * 0.64, 0.2], [r * 0.64, 0]], 48); k.clock(f, at, r, { inner: 0.64, open: true });
    for (const e of [-1, 1]) k.block(TRIM, f, e < 0 ? -5.15 : 4.45, e < 0 ? -4.45 : 5.15, LOW, 41.6, 0, 0.05);
  });
  for (const y of [12, 21.8, 30.8]) k.ledge(TRIM, box1, [[0, y - 0.1], [0.3, y + 0.12], [0.3, y + 0.28], [0, y + 0.5]]);
  k.ledge(TRIM, box1, [[0, 41], [0.45, 41.5], [0.45, 41.7]]);
  // Four slopes that turn into a thin spire with eight sides.
  const ring = (w, r, y) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, z = max(...Array.from({ length: 8 }, (_, j) => cos(a - ((j + 0.5) / 8) * 2 * PI))), d = w ? w / max(abs(cos(a)), abs(sin(a))) : r / z; return P(c[0] + d * cos(a), c[1] + d * sin(a), y); });
  s.skin(SPIRE, [ring(5.65, 0, 41.6), ring(4.7, 0, 43.2), ring(3.8, 0, 45.4), ring(0, 3, 47.8), ring(0, 2.25, 50.4), ring(0, 1.5, 54), ring(0, 0.85, 58.6), ring(0, 0.4, 62.6), ring(0, 0.1, 65.4)]);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, l = [[3, 47.8], [2.25, 50.4], [1.5, 54], [0.85, 58.6], [0.4, 62.6]].map(([r, y]) => [r / cos(PI / 8), y]); for (let j = 0; j + 1 < l.length; j++) s.bar(GREEN, P(c[0] + l[j][0] * cos(a), c[1] + l[j][0] * sin(a), l[j][1]), P(c[0] + l[j + 1][0] * cos(a), c[1] + l[j + 1][0] * sin(a), l[j + 1][1]), 0.12); }
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { k.dormer(SPIRE, c[0] + x * 4.5, c[1] + y * 4.5, 43.4, [x, y], 1.5, 1.5, 2.2); k.turned(GOLD, c[0] + x * 4.4, c[1] + y * 4.4, [[0.05, 45.5], [0.2, 45.9], [0.04, 46.2]], 6); }
  k.turned(GREEN, ...c, [[0.12, 65], [0.07, 65.9]], 6); k.turned(GOLD, ...c, [[0.05, 65.8], [0.34, 66.2], [0.34, 66.5], [0.05, 66.9], [0.04, 68.4]], 8); s.bar(GOLD, P(c[0] - 0.1, c[1], 67.9), P(c[0] + 1, c[1], 67.9), 0.05, 0.4);
  // ---- The nave of 1706 under a roof that slopes on three sides ----
  const x0 = -17.2, x1 = 17.3, y0 = -11.2, y1 = 11, eave = 16.5, top = 25.2, mid = -0.1, b = box(x0, x1, y0, y1), fs = sides(b);
  fs.forEach((f, i) => {
    const n = [5, 0, 5, 3][i], g = i === 3 ? 3 : 6, h = f.long / 2, tall = Array.from({ length: n }, (_, j) => k.window(-h + (2 * h * (j + 0.5)) / n, g + 1.8, 1.9, 6.8, { lights: 2, deep: 0.45, trim: TRIM }));
    k.front(WALL, f, LOW, eave, tall); for (const e of [-1, 1]) k.block(TRIM, f, e < 0 ? -h : h - 0.8, e < 0 ? -h + 0.8 : h, LOW, eave, 0, 0.08); k.block(TRIM, f, -h, h, LOW, g + 0.7, 0, 0.12); k.block(TRIM, f, -h, h, eave - 0.55, eave, 0, 0.35);
  });
  const o = 0.6, a = [-8.8, mid, top], d = [x1, mid, top], q = (x, y) => [x, y, eave - 0.05];
  k.slope(ROOF, q(x0 - o, y0 - o), q(x1, y0 - o), d, a); k.slope(ROOF, q(x0 - o, y1 + o), q(x1, y1 + o), d, a); k.slope(ROOF, q(x0 - o, y0 - o), q(x0 - o, y1 + o), a); for (const y of [y0 - o, y1 + o]) k.edge(ROOF, [x0 - o, y, eave], a); k.edge(ROOF, a, d);
  { const f = fs[1], h = f.long / 2; k.slab(WALL, f, [[-h, eave], [h, eave], [0.1, top - 0.2]], -0.4, 0); }
  for (const [y, h] of [[8, 18.6], [5, 21.1]]) for (const x of [-4, 0, 4, 8, 12]) for (const e of [-1, 1]) k.dormer(ROOF, x, mid + e * y, h, [0, e], 0.9, 0.7, 1.2);
  return k;
}

function predigerkirche() {
  const k = kit(), { s, P } = k, WALL = "plaster #e4e0d6", TOWER = "flood #aca391", TRIM = "stone #bab2a2", ROOF = "tile #7a6350", GREEN = "copper #8bbca9", SKIRT = "copper #7f988c", mid = 1.7;
  // ---- The tower at the northwest, with steep gables around a thin spire ----
  const plan = box(-28.9, -21.5, 13.4, 20.6), c = [-25.2, 17], EAVE = 41.8, gable = [[-3.6, EAVE], [3.6, EAVE], [2.3, 44], [1.1, 47], [0, 50.6], [-1.1, 47], [-2.3, 44], [-3.6, EAVE]];
  sides(plan).forEach((f, i) => {
    const slot = (y) => ({ u0: -0.2, u1: 0.2, y0: y, y1: y + 1.7, deep: 0.5, fill: (o, e, g) => k.pane(BLACK, g, o.u0, o.u1, o.y0, o.y1, e) });
    k.front(TOWER, f, LOW, EAVE, [k.window(0, 30.4, 2.7, 7, { rise: 2.3, lights: 3, deep: 0.8, trim: TRIM, slats: true }), k.window(0, 19.6, 0.9, 2.2, { rise: 0.8, deep: 0.5, trim: TRIM }), slot(13)]);
    k.clock(f, [0, 26.2], 1.35, { ring: "slate #4a4c50", middle: "slate #4a4c50", inner: 0.6 });
    k.slab(TOWER, f, gable.slice(0, -1), -0.35, 0);
    for (let j = 1; j + 1 < gable.length; j++) { const a = gable[j], b = gable[j + 1]; s.bar(SKIRT, f.at(...a, 0.05), f.at(...b, 0.05), 0.3, 0.45); s.quad(SKIRT, f.at(...a, -3.6), f.at(...b, -3.6), f.at(...b, 0.1), f.at(...a, 0.1)); }
    // A small round bay in the middle of each side, on a bracket and under its own roof.
    const q = f.at(0, 0, 0.15), at = [q[0], -q[2]]; k.turned(TRIM, ...at, [[0.05, 38.4], [0.6, 39.4], [1, 40], [1, 42.3], [1.15, 42.4], [1.15, 42.6]], 8); k.turned(SKIRT, ...at, [[1.2, 42.6], [0.6, 44.6], [0.04, 47.4]], 8); k.pane(BLACK, f, -0.25, 0.25, 40.6, 42, 1.17);
    for (const e of [-1, 1]) k.block(TRIM, f, e < 0 ? -3.6 : 3, e < 0 ? -3 : 3.6, LOW, EAVE, 0, 0.06);
  });
  for (const y of [10, 17.6, 23.8, 29.4]) k.ledge(TRIM, plan, [[0, y - 0.1], [0.25, y + 0.1], [0.25, y + 0.25], [0, y + 0.45]]);
  k.ledge(TRIM, plan, [[0, 41.2], [0.3, 41.6], [0.3, 41.8]]);
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.bar(SKIRT, P(c[0] + x * 3.6, c[1] + y * 3.6, 41.6), P(c[0] + x * 4.6, c[1] + y * 4.6, 41.4), 0.3, 0.3);
  const e = (r, y) => lift(k.eight(...c, r), y); s.skin(GREEN, [e(2.5, 43.5), e(2.35, 48), e(1.95, 53), e(1.5, 59.5), e(1.05, 66), e(0.6, 73.5), e(0.08, 81.5)]);
  k.turned(GOLD, ...c, [[0.05, 81.2], [0.3, 81.6], [0.3, 81.9], [0.05, 82.3], [0.04, 85]], 8); s.bar(GOLD, P(c[0] - 0.1, c[1], 84.4), P(c[0] + 0.9, c[1], 84.4), 0.05, 0.5);
  // ---- The nave, with its aisles and leaning braces ----
  const n0 = -28.8, n1 = 9.4, s0 = -5, s1 = 8.4, eave = 17.2, top = 25.2, nave = box(n0, n1, s0, s1), [ns, , nn, nw] = sides(nave), BAYS = [-26, -19.8, -15.5, -11.2, -6.8, -2.4, 2, 6.2];
  for (const [f, d] of [[ns, 1], [nn, -1]]) { k.front(WALL, f, LOW, eave, []); for (const x of BAYS) k.hoop(BLACK, f, [d * (x - (n0 + n1) / 2), 14.8], [[0.62, 0.02], [0.62, 0.05], [0.001, 0.05]], 14); k.block(TRIM, f, -f.long / 2, f.long / 2, eave - 0.3, eave, 0, 0.3); }
  k.front(WALL, nw, LOW, eave, [k.window(0, 7.6, 2.1, 9.2, { rise: 1.8, lights: 2, deep: 0.6, trim: TRIM })]); k.slab(WALL, nw, [[-6.7, eave], [6.7, eave], [0, top + 0.3]], -0.5, 0); k.hoop(BLACK, nw, [0, 21.6], [[0.55, 0.02], [0.55, 0.05], [0.001, 0.05]], 14);
  for (const y of [-1, 1]) k.slope(ROOF, [n0 - 0.2, mid + y * 7.2, eave - 0.2], [n1, mid + y * 7.2, eave - 0.2], [n1, mid, top], [n0 - 0.2, mid, top]);
  k.edge(ROOF, [n0 - 0.2, mid, top + 0.06], [n1, mid, top + 0.06]); for (const x of [-22, -14, -6, 2]) for (const y of [-1, 1]) k.dormer(ROOF, x, mid + y * 4.6, 20, [0, y], 1.3, 0.8, 1.6);
  const aisle = (x0, x1, y, side) => { const f = sides(side < 0 ? box(x0, x1, y, s0) : box(x0, x1, s1, y))[side < 0 ? 0 : 2], l = f.long / 2, n = Math.round(f.long / 4.3); k.front(WALL, f, LOW, 7.4, Array.from({ length: n }, (_, i) => k.window(-l + (2 * l * (i + 0.5)) / n, 1.9, 1.7, 4.4, { rise: 1.4, lights: 2, deep: 0.45, trim: TRIM }))); k.slope(ROOF, [x0, y + side * 0.35, 7.3], [x1, y + side * 0.35, 7.3], [x1, side < 0 ? s0 : s1, 9.8], [x0, side < 0 ? s0 : s1, 9.8]); };
  aisle(n0, 0.3, -10, -1); aisle(-21.5, n1, 13.3, 1);
  for (const [f, w, a, b] of [[sides(box(n0, 0.3, -10, s0))[3], 5, 9.8, 7.4], [sides(box(-21.5, n1, s1, 13.3))[1], 4.9, 9.8, 7.4]]) k.slab(WALL, f, [[-w / 2, LOW], [w / 2, LOW], [w / 2, b], [-w / 2, a]], -0.4, 0);
  for (const x of [-22.1, -17.5, -13.2, -8.9, -4.6, -0.4]) for (const y of x === -0.4 ? [1] : [-1, 1]) {
    if (y > 0 && x < -21) continue;
    const wall = y < 0 ? s0 : s1, out = y < 0 ? -12.5 : 13.9, foot = y < 0 ? -10 : 13.3, b = box(x - 0.5, x + 0.5, Math.min(out, foot), Math.max(out, foot)); for (const f of sides(b)) k.pane(TRIM, f, -f.long / 2, f.long / 2, LOW, 8.4, 0); k.slope(TRIM, [x - 0.5, out, 8.4], [x + 0.5, out, 8.4], [x + 0.5, foot, 9.4], [x - 0.5, foot, 9.4]);
    s.bar(TRIM, P(x, foot + y * 0.6, 8.4), P(x, wall, 15.8), 0.55, 0.9); s.bar(SKIRT, P(x, foot + y * 0.6, 8.95), P(x, wall, 16.35), 0.65, 0.15);
  }
  // The chapel at the south, under a roof across the nave.
  { const b = box(0.3, 8.7, -13.5, s0), [f0, f1, , f3] = sides(b), h = f0.long / 2; k.front(WALL, f0, LOW, 10.2, [k.window(0, 2, 2, 6, { rise: 1.7, lights: 2, trim: TRIM })]); k.slab(WALL, f0, [[-h, 10.2], [h, 10.2], [0, 14.6]], -0.4, 0); for (const f of [f1, f3]) k.pane(WALL, f, -f.long / 2, f.long / 2, LOW, 10.2, 0); for (const e of [-1, 1]) k.slope(ROOF, [4.5 + e * (h + 0.3), -13.8, 10], [4.5 + e * (h + 0.3), s0, 10], [4.5, s0, 14.5], [4.5, -13.8, 14.5]); }
  // The low porch at the west door.
  { const b = box(-34, n0, -1.2, 5.2), [f0, f1, f2, f3] = sides(b); for (const f of [f0, f2]) k.pane(WALL, f, -f.long / 2, f.long / 2, LOW, 4.4, 0); k.front(WALL, f3, LOW, 4.4, [k.window(0, -0.6, 2.4, 3.9, { deep: 0.8, trim: TRIM, glass: "wood #7a4a2a" })]); k.slab(WALL, f3, [[-3.2, 4.4], [3.2, 4.4], [0, 7]], -0.4, 0); for (const y of [-1, 1]) k.slope(ROOF, [-34.4, 2 + y * 3.6, 4.2], [n0, 2 + y * 3.6, 4.2], [n0, 2, 7], [-34.4, 2, 7]); }
  // ---- The tall choir with its five-sided end ----
  { const x0 = 9.4, x1 = 34, y0 = -4.4, y1 = 7.8, low = 24.4, high = 33.4, ring = [[x0, y0], [x1, y0], [37.4, -0.8], [37.4, 4.2], [x1, y1], [x0, y1]], fs = sides(ring), tall = { rise: 1.8, lights: 2, deep: 0.6, trim: TRIM };
    fs.forEach((f, i) => { const n = i === 0 || i === 4 ? 5 : 1; if (i < 5) k.front(WALL, f, LOW, low, Array.from({ length: n }, (_, j) => k.window(-f.long / 2 + (f.long * (j + 0.5)) / n, 7.4, 1.9, 14, tall))); if (i < 5) k.block(TRIM, f, -f.long / 2, f.long / 2, low - 0.35, low, 0, 0.35); });
    { const f = fs[5], h = f.long / 2; k.slab(WALL, f, [[-h, 7], [h, 7], [h, low], [0, high + 0.4], [-h, low]], -0.5, 0); }
    const o = 0.45, tip = [31.5, mid, high], back = [x0 - 0.1, mid, high]; k.slope(ROOF, [x0 - 0.1, y0 - o, low - 0.1], [x1, y0 - o, low - 0.1], tip, back); k.slope(ROOF, [x0 - 0.1, y1 + o, low - 0.1], [x1, y1 + o, low - 0.1], tip, back); const r = [[x1, y0 - o], [37.9, -1], [37.9, 4.4], [x1, y1 + o]]; for (let i = 0; i < 3; i++) k.slope(ROOF, [...r[i], low - 0.1], [...r[i + 1], low - 0.1], tip); k.edge(ROOF, back, tip);
    for (const x of [14.8, 19.6, 24.5, 29.4]) for (const y of [-1, 1]) { const wall = y < 0 ? y0 : y1, a = box(x - 0.45, x + 0.45, Math.min(wall, wall + y * 2.2), Math.max(wall, wall + y * 2.2)); for (const f of sides(a)) k.pane(TRIM, f, -f.long / 2, f.long / 2, LOW, 17, 0); k.slope(TRIM, [x - 0.45, wall + y * 2.2, 17], [x + 0.45, wall + y * 2.2, 17], [x + 0.45, wall, 20.5], [x - 0.45, wall, 20.5]); for (const e of [-1, 1]) { const t = [P(x + e * 0.45, wall + y * 2.2, 17), P(x + e * 0.45, wall, 17), P(x + e * 0.45, wall, 20.5)]; s.tri(TRIM, ...t); s.tri(TRIM, ...[...t].reverse()); } }
    for (const [x, y, a] of [[x1, y0, -1.2], [37.4, -0.8, -0.45], [37.4, 4.2, 0.45], [x1, y1, 1.2]]) { const q = (d, h, z = 0) => P(x + d * cos(a) - z * sin(a), y + d * sin(a) + z * cos(a), h), w = 0.45, l = [[0, LOW], [2.3, LOW], [2.3, 17], [0, 20.5]]; for (const e of [-1, 1]) { const g = l.map(([d, h]) => q(d, h, e * w)); s.quad(TRIM, ...g); s.quad(TRIM, ...[...g].reverse()); } s.quad(TRIM, q(2.3, LOW, -w), q(2.3, LOW, w), q(2.3, 17, w), q(2.3, 17, -w)); s.quad(TRIM, q(2.3, 17, -w), q(2.3, 17, w), q(0, 20.5, w), q(0, 20.5, -w)); }
    // The thin red turret on the choir's roof.
    const t = [12.4, mid], RED = "paint #84403a", at = (r, y) => lift(k.eight(...t, r), y); s.skin(RED, [at(1.25, 31.5), at(1.25, 34.8)]); s.skin(BLACK, [at(0.75, 34.8), at(0.75, 37.8)]); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; s.bar(TRIM, P(t[0] + 1.15 * cos(a), t[1] + 1.15 * sin(a), 34.8), P(t[0] + 1.15 * cos(a), t[1] + 1.15 * sin(a), 37.8), 0.2); } s.skin(RED, [at(1.45, 37.7), at(0.85, 40.2), at(0.5, 44.5), at(0.08, 52)]); k.turned(GOLD, ...t, [[0.04, 51.8], [0.2, 52.1], [0.04, 52.5], [0.03, 53.6]], 6); }
  return k;
}

/** Where each stands: the middle of its axes on the map, how far those are turned counterclockwise from east, and what they are drawn from. */
const SCAN = "Drawn in site/scripts/art/zurich.mjs. Walls, eaves, ridges and towers are measured in swisstopo's laser scan of 2024 (swissSURFACE3D Raster, ©swisstopo), and the plan follows it and OpenStreetMap. ";
const LANDMARKS = {
  grossmunster: { name: "Grossmünster", building: "w36916418", at: [2683491, 1247178], turn: -34.5, draw: grossmunster, notes: SCAN + "Windows, arches and ornaments are estimated from photos on Wikimedia Commons. The scan loses the thin tops above 59 m, so the last meters of the towers and most of the red spire's height follow OpenStreetMap. The seated king on the south tower is a simple stand-in, and the bronze doors are left out." },
  fraumunster: { name: "Fraumünster", building: "w89967877", at: [2683287, 1247131], turn: -1.5, draw: fraumunster, notes: SCAN + "Windows, buttresses and ornaments are estimated from photos on Wikimedia Commons. The scan sees the spire up to 79 m, and the vane above it is estimated. The windows are plain glass." },
  "st-peter": { name: "St. Peter", building: "w24701951", at: [2683236, 1247280], turn: 12, draw: stPeter, notes: SCAN + "Windows and colors are estimated from photos on Wikimedia Commons, and so are the number of windows along the nave and the vane above 68 m." },
  predigerkirche: { name: "Predigerkirche", building: "w33854803", at: [2683595, 1247595], turn: 27.8, draw: predigerkirche, notes: SCAN + "Windows, braces and colors are estimated from photos on Wikimedia Commons, and so are the number of windows, the turret's top and the clock's size." },
};

const folder = process.argv[2], only = process.argv[3];
if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
mkdirSync(folder, { recursive: true });
const { fromGrid } = await import("../../../packages/opencities/src/builder/switzerland.mjs"), PLACE = new URL("../../../places/ch/zurich", import.meta.url).pathname;
for (const [id, { name, building, at, turn, draw, notes }] of Object.entries(LANDMARKS)) {
  if (only && only !== id) continue;
  const k = draw(), file = join(folder, `${id}.glb`);
  k.turn(turn); writeFileSync(file, k.save());
  console.log(id, [...k.s.sets.values()].reduce((n, p) => n + p.length / 9, 0), "triangles");
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, building, name, by: "trxphxle", at: fromGrid(...at), source: `https://www.openstreetmap.org/way/${building.slice(1)}`, license: "ODbL-1.0", credit: "OpenStreetMap contributors", notes }, console.log);
}
