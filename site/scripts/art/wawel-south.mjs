// The south side of Wawel Hill in Kraków, as one model: the former hospital in dark brick, the Vicars' House beside the cathedral, Sandomierz Tower, the Bernardine and Vasa gates, two ruined towers and the brick walls between them.
// Walls and roofs follow GUGiK's open LoD2 model, and the tops of the free walls its surface model (`south` in wawel.json). Neither has openings, so windows, doors, moldings, ivy and colors are drawn by eye from openly licensed photos. Rows of windows are counted, but their exact places are not measured.
//   node site/scripts/art/wawel-south.mjs former-wawel-hospital.glb
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { groundAt, roofs } from "./lod2.mjs";
import { glb, shape } from "./tools.mjs";

const { hypot, max, min, floor, round, PI, cos, sin, atan2, abs } = Math, data = JSON.parse(readFileSync(new URL("wawel.json", import.meta.url), "utf8")).south, [E0, N0] = data.origin, SPOT = [-19, -98], [file = "former-wawel-hospital.glb"] = process.argv.slice(2);
const geo = (x, y) => fromGrid(E0 + x, N0 + y);
if (file === "--at") { const [lon, lat] = geo(...SPOT); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
const ground = groundAt("pl/krakow"), map = (x, y) => ground(E0 + x, N0 + y), Z = map(...SPOT), s = shape(), xyz = (x, y, z) => [x - SPOT[0], z - Z, -(y - SPOT[1])], mix = (a, b, t) => a + (b - a) * t;
const TILE = "tile #b5502f", COPPER = "copper #86a596", DARKBRICK = "brick #6e4a3b", REDBRICK = "brick #94503a", OLD = "brick #864a37", LIME = "ashlar #b9ae98", CREAM = "paint #dcc39a", STONE = "stone #d8cdb6", SILL = "stone #4d4642", WHITE = "paint #f2efe8", WOOD = "paint #5b3a2a", GLASS = "glass #46525c", DARK = "paint #2b2522", DOOR = "wood #7c3420", IVY = "paint #4c6a30", COPING = "stone #6d645b", CHIMNEY = "brick #a4553a", SLATE = "metal #4a4543";
const turned = (ring) => (ring.reduce((t, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return t + x * b - a * y; }, 0) > 0 ? ring : [...ring].reverse());

/** Draws a building's roofs and walls in the grid's own meters, and moves them to the model's spot. */
const raise = (planes, look) => { const before = new Map([...s.sets].map(([m, l]) => [m, l.length])), roof = roofs(planes); roof.draw(s, look); for (const [m, list] of s.sets) for (let i = before.get(m) ?? 0; i < list.length; i += 3) { list[i] -= SPOT[0]; list[i + 1] -= Z; list[i + 2] += SPOT[1]; } return roof; };
/** One wall from `a` to `b`, seen from outside: what can be put on it. */
const front = (a, b) => {
  const l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out = [u[1], -u[0]], at = (t, z, d) => xyz(a[0] + u[0] * t + out[0] * d, a[1] + u[1] * t + out[1] * d, z), plate = (m, t0, t1, z0, z1, d) => s.quad(m, at(t0, z0, d), at(t1, z0, d), at(t1, z1, d), at(t0, z1, d));
  /** A block that stands out of the wall, with its sides. */
  const block = (m, t0, t1, z0, z1, d) => { plate(m, t0, t1, z0, z1, d); s.quad(m, at(t0, z1, d), at(t1, z1, d), at(t1, z1, 0), at(t0, z1, 0)); s.quad(m, at(t0, z0, 0), at(t1, z0, 0), at(t1, z0, d), at(t0, z0, d)); s.quad(m, at(t0, z0, 0), at(t0, z0, d), at(t0, z1, d), at(t0, z1, 0)); s.quad(m, at(t1, z0, d), at(t1, z0, 0), at(t1, z1, 0), at(t1, z1, d)); };
  return { l, u, out, at, plate, block, mid: [mix(a[0], b[0], 0.5), mix(a[1], b[1], 0.5)] };
};
/** A window with crossbars: `lights` panes wide, with its upper part apart. */
const window = (f, t, z, w, h, { bar = WHITE, lights = 2, cross = 0.68, rim, sill = SILL } = {}) => {
  if (rim) f.block(rim, t - w / 2 - 0.22, t + w / 2 + 0.22, z - 0.2, z + h + 0.24, 0.07);
  f.plate(bar, t - w / 2, t + w / 2, z, z + h, 0.09); const n = 0.09, tops = cross ? [[n, h * cross - n / 2], [h * cross + n / 2, h - n]] : [[n, h - n]];
  for (let i = 0; i < lights; i++) for (const [p, q] of tops) f.plate(GLASS, t - w / 2 + (i * w) / lights + n, t - w / 2 + ((i + 1) * w) / lights - n * (i + 1 < lights ? 0.4 : 1), z + p, z + q, 0.12);
  if (sill) f.block(sill, t - w / 2 - 0.12, t + w / 2 + 0.12, z - 0.17, z, 0.2);
};
const spread = (l, gap, edge = 1) => { const n = max(1, floor((l - edge) / gap)); return Array.from({ length: n }, (_, k) => ((k + 0.5) * l) / n); };
const walls = (outlines, roof, draw) => { for (const o of outlines) { const ring = turned(o); ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (hypot(b[0] - a[0], b[1] - a[1]) < 1.5) return; const f = front(a, b), under = roof.on(f.mid[0] - f.out[0] * 0.4, f.mid[1] - f.out[1] * 0.4); if (under !== null && roof.on(f.mid[0] + f.out[0], f.mid[1] + f.out[1]) === null) draw(f, under); }); } };

