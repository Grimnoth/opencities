// What Canterbury's old buildings share: their colors, walls that face one way, round-headed windows, rows of small arches,
// pierced parapets, flint and timber walls, and whole small churches. It builds on york-kit.mjs, and the scripts named
// canterbury-*.mjs use it. Plans are [u, v] corners in meters, counterclockwise seen from above. Heights are above the ground outside.
import { M, around, bays, box, mix, ring, side, york } from "./york-kit.mjs";

const { cos, max, min, round } = Math;

/** Stone from Caen, creamy where it was renewed, under lead and Kent's clay tiles. The far-away version keeps 18 colors, so use few. */
Object.assign(M, { stone: "ashlar #c4b594", trim: "stone #d3c7a9", worn: "ashlar #ab9e82", dark: "stone #8f8672", pane: "slate #3b434a", lead: "lead #a7acab", tile: "slate #96573c", oak: "paint #4a392b", path: "stone #a79f8e", grass: "paint #566f38" });
/** Flint walls, slate roofs, limewash, dark timber and red brick. */
export const FLINT = "stone #a19c8f", RAG = "stone #a59b84", SLATE = "slate #5f646a", WHITE = "paint #e6e0d0", TIMBER = "paint #46382c", BRICK = "brick #9c5a43", GOLD = "paint #c39a3c", RED = "paint #a33a2c", BLUE = "paint #34507e", GLOW = "glass #46515a";
export { M, around, bays, box, mix, ring, side };
export const BOTH = [-1, 1];

/** A wall along the building that faces south (-1) or north (1). `x(u)` is a spot along it. */
export const long = (g, v, u0, u1) => { const f = g < 0 ? side([u0, v], [u1, v]) : side([u1, v], [u0, v]); return Object.assign(f, { x: (u) => (g < 0 ? u - u0 : u1 - u) }); };
/** A wall across the building that faces west (-1) or east (1). */
export const cross = (g, u, v0, v1) => { const f = g > 0 ? side([u, v0], [u, v1]) : side([u, v1], [u, v0]); return Object.assign(f, { x: (v) => (g > 0 ? v - v0 : v1 - v) }); };

