// Hokkaido Shrine in Sapporo: the hall of worship, the main hall behind it, the gate, and the covered walks around the court. Outlines are the map's, the ridges and their logs follow the open aerial photo of GSI Japan, and heights and walls are estimated.
import { put } from "./japan-halls.mjs";
import { solid } from "./osaka-kit.mjs";
import { mix, plus, rect } from "./tools.mjs";

const ROOF = "copper #868e89", RIDGE = "copper #646f6a", UNDER = "paint #7d5f42", WOOD = "paint #97734d", DARK = "paint #4c3a2b", WHITE = "paint #ebe6d8", STONE = "stone #b3aea2", GOLD = "gold #c9a14a", SCREEN = "paint #d9cfb8";
export const SHRINE = [43.0544, 141.3077];

/** A straight gabled roof with its ridge along x. `logs` lie across the ridge, and `horns` cross at its ends. */
function roof(s, w, d, eave, top, { thick = 0.32, logs = 0, horns = false, face = WHITE, body = d * 0.62, sag = 0.12 } = {}) {
  const n = 4, h = w / 2, line = (x, f, drop = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x, mix(eave, top, t) - sag * (top - eave) * 4 * t * (1 - t) * 0.5 - drop, f * (d / 2) * (1 - t)]; });
  for (const f of [1, -1]) {
    const a = line(-h, f), b = line(h, f), c = line(-h, f, thick), e = line(h, f, thick), q = (m, ...p) => (f > 0 ? s.quad(m, ...p) : s.quad(m, ...p.reverse()));
    for (let i = 0; i < n; i++) { q(ROOF, a[i], b[i], b[i + 1], a[i + 1]); q(UNDER, c[i + 1], e[i + 1], e[i], c[i]); q(UNDER, b[i], e[i], e[i + 1], b[i + 1]); q(UNDER, c[i], a[i], a[i + 1], c[i + 1]); }
    q(ROOF, c[0], e[0], b[0], a[0]);
    // A pale board along each end, and rafters under the eaves.
    for (const x of [-h, h]) for (let i = 0; i < n; i++) s.bar(WOOD, plus(line(x, f)[i], [Math.sign(x) * 0.06, -thick * 0.6, 0]), plus(line(x, f)[i + 1], [Math.sign(x) * 0.06, -thick * 0.6, 0]), 0.12, thick * 1.5);
    const r = Math.round(w / 0.9); for (let i = 1; i < r; i++) { const x = mix(-h, h, i / r), p = line(x, f, thick + 0.08); s.bar(UNDER, p[0], p[2], 0.12); }
  }
  // The walls under the gables.
  const slope = (top - eave) / (d / 2), y = eave - thick + slope * (d / 2 - body / 2);
  for (const e of [1, -1]) { const x = e * (h - Math.min(1.3, w * 0.09)), p = [[x, y, body / 2], [x, y, -body / 2], [x, top - thick - 0.15, 0]]; e > 0 ? s.tri(face, ...p) : s.tri(face, p[1], p[0], p[2]); s.bar(WOOD, [x + e * 0.08, y, 0], [x + e * 0.08, top - thick, 0], 0.26); s.bar(WOOD, [x + e * 0.08, y, -body / 2], [x + e * 0.08, y, body / 2], 0.26, 0.34); s.box(GOLD, e * (h + 0.14), 0, 0.06, 0.42, top - 0.75, top - 0.3); }
  s.box(RIDGE, 0, 0, w + 0.3, 0.8, top - 0.2, top + 0.42); s.box(RIDGE, 0, 0, w + 0.5, 1, top + 0.42, top + 0.56);
  for (let i = 0; i < logs; i++) { const x = (i / (logs - 1) - 0.5) * (w - 3); s.bar(WOOD, [x, top + 0.78, -0.95], [x, top + 0.78, 0.95], 0.4); for (const e of [1, -1]) s.box(GOLD, x, e * 0.97, 0.42, 0.06, top + 0.57, top + 0.99); }
  if (horns) for (const e of [1, -1]) for (const f of [1, -1]) { const x = e * (h - 0.05), a = [x, top - 0.7, f * 0.75], b = [x, top + 2.1, -f * 1.25]; s.bar(WOOD, a, b, 0.16, 0.36); }
}
/** A room of posts and panels on a floor, with a walk and a rail around it when `rail` is set. */
function room(s, w, d, floor, y1, nx, nz, { open = [], rail = false, post = 0.34, low = WOOD, glass = false } = {}) {
  s.skin(STONE, [rect(0, 0, w + 2.2, d + 2.2, -2.8), rect(0, 0, w + 2, d + 2, floor * 0.35)]); s.box(WOOD, 0, 0, w + (rail ? 2 : 0.3), d + (rail ? 2 : 0.3), floor * 0.35, floor);
  const all = [[0, 1, w, d, nx], [0, -1, w, d, nx], [1, 0, d, w, nz], [-1, 0, d, w, nz]];
  s.box(DARK, 0, 0, w - 0.9, d - 0.9, floor, y1);
  for (const [ex, ez, long, other, n] of all) {
    const at = (u, y, o) => (ez ? [u * ez, y, ez * (other / 2 + o)] : [ex * (other / 2 + o), y, -u * ex]), key = ez > 0 ? "front" : ez < 0 ? "back" : ex > 0 ? "right" : "left";
    for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * long; s.bar(WOOD, at(u, floor, 0), at(u, y1, 0), post); }
    s.bar(WOOD, at(-long / 2, y1 - 0.2, 0), at(long / 2, y1 - 0.2, 0), post, 0.4); s.bar(WOOD, at(-long / 2, mix(floor, y1, 0.74), 0), at(long / 2, mix(floor, y1, 0.74), 0), post * 0.7, 0.24);
    for (let i = 0; i < n; i++) { const a = ((i + 0.08) / n - 0.5) * long, b = ((i + 0.92) / n - 0.5) * long, mid = mix(floor, y1, 0.74), p = (m, y0, y2) => s.quad(m, at(a, y0, -0.08), at(b, y0, -0.08), at(b, y2, -0.08), at(a, y2, -0.08)); p(WHITE, mid, y1 - 0.3); if (open.includes(key)) continue; p(glass ? SCREEN : low, floor, mid); for (let j = 1; j < 4; j++) s.bar(UNDER, at(mix(a, b, j / 4), floor, -0.04), at(mix(a, b, j / 4), mid, -0.04), 0.08); s.bar(UNDER, at(a, mix(floor, mid, 0.45), -0.04), at(b, mix(floor, mid, 0.45), -0.04), 0.1); }
    if (rail) { for (const h of [0.5, 0.95]) s.bar(WOOD, at(-long / 2 - 0.9, floor + h, 0.9), at(long / 2 + 0.9, floor + h, 0.9), 0.1); const c = Math.round(long / 1.6); for (let i = 0; i <= c; i++) { const u = (i / c - 0.5) * (long + 1.8); s.bar(WOOD, at(u, floor, 0.9), at(u, floor + 1.05, 0.9), 0.12); } }
  }
}
/** A covered walk between two spots, open to the court on the side of `f` and closed on the other. */
function walk(s, [x0, z0], [x1, z1], wide, f, { eave = 3.4, top = 5.2 } = {}) {
  const long = Math.hypot(x1 - x0, z1 - z0), part = solid(), n = Math.max(1, Math.round(long / 2.7));
  part.box(STONE, 0, 0, long, wide * 0.8, -2.8, 0.35); roof(part, long + 0.02, wide + 0.9, eave, top, { thick: 0.22, body: wide * 0.6 });
  for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * (long - 0.3); for (const e of [1, -1]) part.box(WOOD, x, e * wide * 0.36, 0.24, 0.24, 0.3, eave + 0.1); }
  for (const e of [1, -1]) part.bar(WOOD, [-long / 2, eave - 0.15, e * wide * 0.36], [long / 2, eave - 0.15, e * wide * 0.36], 0.22, 0.3);
  part.box(WHITE, 0, -f * wide * 0.36, long - 0.1, 0.1, 1.5, eave); part.box(WOOD, 0, -f * wide * 0.36, long - 0.1, 0.13, 0.3, 1.5);
  put(s, part, { turn: (-Math.atan2(z1 - z0, x1 - x0) * 180) / Math.PI, x: (x0 + x1) / 2, z: (z0 + z1) / 2 });
}