// The former hospital: dark brick, rows of tall white windows, small ones under the eaves of its higher ends, and ivy.
{
  const { roofs: planes, outlines } = data.hospital, FLOOR = 222.7, roof = raise(planes, { roof: () => TILE, wall: () => DARKBRICK, foot: FLOOR - 2.2, eave: () => 0.6, trim: SILL });
  walls(outlines, roof, (f, under) => {
    const high = under > 242.3, top = min(under, high ? 243 : 239.6), base = FLOOR + 1.1, step = high ? 4.5 : 4.35, wide = high ? 1.25 : 1.9;
    f.plate(COPING, 0, f.l, FLOOR - 2.2, FLOOR + 0.3, 0.05); if (f.l < 2.4) return;
    spread(f.l, high ? 3.5 : 4.6).forEach((t, k, all) => {
      const door = f.l > 9 && k === floor(all.length / 2) && (f.l < 16 || f.out[1] > 0.5);
      for (let j = 0; j < 3; j++) { if (door && !j) { f.block(SILL, t - 1.05, t + 1.05, FLOOR - 0.6, FLOOR + 3.4, 0.16); f.plate(DOOR, t - 0.7, t + 0.7, FLOOR - 0.4, FLOOR + 2.3, 0.18); f.plate(GLASS, t - 0.7, t + 0.7, FLOOR + 2.4, FLOOR + 3, 0.18); continue; } window(f, t, base + j * step + 0.2, wide, 2.5, { lights: high ? 2 : 3 }); }
      if (high) window(f, t, top - 1.9, 1.2, 1, { cross: 0 });
      // Ivy climbs between the windows.
      const grow = abs(sin(f.mid[0] * 1.7 + k * 2.3)); if (grow > 0.35 && k + 1 < all.length) { const m = (t + all[k + 1]) / 2, w = (all[k + 1] - t - wide) / 2 - 0.2, h = 4 + grow * 9, n = 5; for (let i = 0; i < n; i++) f.plate(IVY, m - w * (1 - i / (n + 1)), m + w * (1 - ((i * 1.7) % n) / (n + 1)), FLOOR + (i * h) / n, FLOOR + ((i + 1) * h) / n, 0.045); }
    });
    if (high) f.block(SILL, 0, f.l, top - 2.75, top - 2.6, 0.08);
  });
}

