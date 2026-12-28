// Wooden halls, gates, pagodas and torii with tiled roofs, for landmarks in Japanese cities. Sizes are in meters.
import { mix, plus, rect, round, shape } from "./tools.mjs";

const { PI, cos, sin, max, abs } = Math;
export const TILE = "tile #696c6d", RIDGE = "tile #4d5052", BARK = "roof #5d4f44", STONE = "stone #aaa69b", WHITE = "paint #ebe7dc", WOOD = "paint #54402f", DARK = "paint #392c23", PALE = "paint #8d7355", GOLD = "gold #e0ae3a", GILT = "gold #c9922b", RED = "paint #c8452b", RAIL = "paint #6e5038";

/** Adds one shape to another, turned and moved. */
export function put(s, part, { turn = 0, x = 0, y = 0, z = 0 } = {}) {
  for (const [m, p] of part.turn(turn).sets) for (let i = 0; i < p.length; i += 9) s.tri(m, ...[0, 3, 6].map((j) => [p[i + j] + x, p[i + j + 1] + y, p[i + j + 2] + z]));
  return s;
}
/** A roof with curved slopes and lifted corners. `inner` is the size where the slopes stop, `body` the walls that hold up the eaves. */
export function slopes(s, [w, d], [iw, id], y0, y1, { top = TILE, under = WOOD, lift = 0.8, sag = 1.35, thick = 0.4, steps = 6, side = 10, body = [w * 0.6, d * 0.6], deep = 1.2, hips = 0, cap = false } = {}) {
  const ring = (t, drop = 0) => { const a = mix(w, iw, t), b = mix(d, id, t), out = []; rect(0, 0, a, b, 0).forEach((p, k, all) => { const q = all[(k + 1) % 4]; for (let i = 0; i < side; i++) { const e = i / side, far = abs(e - 0.5) * 2; out.push([mix(p[0], q[0], e), mix(y0, y1, t ** sag) + lift * far ** 4 * (1 - t) ** 2 - drop, mix(p[2], q[2], e)]); } }); return out; };
  const rings = Array.from({ length: steps + 1 }, (_, i) => ring(i / steps)), edge = ring(0, thick);
  s.skin(top, rings, { cap });
  s.skin(under, [edge, rings[0]], { cap: false });
  // The underside runs from the walls out to the eaves, over two steps of brackets.
  const inner = edge.map((p) => [(p[0] / w) * body[0], y0 - thick - deep, (p[2] / d) * body[1]]);
  s.skin(under, [inner, inner.map((p, i) => [mix(p[0], edge[i][0], 0.45), y0 - thick - deep * 0.35, mix(p[2], edge[i][2], 0.45)]), edge], { cap: false });
  if (hips) for (let k = 0; k < 4; k++) for (let i = 0; i < steps; i++) s.bar(RIDGE, plus(rings[i][k * side], [0, hips * 0.3, 0]), plus(rings[i + 1][k * side], [0, hips * 0.3, 0]), hips);
  return rings.at(-1);
}
/** A hipped roof with a gable on top, the kind most large halls have. The ridge runs along x. */
export function hall(s, w, d, y0, y1, { gable = 0.62, deepGable = 0.6, share = 0.4, face = WHITE, top = TILE, ridge = RIDGE, ridgeWide = 0.8, ...more } = {}) {
  const gw = w * gable, gd = d * deepGable, mid = mix(y0, y1, share), n = 6, out = max(0.4, w * 0.02);
  slopes(s, [w, d], [gw, gd], y0, mid, { top, hips: ridgeWide * 0.55, ...more });
  const line = (x, f) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x, mix(mid, y1, t ** 1.2), (f * gd * (1 - t)) / 2]; });
  for (const f of [1, -1]) { const a = line(-gw / 2 - out, f), b = line(gw / 2 + out, f); for (let i = 0; i < n; i++) f > 0 ? s.quad(top, a[i], b[i], b[i + 1], a[i + 1]) : s.quad(top, b[i], a[i], a[i + 1], b[i + 1]); }
  for (const e of [1, -1]) {
    const a = line((e * gw) / 2, 1), b = line((e * gw) / 2, -1);
    for (let i = 0; i < n; i++) e > 0 ? s.quad(face, a[i], b[i], b[i + 1], a[i + 1]) : s.quad(face, b[i], a[i], a[i + 1], b[i + 1]);
    // Boards along the edges of the gable, under a line of tiles.
    for (const f of [1, -1]) { const l = line(e * (gw / 2 + out), f); for (let i = 0; i < n; i++) { s.bar(ridge, l[i], l[i + 1], ridgeWide * 0.55); s.bar(more.under ?? WOOD, plus(l[i], [-e * 0.1, -ridgeWide * 0.55, 0]), plus(l[i + 1], [-e * 0.1, -ridgeWide * 0.55, 0]), 0.18, ridgeWide * 0.7); } }
  }
  s.bar(ridge, [-gw / 2 - out - 0.3, y1 + ridgeWide * 0.35, 0], [gw / 2 + out + 0.3, y1 + ridgeWide * 0.35, 0], ridgeWide, ridgeWide * 1.3);
  for (const e of [1, -1]) s.bar(ridge, [e * (gw / 2 + out), y1 + ridgeWide * 0.5, 0], [e * (gw / 2 + out + 0.35), y1 + ridgeWide * 2, 0], ridgeWide * 0.6);
}
/** Walls between posts: `wall` fills the bays, and `low` the part under the rail. */
export function frame(s, w, d, y0, y1, nx, nz, { post = WOOD, wall = WHITE, low, rail = 0.45, thick = 0.4, open = false } = {}) {
  if (!open) { s.box(wall, 0, 0, w - thick * 0.6, d - thick * 0.6, y0, y1); if (low) s.box(low, 0, 0, w - thick * 0.45, d - thick * 0.45, y0, mix(y0, y1, rail)); }
  for (let i = 0; i <= nx; i++) for (const e of [1, -1]) s.box(post, (i / nx - 0.5) * w, (e * d) / 2, thick, thick, y0, y1);
  for (let i = 1; i < nz; i++) for (const e of [1, -1]) s.box(post, (e * w) / 2, (i / nz - 0.5) * d, thick, thick, y0, y1);
  for (const y of [y1 - thick * 0.6, ...(open ? [] : [mix(y0, y1, rail), y0 + thick * 0.4])]) hoop(s, post, w, d, y, thick * 0.9, thick * 0.7);
}
/** A level bar around a rectangle. */
export const hoop = (s, m, w, d, y, wide, high = wide) => { for (const e of [1, -1]) { s.bar(m, [-w / 2, y, (e * d) / 2], [w / 2, y, (e * d) / 2], wide, high); s.bar(m, [(e * w) / 2, y, -d / 2], [(e * w) / 2, y, d / 2], wide, high); } };
/** A balcony with a railing. */
export function balcony(s, m, w, d, y, { tall = 0.9, gap = 1.6, floor = m, thick = 0.12 } = {}) {
  s.box(floor, 0, 0, w, d, y - 0.22, y);
  hoop(s, m, w - 0.2, d - 0.2, y + tall, thick * 1.3); hoop(s, m, w - 0.2, d - 0.2, y + tall * 0.5, thick * 0.8);
  for (const [long, other, turn] of [[w - 0.2, d - 0.2, 0], [d - 0.2, w - 0.2, 1]]) { const n = Math.round(long / gap); for (let i = 0; i <= n; i++) for (const e of [1, -1]) { const a = (i / n - 0.5) * long, b = (e * other) / 2; s.box(m, ...(turn ? [b, a] : [a, b]), thick, thick, y, y + tall + 0.12); } }
}
/** A pagoda. `floors` lists [eaves' height, eaves' width, walls' width] from the bottom, and `top` is where the last roof ends. */
export function pagoda({ base, floors, top, total, wood = WOOD, wall = DARK, under = WOOD, rail = RAIL, roof = TILE, lift = 0.9, metal = "metal #4c5450" }) {
  const s = shape();
  s.skin(STONE, [rect(0, 0, base[0], base[0], 0), rect(0, 0, base[0], base[0], base[1])]);
  for (const [x, z, w, d] of [[0, 1, 3, 2.4], [0, -1, 3, 2.4], [1, 0, 2.4, 3], [-1, 0, 2.4, 3]]) s.box(STONE, x * (base[0] / 2 + 0.6), z * (base[0] / 2 + 0.6), w, d, 0, base[1] * 0.55);
  let y = base[1];
  floors.forEach(([eave, wide, body], i) => {
    const last = i + 1 === floors.length, next = last ? top : floors[i + 1][0], deep = i ? 1.6 : 1.9, wallTop = eave - 0.4 - deep, end = last ? top : mix(eave, next, 0.42);
    if (i) balcony(s, rail, body + 1.9, body + 1.9, y + 0.25, { tall: 0.7, gap: 1.3 });
    frame(s, body, body, y, wallTop + 0.3, 3, 3, { post: wood, wall, thick: body * 0.045, rail: 0.3 });
    if (!i) for (const [x, z, turn] of [[0, 1, 0], [0, -1, 0], [1, 0, 1], [-1, 0, 1]]) s.box(PALE, (x * body) / 2, (z * body) / 2, turn ? 0.25 : body * 0.24, turn ? body * 0.24 : 0.25, y + 0.2, mix(y, wallTop, 0.78));
    slopes(s, [wide, wide], last ? [1.6, 1.6] : [floors[i + 1][2] + 0.6, floors[i + 1][2] + 0.6], eave, end, { top: roof, under, body: [body, body], deep, lift, thick: 0.42, steps: 5, hips: 0.42, sag: last ? 1.25 : 1.15 });
    // A bell under each corner.
    for (const [e, f] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) s.box(metal, (e * wide) / 2 - e * 0.25, (f * wide) / 2 - f * 0.25, 0.32, 0.32, eave + lift - 1.35, eave + lift - 0.6);
    y = end - 0.1;
  });
  // The spire: a base, nine rings, the water flame and two jewels.
  const tall = total - top;
  s.box(metal, 0, 0, 1.7, 1.7, top - 0.2, top + tall * 0.06); s.skin(metal, [round(0.9, top + tall * 0.06, 12), round(0.45, top + tall * 0.12, 12)]);
  s.skin(metal, [round(0.2, top, 8), round(0.13, total - 0.3, 8)]);
  for (let i = 0; i < 9; i++) { const h = top + tall * (0.15 + i * 0.064), r = (0.95 - i * 0.04) * (tall / 14) ** 0.6; s.skin(metal, [round(r * 0.8, h, 14), round(r, h + tall * 0.014, 14), round(r * 0.8, h + tall * 0.028, 14)], { base: true }); }
  for (const [e, f] of [[1, 0], [0, 1]]) s.box(metal, 0, 0, e ? 1.1 : 0.08, f ? 1.1 : 0.08, top + tall * 0.76, top + tall * 0.9);
  for (const [h, r] of [[0.92, 0.3], [0.97, 0.34]]) s.skin(metal, [round(0.1, top + tall * h - r, 8), round(r, top + tall * h, 8), round(0.06, top + tall * h + r * 1.1, 8)], { base: true });
  return s;
}

