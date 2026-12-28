// St Augustine's Abbey with its great gate, and Canterbury's best-known houses and library, drawn in code.
// Run: node site/scripts/art/canterbury-buildings.mjs places/gb/canterbury [abbey,weavers]
// Plans, walls and roofs are measured from the Environment Agency's laser scan of 2017. Windows, doors, timber and colors are estimated.
import { BLUE, BRICK, FLINT, M, SLATE, TIMBER, WHITE, around, bays, box, canterbury, cross, long, ring } from "./canterbury-kit.mjs";

const { stone, trim, worn, dark, lead, tile, oak, path, pane } = M, { PI, cos, sin, max, round } = Math, [folder, only] = process.argv.slice(2);
const SCAN = "Plan and heights are measured from the Environment Agency's laser scan of 2017.", RUBBLE = "cliff #a59a87", TERRACOTTA = "stone #b98a62";
const road = (c, w, h, rise, deep) => ({ u0: c - w / 2, u1: c + w / 2, y0: 0, y1: h, arch: true, rise, deep, open: true });

/** A house with timber framing under pale plaster. `floors` lists the foot and top of each story, and `n` the windows along each side. */
function house(d, [u0, u1], [v0, v1], [eave, ridge], { m = WHITE, frame = TIMBER, floors = [[0.3, 2.7], [3, 5.2]], along = "u", walls = "senw", n = {}, w = 1.3, roof = tile, pitch = 0.6, over = 0.3 } = {}) {
  d.part([u0, u1], [v0, v1], [0, eave, ridge], { m, roof, along, walls: "", over });
  around(box(u0, u1, v0, v1)).forEach((f, i) => {
    const name = "senw"[i]; if (!walls.includes(name)) return; const q = n[name] ?? max(1, round(f.long / 2.6)), end = (along === "u") === "ew".includes(name), spots = bays(0, f.long, q);
    d.k.wall(m, f, 0, f.long, 0, eave, 0, floors.flatMap(([a, b], j) => spots.map((c) => d.light(f, c, w, a + (j ? 0.7 : 0.6), b - 0.25, { across: 3, up: 2, m: frame, deep: 0.15 }))));
    // Posts stand between the windows, with rails under and over them.
    if (frame) for (const [a, b] of floors) { for (const y of [a, b]) d.k.block(frame, f, 0, f.long, y - 0.1, y + 0.1, 0, 0.1); const s = f.long / q; spots.forEach((c) => { for (const e of [-1, 1]) { const x0 = e < 0 ? c - s / 2 : c + w / 2 + 0.05, x1 = e < 0 ? c - w / 2 - 0.05 : c + s / 2, p = max(1, round((x1 - x0) / pitch)); for (let g = 0; g <= p; g++) { const x = x0 + ((x1 - x0) * g) / p; d.k.block(frame, f, max(0, x - 0.07), Math.min(f.long, x + 0.07), a, b, 0, 0.07); } } d.k.block(frame, f, c - w / 2 - 0.1, c + w / 2 + 0.1, a + 0.45, a + 0.58, 0, 0.09); }); }
    if (end && ridge > eave) { d.gable(m, f, 0, f.long, eave, ridge + 0.15, { deep: 0.3, cap: frame || trim, cross: false }); if (frame) beams(d, f, 0, f.long, eave, ridge, frame); }
  });
}
/** Posts and a tie beam in a gable. */
const beams = (d, f, a, b, y0, y1, frame = TIMBER) => { const c = (a + b) / 2, half = (b - a) / 2, n = max(2, round(half / 0.6)); d.k.block(frame, f, a, b, y0 - 0.12, y0 + 0.12, 0, 0.1); for (let i = -n + 1; i < n; i++) { const h = (y1 - y0) * (1 - Math.abs(i) / n) - 0.15; if (h > 0.2) d.k.block(frame, f, c + (i * half) / n - 0.06, c + (i * half) / n + 0.06, y0, y0 + h, 0, 0.06); } };
/** A gable that stands on a wall, with a small roof running back into the big one. `f` is the wall and `c` its middle. */
function dormer(d, f, c, w, y0, y1, back, { m = WHITE, frame = TIMBER, foot = y0, out = 0.12, roof = tile } = {}) {
  const g = { ...f, at: (s, y, e = 0) => f.at(s, y, e + out) }, p = (s, y, e) => { const [u, v] = f.plan(s, e); return [u, v, y]; };
  if (foot < y0) { d.k.block(m, g, c - w / 2, c + w / 2, foot, y0, -out, 0); d.k.pane(pane, g, c - w * 0.32, c + w * 0.32, y0 - 1.1, y0 - 0.15, 0.03); if (frame) for (const t of [-0.32, -0.11, 0.11, 0.32]) d.k.block(frame, g, c + w * t - 0.05, c + w * t + 0.05, foot, y0, 0, 0.06); }
  d.gable(m, g, c - w / 2, c + w / 2, y0, y1, { deep: 0.25, cap: frame || trim, cross: false }); if (frame) beams(d, g, c - w / 2, c + w / 2, y0, y1, frame);
  for (const e of [-1, 1]) { const a = [p(c + e * (w / 2 + 0.15), y0 - 0.1, out), p(c, y1 + 0.05, out), p(c, y1 + 0.05, -back), p(c + e * (w / 2 + 0.15), y0 - 0.1, 0)]; d.roof(roof, ...(e > 0 ? a : a.reverse())); }
}