// The Vicars' House: cream plaster, stone corners, brown windows in stone frames, a copper roof, a bay window under a carved gable and a brick stair tower.
{
  const { roofs: planes, outlines } = data.vicarage, FLOOR = 226.3, roof = raise(planes, { roof: () => COPPER, wall: (m, p, out, drop) => (p.low > 242 && drop < 20 ? REDBRICK : CREAM), foot: FLOOR - 2, eave: () => 0.5, trim: SLATE }), brown = { bar: WOOD, rim: STONE, sill: STONE };
  walls(outlines, roof, (f, under) => {
    const low = under < 236; f.plate(STONE, 0, f.l, FLOOR - 2, FLOOR + 0.8, 0.06); if (low || f.l < 2.2) return;
    f.block(STONE, 0, f.l, 236.1, 236.3, 0.1); f.block(STONE, 0, f.l, 239.9, 240.35, 0.2);
    if (f.l > 5) for (const e of [0, 1]) for (let k = 0; k < 16; k++) { const w = k % 2 ? 0.45 : 0.75, z = FLOOR + 0.8 + k * 0.82; f.plate(STONE, e ? f.l - w : 0, e ? f.l : w, z, z + 0.76, 0.05); }
    const south = f.l > 20 && f.out[1] < -0.5, bay = f.l * 0.7;
    for (const t of spread(f.l, 3.7, 1.4)) { if (south && abs(t - bay) < 2.4) continue; window(f, t, 228.7, 1, 1.7, brown); window(f, t, 232.6, 1.15, 1.9, brown); window(f, t, 237, 1.1, 1.7, brown); }
    if (south) {
      window(f, bay, 228.5, 1.9, 1.6, brown); window(f, bay, 237, 2, 1.7, { ...brown, lights: 4 });
      for (const e of [-1.9, 1.9]) f.block(STONE, bay + e - 0.22, bay + e + 0.22, FLOOR, 240, 0.12);
      // The bay window on its brackets, and the gable with a figure in a niche.
      f.block(STONE, bay - 1.45, bay + 1.45, 231.6, 235.6, 0.95); f.block(TILE, bay - 1.6, bay + 1.6, 235.6, 235.85, 1.1); for (const e of [-1, 1]) { f.block(STONE, bay + e - 0.2, bay + e + 0.2, 230.9, 231.6, 0.75); f.block(STONE, bay + e - 0.2, bay + e + 0.2, 230.3, 230.9, 0.4); }
      f.plate(WOOD, bay - 0.75, bay + 0.75, 233, 235, 0.97); for (const e of [-0.36, 0.36]) f.plate(GLASS, bay + e - 0.3, bay + e + 0.3, 233.1, 234.9, 0.99);
      const flat = [[-2.2, 240.3], [2.2, 240.3], [2.1, 241], [1.35, 241.4], [1.15, 243.1], [0.75, 243.8], [0, 244.1], [-0.75, 243.8], [-1.15, 243.1], [-1.35, 241.4], [-2.1, 241]]; for (let i = 1; i + 1 < flat.length; i++) { s.tri(STONE, ...[0, i, i + 1].map((k) => f.at(bay + flat[k][0], flat[k][1], 0.15))); s.tri(STONE, ...[0, i + 1, i].map((k) => f.at(bay + flat[k][0], flat[k][1], -0.35))); } flat.forEach((p, i) => { const q = flat[(i + 1) % flat.length]; s.quad(STONE, f.at(bay + p[0], p[1], 0.15), f.at(bay + p[0], p[1], -0.35), f.at(bay + q[0], q[1], -0.35), f.at(bay + q[0], q[1], 0.15)); });
      f.plate(DARK, bay - 0.42, bay + 0.42, 241.3, 243.2, 0.17); f.block(WHITE, bay - 0.2, bay + 0.2, 241.4, 242.9, 0.3);
    } else if (f.l > 9 && f.out[0] > 0.7) { f.block(STONE, f.l * 0.72 - 1.5, f.l * 0.72 + 1.5, FLOOR - 0.6, 230.6, 0.35); f.plate(DOOR, f.l * 0.72 - 0.9, f.l * 0.72 + 0.9, FLOOR - 0.6, 229.6, 0.37); }
  });
  for (const [x, y, z] of [[-8.5, 17, 243.6], [3, 15.5, 243.2], [-8, 30, 243]]) s.box(CHIMNEY, x - SPOT[0], -(y - SPOT[1]), 1.3, 0.7, z - Z - 1, z - Z + 1.6);
}

