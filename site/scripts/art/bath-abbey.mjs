// Draws Bath Abbey: a tall church of about 1500 with flying buttresses, a long central tower, and stone angels that climb ladders on its west front.
//   node site/scripts/art/bath-abbey.mjs places/gb/bath
// Plan and heights: the Environment Agency's laser scan. Fronts: the plates in John Britton's The History and Antiquities of Bath Abbey Church (1825), and the photos in Thomas Perkins's The Abbey Churches of Bath and Malmesbury (1901), which show the pinnacles added since.
import { M, bath, box, mix, side } from "./bath-kit.mjs";

const { PI, cos, sin, hypot, min, max, sqrt } = Math;
const FOOT = 24.4, V = 1.35, HALF = 6.25, WIDE = 12.8, WEST = -38, EAST = 25, EAVES = 47, RIDGE = 49.1, AISLE = 35.3, T = { u0: -5.1, u1: 3.3, half: 20 }, TOWER = { u0: -5, u1: 4.4, v0: -5.35, v1: 7.75 };
/** The middle lines of the buttresses along the nave and the choir. */
const NAVE = [-37, -29.2, -23.15, -17.1, -11.05, T.u0], CHOIR = [T.u1, 9.6, 15.5, 22];
const GLASS = "glass #3d4650", LEAD = "lead #8b8f8c";