/** A great temple hall. Sizes run along the ridge and across it. `lower` is a second roof around the walls, as [eaves' height, size, where it meets the walls]. */
export function temple({ size: [long, deep], eave, top, gable, deepGable = 0.7, share = 0.2, lower, floor = 1.4, inset, bays = 4.4, wall = WHITE, low = "paint #6b5140", face = "paint #5d4636", post = WOOD, roof = TILE, porch }) {
  const s = shape(), r = Math.min(long, deep), over = inset ?? r * 0.13, [w, d] = [long - over * 2, deep - over * 2], base = lower ? [lower[1][0] - over * 1.2, lower[1][1] - over * 1.2] : [w + 2, d + 2];
  s.skin(STONE, [rect(0, 0, ...base, -1.5), rect(0, 0, ...base, floor)]);
  const thick = max(0.45, r * 0.016), walls = lower ? [lower[1][0] - over * 2.2, lower[1][1] - over * 2.2] : [w, d], n = walls.map((v) => Math.round(v / bays));
  frame(s, ...walls, floor, (lower ? lower[0] : eave) - r * 0.05, ...n, { wall, low, post, thick, rail: 0.68 });
  if (lower) { slopes(s, lower[1], [w, d], lower[0], lower[2], { top: roof, under: post, body: walls, deep: r * 0.04, lift: r * 0.02, thick: r * 0.016, hips: r * 0.014 }); frame(s, w - over, d - over, lower[2] - 1, eave - r * 0.04, ...n, { wall, post, thick, rail: 0.3 }); }
  hall(s, long, deep, eave, top, { gable, deepGable, share, face, top: roof, under: post, body: lower ? [w - over, d - over] : [w, d], deep: r * 0.045, lift: r * 0.028, thick: r * 0.018, ridgeWide: r * 0.026 });
  const g = (long * gable) / 2 + max(0.4, long * 0.02) + 0.15; for (const e of [1, -1]) s.box(GOLD, e * g, 0, 0.15, r * 0.03, top - r * 0.07, top - r * 0.025);
  if (porch) { const [pw, pd, y] = porch, z = deep / 2 - over * 0.6; s.quad(roof, [-pw / 2, y, z + pd], [pw / 2, y, z + pd], [pw / 2, eave + 0.8, z - 1], [-pw / 2, eave + 0.8, z - 1]); s.quad(post, [-pw / 2, y - 0.5, z + pd], [-pw / 2, eave + 0.3, z - 1], [pw / 2, eave + 0.3, z - 1], [pw / 2, y - 0.5, z + pd]); s.bar(post, [-pw / 2, y - 0.25, z + pd], [pw / 2, y - 0.25, z + pd], 0.4, 0.5); for (let i = 0; i <= 4; i++) s.box(post, (i / 4 - 0.5) * (pw - 1.5), z + pd - 1.6, 0.6, 0.6, 0, y); for (let i = 0; i < 5; i++) s.box(STONE, 0, deep / 2 - over + 1 + (5 - i) * 0.8, pw - 2, 1.6, -1, (floor * (i + 1)) / 5); }
  return s;
}
/** A gate with two floors. The way through runs along z. */
export function gate({ w, d, lower, first, upper, second, top, gable = 0.72, deepGable = 0.66, share = 0.32, post = WOOD, wall = WHITE, roof = TILE, rail = post, bays = 5, face = WOOD }) {
  const s = shape();
  s.skin(STONE, [rect(0, 0, w + 3, d + 3, -1), rect(0, 0, w + 3, d + 3, 0.5)]);
  frame(s, w, d, 0.5, first - 0.8, bays, 2, { open: true, post, thick: w * 0.045 });
  const b = w / bays; for (const e of [1, -1]) { s.box(wall, e * (w / 2 - b / 2), 0, b * 0.9, d * 0.94, 0.5, first - 1); hoop2(s, post, e * (w / 2 - b / 2), b, d, 2.2); }
  s.box(post, 0, 0, w, d, first - 1.5, first - 0.6);
  let y = first;
  if (lower) { slopes(s, lower, [w, d], first, first + (second - first) * 0.32, { top: roof, under: post, body: [w, d], deep: 0.8, lift: 0.5, thick: 0.35, hips: 0.3 }); y = first + (second - first) * 0.3; }
  balcony(s, rail, w + 1.9, d + 1.9, y + 0.5, { tall: 0.85, gap: 1.6 });
  frame(s, w - 0.6, d - 0.6, y + 0.4, second - 0.9, bays, 2, { post, wall, thick: w * 0.032, rail: 0.25 });
  hall(s, ...upper, second, top, { gable, deepGable, share, face, top: roof, under: post, body: [w - 0.6, d - 0.6], deep: 0.9, lift: 0.7, thick: 0.42, ridgeWide: max(0.5, w * 0.035) });
  return s;
}
export const hoop2 = (s, m, x, w, d, y) => { for (const e of [1, -1]) s.bar(m, [x - w / 2, y, (e * d) / 2], [x + w / 2, y, (e * d) / 2], 0.3, 0.4); };
/** A shrine gate of two posts and two beams, across x. */
export function torii(s, [x, y, z], w, tall, { m = RED, turn = 0, thick = tall * 0.075, deep = 0.5, fine = true } = {}) {
  const c = cos(turn), d = sin(turn), at = (u, h, v = 0) => [x + u * c + v * d, y + h, z - u * d + v * c], n = fine ? 12 : 6;
  for (const e of [1, -1]) { const p = [-deep, tall * 0.9].map((h, i) => round(thick * (i ? 0.44 : 0.56), h, n).map(([u, , v]) => at((e * w * (i ? 0.95 : 1)) / 2 + u, h, v))); s.skin(m, p, { cap: false }); s.skin("paint #2b2523", [round(thick * 0.62, -deep, n), round(thick * 0.6, tall * (fine ? 0.09 : 0.18), n)].map((r) => r.map(([u, h, v]) => at((e * w) / 2 + u, h, v)))); }
  s.bar(m, at(-w * 0.62, tall * 0.72), at(w * 0.62, tall * 0.72), thick * 0.45, thick * 0.8);
  const cut = fine ? 6 : 2, rise = (t) => tall * 0.93 + tall * 0.035 * abs(t) ** 2.2;
  for (let i = 0; i < cut; i++) { const a = mix(-1, 1, i / cut), b = mix(-1, 1, (i + 1) / cut); s.bar(m, at(a * w * 0.7, rise(a)), at(b * w * 0.7, rise(b)), thick * 0.7, thick * 0.75); s.bar(fine ? "paint #2b2523" : m, at(a * w * 0.73, rise(a) + thick * 0.55), at(b * w * 0.73, rise(b) + thick * 0.55), thick * 0.95, thick * 0.4); }
}