const PLACES = {
  // The abbey that Augustine founded about 598. Of its great church one wall of the nave, a corner of a tower and the feet of its pillars still stand.
  abbey() {
    const d = canterbury(), { k } = d, O = [30, 45], at = (u, v) => [u - O[0], v - O[1]], B = (a, b, c, e) => box(a - O[0], b - O[0], c - O[1], e - O[1]);
    const L = (g, v, a, b) => long(g, v - O[1], a - O[0], b - O[0]), lump = (a, b, c, e, h, m = RUBBLE) => d.prism(m, m, B(a, b, c, e), -0.8, h);
    // The north wall of the nave, 11 to 13 m high, with round Norman windows that were later filled with brick. Its top is broken.
    const TOPS = [[9, 11, 7.6], [11, 14, 9.6], [14, 17.5, 10.6], [17.5, 21, 11.4], [21, 24, 12.1], [24, 27, 12.5], [27, 31.5, 12.8], [31.5, 34, 9], [34, 37, 7.2], [37, 40, 4.6], [40, 43.5, 3.4], [43.5, 58, 1]];
    for (const g of [-1, 1]) {
      const f = L(g, g < 0 ? 52.9 : 54.2, 9, 34), y = 7; k.wall(RUBBLE, f, 0, f.long, 0, y, 0, [13.2, 18.4, 23.6, 28.8].map((u) => { const h = d.norman(f, f.x(u - O[0]), 1.9, 3.1, 6.7, { glass: g < 0 ? "brick #a5674f" : "cliff #93897a", lights: 1, m: worn, deep: 0.4 }); return h; }));
      for (const u of [11, 15.8, 21, 26.2, 31.4]) k.block(worn, f, f.x(u - O[0]) - 0.35, f.x(u - O[0]) + 0.35, 0, 8.4, 0, 0.35);
      d.band(worn, f, 0, f.long, 2.6, 0.3, 0.12);
    }
    for (const [a, b, h] of TOPS) { d.prism(RUBBLE, RUBBLE, B(a, b, 52.9, 54.2), h > 7 ? 7 : -0.8, h); if (h > 6) lump(a + (b - a) * 0.2, a + (b - a) * 0.65, 53.1, 54, h + 0.55); }
    // Ethelbert's Tower: what is left at the northwest corner, and the wall behind it.
    lump(-0.4, 2.6, 45.6, 48.4, 8.2); lump(0.2, 1.6, 46.2, 47.8, 9.1); lump(2.6, 5.6, 46, 47.6, 6.9); lump(3, 4.4, 46.2, 47.4, 7.8); lump(5.6, 8.4, 46.4, 47.4, 2); lump(8.2, 9.3, 46.4, 52.9, 2.1); lump(8.3, 10.6, 52.4, 55, 7.2);
    for (const [u, v] of [[0.2, 45.9], [2.3, 45.9]]) k.turned(worn, ...at(u, v), [[0.42, 0], [0.42, 6.4], [0.52, 6.6], [0.3, 6.9]], 8);
    // Stumps of the pillars, and the feet of the outer walls.
    for (let i = 0; i < 11; i++) for (const v of [47.2, 36.6]) if (i || v < 40) lump(4.4 + i * 5.3, 5.9 + i * 5.3, v - 0.7, v + 0.7, 1.05, worn);
    lump(9, 58, 29.6, 30.6, 1.1); lump(63.8, 64.8, 20.6, 34, 1.2); lump(63.8, 75.5, 20.6, 21.6, 1.2); lump(63.8, 64.8, 50, 63, 1.2); lump(63.8, 75.5, 62.4, 63.4, 1.2); lump(66.6, 69, 46.8, 49, 4.2); lump(66.8, 69, 35.4, 37.4, 3); lump(75, 76, 21.6, 62.4, 1);
    // The round ends of the chapels and of the crypt at the east end.
    for (const [u, v, r] of [[76, 58.6, 4.2], [76, 25.4, 4.2], [91, 42, 11.4]]) for (let i = 0; i < 9; i++) { const a = -PI / 2 + (PI * (i + 0.5)) / 9, p = [u + r * cos(a), v + r * sin(a)], s = ((r * PI) / 9) * 0.62; d.prism(worn, worn, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => at(p[0] + x * 0.45 * cos(a) - y * s * sin(a), p[1] + x * 0.45 * sin(a) + y * s * cos(a))), -0.8, 1.1); }
    lump(76, 91, 52.8, 53.9, 1.1); lump(76, 91, 30.1, 31.2, 1.1); for (let i = 0; i < 6; i++) for (const v of [46.4, 37.6]) k.turned(worn, ...at(79 + i * 2.6, v), [[0.4, 0], [0.4, 1.2], [0.52, 1.3], [0.52, 1.5]], 8);
    const a = (-12.5 * PI) / 180, home = [51.2779 + (O[0] * sin(a) + O[1] * cos(a)) / 111320, 1.0872 + (O[0] * cos(a) - O[1] * sin(a)) / (111320 * cos((51.2779 * PI) / 180))];
    return { d, id: "w146809186", building: "w146809186", home, turn: -12.5, name: "St Augustine's Abbey", open: true, notes: `${SCAN} The filled windows, the buttresses and the broken tops between the measured points are estimated. The crypt lies below the ground and isn't drawn.` };
  },
  // The abbey's great gate, built by Abbot Fyndon about 1300, and the guest hall beside it.
  "fyndons-gate"() {
    const d = canterbury(), { k } = d, m = stone, B = box(-2.8, 4.3, -2.9, 2.9), GATE = 3.2;
    around(B).forEach((f, i) => {
      const c = f.long / 2; k.wall(m, f, 0, f.long, 0, 11, 0, i % 2 ? [road(c, GATE, 4.8, 1.8, 3.55), ...(i === 3 ? [-1.1, 1.1].map((e) => d.window(f, c + e, 1.4, 7, 9.8, { lights: 2 })) : [d.window(f, c, 1.8, 7, 9.8, { lights: 3 })])] : []);
      if (i % 2) { d.hood(f, { u0: c - GATE / 2, u1: c + GATE / 2, y1: 4.8, rise: 1.8 }, trim, 0.4, 0.25); if (i === 3) { const n = 9; for (const u of bays(0.8, f.long - 0.8, n)) { k.pane(worn, f, u - 0.2, u + 0.2, 5.5, 6.4, 0.02); d.rib(trim, f, [[u - 0.26, 5.5], [u - 0.26, 6.2], [u, 6.5], [u + 0.26, 6.2], [u + 0.26, 5.5]], 0.08, 0.02, 0.08); } } }
      for (const y of [5.3, 6.7, 10.9]) d.band(trim, f, 0, f.long, y, 0.3, 0.18); d.battlements(m, f, 0, f.long, 11, { low: 0.5, h: 0.8, w: 0.9, gap: 0.65 });
    });
    k.lid(lead, B, 11); d.slopes(tile, box(-2, 3.8, -2.3, 2.3), 11.1, [0.8, 0], 12.4);
    for (const v of [-3.8, 3.8]) {
      const c = [-2.9, v], r = 1.75; k.turned(m, ...c, [[r + 0.3, 0], [r + 0.3, 1], [r, 1.3], [r, 16.4], [r + 0.2, 16.6], [r + 0.2, 17]], 8); for (const y of [5.3, 6.7, 10.9, 13.2]) k.turned(trim, ...c, [[r, y - 0.25], [r + 0.18, y - 0.1], [r + 0.18, y], [r, y + 0.2]], 8);
      for (const f of around(ring(c, r, 8, 0))) for (const [y0, y1, p] of [[7.4, 10.2, worn], [13.7, 16, dark]]) { k.pane(p, f, f.long * 0.28, f.long * 0.72, y0, y1 - 0.3, 0.02); d.rib(trim, f, [[f.long * 0.22, y0], [f.long * 0.22, y1 - 0.5], [f.long * 0.5, y1], [f.long * 0.78, y1 - 0.5], [f.long * 0.78, y0]], 0.1, 0.02, 0.09); }
      k.lid(lead, ring(c, r, 8, 0), 16.9); around(ring(c, r + 0.18, 8, 22.5)).forEach((f) => { k.block(m, f, 0.1, f.long * 0.62, 17, 17.9, -0.35, 0); d.back(m, f, 0.1, f.long * 0.62, 17, 17.9, -0.35); }); k.turned(m, c[0] + 0.6, v - Math.sign(v) * 0.5, [[0.55, 16.9], [0.55, 18.6], [0.05, 19.4]], 8);
    }
    // The guest hall and the ranges south of it.
    d.part([-3.6, 3.2], [-10, -3], [0, 6.6, 9.4], { m: FLINT, along: "v", walls: "ew", win: [1.7, 2.6, 5.4, 2], n: 2 }); d.part([-3.9, 2.4], [-18.6, -8.2], [0, 7.2, 9.4], { m: FLINT, along: "v", win: [1.8, 2.8, 6, 3], n: 3, props: true, walls: "wns" }); d.part([-3.4, 8.2], [-18.6, -12.8], [0, 6.8, 9.6], { m: FLINT, win: [1.5, 2.4, 5.4, 2], n: 4, walls: "se" }); d.part([-1, 8.2], [-12.9, -8.4], [0, 6.4, 8.7], { m: FLINT, win: [1.5, 2.4, 5.2, 2], n: 3, walls: "ne" });
    // Its corner on the scan is at [-46.6, -16] in a grid that the abbey's own plan shares.
    const a = (-14.5 * PI) / 180, [u, v] = [-46.5, -16], home = [51.2779 + (u * sin(a) + v * cos(a)) / 111320, 1.0872 + (u * cos(a) - v * sin(a)) / (111320 * cos((51.2779 * PI) / 180))];
    return { d, home, turn: -14.5, name: "Fyndon's Gate", building: "w151650297", gates: [{ width: 3, height: 4.2, ends: [[-6, 0], [6.2, 0]] }], notes: `${SCAN} Carving, windows and the arch are estimated.` };
  },
  // Weavers who fled from Flanders and France worked along this arm of the river. The house stands with its feet in the water.
  weavers() {
    const d = canterbury(), F3 = [[0.3, 2.6], [2.9, 5.2]];
    house(d, [-0.6, 4.6], [-5.6, 16.6], [5.5, 8.3], { along: "v", floors: F3, n: { s: 2, e: 9, n: 2, w: 8 }, w: 1.35 }); house(d, [-5, 0.2], [-5.7, 0.5], [5.4, 7.9], { along: "v", floors: F3, walls: "snw", n: { s: 2, n: 1, w: 2 } }); house(d, [-10.3, -5], [-5.7, 6.4], [5.5, 8.2], { along: "v", floors: F3, n: { s: 2, n: 2 } });
    d.part([-9, 3.4], [-3.4, 0.6], [5, 6.8, 9.1], { m: WHITE, walls: "", over: 0.2 }); d.part([-5.1, -0.6], [0.4, 7.2], [0, 5, 7], { m: WHITE, along: "v", walls: "wn", win: [1.1, 3.2, 4.6, 2], n: 2, gables: false, edge: TIMBER }); house(d, [-4.4, -0.6], [8, 16.4], [6, 8.5], { along: "v", walls: "snw" });
    const e = cross(1, 4.6, -5.6, 16.6); for (const v of [-3, 1, 4.8, 8.6, 12.4]) dormer(d, e, e.x(v), 2.5, 6.6, 8.1, 3, { foot: 5.2 }); for (const [u, v] of [[-4.8, 0], [2, 7.5], [-8, 3]]) d.prism(BRICK, BRICK, box(u - 0.45, u + 0.45, v - 0.7, v + 0.7), 5, 10);
    // Its feet stand in the river.
    d.k.block("stone #8d8778", e, 0, e.long, -2.5, 0.3, -0.5, 0.12);
    return { d, home: [51.2801099, 1.0784134], turn: -41.07, name: "Old Weavers' House", building: "w759626451", replaces: ["w759626452"], notes: `${SCAN} The windows, the timber and the gables along the river are estimated.` };
  },
  // A hospital for pilgrims since the 12th century, on a bridge over the river.
  eastbridge() {
    const d = canterbury(), o = { m: FLINT };
    d.part([11, 16.6], [-12, 1.4], [0, 8.6, 13], { ...o, along: "v", win: [1.4, 4.6, 7, 2], n: 3, holes: { e: (f) => [d.door(f, f.long / 2, 1.7, 2.9, { rise: 1.2 }), ...bays(0, f.long, 3).map((c) => d.window(f, c, 1.4, 4.8, 7.3, { lights: 2 }))] } });
    d.part([-5.4, 11.2], [-8.6, -2.2], [0, 6.8, 11], { ...o, walls: "snw", win: [1.5, 3, 5.9, 2], n: 4 }); d.part([-5.4, 9.4], [-2.4, 2.6], [0, 5.4, 7.6], { ...o, walls: "nw", win: [1.3, 2.4, 4.4, 2], n: 4 }); d.part([10.6, 15.4], [1.2, 13], [0, 6.2, 9], { along: "v", m: WHITE, walls: "ewn", win: null, gables: true, edge: TIMBER, holes: { e: (f) => bays(0, f.long, 4).flatMap((c) => [d.light(f, c, 1.3, 1, 2.4), d.light(f, c, 1.2, 3.9, 5.3)]) } });
    return { d, home: [51.2798326, 1.0782992], turn: 36.3, name: "Eastbridge Hospital", building: "w759626448", notes: `${SCAN} Windows and doors are estimated.` };
  },
  // The museum and library that James Beaney's gift paid for, of 1899, with a new part behind it.
  beaney() {
    const d = canterbury(), { k } = d, x0 = -28.6, x1 = -17.6, V0 = -22, V1 = -3; d.part([x0, x1], [V0, V1], [0, 10.4, 16], { m: BRICK, along: "v", walls: "sen", win: [1.2, 5.4, 8, 2], n: 4, edge: TERRACOTTA });
    // The front on the High Street: stone below, patterned brick and timber above, a bay in the middle, and three gables.
    const f = cross(-1, x0, V0, V1), W = f.long, A = "stone #cbb48c", cs = [W * 0.19, W * 0.5, W * 0.81];
    k.wall(BRICK, f, 0, W, 0, 10.4, 0, [...bays(0.5, W - 0.5, 5).map((c, i) => (i === 2 ? d.door(f, c, 2.2, 3.4, { rise: 1 }) : d.norman(f, c, 2, 1.1, 3.5, { lights: 3, m: TERRACOTTA }))), ...cs.flatMap((c) => [d.light(f, c, 3, 5, 7.2, { across: 5, up: 2, m: A }), d.light(f, c, 3, 8.1, 9.8, { across: 5, up: 1, m: A })])]);
    for (const y of [4.3, 7.7, 10.3]) d.band(A, f, 0, W, y, 0.45, 0.25); for (const c of [0.35, W / 3, (W * 2) / 3, W - 0.35]) k.block(TERRACOTTA, f, c - 0.3, c + 0.3, 0, 10.6, 0, 0.3);
    cs.forEach((c, i) => dormer(d, f, c, i === 1 ? 6 : 5, 11.8, i === 1 ? 16 : 15, 5, { foot: 10.4, out: 0.3 })); for (const s of [(cs[0] + cs[1]) / 2, (cs[1] + cs[2]) / 2]) { k.pane(BLUE, f, s - 0.4, s + 0.4, 8.2, 9.7, 0.02); }
    for (const v of [V0 + 0.6, V1 - 0.6]) d.prism(BRICK, TERRACOTTA, box(-22, -20.6, v - 0.5, v + 0.5), 10, 18.6);
    // The galleries behind, under slate roofs, and the street front of 2012.
    const L = { m: BRICK, roof: SLATE, edge: trim, win: [1.6, 5.6, 9, 2], head: "bars" }; d.part([-17.7, -2.4], [-12.6, -4], [0, 10.6, 14], { ...L, walls: "sn", n: 3 }); d.part([-8.2, 23.2], [-20.6, -16], [0, 11, 14], { ...L, walls: "se", n: 7 }); d.part([-2.6, 4.2], [-16.2, 13.8], [0, 10.8, 13.6], { ...L, along: "v", walls: "wn", n: 5 }); d.part([4.2, 11.8], [-16.2, 13.8], [0, 10.8, 13.4], { ...L, along: "v", walls: "en", n: 5 }); d.part([11.8, 19.6], [-16.2, 0], [0, 10.4, 13.2], { ...L, along: "v", walls: "en", n: 3 }); d.part([19.4, 23], [-16.2, -13], [0, 10.4, 10.4], { ...L, walls: "ne", win: null }); d.part([-17.8, -8.1], [-21, -3.8], [0, 9.6, 9.6], { ...L, walls: "sn", win: null }); k.lid(lead, box(-12.1, -2.5, -16.4, -12.5), 9.6);
    return { d, home: [51.2798538, 1.0793439], turn: 43.43, name: "The Beaney", building: "w759789295", notes: `${SCAN} Windows and ornament are estimated.` };
  },
  // Canterbury West's signal box stands on a steel frame over the tracks.
  "signal-box"() {
    const d = canterbury(), { k } = d, STEEL = "metal #5e6a63", CREAM = "paint #e9e1c8", GREEN = "paint #3f6b54", B = box(-10, 5.8, -2.6, 1.3);
    for (const u of [-9.4, -2, 5.2]) for (const v of [-2.2, 0.9]) { d.prism(STEEL, null, box(u - 0.2, u + 0.2, v - 0.2, v + 0.2), 0, 6.6); } for (const g of [-1, 1]) { const f = long(g, g < 0 ? -2.6 : 1.3, -10, 5.8); k.block(STEEL, f, 0, f.long, 6.1, 6.8, -0.3, 0.1); d.back(STEEL, f, 0, f.long, 6.1, 6.8, -0.3); for (const [a, b] of [[1.2, 7.2], [8.6, 14.2]]) { d.rib(STEEL, f, [[a, 3], [b, 6.2]], 0.14, -0.2, 0); d.rib(STEEL, f, [[b, 3], [a, 6.2]], 0.14, -0.2, 0); const r = { ...f, at: (s, y, e = 0) => f.at(f.long - s, y, -0.2 - e) }; for (const [x, z] of [[a, b], [b, a]]) d.rib(STEEL, r, [[f.long - x, 3], [f.long - z, 6.2]], 0.14, -0.01, 0.02); } }
    k.lid(STEEL, B, 6.8); d.prism(STEEL, STEEL, B, 6.6, 6.8); around(B).forEach((f) => { k.wall(CREAM, f, 0, f.long, 6.8, 10.6, 0, bays(0.2, f.long - 0.2, max(1, round(f.long / 2))).map((c) => d.light(f, c, 1.7, 8.2, 10.1, { across: 3, up: 2, m: "paint #f1ede2", deep: 0.12 }))); for (const y of [6.9, 8.1, 10.5]) k.block(GREEN, f, 0, f.long, y - 0.08, y + 0.08, 0, 0.08); }); d.ridged(SLATE, -10.4, 6.2, -3, 1.7, 10.5, 12.4, { hip: 1.2, wall: null });
    return { d, home: [51.2852588, 1.0766113], turn: -36.94, name: "Canterbury West Signal Box", building: "w1083838881", open: true, notes: `${SCAN} The frame, windows and colors are estimated.` };
  },
};
for (const key of only?.split(",") ?? Object.keys(PLACES)) {
  const { d, home, turn, gates, id = key, ...o } = PLACES[key](), a = (turn * PI) / 180; d.count(key); if (process.env.KEEP) process.env.KEEP = `/tmp/w/${key}.glb`;
  const spot = ([u, v]) => [+(home[0] + (u * sin(a) + v * cos(a)) / 111320).toFixed(6), +(home[1] + (u * cos(a) - v * sin(a)) / (111320 * cos((home[0] * PI) / 180))).toFixed(6)];
  await d.place(folder, { home: home.map((x) => +x.toFixed(7)), turn, id, ...o, ...(gates && { gates: gates.map((g) => ({ ...g, ends: g.ends.map(spot) })) }) });
}