export function canterbury() {
  const d = york(), { k } = d, { trim, stone, dark, worn } = M;
  /** A band along a wall, closed at both ends. */
  d.band = (m, f, a, b, y, h = 0.35, out = 0.18) => k.block(m, f, a, b, y - h * 0.6, y + h * 0.2, 0, out);
  /** A pointed window with a molding over it. */
  d.window = (f, c, w, y0, y1, o = {}) => { const h = d.gothic(f, c, w, y0, y1, o); d.hood(f, h, o.m ?? trim, 0.22, 0.14); return h; };
  /** The same with a round head, as before 1180. */
  d.norman = (f, c, w, y0, y1, o = {}) => d.window(f, c, w, y0, y1, { lights: 1, rise: w / 2, deep: 0.5, ...o });
  /** A window drawn on the wall instead of in it. */
  d.flat = (f, c, w, y0, y1, o = {}) => { const h = d.gothic(f, c, w, y0, y1, o); h.fill(h, 0.03); d.hood(f, h, o.m ?? trim, 0.18, 0.16); };
  /** A plain opening with bars, such as a square window in a house. */
  d.light = (f, c, w, y0, y1, { across = 2, up = 2, m = trim, deep = 0.25, glass = M.pane, bar = 0.07 } = {}) => ({ u0: c - w / 2, u1: c + w / 2, y0, y1, deep, fill: (q, e) => {
    k.pane(glass, f, q.u0, q.u1, q.y0, q.y1, e);
    for (let i = 1; i < across; i++) k.block(m, f, q.u0 + (w * i) / across - bar / 2, q.u0 + (w * i) / across + bar / 2, q.y0, q.y1, e, e + 0.06);
    for (let i = 1; i < up; i++) k.block(m, f, q.u0, q.u1, y0 + ((y1 - y0) * i) / up - bar / 2, y0 + ((y1 - y0) * i) / up + bar / 2, e, e + 0.06);
  } });
  /** A door. `rise` gives it an arch. */
  d.door = (f, c, w, y1, { y0 = 0, rise, m = M.oak, deep = 0.6 } = {}) => ({ u0: c - w / 2, u1: c + w / 2, y0, y1, deep, ...(rise && { arch: true, rise }), fill: (q, e) => k.pane(m, f, q.u0, q.u1, q.y0, q.y1, e) });
  /** A row of small blind arches between slim columns. */
  d.arcade = (f, a, b, y0, y1, n, { back = worn, pier = 0.24, pointed = false, laced = false, m = trim } = {}) => {
    const step = (b - a) / n, w = step - pier, holes = [];
    for (let i = 0; i < n; i++) { const c = a + step * (i + 0.5), rise = pointed ? w * 0.85 : w / 2; holes.push({ u0: c - w / 2, u1: c + w / 2, y0, y1, arch: true, rise, deep: 0.2, fill: (q, e) => k.pane(back, f, q.u0, q.u1, q.y0, q.y1, e) }); if (i) k.block(m, f, a + step * i - 0.07, a + step * i + 0.07, y0, y1 - rise, 0, 0.1); }
    // Arches that cross each other, as on the towers beside the eastern arms.
    if (laced) for (let i = 0; i + 1 < n; i++) d.rib(m, f, Array.from({ length: 9 }, (_, j) => { const t = Math.PI * (1 - j / 8); return [a + step * (i + 1) + step * cos(t), y1 - w / 2 + step * Math.sin(t)]; }), 0.12, 0, 0.1);
    return holes;
  };
  /** A pierced parapet: a rail on small posts, with a dark gap showing between them. */
  d.parapet = (f, a, b, y, h = 1.3, m = stone) => {
    k.pane(dark, f, a, b, y, y + h, -0.12); d.back(m, f, a, b, y - 0.1, y + h, -0.4);
    k.block(m, f, a, b, y + h - 0.3, y + h, -0.4, 0.06); k.block(m, f, a, b, y - 0.1, y + 0.28, -0.4, 0.06);
    const n = max(1, round((b - a) / 0.95)), w = (b - a) / n; for (let i = 0; i <= n; i++) k.pane(m, f, max(a, a + i * w - 0.17), min(b, a + i * w + 0.17), y + 0.28, y + h - 0.3, 0.03);
  };
  /** A plain low wall on top of a wall, with a cap. */
  d.curb = (f, a, b, y, h = 0.8, m = stone) => { k.block(m, f, a, b, y, y + h, -0.4, 0.02); d.back(m, f, a, b, y - 0.1, y + h, -0.4); k.block(trim, f, a, b, y + h, y + h + 0.14, -0.46, 0.1); d.back(trim, f, a, b, y + h, y + h + 0.14, -0.46); };
  /** An upright gable over a wall `f`, from `a` to `b`, with a stone edge and a cross. */
  d.gable = (m, f, a, b, y0, y1, { deep = 0.7, cap = trim, cross: top = true } = {}) => {
    const c = (a + b) / 2; k.slab(m, f, [[a, y0], [b, y0], [c, y1]], -deep, 0);
    d.rib(cap, f, [[a, y0 + 0.1], [c, y1 + 0.15], [b, y0 + 0.1]], 0.36, -deep, deep + 0.12);
    const behind = { ...f, at: (s, y, e = 0) => f.at(f.long - s, y, -deep - e) }, z = f.long; d.rib(cap, behind, [[z - b, y0 + 0.1], [z - c, y1 + 0.15], [z - a, y0 + 0.1]], 0.36, -0.02, 0.03);
    if (top) for (const [w, a, b] of [[0.1, 0, 1.3], [0.42, 0.75, 0.95]]) { k.block(cap, f, c - w, c + w, y1 + a, y1 + b, -deep / 2 - 0.1, -deep / 2 + 0.1); d.back(cap, f, c - w, c + w, y1 + a, y1 + b, -deep / 2 - 0.1); }
  };
  /** Timber framing on a limewashed or brick wall: posts, rails and a few braces. */
  d.timber = (f, a, b, y0, y1, { pitch = 0.75, m = TIMBER, brace = true, out = 0.07, rails = 1, w = 0.16 } = {}) => {
    const n = max(1, round((b - a) / pitch)); for (let i = 0; i <= n; i++) k.block(m, f, max(a, a + ((b - a) * i) / n - w / 2), min(b, a + ((b - a) * i) / n + w / 2), y0, y1, 0, out);
    for (let i = 0; i <= rails + 1; i++) { const y = y0 + ((y1 - y0) * i) / (rails + 1); k.block(m, f, a, b, y - 0.1, y + 0.1, 0, out + 0.02); }
    if (brace && b - a > 2.4) for (const [p, q] of [[a, a + 1.1], [b, b - 1.1]]) d.rib(m, f, [[p, y0 + (y1 - y0) * 0.35], [q, y1]], w, 0, out);
  };
  /**
   * One box of a church, with windows between buttresses. `walls` lists the sides that are drawn: s, e, n and w.
   * `gable` puts upright ends on the ridge, and `win` is [width, foot, tip, lights].
   */
  d.part = ([u0, u1], [v0, v1], [foot, eave, ridge = eave], { m = FLINT, roof = M.tile, along = "u", walls = "senw", win, n, plain = "", props = false, gables = true, hip = 0, lean, holes = {}, head = "bars", edge = trim, round: norman = false, crown = false, over = 0.3 } = {}) => {
    around(box(u0, u1, v0, v1)).forEach((f, i) => {
      const name = "senw"[i], isEnd = (along === "u") === "ew".includes(name); if (!walls.includes(name)) return;
      const count = n ?? max(1, round(f.long / 4.2)), list = [...(holes[name]?.(f) ?? [])];
      if (win && !plain.includes(name) && !holes[name]) { const [w, a, b, lights = 2] = win; for (const c of isEnd ? [f.long / 2] : bays(0, f.long, count)) list.push(norman ? d.norman(f, c, w, a, b) : d.window(f, c, w, a, b, { lights, head, rise: w * 0.75 })); }
      k.wall(m, f, 0, f.long, foot, eave, 0, list); if (!foot) k.block(edge, f, 0, f.long, 0, 0.5, 0, 0.14);
      if (lean && lean !== name && "ns".includes(lean) !== "ns".includes(name)) { const right = { e: "n", n: "w", w: "s", s: "e" }[name] === lean; k.slab(m, f, right ? [[0, eave], [f.long, eave], [f.long, ridge]] : [[0, eave], [f.long, eave], [0, ridge]], -0.4, 0); }
      else if (isEnd && !lean && !hip && gables && ridge > eave) d.gable(m, f, 0, f.long, eave, ridge + 0.3, { cap: edge });
      if (crown) { d.band(edge, f, 0, f.long, eave, 0.25, 0.14); d.battlements(m, f, 0, f.long, eave, { low: 0.35, h: 0.5, w: 0.9, gap: 0.65 }); }
      if (props) { const q = isEnd ? 1 : count; for (let j = 0; j <= q; j++) d.buttress(m, f, min(f.long - 0.35, max(0.35, (j * f.long) / q)), 0.6, [[eave * 0.5, 0.75], [eave * 0.82, 0.4]], 0, edge); }
    });
    const o = lean || crown ? 0 : over, low = eave - (ridge - eave) * (o / (Math.min(u1 - u0, v1 - v0) / 2 || 1));
    if (lean) { const h = { n: [v1, 1], s: [v0, 1], e: [u1, 0], w: [u0, 0] }[lean]; d.roof(roof, ...box(u0, u1, v0, v1).map((p) => [...p, p[h[1]] === h[0] ? ridge : eave])); }
    else if (ridge === eave) k.lid(roof, box(u0, u1, v0, v1), eave);
    else d.ridged(roof, along === "u" ? u0 + 0.05 : u0 - o, along === "u" ? u1 - 0.05 : u1 + o, along === "u" ? v0 - o : v0 + 0.05, along === "u" ? v1 + o : v1 - 0.05, low, ridge, { along, hip, wall: null });
  };
  /** A square church tower with battlements. `stages` are heights of string courses, `bell` is [width, foot, tip, lights, how many]. */
  d.tower = ([u0, u1], [v0, v1], top, { m = FLINT, edge = trim, stages = [], bell, low, props = 1, roof = M.lead, door, turret, pins = 0, crown = {} } = {}) => {
    around(box(u0, u1, v0, v1)).forEach((f, i) => {
      const list = []; if (bell) { const [w, a, b, lights = 2, q = 1] = bell; for (const c of bays(f.long * (q > 1 ? 0.12 : 0), f.long * (q > 1 ? 0.88 : 1), q)) list.push(d.window(f, c, w, a, b, { lights, glass: dark, rise: w * 0.7 })); }
      if (low) { const [w, a, b, lights = 2] = low; list.push(d.window(f, f.long / 2, w, a, b, { lights, head: "bars", rise: w * 0.7 })); }
      if (door === "senw"[i]) list.push(d.door(f, f.long / 2, 1.5, 2.5, { rise: 1 }));
      k.wall(m, f, 0, f.long, 0, top, 0, list); k.block(edge, f, 0, f.long, 0, 0.6, 0, 0.18); for (const y of [...stages, top]) d.band(edge, f, 0, f.long, y, 0.28, 0.16);
      d.battlements(m, f, 0, f.long, top, { low: 0.45, h: 0.65, w: 0.9, gap: 0.65, ...crown });
      if (props) for (const c of [0.5, f.long - 0.5]) d.buttress(m, f, c, 0.9, [[top * 0.38, 1.1 * props], [top * 0.64, 0.75 * props], [top * 0.86, 0.4 * props]], 0, edge);
    });
    k.lid(roof, box(u0, u1, v0, v1), top); if (turret) { const [c, r, h] = turret; k.turned(m, ...c, [[r, 0], [r, h], [r * 1.1, h + 0.1], [r * 1.1, h + 0.4]], 8); k.turned(roof, ...c, [[r, h + 0.4], [0.05, h + 0.4 + r]], 8); }
    if (pins) for (const p of box(u0 + 0.35, u1 - 0.35, v0 + 0.35, v1 - 0.35)) d.pinnacle(edge, p, top, top + pins, 0.3, { knobs: 1 });
  };
  /** How many triangles there are. */
  d.count = (name) => { let n = 0; for (const p of k.s.sets.values()) n += p.length / 9; console.log(name, round(n), "triangles", k.s.sets.size, "colors"); };
  return d;
}