/** x runs along the front to the northwest, and z to the front, in the northeast. Its middle line is at x = -11.6. */
export function shrine() {
  const s = solid(), X = -11.6, add = (draw, o) => { const p = solid(); draw(p); put(s, p, o); };
  // The hall of worship, with a second gable over the steps.
  add((p) => { room(p, 20, 9.6, 1.1, 5.4, 7, 4, { open: ["front"], rail: true, glass: true }); roof(p, 26, 17, 5.6, 12.4, { logs: 9, horns: true, body: 9.6, thick: 0.45 }); }, { x: X, z: -4.2 });
  add((p) => { roof(p, 14, 13, 5.7, 10.6, { horns: true, body: 9, thick: 0.4 }); for (const z of [-4.2, -1.4, 1.4, 4.2]) p.box(WOOD, -6, z, 0.5, 0.5, 0, 6); p.bar(WOOD, [-6, 5.4, -4.6], [-6, 5.4, 4.6], 0.42, 0.6); p.box(STONE, -4.6, 0, 7.6, 9.6, -2.8, 0.2); for (let i = 0; i < 5; i++) p.box(STONE, -2.4 + i * 0.4, 0, 3 - i * 0.05, 8.4 - i * 0.02, -2.8, 0.35 + i * 0.18);
    // A straw rope over the way in.
    for (let i = 0; i < 10; i++) { const a = mix(-3.4, 3.4, i / 10), b = mix(-3.4, 3.4, (i + 1) / 10), y = (z) => 4.5 - 0.35 * (1 - (z / 3.4) ** 2), t = 0.34 + 0.32 * (1 - ((a + b) / 6.8) ** 2); p.bar("paint #cbb98c", [-6.1, y(a), a], [-6.1, y(b), b], t); } for (const z of [-2, 0, 2]) p.box("paint #f0eee6", -6.15, z, 0.05, 0.4, 3.2, 4); }, { turn: 90, x: X, z: 2 });
  // Its lower wings on both sides.
  add((p) => { room(p, 14, 7, 0.9, 4.2, 5, 2, { glass: true }); roof(p, 16, 10.4, 4.3, 7.8, { body: 7 }); }, { x: 9.8, z: -0.4 }); add((p) => { room(p, 5, 7, 0.9, 4.2, 2, 2, { glass: true }); roof(p, 6.6, 10.2, 4.3, 7.8, { body: 7 }); }, { x: -25.8, z: -2.6 });
  // The hall of offerings runs back to the main hall, which stands higher.
  add((p) => { room(p, 17, 8, 1.4, 5.2, 6, 3); roof(p, 24, 13, 5.4, 10.8, { logs: 0, body: 8 }); }, { turn: 90, x: X, z: -19 });
  add((p) => { room(p, 11, 7.6, 2.4, 6.4, 3, 2, { rail: true }); roof(p, 17, 14.4, 6.6, 13, { logs: 8, horns: true, body: 7.6, thick: 0.5 }); for (const x of [-7.2, 7.2]) { p.box(WOOD, x, 0, 0.55, 0.55, 0, 12.2); } }, { x: X, z: -35.6 });
  // A fence around the main hall.
  for (const [a, b, c, d] of [[-22, -41.7, -22, -13], [-3.7, -41.7, -3.7, -25], [-22, -41.7, -3.7, -41.7]]) { for (const h of [0.6, 2]) s.bar(WOOD, [a, h, b], [c, h, d], 0.14, 0.2); const n = Math.round(Math.hypot(c - a, d - b) / 0.45); for (let i = 0; i <= n; i++) s.box(WOOD, mix(a, c, i / n), mix(b, d, i / n), 0.16, 0.16, -2.8, i % 5 ? 2.2 : 2.5); }
  // Rooms of the shrine on the northwest.
  const plain = (x, z, w, d, eave, top, turn = 0) => add((p) => { room(p, w - 2, d - 2, 0.6, eave - 0.1, Math.max(2, Math.round(w / 3)), Math.max(2, Math.round(d / 3)), { glass: true }); roof(p, w, d, eave, top, { body: d - 2 }); }, { turn, x, z });
  plain(20, -33.4, 26, 18.6, 4.4, 9, 90); plain(14.6, -13.4, 13.6, 11, 3.8, 6.8, 90);
  plain(36.6, -6.8, 24.4, 22.4, 4.6, 10); plain(60, -0.6, 21, 34, 4.4, 10, 0);
  // The gate in the middle of the court's front, with a lower roof on each side.
  add((p) => { for (const x of [-5.4, -1.9, 1.9, 5.4]) for (const z of [-3, 0, 3]) p.box(WOOD, x, z, 0.5, 0.5, 0, 5.6); for (const z of [-3, 0, 3]) p.bar(WOOD, [-5.7, 5.3, z], [5.7, 5.3, z], 0.4, 0.55); for (const x of [-3.65, 3.65]) { p.box(WOOD, x, 0, 3, 0.16, 0.2, 2.2); p.box(WHITE, x, 0, 3, 0.12, 2.2, 5.1); } p.box(STONE, 0, 0, 12.6, 8.6, -2.8, 0.15); roof(p, 14.6, 11.6, 5.7, 10.4, { logs: 6, horns: true, body: 6.4, thick: 0.42 }); }, { x: -10.8, z: 43.2 });
  for (const x of [0.2, -21.8]) add((p) => { room(p, 6.4, 5.4, 0.4, 3.9, 2, 2, { glass: true }); roof(p, 7.6, 9.4, 4, 7, { body: 5.4 }); }, { x, z: 43 });
  // The walks around the court.
  walk(s, [3.8, 43.2], [28.6, 43.2], 4.6, -1); walk(s, [28.6, 37.6], [42.6, 37.6], 4.4, -1); walk(s, [28.8, 45], [28.8, 36], 4, 1);
  walk(s, [44.6, 39.6], [44.6, 6.6], 4.2, 1); walk(s, [44.6, 6.6], [24, 6.6], 4, 1);
  walk(s, [-25.4, 42.6], [-71.2, 42.6], 4.6, -1); walk(s, [-71.3, 44.8], [-71.3, 1.2], 4.6, -1); walk(s, [-71.3, 2], [-41.6, 2], 4.6, 1); walk(s, [-43.6, -1.8], [-28.4, -1.8], 4.6, 1);
  return s;
}