// Sandomierz Tower: round, of dark red brick, wider on small stone brackets at the top, under a cone of tiles. Its low annexes are the model's own roofs.
{
  const [X, Y, R] = [20.4, -141.4, 6.35], N = 32, FLOOR = 219.6, ring = (r, z) => Array.from({ length: N }, (_, i) => xyz(X + r * cos((i / N) * 2 * PI), Y + r * sin((i / N) * 2 * PI), z));
  raise(data.sandomierz.roofs.filter((p) => max(...p.map((q) => q[2])) < 240), { roof: () => TILE, wall: () => REDBRICK, foot: FLOOR - 4, eave: () => 0.3, trim: SILL });
  s.skin(LIME, [ring(R + 0.35, FLOOR - 4), ring(R + 0.25, 223.4)]); s.skin(REDBRICK, [ring(R + 0.1, 223.4), ring(R, 247.4)], { cap: false }); s.skin(REDBRICK, [ring(R + 0.5, 248.1), ring(R + 0.5, 251.7)], { cap: false }); s.skin(SILL, [ring(R + 0.55, 248), ring(R + 0.55, 248.2)], { base: true }); s.skin(TILE, [ring(R + 0.95, 251.6), ring(R * 0.5, 254.6), ring(0.15, 257.7)]); s.skin(SILL, [ring(R + 0.5, 251.35), ring(R + 0.98, 251.6)], { cap: false });
  for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * 2 * PI, p = (r, z) => xyz(X + r * cos(a), Y + r * sin(a), z); s.bar(LIME, p(R + 0.25, 247.2), p(R + 0.25, 248), 0.5, 0.42); }
  const pane = (deg, z, w, h, r) => { const a = (deg * PI) / 180, c = [X + r * cos(a), Y + r * sin(a)], t = [-sin(a), cos(a)], f = front([c[0] - t[0] * 1.2, c[1] - t[1] * 1.2], [c[0] + t[0] * 1.2, c[1] + t[1] * 1.2]); f.block(STONE, 1.2 - w / 2 - 0.25, 1.2 + w / 2 + 0.25, z - 0.25, z + h + 0.25, 0.08); f.plate(GLASS, 1.2 - w / 2, 1.2 + w / 2, z, z + h, 0.11); };
  for (let k = 0; k < 8; k++) pane(k * 45 + 12, 249.4, 0.6, 0.85, R + 0.5); for (let k = 0; k < 8; k++) pane(k * 45 + 30, 244.6, 0.7, 0.95, R + 0.02); for (const [d, z] of [[250, 239.6], [255, 235], [300, 231], [200, 237], [20, 239], [330, 235.6], [160, 233], [70, 236]]) pane(d, z, 0.75, 1.3, R + 0.06);
  s.bar(SLATE, xyz(X, Y, 257.4), xyz(X, Y, 260), 0.1);
}