await bath((d) => {
  const { k } = d, up = (a, b, z) => [a, z, -b];
  /** Half the width of a pointed window at a height above its springing. */
  const crown = (r, rise, x) => { const R = (r * r + rise * rise) / (2 * r); return sqrt(max(0, R * R - (Math.abs(x) + R - r) ** 2)); };
  /** An opening with upright stone bars that run into the arch, and crossbars above rows of small arches. */
  const light = (f, c, w, y0, y1, { lights = 5, cross = [], rise = w * 0.56, deep = 0.45, square = false } = {}) => {
    const r = w / 2, spring = square ? y1 : y1 - rise, t = w > 5 ? 0.17 : 0.13;
    return { u0: c - r, u1: c + r, y0, y1, deep, arch: !square, rise, fill: (_, e) => {
      k.pane(GLASS, f, c - r, c + r, y0, y1, e);
      const top = (x) => (square ? y1 : spring + crown(r, rise, x)), step = w / lights;
      for (let i = 1; i < lights; i++) { const x = -r + i * step; k.block(M.trim, f, c + x - t / 2, c + x + t / 2, y0, top(x), e, e + 0.16); }
      // Above the springing, the bars stand twice as close.
      if (!square) for (let i = 0; i < lights; i++) { const x = -r + (i + 0.5) * step, z = top(x); if (z > spring + step * 0.75) k.block(M.trim, f, c + x - t * 0.35, c + x + t * 0.35, spring + step * 0.5, z, e, e + 0.12); }
      for (const [n, y] of [...cross, ...(square ? [] : [spring])].entries()) {
        if (n < cross.length) k.block(M.trim, f, c - r, c + r, y - 0.1, y + 0.1, e, e + 0.18);
        for (let i = 0; i < lights; i++) { const a = c - r + i * step, q = step / 2; let last = null; for (let j = 0; j <= 4; j++) { const x = -q + (j * step) / 4, p = [a + q + x, y - (n < cross.length ? 0.1 : -q * 0.9) - q * 1.1 + crown(q, q * 1.1, x)]; if (last) k.s.quad(M.trim, f.at(...last, e + 0.12), f.at(...p, e + 0.12), f.at(p[0], p[1] + 0.13, e + 0.12), f.at(last[0], last[1] + 0.13, e + 0.12)); last = p; } }
      }
    } };
  };
  /** The molding that follows an arch, and its sill. */
  const hood = (f, h, o = 0) => { const r = (h.u1 - h.u0) / 2, c = (h.u0 + h.u1) / 2, rise = h.rise, sp = h.y1 - rise; if (h.arch) { let last = null; for (let i = 0; i <= 12; i++) { const x = -r + (i / 12) * 2 * r, z = sp + crown(r, rise, x), n = [x / r, 0.8], l = hypot(...n), p = [[c + x, z], [c + x + (n[0] / l) * 0.28, z + (n[1] / l) * 0.28]]; if (last) { k.s.quad(M.trim, f.at(...last[0], o + 0.14), f.at(...p[0], o + 0.14), f.at(...p[1], o + 0.14), f.at(...last[1], o + 0.14)); k.s.quad(M.trim, f.at(...last[1], o + 0.14), f.at(...p[1], o + 0.14), f.at(...p[1], o), f.at(...last[1], o)); } last = p; } } k.s.quad(M.trim, f.at(h.u0 - 0.1, h.y0 - 0.45, o + 0.12), f.at(h.u1 + 0.1, h.y0 - 0.45, o + 0.12), f.at(h.u1 + 0.1, h.y0, o - 0.1), f.at(h.u0 - 0.1, h.y0, o - 0.1)); };
  const wall = (f, a, b, y0, y1, holes, o = 0, m = M.block) => { k.wall(m, f, a, b, y0, y1, o, holes); for (const h of holes) hood(f, h, o); };
  /** A parapet of open stonework with battlements on it. */
  const pierced = (f, a, b, y, { h = 0.75, up: rise = 0.55, slope = 0 } = {}) => {
    const n = max(1, Math.round((b - a) / 1.75)), w = (b - a) / n, z = (u) => y + ((u - a) / (b - a)) * slope;
    for (let i = 0; i < n; i++) {
      const u0 = a + i * w, u1 = u0 + w, y0 = min(z(u0), z(u1));
      d.curb(M.trim, f, u0, u1, y0 - 0.15, y0 + 0.12, -0.28, 0.1); d.curb(M.trim, f, u0, u1, y0 + h - 0.14, y0 + h, -0.24, 0.04);
      for (let j = 0; j < 4; j++) d.curb(M.trim, f, u0 + ((j + 0.5) * w) / 4 - 0.07, u0 + ((j + 0.5) * w) / 4 + 0.07, y0 + 0.12, y0 + h - 0.14, -0.18, -0.02);
      d.curb(M.trim, f, u0 + w * 0.22, u1 - w * 0.22, y0 + h, y0 + h + rise, -0.22, 0.02); d.curb(M.trim, f, u0 + w * 0.18, u1 - w * 0.18, y0 + h + rise, y0 + h + rise + 0.1, -0.27, 0.07);
    }
  };
  /** A slim stone spire with knobs of leaves up its edges. */
  const spire = (u, v, r, y0, y1, n = 4) => {
    const ring = n === 4 ? (m, s) => k.square(m, u, v, s) : (m, s) => k.turned(m, u, v, s, n); ring(M.trim, [[r, y0], [0.05, y1 - 0.3]]);
    for (let j = 1; j < 5; j++) { const t = j / 5, q = r * (1 - t) * (n === 4 ? 1.05 : 1), y = mix(y0, y1 - 0.3, t); for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * 2 * PI, e = q * (n === 4 ? Math.SQRT2 : 1); k.square(M.trim, u + cos(a) * e, v + sin(a) * e, [[0.02, y - 0.12], [0.11, y + 0.03], [0.02, y + 0.16]]); } }
    k.square(M.trim, u, v, [[0.05, y1 - 0.45], [0.2, y1 - 0.25], [0.04, y1]]);
  };
  const pin = (u, v, r, y0, y1) => { const mid = mix(y0, y1, 0.42); k.square(M.stone, u, v, [[r, y0], [r, mid]]); k.square(M.trim, u, v, [[r * 1.22, mid - 0.1], [r * 1.22, mid + 0.08]]); spire(u, v, r * 0.85, mid + 0.05, y1); };
  /** A buttress around `c` on a wall, in stages of [top, meters out] that end in slopes. */
  const buttress = (f, c, w, stages, y0 = FOOT - 3) => {
    let y = y0; stages.forEach(([top, out], i) => { const next = stages[i + 1]?.[1] ?? 0, drop = (out - next) * 1.1, a = c - w / 2, b = c + w / 2; k.block(M.block, f, a, b, y, top - drop, -0.05, out); k.block(M.trim, f, a - 0.06, b + 0.06, top - drop - 0.18, top - drop, 0, out + 0.08); k.s.quad(M.trim, f.at(a, top - drop, out), f.at(b, top - drop, out), f.at(b, top, next), f.at(a, top, next)); for (const e of [a, b]) { const t = [f.at(e, top - drop, 0), f.at(e, top - drop, out), f.at(e, top, next), f.at(e, top, 0)]; k.s.quad(M.block, ...(e === a ? t : t.reverse())); } y = top - drop; });
  };
  const line = (list) => list.slice(1).map((b, i) => [(list[i] + b) / 2, b - list[i]]);

  // ---------- The long sides, north and south ----------
  for (const g of [1, -1]) {
    // u runs east on both sides, so `s` turns it into meters along the wall as seen from outside.
    const vOut = V + g * WIDE, vIn = V + g * HALF, mk = (v, a, b) => (g > 0 ? side([b, v], [a, v]) : side([a, v], [b, v])), s = (f, u) => (g > 0 ? f.plan(0)[0] - u : u - f.plan(0)[0]);
    for (const [a, b, posts] of [[WEST, T.u0, NAVE], [T.u1, 27.9, CHOIR]]) {
      const f = mk(vOut, a, b), nave = posts === NAVE, bays = line(posts), end = nave ? T.u0 : EAST;
      // The aisle, with a plain last bay at the east end.
      wall(f, 0, f.long, FOOT - 3, AISLE, bays.map(([u, w]) => light(f, s(f, u), min(3.9, w - 1.9), 28.1, 33.7, { cross: [30.4] })));
      d.band(f, 0, f.long, FOOT + 0.7, FOOT + 1, 0.18); d.band(f, 0, f.long, 27.35, 27.6, 0.15); d.band(f, 0, f.long, AISLE - 0.25, AISLE, 0.2); pierced(f, 0, f.long, AISLE);
      d.roof(LEAD, [a, vOut, 34.3], [b, vOut, 34.3], [b, vIn, 35.4], [a, vIn, 35.4]);
      // The upper windows, which fill nearly the whole wall.
      const c = mk(vIn, a, end); wall(c, 0, c.long, 34, EAVES, bays.map(([u, w]) => light(c, s(c, u), min(4.35, w - 1.4), 36.9, 45.9, { cross: [39.9] })));
      d.cornice(c, 0, c.long, EAVES + 0.2, { out: 0.3, h: 0.5 }); pierced(c, 0, c.long, EAVES + 0.2);
      for (const u of posts.slice(1, nave ? -1 : undefined)) {
        buttress(f, s(f, u), 1.15, [[30.2, 1.35], [35.6, 0.95]]); buttress(c, s(c, u), 0.8, [[46.9, 0.35]], 34); pin(u, vOut + g * 0.35, 0.42, 34.8, 40.2); pin(u, vIn + g * 0.1, 0.28, EAVES, 51);
        // A straight strut over a half arch.
        const e = side([u, vOut + g * 0.3], [u, vIn]), L = e.long, low = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [t * L, 35 + 6.7 * sin((t * PI) / 2) ** 0.9]; });
        for (let i = 0; i < 8; i++) { const [p, q] = [low[i], low[i + 1]], z = (x) => mix(36.9, 44.2, x / L); k.slab(M.stone, e, [p, q, [q[0], z(q[0])], [p[0], z(p[0])]], -0.24, 0.24); }
        k.slab(M.trim, e, [[0, 36.9], [L, 44.2], [L, 44.4], [0, 37.1]], -0.32, 0.32);
      }
    }
    // The transept: its two long walls, and the end with one tall window.
    const vEnd = V + g * T.half, tall = { cross: [31.4, 35, 38.6] };
    for (const [u, out] of [[T.u0, -1], [T.u1, 1]]) {
      const f = out * g > 0 ? side([u, vIn], [u, vEnd]) : side([u, vEnd], [u, vIn]), at = (v) => Math.abs(v - f.plan(0)[1]);
      wall(f, 0, f.long, FOOT - 3, EAVES, [light(f, at(V + g * 9.6), 3.7, 37, 45.6, { cross: [39.9] }), light(f, at(V + g * 16.3), 4.1, 28.4, 45.6, tall)].filter((h) => h.u0 > 0.2 && h.u1 < f.long - 0.2));
      d.cornice(f, 0, f.long, EAVES + 0.2, { out: 0.3, h: 0.5 }); pierced(f, 0, f.long, EAVES + 0.2);
      buttress(f, at(V + g * (T.half - 0.6)), 1.1, [[33, 1.5], [41, 1.1], [46.5, 0.7]]); buttress(f, at(V + g * WIDE), 0.8, [[46.9, 0.4]], 34); pin(u, V + g * WIDE, 0.28, EAVES, 51);
    }
    const f = g > 0 ? side([T.u1, vEnd], [T.u0, vEnd]) : side([T.u0, vEnd], [T.u1, vEnd]), m = f.long / 2;
    wall(f, 0, f.long, FOOT - 3, EAVES, [light(f, m, 4.7, 28.4, 45.4, tall)]); d.band(f, 0, f.long, FOOT + 0.7, FOOT + 1, 0.18); d.band(f, 0, f.long, 27.4, 27.65, 0.15);
    k.slab(M.block, f, [[0, EAVES], [f.long, EAVES], [m, RIDGE + 0.6]], -0.5, 0); k.slab(M.trim, f, [[-0.1, EAVES], [m, RIDGE + 0.6], [f.long + 0.1, EAVES], [f.long + 0.1, EAVES + 0.3], [m, RIDGE + 0.95], [-0.1, EAVES + 0.3]], -0.6, 0.15);
    pierced(f, 0, m, EAVES + 0.4, { slope: 2.1 }); pierced(f, m, f.long, EAVES + 2.5, { slope: -2.1 });
    for (const u of [0.6, f.long - 0.6]) { buttress(f, u, 1.1, [[33, 1.5], [41, 1.1], [46.5, 0.7]]); const [x, y] = f.plan(u, 0.1); pin(x, y, 0.5, 46, 54); }
    for (const [a, b] of [[T.u0, -0.9], [T.u1, -0.9]]) d.roof(LEAD, [a, vIn, EAVES + 0.15], [a, vEnd, EAVES + 0.15], [b, vEnd, RIDGE], [b, vIn, RIDGE]);
    d.roof(LEAD, [WEST, vIn, EAVES + 0.15], [EAST, vIn, EAVES + 0.15], [EAST, V, RIDGE], [WEST, V, RIDGE]);
  }

  // ---------- The tower, longer from north to south ----------
  const { u0, u1, v0, v1 } = TOWER, plan = box(u0, u1, v0, v1), deck = 63.8;
  for (let i = 0; i < 4; i++) {
    const f = side(plan[i], plan[(i + 1) % 4]), m = f.long / 2, two = [m - f.long * 0.19, m + f.long * 0.19], w = f.long * 0.2;
    const row = (y0, y1) => two.map((c) => ({ ...light(f, c, w, y0, y1, { lights: 2, cross: [mix(y0, y1, 0.42)], rise: w * 0.7, deep: 0.5 }) }));
    wall(f, 0, f.long, 44, 55.6, row(50.6, 54.6)); wall(f, 0, f.long, 55.6, deck, row(57, 62.6));
    for (const y of [49.9, 55.8, 63.4]) d.band(f, 0, f.long, y, y + 0.3, 0.25);
    // Tall sunk panels between the windows.
    for (const c of [f.long * 0.155, m, f.long * 0.845]) for (const [a, b] of [[50.4, 55.4], [56.6, 63]]) for (const e of [-0.32, 0, 0.32]) k.block(M.trim, f, c + e - 0.06, c + e + 0.06, a, b, 0, 0.12);
    pierced(f, 0.9, f.long - 0.9, deck, { h: 1, up: 0.7 });
  }
  k.lid(LEAD, plan, deck + 0.02); d.pole(-0.3, 1.2, deck, 76.5);
  for (const [u, v] of [[u0 + 0.5, v0 + 0.5], [u1 - 0.5, v0 + 0.5], [u1 - 0.5, v1 - 0.5], [u0 + 0.5, v1 - 0.5]]) {
    k.turned(M.block, u, v, [[1.15, 44], [1.15, 64.6]], 8); for (const y of [49.9, 55.8, 63.4, 66.6]) k.turned(M.trim, u, v, [[1.15, y - 0.1], [1.32, y], [1.32, y + 0.25], [1.1, y + 0.45]], 8);
    k.turned(M.stone, u, v, [[1.05, 64.6], [1.05, 68.6]], 8); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; k.square(M.trim, u + cos(a) * 1.08, v + sin(a) * 1.08, [[0.09, 64.8], [0.09, 68.6]]); }
    k.turned(M.trim, u, v, [[1.1, 68.4], [1.3, 68.6], [1.3, 69], [0.9, 69.1]], 8); spire(u, v, 0.92, 69, 74.2, 8);
  }

  // ---------- The turrets of the west and east fronts ----------
  const turret = (u, v, r, foot, eight, top, tip) => {
    k.square(M.block, u, v, [[r * 1.12, FOOT - 3], [r * 1.12, foot], [r, foot + 0.5], [r, eight]]); k.square(M.trim, u, v, [[r * 1.1, eight - 0.3], [r * 1.1, eight]]);
    k.turned(M.stone, u, v, [[r * 1.02, eight], [r * 0.92, eight + 0.5], [r * 0.92, top]], 8); const half = mix(eight, top, 0.55);
    for (const y of [half, top - 0.1]) k.turned(M.trim, u, v, [[r * 0.92, y - 0.2], [r * 1.08, y], [r * 1.08, y + 0.2], [r * 0.9, y + 0.35]], 8);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; k.square(M.trim, u + cos(a) * r * 0.98, v + sin(a) * r * 0.98, [[0.1, eight + 0.5], [0.1, top]]); const b = ((i + 0.5) / 8) * 2 * PI; k.square(M.trim, u + cos(b) * r * 0.95, v + sin(b) * r * 0.95, [[0.18, top + 0.1], [0.18, top + 0.6]]); }
    spire(u, v, r * 0.72, top + 0.1, tip, 8);
  };
  for (const g of [1, -1]) { turret(WEST - 0.1, V + g * 6.2, 1.45, 28.6, 47.1, 53.3, 57.2); turret(EAST - 0.4, V + g * 6.2, 1.5, 30, 48.7, 53, 57.4); }

  // ---------- The west front ----------
  const w = side([WEST, V + HALF], [WEST, V - HALF]), c = HALF;
  const door = { u0: c - 1.25, u1: c + 1.25, y0: FOOT, y1: 29.1, deep: 1.1, arch: true, rise: 1.7, open: true, fill: (h, e) => { k.pane("wood #5a4030", w, h.u0, h.u1, h.y0, h.y1, e); for (const u of [c - 0.62, c, c + 0.62]) k.block("wood #453022", w, u - 0.05, u + 0.05, h.y0, h.y1, e, e + 0.06); } };
  const big = light(w, c, 7.5, 31.7, 45.9, { lights: 7, cross: [35.6, 39.2], rise: 4.9, deep: 0.7 });
  k.wall(M.block, w, 0, w.long, FOOT - 3, 47.6, 0, [door, big]); hood(w, big); hood(w, door);
  k.block(M.stone, w, c - 2.35, c - 1.75, FOOT, 30, 0, 0.3); k.block(M.stone, w, c + 1.75, c + 2.35, FOOT, 30, 0, 0.3); d.band(w, c - 4.7, c + 4.7, 30, 30.4, 0.55); pierced(w, c - 4.6, c + 4.6, 30.5);
  for (const e of [-1, 1]) { const [x, y] = w.plan(c + e * 3.1, 0.35); d.figure(x, y, 26.6, 2.3); k.block(M.trim, w, c + e * 3.1 - 0.4, c + e * 3.1 + 0.4, 26.2, 26.6, 0, 0.7); k.block(M.trim, w, c + e * 3.1 - 0.4, c + e * 3.1 + 0.4, 29.1, 29.7, 0, 0.7); }
  // A low gable with rows of small angels, and Christ in the middle.
  k.slab(M.block, w, [[0, 47.6], [w.long, 47.6], [w.long, 47.7], [c, 50], [0, 47.7]], -0.6, 0); k.slab(M.trim, w, [[0, 47.7], [c, 50], [w.long, 47.7], [w.long, 48], [c, 50.35], [0, 48]], -0.7, 0.2);
  pierced(w, 1.4, c - 0.5, 48.5, { slope: 1.7 }); pierced(w, c + 0.5, w.long - 1.4, 50.2, { slope: -1.7 });
  { const [x, y] = w.plan(c, 0.35); d.figure(x, y, 47.5, 2.4); k.block(M.trim, w, c - 0.55, c + 0.55, 50, 52.4, -0.4, 0.55); const [a, b] = w.plan(c, 0.05); spire(a, b, 0.5, 52.4, 54); }
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const u = c + e * (0.95 + i * 0.85), y = 44.9 + j * 0.85 - i * 0.05, r = Math.abs(u - c); if (y < 41 + crown(3.75, 4.9, min(3.7, r)) + 0.35 || y > 48.6 - r * 0.38) continue; const [x, z] = w.plan(u, 0.1); d.figure(x, z, y, 0.72); }
  // The ladders on the two turrets, with angels that climb up and down.
  for (const g of [1, -1]) {
    const f = side([WEST - 1.55, V + g * 6.2 + 1.45], [WEST - 1.55, V + g * 6.2 - 1.45]), m = 1.45;
    for (const e of [-0.3, 0.3]) k.block(M.trim, f, m + e - 0.06, m + e + 0.06, 29.4, 46.3, 0, 0.22); for (let y = 29.7; y < 46.2; y += 0.42) k.block(M.trim, f, m - 0.3, m + 0.3, y, y + 0.09, 0.05, 0.18);
    for (const [i, y] of [30.2, 32.9, 35.6, 38.3, 41, 43.6].entries()) { const [x, z] = f.plan(m + (i % 2 ? 0.02 : -0.02), 0.34); d.figure(x, z, y, 1.35); }
    for (const e of [-1.05, 1.05]) for (const y of [31, 35.2, 39.4, 43.4]) { const [x, z] = f.plan(m + e, 0.15); d.figure(x, z, y, 1.6); k.block(M.trim, f, m + e - 0.3, m + e + 0.3, y - 0.3, y, 0, 0.42); k.block(M.trim, f, m + e - 0.3, m + e + 0.3, y + 1.8, y + 2.2, 0, 0.42); }
  }
  // The west ends of the aisles, under a sloping parapet.
  for (const g of [1, -1]) {
    const inner = V + g * (HALF + 0.9), outer = V + g * WIDE, f = g > 0 ? side([WEST + 0.4, outer], [WEST + 0.4, inner]) : side([WEST + 0.4, inner], [WEST + 0.4, outer]), L = f.long, hi = g > 0 ? L : 0, m = g > 0 ? L * 0.46 : L * 0.54;
    const win = light(f, m, 3, 28, 33.4, { lights: 4, cross: [30.3] }), gate = { u0: m - 0.5, u1: m + 0.5, y0: FOOT, y1: 26.6, deep: 0.6, arch: true, rise: 0.6, fill: (h, e) => k.pane("wood #5a4030", f, h.u0, h.u1, h.y0, h.y1, e) };
    wall(f, 0, L, FOOT - 3, 35.2, [win, gate]); k.slab(M.block, f, g > 0 ? [[0, 35.2], [L, 35.2], [L, 37.4], [0, 35.3]] : [[0, 35.2], [L, 35.2], [L, 35.3], [0, 37.4]], -0.5, 0);
    g > 0 ? pierced(f, 0, L, 35.4, { slope: 2.1 }) : pierced(f, 0, L, 37.5, { slope: -2.1 }); d.band(f, 0, L, 27.35, 27.6, 0.15);
    buttress(f, L - hi + (g > 0 ? 0.6 : -0.6), 1.2, [[30.2, 1.5], [36, 1]]); { const [x, y] = f.plan(L - hi + (g > 0 ? 0.6 : -0.6), 0.2); pin(x, y, 0.45, 35, 41); }
    const o = g > 0 ? side([T.u0, outer], [WEST + 0.4, outer]) : side([WEST + 0.4, outer], [T.u0, outer]); buttress(o, g > 0 ? o.long - 0.6 : 0.6, 1.2, [[30.2, 1.5], [36, 1]]);
  }

  // ---------- The east end: a tall window in a square frame, between the ends of the aisles ----------
  const e = side([EAST, V - HALF], [EAST, V + HALF]), east = light(e, HALF, 6.7, 30.6, 46, { lights: 7, cross: [34.6, 38.6], rise: 4.2, deep: 0.8 });
  wall(e, 0, e.long, FOOT - 5, 47.6, [east]); k.slab(M.block, e, [[0, 47.6], [e.long, 47.6], [HALF, 50.2]], -0.6, 0); k.slab(M.trim, e, [[0, 47.6], [HALF, 50.2], [e.long, 47.6], [e.long, 47.9], [HALF, 50.55], [0, 47.9]], -0.7, 0.2); pierced(e, 1.4, HALF, 48.4, { slope: 1.9 }); pierced(e, HALF, e.long - 1.4, 50.3, { slope: -1.9 });
  for (const u of [-3.6, 3.6]) k.block(M.trim, e, HALF + u - 0.15, HALF + u + 0.15, 30.2, 46.6, 0, 0.25); k.block(M.trim, e, HALF - 3.75, HALF + 3.75, 46.4, 46.7, 0, 0.25); d.band(e, 0, e.long, 30, 30.3, 0.3);
  for (const g of [1, -1]) {
    const inner = V + g * HALF, outer = V + g * WIDE, f = g > 0 ? side([27.9, inner], [27.9, outer]) : side([27.9, outer], [27.9, inner]), m = f.long / 2;
    wall(f, 0, f.long, FOOT - 5, AISLE, [light(f, m, 2.6, 28.4, 33, { lights: 3, cross: [30.4] }), { u0: m - 0.6, u1: m + 0.6, y0: FOOT + 0.4, y1: 27, deep: 0.6, arch: true, rise: 0.7, fill: (h, z) => k.pane("wood #5a4030", f, h.u0, h.u1, h.y0, h.y1, z) }]); pierced(f, 0, f.long, AISLE); d.band(f, 0, f.long, AISLE - 0.25, AISLE, 0.2);
    const q = g > 0 ? side([EAST, inner], [27.9, inner]) : side([27.9, inner], [EAST, inner]); k.pane(M.block, q, 0, q.long, FOOT - 5, AISLE, 0); pierced(q, 0, q.long, AISLE);
    for (const u of [0.6, f.long - 0.6]) { buttress(f, u, 1.1, [[30.2, 1.5], [35, 1]]); const [x, y] = f.plan(u, 0.1); pin(x, y, 0.45, 35, 40.6); }
  }

  // ---------- The low rooms against the south side ----------
  for (const [a, b, z] of [[-33.6, -6.2, 27.4], [4.2, 9.2, 28.5]]) {
    const v = V - WIDE, low = v - 4.7; for (const f of [side([a, low], [b, low]), side([b, low], [b, v]), side([a, v], [a, low])]) { const n = Math.round(f.long / 3.4); wall(f, 0, f.long, FOOT - 3, z - 0.3, n > 0 ? Array.from({ length: n }, (_, i) => light(f, ((i + 0.5) * f.long) / n, 1.6, FOOT + 0.8, z - 0.75, { lights: 3, square: true, deep: 0.25 })) : []); d.band(f, 0, f.long, z - 0.3, z, 0.15); d.parapet(f, 0, f.long, z, z + 0.45); }
    k.lid(LEAD, box(a, b, low, v), z);
  }
}, {
  id: "bath-abbey", name: "Bath Abbey", at: [51.381414, -2.358736], turn: 7.7, building: "w39333604",
  notes: "Plan and heights are from the Environment Agency's laser scan. The windows, buttresses and ladders follow the plates in John Britton's book of 1825 and the photos in Thomas Perkins's of 1901. The carved figures are simplified, and their number is an estimate.",
});