/** A wall or ruin along its outline, up to `top`: a flat top under a dark coping, over ground that may slope. */
const solid = (line, top, side, over, { lip = 0.12, foot = 1 } = {}) => {
  const ring = turned(line), flat = ring.map(([x, y]) => new Vector2(x, y)); for (const t of ShapeUtils.triangulateShape(flat, [])) { let [a, b, c] = t.map((i) => ring[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b]; s.tri(over, xyz(...a, top), xyz(...b, top), xyz(...c, top)); }
  return ring.map((a, i) => { const b = ring[(i + 1) % ring.length]; if (hypot(b[0] - a[0], b[1] - a[1]) < 0.05) return null; const f = front(a, b); s.quad(side, xyz(...a, min(map(...a), top) - foot), xyz(...b, min(map(...b), top) - foot), xyz(...b, top), xyz(...a, top)); if (lip) f.block(COPING, 0, f.l, top - 0.28, top + 0.02, lip); return f; }).filter(Boolean);
};
for (const { id, top, line } of data.walls) {
  if (id === "w201558320") {
    // The stepped terrace below the castle: brick, with a parapet of battlements and narrow slits.
    for (const f of solid(line, top, REDBRICK, LIME)) { if (f.out[0] + f.out[1] * 0.2 < -0.2 && f.l > 20) continue; for (let t = 0; t < f.l - 0.4; t += 1.9) f.block(REDBRICK, t, min(f.l, t + 1.25), top, top + 0.8, 0.01); for (const t of spread(f.l, 2.4)) f.plate(DARK, t - 0.1, t + 0.1, top - 1.6, top - 0.7, 0.03); }
  } else if (id === "w85151343" || id === "w85151345") solid(line, top, LIME, SLATE);
  else if (id === "w396001666" || id === "w398941788") for (const f of solid(line, top, LIME, COPING)) f.plate(OLD, 0, f.l, top - 5, top - 0.3, 0.04);
  else for (const f of solid(line, top, OLD, COPING, { lip: 0.18 })) for (const t of f.l > 5 ? spread(f.l, 2.6) : []) f.block(COPING, t - 0.35, t + 0.35, top - 0.95, top - 0.75, 0.2);
}

/** A gate: two sides of a passage under a round arch, from the ground to `top`. */
const gate = ([x0, y0], [x1, y1], deep, wide, spring, top, m, rim, floorAt) => {
  const f = front([x0, y0], [x1, y1]), c = f.l / 2, r = wide / 2, low = floorAt - 5, n = 12, arc = Array.from({ length: n + 1 }, (_, i) => { const a = PI * (1 - i / n); return [c + r * cos(a), spring + r * sin(a)]; });
  for (const d of [0, -deep]) { const q = (t, z) => f.at(t, z, d), face = (k, ...p) => s.quad(k, ...(d ? p.reverse() : p)); face(m, q(0, low), q(c - r, low), q(c - r, top), q(0, top)); face(m, q(c + r, low), q(f.l, low), q(f.l, top), q(c + r, top)); for (let i = 0; i < n; i++) face(m, q(...arc[i]), q(...arc[i + 1]), q(arc[i + 1][0], top), q(arc[i][0], top)); const e = d ? d - 0.08 : 0.08, z = (k, w) => f.at(c + (arc[k][0] - c) * w, spring + (arc[k][1] - spring) * w, e); for (let i = 0; i < n; i++) face(rim, z(i, 1), z(i + 1, 1), z(i + 1, 1.18), z(i, 1.18)); }
  for (const [t, k] of [[c - r, 1], [c + r, 0]]) { const p = [f.at(t, low, 0), f.at(t, low, -deep), f.at(t, spring, -deep), f.at(t, spring, 0)]; s.quad(rim, ...(k ? p : p.reverse())); }
  for (let i = 0; i < n; i++) s.quad(rim, f.at(...arc[i + 1], 0), f.at(...arc[i], 0), f.at(...arc[i], -deep), f.at(...arc[i + 1], -deep));
  s.quad(m, f.at(0, low, -deep), f.at(0, low, 0), f.at(0, top, 0), f.at(0, top, -deep)); s.quad(m, f.at(f.l, low, 0), f.at(f.l, low, -deep), f.at(f.l, top, -deep), f.at(f.l, top, 0));
  return f;
};
// The Bernardine Gate: a wide arch under a dark pitched roof, grown over with ivy.
{ const deep = 3.4, f = gate([36.6, -131.4], [48.6, -136.6], deep, 4.4, 222.6, 226.4, OLD, LIME, 219.8), P = (t, z, d) => f.at(t, z, d), r = 228.9, e = 0.45; s.quad(SLATE, P(-e, 226.2, e), P(f.l + e, 226.2, e), P(f.l + e, r, -deep / 2), P(-e, r, -deep / 2)); s.quad(SLATE, P(f.l + e, 226.2, -deep - e), P(-e, 226.2, -deep - e), P(-e, r, -deep / 2), P(f.l + e, r, -deep / 2)); s.tri(OLD, P(f.l, 226.3, 0), P(f.l, 226.3, -deep), P(f.l, r, -deep / 2)); s.tri(OLD, P(0, 226.3, -deep), P(0, 226.3, 0), P(0, r, -deep / 2));
  for (const [t0, t1, lo] of [[0.1, 3.4, 220], [8.9, 11.9, 220.6], [3.4, 8.9, 225.1]]) for (let i = 0; i < 6; i++) { const w = (t1 - t0) / 6, z = lo + 0.5 * abs(sin(i * 2.1 + t0)); f.plate(IVY, t0 + i * w, t0 + (i + 1) * w, z, 226.3, 0.12 + 0.05 * (i % 2)); } }
// The Vasa Gate: pale stone with a round arch, a molding and a sloping roof against the cathedral's wall.
{ const [plane] = data.vasa.roofs; const f = gate([-3.6, 70.6], [5, 72.9], 6.2, 3.4, 228.4, 235.6, LIME, STONE, 224.6); f.block(STONE, -0.1, f.l + 0.1, 232.9, 233.3, 0.25); f.block(STONE, -0.1, f.l + 0.1, 235.3, 235.7, 0.35); for (const t of [0.3, 1.9, f.l - 2.5, f.l - 0.9]) f.block(STONE, t, t + 0.6, 224, 233, 0.16); s.quad(TILE, f.at(-0.3, 235.6, 0.4), f.at(f.l + 0.3, 235.6, 0.4), f.at(f.l + 0.3, 238.2, -3.1), f.at(-0.3, 238.2, -3.1)); s.quad(TILE, f.at(f.l + 0.3, 235.6, -6.6), f.at(-0.3, 235.6, -6.6), f.at(-0.3, 238.2, -3.1), f.at(f.l + 0.3, 238.2, -3.1)); s.tri(LIME, f.at(f.l, 235.6, 0), f.at(f.l, 235.6, -6.2), f.at(f.l, 238.1, -3.1)); s.tri(LIME, f.at(0, 235.6, -6.2), f.at(0, 235.6, 0), f.at(0, 238.1, -3.1)); void plane; }

// Poland's grid is turned a little against true north here.
{ const [a, b] = [geo(...SPOT), geo(SPOT[0] + 100, SPOT[1])]; s.turn((atan2(b[1] - a[1], (b[0] - a[0]) * cos((a[1] * PI) / 180)) * 180) / PI); }
writeFileSync(file, glb(s)); let n = 0, bad = 0; for (const p of s.sets.values()) { n += p.length / 9; for (const v of p) if (!Number.isFinite(v)) bad++; } console.log(`${file}: ${n} triangles, ${bad} bad numbers, ground ${round(Z * 10) / 10}`);
