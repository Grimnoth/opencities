// Landmarks around the Royal Palace in Stockholm's old town, drawn in code: Storkyrkan, the German Church, the House of Nobility with its two wings, and the palace's two curved guard wings.
// Plans are from OpenStreetMap. Heights, windows and colors are estimated from the openly licensed photos listed in SOURCES.md in Stockholm's folder.
// Run with: node site/scripts/art/stockholm-old-town.mjs. Run it after npm run new. Add names from DRAW to draw only some.
import { bow, figure, fluted, kit, more, spread } from "./stockholm-kit.mjs";

const { PI, cos, sin, hypot, atan2 } = Math, SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm-old-town.mjs";
const GOLD = "gold #c79b45", HOLE = "paint #2b2623", BRONZE = "copper #55695c", GREEN = "copper #73987f", IRON = "metal #2f3133";

// ---------------------------------------------------------------- Storkyrkan
async function storkyrkan() {
  const PINK = "paint #dda288", WHITE = "stone #ddd6ca", FOOT = "ashlar #ad8571", ROOF = "metal #45494a", SPIRE = "copper #6d3b33", LEAD = "paint #2f3436", BASE = -3;
  const k = kit({ o: [-68, -47], u: [0.9641, 0.2657], trim: WHITE, pane: "glass #30383e", bars: LEAD }), { s, P, front } = k, x = more(k);
  const U0 = -33.2, U1 = 32.8, S0 = -20, S1 = -12.1, N0 = 12, N1 = 19.5, LOW = 15.2, HIGH = 21.6;
  /** A tall window with tracery, in a deep round arch. */
  const tall = (f, t, w, z0, z1, out = 0) => {
    f.arch(WHITE, t, w + 0.9, z0 - 0.3, z1 + 0.45, out + 0.04, 12); f.arch("glass #30383e", t, w, z0, z1, out + 0.08, 12);
    for (const j of [-1, 0, 1]) f.panel(LEAD, t + (j * w) / 4 - 0.05, t + (j * w) / 4 + 0.05, z0, z1 - w * 0.42, out + 0.11); for (let z = z0 + 1; z < z1 - w * 0.5; z += 1) f.panel(LEAD, t - w / 2, t + w / 2, z - 0.035, z + 0.035, out + 0.11);
    for (const j of [-0.5, 0.5]) for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]) { const g = (q) => f.at(t + j * w * 0.5 + w * 0.24 * cos((q / 5) * PI), z1 - w * 0.5 + w * 0.24 * sin((q / 5) * PI), out + 0.12); s.bar(LEAD, g(a), g(b), 0.08, 0.04); }
    f.slab(WHITE, t - w / 2 - 0.5, t + w / 2 + 0.5, z0 - 0.55, z0 - 0.3, out, out + 0.3);
  };
  const cornice = (f, z, t0 = 0, t1 = f.long, out = 0) => { f.slab(WHITE, t0, t1, z - 0.9, z - 0.35, out, out + 0.3); f.slab(WHITE, t0, t1, z - 0.35, z, out, out + 0.75); };
  /** The white piers of the front, with their own cornice and a block on top. */
  const pier = (f, t, w, z, top, out = 0.7) => { f.slab(FOOT, t - w / 2 - 0.12, t + w / 2 + 0.12, BASE, 1.9, 0, out + 0.15); f.slab(WHITE, t - w / 2, t + w / 2, 1.9, z, 0, out); f.box(WHITE, t, w + 0.9, z, z + 0.4, -0.6, out + 0.45); if (top) { f.box(WHITE, t, w - 0.1, z + 0.4, top - 0.3, -0.5, out - 0.1); f.box(WHITE, t, w + 0.5, top - 0.3, top, -0.7, out + 0.25); } };

  // The two long sides, with a buttress between every pair of windows.
  for (const f of [front([U0, S0], [U1, S0]), front([U1, N1], [U0, N1])]) {
    f.panel(PINK, 0, f.long, 1.9, LOW); f.slab(FOOT, 0, f.long, BASE, 1.9, 0, 0.25); cornice(f, LOW);
    const n = 8, list = spread(n, 1, f.long - 1); for (const t of list) tall(f, t, 2.7, 3.9, 11.8);
    for (let i = 0; i <= n; i++) { const t = 1 + ((f.long - 2) * i) / n; f.box(FOOT, t, 1.7, BASE, 1.9, 0, 1.15); f.box(PINK, t, 1.4, 1.9, LOW - 0.9, 0, 1); f.box(WHITE, t, 1.9, LOW - 0.9, LOW, 0, 1.5); }
  }
  // Roofs: dark and low over the aisles, green over the nave.
  s.quad(ROOF, P(U0, S0 - 0.8, LOW), P(U1, S0 - 0.8, LOW), P(U1, S1, 18.6), P(U0, S1, 18.6)); s.quad(ROOF, P(U1, N1 + 0.8, LOW), P(U0, N1 + 0.8, LOW), P(U0, N0, 18.6), P(U1, N0, 18.6));
  for (const f of [front([-20, S1], [U1, S1]), front([U1, N0], [-20, N0])]) { f.panel(PINK, 0, f.long, 14, HIGH); cornice(f, HIGH); for (const t of spread(8, 0, f.long)) x.disc(f, LEAD, t, 19.7, 0.5, 0.06); }
  x.ridge(GREEN, -22, U1 - 0.6, S1 - 0.8, N0 + 0.8, HIGH, 27, 0, 0, PINK);

  // East: the front toward Slottsbacken, with a curved gable.
  {
    const f = front([U1, S0], [U1, N1]), c = -S0; f.slab(FOOT, 0, f.long, BASE, 1.9, 0, 0.3); f.panel(PINK, 0, f.long, 1.9, LOW); f.slab(PINK, c - 12.3, c + 12.2, LOW, HIGH, -0.9, 0); f.slab(PINK, c - 5.6, c + 5.6, HIGH, 26.2, -0.9, 0);
    cornice(f, LOW); cornice(f, HIGH, c - 12.6, c + 12.6);
    for (const j of [-1, 1]) {
      pier(f, c + j * 18.1, 2.7, LOW, 17.6); pier(f, c + j * 12, 2.2, HIGH, 24.3); pier(f, c + j * 5.6, 2.2, HIGH, 24.3);
      f.slab(WHITE, c + j * 5.6 - 0.9, c + j * 5.6 + 0.9, 24.3, 26.4, -0.6, 0.4); f.box(WHITE, c + j * 5.6, 2.4, 26.4, 26.9, -0.8, 0.7);
      for (const [d, a, b] of [[7.1, 24.3, 25.7], [7.7, 24.3, 24.9]]) f.box(WHITE, c + j * d, 0.7, a, b, -0.4, 0.3);
      tall(f, c + j * 15.2, 2.5, 3.8, 12); tall(f, c + j * 8.8, 2.5, 3.8, 12); f.window(c + j * 8.8, 17, 19.2, { w: 1.4, arch: true, top: null });
      f.railing(c + j * 15.1 - 1.7, c + j * 15.1 + 1.7, LOW, 1.2, [], { out: 0.1, m: IRON }); f.railing(c + j * 8.8 - 2, c + j * 8.8 + 2, HIGH, 1.2, [], { out: 0.1, m: IRON });
    }
    x.disc(f, WHITE, c, 13, 3.2, 0.1, 24); x.disc(f, "glass #2c3135", c, 13, 2.6, 0.16, 24); for (let i = 0; i < 6; i++) s.bar(LEAD, f.at(c - 2.5 * cos((i * PI) / 6), 13 - 2.5 * sin((i * PI) / 6), 0.2), f.at(c + 2.5 * cos((i * PI) / 6), 13 + 2.5 * sin((i * PI) / 6), 0.2), 0.1, 0.05);
    f.window(c, 21.2, 24.6, { w: 1.6, arch: true, top: null });
    // The arch over the gable
    const arc = Array.from({ length: 13 }, (_, i) => { const g = (i / 12) * PI; return [c + 5.4 * cos(g), 26.2 + 2.5 * sin(g)]; }); f.fan(PINK, arc, 0); f.fan(PINK, [...arc].reverse(), -0.9); f.band(WHITE, arc, 0.32, -1.2, 0.6);
    x.cross(GOLD, U1 + 0.2, 0, 28.9, 3, 0.2);
    // The tablet, and Olaus Petri on his pedestal in front of it
    f.slab(WHITE, c - 2.2, c + 2.2, 2, 8.6, 0, 0.35); f.slab("stone #5a3630", c - 1.4, c + 1.4, 2.6, 7.9, 0.35, 0.42); f.slab(WHITE, c - 2.6, c + 2.6, 8.6, 9, 0, 0.8); x.gable(f, WHITE, c - 2.2, c + 2.2, 9, 10.3, 0, 0.5);
    f.box("stone #8f9088", c + 0.4, 1.5, BASE, 2.3, 2, 3.5); figure(f, c + 0.4, 2.75, 2.3, 2.7, BRONZE);
  }
  // West: the tower between the ends of the aisles.
  {
    const f = front([U0, N1], [U0, S0]); f.panel(PINK, 0, f.long, 1.9, LOW); f.slab(FOOT, 0, f.long, BASE, 1.9, 0, 0.25); cornice(f, LOW);
    for (const t of [1.2, f.long - 1.2]) pier(f, t, 2.2, LOW, 17.2, 0.5); for (const t of [6.4, 32.6]) { f.window(t, 2.8, 5.6, { top: null }); f.window(t, 8.2, 11.2, { top: null }); }
    for (const [v0, v1] of [[S1, -7.9], [8.6, N0]]) { const g = front([U0, v1], [U0, v0]); g.panel(PINK, 0, g.long, LOW, HIGH); cornice(g, HIGH); g.lathe(SPIRE, g.long / 2, -0.4, [[HIGH, 0.8], [HIGH + 0.5, 0.5], [HIGH + 1.3, 0.75], [HIGH + 1.9, 0.5], [HIGH + 2.4, 0.1]], 8); }
    for (const [v0, v1] of [[S0, S1], [N0, N1]]) { const q = v0 < 0; s.tri(PINK, P(U0, v1, LOW), P(U0, v0, LOW), P(U0, q ? v1 : v0, 18.6)); }
    const t4 = x.box4(-35.3, -20, -7.9, 8.6);
    for (const [n, g] of Object.entries(t4)) { g.panel(PINK, 0, g.long, 1.9, 25.4); if (n === "W") { g.slab(FOOT, 0, g.long, BASE, 1.9, 0, 0.3); } g.panel(FOOT, 0, g.long, BASE, 1.9); for (const t of [0.9, g.long - 0.9]) g.slab(WHITE, t - 0.9, t + 0.9, n === "W" ? 1.9 : LOW, 25.4, 0, 0.35); g.slab(WHITE, -0.6, g.long + 0.6, 25.4, 26.2, -0.2, 0.7); }
    const w = t4.W, c = w.long / 2; w.slab(WHITE, c - 2.8, c + 2.8, 1.5, 8, 0, 0.5); x.gable(w, WHITE, c - 3.2, c + 3.2, 8, 9.7, 0, 0.7); w.arch(HOLE, c, 2.6, 0, 6.2, 0.55); tall(w, c, 3, 11.6, 19.6); w.slab(WHITE, 0, w.long, 21.4, 22, 0, 0.4); for (let i = 0; i < 4; i++) w.slab("stone #9a9489", c - 2.4 - i * 0.3, c + 2.4 + i * 0.3, BASE, 0.3 - i * 0.3, 0, 0.9 + i * 0.4);
    x.tiers(WHITE, [-35.3, -20, -7.9, 8.6], [[26.2, 0], [27.4, 2.2]]);
    // The shaft in two stages, with a clock on every side.
    const body = [-33.6, -22.4, -5.3, 5.9], mid = [-28, 0.3];
    for (const g of Object.values(x.box4(...body))) {
      const L = g.long, m = L / 2; g.panel(PINK, 0, L, 26.4, 37); for (const t of [1, L - 1]) g.slab(WHITE, t - 1, t + 1, 27, 36, 0, 0.45);
      for (const j of [-1, 1]) g.window(m + j * 1.7, 28.7, 31.9, { w: 1.7, arch: true, top: null }); g.slab(WHITE, -0.7, L + 0.7, 35.6, 36.5, 0, 0.9); x.gable(g, WHITE, 0.6, L - 0.6, 36.5, 38.9, -0.6, 0.8); x.gable(g, PINK, 1.9, L - 1.9, 36.6, 38.3, 0, 0.85); x.disc(g, LEAD, m, 37.3, 0.45, 0.9);
    }
    x.tiers(WHITE, body, [[36.5, -0.3], [37, 0.2], [37.6, 0.6]]);
    for (const g of Object.values(x.box4(body[0] + 0.6, body[1] - 0.6, body[2] + 0.6, body[3] - 0.6))) {
      const L = g.long, m = L / 2; g.panel(PINK, 0, L, 37, 45); for (const t of [0.8, L - 0.8]) g.slab(WHITE, t - 0.8, t + 0.8, 37.5, 44, 0, 0.3); g.slab(WHITE, -0.6, L + 0.6, 44.2, 45, 0, 0.8);
      const a = bow(m, 5.4, 46.3, 10); g.fan(WHITE, a, 0.75); g.band(WHITE, a, 0.2, -0.2, 0.85); x.clock(g, m, 42.8, 0.35, 2);
      g.railing(0.2, L - 0.2, 45, 1.3, [L / 3, (L * 2) / 3], { m: SPIRE, out: 0.1 });
      for (const t of [0]) g.lathe(SPIRE, t, 0, [[46.4, 0.35], [47, 0.55], [47.5, 0.3], [47.9, 0.4], [48.6, 0.06]], 8);
    }
    x.tiers(SPIRE, [body[0] + 0.6, body[1] - 0.6, body[2] + 0.6, body[3] - 0.6], [[44.9, -0.6], [45.6, 1.4]]);
    // The lantern: eight pillars round an open room, a dome, and the rooster.
    x.turned(SPIRE, ...mid, [[45, 3.6], [46.6, 3.5], [46.6, 3.1], [47.2, 3.1]]); x.turned("paint #1f1a19", ...mid, [[47, 1.9], [52, 1.9]]);
    for (let i = 0; i < 8; i++) { const g = ((i + 0.5) / 8) * 2 * PI; x.turned(SPIRE, mid[0] + 2.75 * cos(g), mid[1] + 2.75 * sin(g), [[47.2, 0.62], [47.6, 0.5], [51.4, 0.45], [51.6, 0.6], [52, 0.6]], 6); }
    x.turned(SPIRE, ...mid, [[51.3, 2.9], [51.9, 2.9], [52, 3.8], [52.6, 3.9], [52.7, 3.2], [53.6, 3], [54.6, 2.3], [55.2, 1.3], [55.4, 0.9], [56.3, 0.8], [56.5, 1], [56.8, 0.4]]);
    x.turned(GOLD, ...mid, [[56.7, 0.3], [57, 0.75], [57.5, 0.95], [58, 0.75], [58.3, 0.25]], 10); s.bar(GOLD, P(...mid, 58), P(...mid, 62.6), 0.16); s.bar(GOLD, P(mid[0], mid[1] - 1, 60.6), P(mid[0], mid[1] + 1, 60.6), 0.14); s.bar(GOLD, P(mid[0], mid[1] - 0.6, 62.4), P(mid[0], mid[1] + 0.5, 62.6), 0.35, 0.45); s.bar(GOLD, P(mid[0], mid[1] + 0.5, 62.5), P(mid[0], mid[1] + 0.95, 63), 0.12, 0.6);
  }
  // The porch at the corner toward the square.
  {
    const list = [[-33.2, -19.6], [-31.4, -21.4], [-29.6, -22.1], [-25, -22.1], [-23.2, -21], [-22.9, -19.6]];
    for (let i = 0; i + 1 < list.length; i++) { const g = front(list[i], list[i + 1]), m = g.long / 2; g.slab("ashlar #cbbfae", 0, g.long, BASE, 4.2, 0, 0.15); g.panel(PINK, 0, g.long, 4.2, 8.4); g.slab(WHITE, 0, g.long, 4.2, 4.6, 0, 0.35); g.slab(WHITE, 0, g.long, 7.9, 8.6, 0, 0.5); if (g.long > 2) { g.window(m, 5.2, 7.3, { w: Math.min(1.7, g.long * 0.5), top: null }); if (i === 2) { g.arch(HOLE, m, 1.7, 0, 3.4, 0.2); x.gable(g, WHITE, 0.1, g.long - 0.1, 8.6, 10.3, -2, 0.5); } else g.window(m, 1.2, 3.4, { w: 1.1, out: 0.15, top: null }); } }
    const top = list.map(([u, v]) => P(u, v - 0.4, 8.6)), hub = P(-28, S0 + 0.1, 10); for (let i = 0; i + 1 < top.length; i++) s.tri(GREEN, top[i], top[i + 1], hub);
  }
  await k.save({ id: "storkyrkan", name: "Great Church", building: "w8049504", source: SELF, credit: "OpenCities, landmarks of Stockholm's old town drawn in code", notes: "Drawn in code. The plan is from OpenStreetMap and an old printed plan. Heights, windows and colors are estimated from openly licensed photos, listed in SOURCES.md. The pink and white walls and the red-brown lantern are as they looked in 2025, after a restoration. Architect of the outside: Johan Eberhard Carlberg." });
}

// ---------------------------------------------------------------- the German Church
async function german() {
  const BRICK = "brick #9c5f4b", SAND = "stone #c3ad88", DARK = "copper #34463f", ROOF = "copper #7fa88f", PALE = "copper #8fb8a2", LEAD = "paint #33393a", BASE = -3.5;
  const k = kit({ o: [8.75, -228.6], u: [0.7276, 0.686], trim: SAND, pane: "glass #333b40", bars: LEAD }), { s, P, front } = k, x = more(k);
  /** The outline of a pointed arch, from its right foot to its left. */
  const pointed = (t, w, top, n = 5) => { const r = w, spring = top - w * 0.866; return [...Array.from({ length: n + 1 }, (_, i) => { const g = (i / n) * (PI / 3); return [t - w / 2 + r * cos(g), spring + r * sin(g)]; }), ...Array.from({ length: n }, (_, i) => { const g = ((n - 1 - i) / n) * (PI / 3); return [t + w / 2 - r * cos(g), spring + r * sin(g)]; })]; };
  const lancet = (f, t, w, z0, z1, out = 0) => {
    f.fan(SAND, [[t - w / 2 - 0.3, z0 - 0.3], [t + w / 2 + 0.3, z0 - 0.3], ...pointed(t, w + 0.6, z1 + 0.5)], out + 0.05); f.fan("glass #333b40", [[t - w / 2, z0], [t + w / 2, z0], ...pointed(t, w, z1)], out + 0.09);
    const n = w > 2 ? 3 : 1; for (let i = 1; i <= n; i++) { const u = t - w / 2 + (w * i) / (n + 1); f.panel(LEAD, u - 0.05, u + 0.05, z0, z1 - w * (n > 1 && i !== 2 ? 0.45 : 0.1), out + 0.12); } for (let z = z0 + 1; z < z1 - w * 0.8; z += 1) f.panel(LEAD, t - w / 2, t + w / 2, z - 0.035, z + 0.035, out + 0.12);
  };
  const U0 = -14.8, U1 = 13, V0 = -12.5, V1 = 12.3, TOP = 13.8;
  const wall = (f, wins, posts) => {
    f.panel(BRICK, 0, f.long, 1.2, TOP); f.slab(SAND, 0, f.long, BASE, 1.2, 0, 0.3); f.slab(SAND, 0, f.long, TOP - 0.9, TOP - 0.4, 0, 0.3); f.slab(SAND, -0.5, f.long + 0.5, TOP - 0.4, TOP, 0, 0.7);
    for (const t of wins) lancet(f, t, 2.6, 3.4, 10.4); for (const t of posts) { f.box(SAND, t, 1.5, BASE, 1.4, 0, 1.6); f.box(BRICK, t, 1.2, 1.4, 11.4, 0, 1.3); f.box(SAND, t, 1.4, 11.4, 11.8, 0, 1.5); f.box(ROOF, t, 1.2, 11.8, 12.3, 0, 0.9); }
  };
  const L = U1 - U0, five = spread(5, 1.5, L - 0.5), S = front([U0, V0], [U1, V0]), N = front([U1, V1], [U0, V1]), E = front([U1, V0], [U1, V1]), W = front([U0, V1], [U0, V0]);
  const posts = Array.from({ length: 6 }, (_, i) => 1.5 + ((L - 2) * i) / 5); wall(S, five.filter((_, i) => i !== 2), posts); wall(N, five.map((t) => L - t).filter((t) => t < L - 5), posts.map((t) => L - t).filter((t) => t < L - 3)); wall(E, [5.8, 18.6], [0.8, 12.2, E.long - 0.8]); wall(W, [18.6], [E.long - 0.8]); lancet(E, 12.2, 2, 14, 13.9);
  // The big green roof, with its ridge behind the tower.
  x.ridge(ROOF, U0 - 0.6, U1 + 0.7, V0 - 0.7, V1 + 0.7, TOP, 24.3, 3, 8.5); s.bar(PALE, P(U0 + 2.4, -0.1, 24.3), P(U1 - 7.8, -0.1, 24.3), 0.3);
  for (let i = 1; i < 14; i++) { const u = U0 + (i * (L - 8)) / 13; for (const j of [-1, 1]) s.bar(PALE, P(u, j * 12.9 - 0.1, TOP + 0.08), P(u, -0.1, 24.34), 0.1); }
  // The south porch, with its portal.
  { const q = x.box4(-3.9, 2.5, -16.8, V0); for (const n of ["S", "E", "W"]) { const f = q[n]; f.panel(SAND, 0, f.long, BASE, 7.4); f.slab(SAND, -0.3, f.long + 0.3, 7.4, 8, -0.1, 0.5); } x.ridge(ROOF, -4.3, 2.9, -17.1, V0, 8, 10.4, 3.4, 3.4); q.S.arch(HOLE, 3.2, 2, 0, 4.4, 0.08); for (const j of [-1.8, 1.8]) fluted(q.S, 3.2 + j, 0.45, 0.28, 0, 5.2, SAND); q.S.slab(SAND, 0.8, 5.6, 5.2, 5.9, 0, 0.8); figure(q.S, 3.2, 0.4, 5.9, 1.5, GOLD); }
  // The tower: brick with light corners up to the bells, then copper all the way.
  const cu = -16.35, cv = 5.3, r = 5.65, body = [cu - r, cu + r, cv - r, cv + r], BELL = 41;
  for (const [n, f] of Object.entries(x.box4(...body))) {
    f.panel(BRICK, 0, r * 2, BASE, BELL); f.slab(SAND, 0, r * 2, BASE, 1.2, 0, 0.3);
    for (let z = 1.2, i = 0; z < BELL - 2; z += 0.9, i++) for (const j of [0, 1]) { const w = i % 2 ? 1.5 : 0.95; f.slab(SAND, j ? r * 2 - w : 0, j ? r * 2 : w, z, z + 0.8, 0, 0.1); }
    for (const z of [14, 25.5, 31.6]) f.slab(SAND, -0.2, r * 2 + 0.2, z, z + 0.5, 0, 0.3); f.slab(SAND, -0.3, r * 2 + 0.3, BELL - 1.4, BELL - 0.7, 0, 0.4); f.slab(SAND, -0.7, r * 2 + 0.7, BELL - 0.7, BELL, 0, 0.9);
    for (const j of [-1.6, 1.6]) lancet(f, r + j, 1.7, 33.6, 38.2); lancet(f, r, 1.7, 27, 30.6); if (n !== "E") lancet(f, r, 1.9, 16.5, 22);
    if (n === "W") { f.slab(SAND, r - 2.6, r + 2.6, 0, 7.4, 0.1, 0.6); f.arch(HOLE, r, 2.4, 0, 5.4, 0.65); f.slab(SAND, r - 3, r + 3, 7.4, 8, 0, 1); x.gable(f, SAND, r - 2.6, r + 2.6, 8, 10, 0, 0.6); for (let i = 0; i < 5; i++) f.slab("stone #9a9489", r - 3 - i * 0.3, r + 3 + i * 0.3, BASE, -0.1 - i * 0.3, 0, 1.2 + i * 0.4); }
  }
  // The round stair beside the tower, under a small copper onion.
  x.turned(BRICK, -13.6, -2.6, [[BASE, 2], [17, 2]], 12); x.turned(SAND, -13.6, -2.6, [[17, 2.3], [17.5, 2.3]], 12); x.turned(PALE, -13.6, -2.6, [[17.5, 2.2], [18.6, 2.3], [19.8, 1.5], [20.6, 0.6], [23.6, 0.05]], 12);
  // The dark copper floor under the clocks.
  x.tiers(DARK, body, [[BELL, 0.1], [48.6, 0.1]]); for (const f of Object.values(x.box4(...body))) { for (const t of spread(5, 1.3, r * 2 - 1.3)) { f.arch(PALE, t, 1.25, 42.6, 46.3, 0); f.arch("paint #1d2523", t, 0.95, 42.7, 46, 0.04); } f.slab(PALE, 0, r * 2, 41.6, 42.1, -0.1, 0.3); f.slab(DARK, -0.4, r * 2 + 0.4, 47.2, 47.8, -0.1, 0.5); f.slab(PALE, -0.7, r * 2 + 0.7, 47.8, 48.6, -0.1, 0.9); }
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const u = cu + a * (r + 0.1), v = cv + b * (r + 0.1); x.turned(DARK, u, v, [[40.2, 0.5], [41.4, 1.7], [47.4, 1.7], [48, 2], [48.7, 2]]); x.turned(PALE, u, v, [[48.7, 1.4], [50.4, 1.3], [50.6, 1.6], [51, 1.1], [57.6, 0.12]]); x.turned(GOLD, u, v, [[57.5, 0.1], [57.8, 0.35], [58.2, 0.1]], 6); s.bar(IRON, P(u, v, 58), P(u, v, 60.6), 0.12); s.bar(IRON, P(u, v - 0.5, 59.6), P(u, v + 0.5, 59.6), 0.1); }
  // A curved tent with the four clocks, an open lantern with dragons, and the needle.
  const eight = (z, q) => { const c = q * 0.414; return [[-c, -q], [c, -q], [q, -c], [q, c], [c, q], [-c, q], [-q, c], [-q, -c]].map(([a, b]) => P(cu + a, cv + b, z)); };
  s.skin(PALE, [[48.6, 5.4], [50, 4.9], [52.4, 4.3], [54.4, 3.9], [55.8, 3.7]].map(([z, q]) => eight(z, q)));
  for (const f of Object.values(x.box4(cu - 5, cu + 5, cv - 5, cv + 5))) { f.box(DARK, 5, 4.6, 48.6, 49.4, -1.4, 0.4); for (const j of [-2, 2]) f.box(DARK, 5 + j, 0.9, 49.4, 51.6, -1.2, 0.2); x.disc(f, DARK, 5, 51.4, 2.1, 0.1, 20); s.bar(DARK, f.at(5, 51.4, -1.4), f.at(5, 51.4, 0.08), 3, 3); x.clock(f, 5, 51.4, 0.12, 1.75); }
  s.skin(PALE, [[55.8, 4], [56.4, 4], [56.4, 3.3], [57, 3.3]].map(([z, q]) => eight(z, q))); s.skin("paint #1d2523", [[57, 2], [61.4, 2]].map(([z, q]) => eight(z, q))); for (let i = 0; i < 8; i++) { const g = ((i + 0.5) / 8) * 2 * PI; x.turned(DARK, cu + 3.05 * cos(g), cv + 3.05 * sin(g), [[57, 0.5], [57.4, 0.38], [60.8, 0.35], [61.2, 0.55]], 6); s.bar(PALE, P(cu + 3.4 * cos(g), cv + 3.4 * sin(g), 62.2), P(cu + 5.6 * cos(g), cv + 5.6 * sin(g), 62.7), 0.35, 0.3); }
  s.skin(DARK, [[60.9, 3.2], [61.2, 3.8], [62, 4], [62.1, 3.1], [63, 2.9]].map(([z, q]) => eight(z, q)));
  s.skin(PALE, [[63, 2.75], [66, 2.3], [72, 1.65], [80, 0.95], [88, 0.4], [91, 0.15]].map(([z, q]) => eight(z, q)));
  for (const f of Object.values(x.box4(cu - 2.4, cu + 2.4, cv - 2.4, cv + 2.4))) f.box(DARK, 2.4, 0.9, 64.6, 66, -0.6, 0.25);
  x.turned(GOLD, cu, cv, [[90.6, 0.2], [91, 0.55], [91.5, 0.7], [92, 0.5], [92.3, 0.15]], 10); s.bar(IRON, P(cu, cv, 92), P(cu, cv, 95.8), 0.18); s.bar(IRON, P(cu, cv - 0.9, 94.3), P(cu, cv + 0.9, 94.3), 0.15); s.bar(GOLD, P(cu, cv, 95.6), P(cu, cv, 96), 0.35);
  await k.save({ id: "german-church", name: "German Church", building: "w8049509", source: SELF, credit: "OpenCities, landmarks of Stockholm's old town drawn in code", notes: "Drawn in code. The plan is from OpenStreetMap and an old printed plan. The height of the spire is OpenStreetMap's. Other heights, windows and colors are estimated from openly licensed photos, listed in SOURCES.md. The dragons, statues and bells are simple shapes. Architects: Hans Jakob Kristler, and Julius Carl Raschdorff for the spire of 1887." });
}

// ---------------------------------------------------------------- the House of Nobility
const NOBLE = { BRICK: "brick #b56a4a", SAND: "stone #c2b192", ROOF: "copper #77a48b", DARK: "copper #36443f", FOOT: "ashlar #b19a85", BASE: -4 };
const nobleKit = (o, into) => kit({ o, into, u: [0.7766, 0.6299], trim: NOBLE.SAND, pane: "glass #3b464d", bars: "paint #e3dfd2" });
async function nobility() {
  const { BRICK, SAND, ROOF, DARK, FOOT, BASE } = NOBLE, k = nobleKit([-334, -30.5]), { s, P } = k, x = more(k), A = 29, B = 8.7, EAVE = 15.2;
  for (const [n, f] of Object.entries(x.box4(-A, A, -B, B))) {
    const L = f.long, long = L > 30, bays = long ? 13 : 4, list = spread(bays, 0.5, L - 0.5);
    f.panel(BRICK, 0, L, 1.2, 12.6); f.slab(FOOT, 0, L, BASE, 1.2, 0, 0.35); f.slab(SAND, 0, L, 12.6, 14.4, 0, 0.55); f.slab(SAND, -0.7, L + 0.7, 14.4, 14.8, 0, 0.95); f.slab(SAND, -1, L + 1, 14.8, EAVE, 0, 1.25); if (long) f.panel(GOLD, 11, L - 11, 13.4, 13.55, 0.58);
    for (let i = 0; i <= bays; i++) { const t = 0.5 + ((L - 1) * i) / bays, q = Math.min(L - 0.5, Math.max(0.5, t)); f.slab(SAND, q - 0.62, q + 0.62, 1.2, 1.9, 0, 0.6); f.slab(SAND, q - 0.48, q + 0.48, 1.9, 11.7, 0, 0.45); f.slab(SAND, q - 0.7, q + 0.7, 11.7, 12.6, 0, 0.7); }
    const mid = (bays - 1) / 2, door = long;
    list.forEach((t, i) => {
      f.window(t, 7.4, 10.2, { w: 1.5, top: null }); x.disc(f, SAND, t, 11.45, 0.72, 0.1); x.disc(f, "glass #3b464d", t, 11.45, 0.48, 0.14); f.panel(SAND, t - 0.9, t + 0.9, 6.35, 6.6, 0.1); for (const j of [-0.6, 0, 0.6]) x.disc(f, SAND, t + j, j ? 6.35 : 6.15, 0.26, 0.12, 8);
      if (door && i === mid) { f.slab(SAND, t - 1.5, t + 1.5, 0.6, 5, 0, 0.35); f.slab("paint #54301f", t - 0.85, t + 0.85, 0.7, 4.2, 0.35, 0.4); f.slab(SAND, t - 1.8, t + 1.8, 5, 5.4, 0, 0.8); for (const j of [-0.9, 0.9]) figure(f, t + j, 0.45, 5.4, 1.3, SAND); for (let q = 0; q < 5; q++) f.slab(FOOT, t - 2 - q * 0.3, t + 2 + q * 0.3, BASE, 0.6 - q * 0.25, 0, 1 + q * 0.4); } else f.window(t, 2.3, 5, { w: 1.5, top: "bow" });
    });
    if (long) { const c = L / 2, w = 9; x.gable(f, SAND, c - w, c + w, EAVE, 19.3, -3, 1.2); x.gable(f, "stone #a4967c", c - w + 1.6, c + w - 1.6, EAVE + 0.35, 18.6, 0, 1.24); x.disc(f, SAND, c, 16.6, 1, 1.35); x.disc(f, HOLE, c, 16.6, 0.75, 1.4); for (const [t, z] of [[c - w + 0.6, EAVE + 0.2], [c, 19.2], [c + w - 0.6, EAVE + 0.2]]) { f.box(SAND, t, 1.1, z, z + 0.9, -0.2, 0.9); figure(f, t, 0.35, z + 0.9, 2.6, "stone #8a7766"); } }
    for (const t of long ? [6, 13, L - 13, L - 6] : []) { const o = f.at(t, 18.2, -1.35), q = f.at(t, 18.2, -0.9); s.bar(SAND, o, q, 1.1, 0.7); }
  }
  // The famous roof: a curved lower half, an upright band, and a second roof on top. Swedish manors copied it for a century.
  x.tiers(ROOF, [-A, A, -B, B], [[EAVE, -1.25], [15.8, -0.4], [17.4, 0.35], [18.9, 1.5], [20, 3], [20.5, 4.4]]); x.tiers(DARK, [-A, A, -B, B], [[20.4, 4.3], [21.8, 4.3]]); for (let i = 1; i < 40; i++) for (const j of [-1, 1]) { const u = -A + (i * 2 * A) / 40, line = [[15.8, -0.4], [17.4, 0.35], [18.9, 1.5], [20, 3]]; for (let q = 0; q < 3; q++) s.bar("copper #8fb59f", P(u, j * (B - line[q][1]), line[q][0]), P(u, j * (B - line[q + 1][1]), line[q + 1][0]), 0.08, 0.1); }
  x.tiers(ROOF, [-A, A, -B, B], [[21.8, 3.7], [22.1, 3.7], [22.7, 5], [23.4, 7.2], [23.5, 8.5]]);
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) { const u = a * (A - 5), v = b * (B - 5); x.tiers(DARK, [u - 0.9, u + 0.9, v - 0.9, v + 0.9], [[21.6, 0], [23, 0], [23.1, -0.3], [23.4, -0.3]]); x.tiers(ROOF, [u - 0.65, u + 0.65, v - 0.65, v + 0.65], [[23.4, 0], [26, 0.25]]); x.turned(ROOF, u, v, [[26, 0.3], [26.3, 0.7], [26.8, 0.85], [27.3, 0.6]], 10); x.turned(GOLD, u, v, [[27.2, 0.45], [27.6, 0.5], [28.2, 0.1]], 6); }
    const f = x.box4(-A, A, -B, B)[a < 0 ? "W" : "E"]; f.box(ROOF, B, 1.2, 22, 23.9, -5.4, -4.2); figure(f, B, -4.8, 23.9, 2.8, "stone #7d5a45");
    const u = a * 8; x.tiers(IRON, [u - 1, u + 1, -0.7, 0.7], [[23, 0], [24.6, 0], [24.7, -0.2], [24.9, -0.2]]); x.tiers(GOLD, [u - 1, u + 1, -0.7, 0.7], [[24.9, 0.1], [25.1, 0.1]]);
  }
  // The two wings in the garden toward the water.
  for (const o of [[-39.8, -4.3], [4.8, -3.6]]) {
    const w = nobleKit([-357 + o[0] * 0.7766 - o[1] * 0.6299, 25 + o[0] * 0.6299 + o[1] * 0.7766], k), y = more(w), a = 6.5, b = 7.1;
    for (const f of Object.values(y.box4(-a, a, -b, b))) {
      const L = f.long; f.panel(BRICK, 0, L, 1, 8); f.slab(FOOT, 0, L, BASE, 1, 0, 0.3); f.slab(SAND, 0, L, 7.4, 8, 0, 0.3); f.slab(SAND, -0.7, L + 0.7, 8, 8.5, 0, 0.9);
      for (let i = 0; i <= 3; i++) { const t = 0.55 + ((L - 1.1) * i) / 3; f.slab("stone #dcd6c8", t - 0.5, t + 0.5, 1, 7.4, 0, 0.3); } for (const t of spread(3, 0.55, L - 0.55)) { f.window(t, 1.8, 4.4, { w: 1.35 }); y.disc(f, SAND, t, 6.2, 0.85, 0.1); y.disc(f, "glass #3b464d", t, 6.2, 0.58, 0.14); }
      f.box("copper #8fb59f", L / 2, 1.7, 9, 11.4, -2.4, -0.1); f.panel("glass #3b464d", L / 2 - 0.5, L / 2 + 0.5, 9.5, 11, -0.05); f.box("copper #8fb59f", L / 2, 2.1, 11.4, 11.7, -2.6, 0.1);
    }
    y.tiers(ROOF, [-a, a, -b, b], [[8.5, -0.9], [9, -0.3], [10.4, 0.3], [11.8, 1.3], [12.8, 2.9], [13.1, 4.2]]); y.tiers(ROOF, [-a, a, -b, b], [[13, 4.3], [14.6, 4.3], [14.7, 4], [15, 4], [15.7, 5.1]]); y.tiers("stone #b9b3a2", [-0.7, 0.7, -0.7, 0.7], [[15.5, 0], [17.2, 0]]);
  }
  await k.save({ id: "house-of-nobility", name: "House of Nobility", building: "w8049544", replaces: ["w30810536", "w40287777"], source: SELF, credit: "OpenCities, landmarks of Stockholm's old town drawn in code", notes: "Drawn in code. The plan is from OpenStreetMap. Heights, windows, statues and colors are estimated from openly licensed photos, listed in SOURCES.md. The garlands, letters and statues are simple shapes. The two wings in the garden, from around 1870 after Jean de la Vallée's plans, are part of the model. Architects: Simon de la Vallée, Heinrich Wilhelm, Justus Vingboons and Jean de la Vallée." });
}

// ---------------------------------------------------------------- the two curved guard wings
async function guards() {
  const PLASTER = "paint #c08f63", SAND = "stone #bda681", BLOCKS = "ashlar #b9a27e", ROOF = "metal #4b5254", EDGE = "copper #8db3a0", BASE = -3.5;
  let first;
  for (const [inner, outer] of [
    [[[-88.5, -0.5], [-80, -6], [-70, -9], [-66.5, -9], [-56.5, -7.5], [-49, -4.5], [-43.5, -0.5]], [[-89.5, -10.5], [-80, -15.5], [-75, -17], [-66.5, -18], [-56.5, -16.5], [-47, -12.5], [-39, -7.5]]],
    [[[-77, 54.5], [-84, 50.5], [-91, 44.5], [-96, 37.5], [-98.5, 30], [-98.5, 23], [-97.5, 15]], [[-81.5, 61.5], [-94, 54], [-100, 47.5], [-104, 41], [-107.5, 28.5], [-107, 21.5], [-105.5, 12.5]]],
  ]) {
    // One circle through both walls: the middle that keeps each wall at one distance.
    let best = null; for (let cx = -90; cx < -40; cx += 0.5) for (let cy = 0; cy < 50; cy += 0.5) { const gap = [inner, outer].reduce((n, l) => { const d = l.map(([a, b]) => hypot(a - cx, b - cy)), m = d.reduce((p, q) => p + q) / d.length; return n + d.reduce((p, q) => p + (q - m) ** 2, 0); }, 0); if (!best || gap < best.gap) best = { gap, cx, cy }; }
    const { cx, cy } = best, avg = (l) => l.reduce((n, [a, b]) => n + hypot(a - cx, b - cy), 0) / l.length, r0 = avg(inner), r1 = avg(outer), angle = ([a, b]) => atan2(b - cy, a - cx);
    const ends = [angle(inner[0]), angle(outer[0]), angle(inner.at(-1)), angle(outer.at(-1))].map((g) => (g < 0 ? g + 2 * PI : g)), a0 = (ends[0] + ends[1]) / 2, a1 = (ends[2] + ends[3]) / 2, [lo, hi] = a0 < a1 ? [a0, a1] : [a1, a0], mid = (lo + hi) / 2;
    const k = kit({ into: first, o: [cx + ((r0 + r1) / 2) * cos(mid), cy + ((r0 + r1) / 2) * sin(mid)], u: [1, 0], trim: SAND, pane: "glass #35424b", bars: "paint #d9d3c4" }), { s, P } = k, x = more(k), at = (g, r) => k.local([cx + r * cos(g), cy + r * sin(g)]), n = 14, step = (hi - lo) / n, WALL = 8.4;
    for (let i = 0; i < n; i++) {
      // The two pieces at the free end, toward the street, are a taller pavilion of cut stone.
      const g0 = lo + i * step, g1 = g0 + step, end = i < 2, p = k.front(at(g0, r1), at(g1, r1)), q = k.front(at(g1, r0), at(g0, r0)), T = end ? 9.6 : WALL, o = end ? 0.35 : 0;
      p.panel(end ? BLOCKS : PLASTER, 0, p.long, BASE, T, o); q.panel(end ? BLOCKS : SAND, 0, q.long, BASE, T, o);
      p.slab(BLOCKS, 0, p.long, BASE, 1.1, o, o + 0.25); p.slab(SAND, 0, p.long, T - 0.5, T, o, o + 0.6); q.slab(SAND, 0, q.long, T - 0.5, T, o, o + 0.6); s.quad(EDGE, p.at(0, T + 0.02, o + 0.65), p.at(p.long, T + 0.02, o + 0.65), p.at(p.long, T + 0.12, -0.2), p.at(0, T + 0.12, -0.2));
      p.window(p.long / 2, 1.9, 4.3, { w: 1.5, out: o, top: null }); p.small(p.long / 2, 6, 7, 1.3, o);
      if (end) { q.arch(SAND, q.long / 2, 2.3, 0, 6.2, o + 0.1); q.arch(HOLE, q.long / 2, 1.7, 0, 5.8, o + 0.14); } else { q.slab(HOLE, 0.5, q.long - 0.5, 0.2, 6.3, 0, 0.03); q.window(q.long / 2, 1.4, 5, { w: 1.5, out: 0.05, top: null }); for (const t of [0.25, q.long - 0.25]) fluted(q, t, 0.45, 0.3, 0, 6.5, SAND); q.slab(SAND, 0, q.long, 6.5, 7.9, 0, 0.8); }
      if (end) { for (const f of [p, q]) f.railing(0, f.long, T, 1.5, [], { out: 0.2, m: SAND }); s.quad(ROOF, P(...at(g0, r1), T + 0.1), P(...at(g1, r1), T + 0.1), P(...at(g1, r0), T + 0.1), P(...at(g0, r0), T + 0.1)); } else {
        const rm = r0 + (r1 - r0) * 0.42, z = WALL + 1.7; s.quad(ROOF, P(...at(g0, r1 + 0.4), WALL + 0.1), P(...at(g1, r1 + 0.4), WALL + 0.1), P(...at(g1, rm), z), P(...at(g0, rm), z)); s.quad(ROOF, P(...at(g1, r0 - 0.6), WALL + 0.1), P(...at(g0, r0 - 0.6), WALL + 0.1), P(...at(g0, rm), z), P(...at(g1, rm), z));
        if (i % 3 === 1) { const g = g0 + step / 2, h = at(g, r0 + (r1 - r0) * 0.72), hood = (z0, z1, w) => [[-w, -w], [w, -w], [w, w], [-w, w]].map(([a, b]) => [P(h[0] + a, h[1] + b, z0), P(h[0] + a, h[1] + b, z1)]); const e = hood(WALL + 0.4, WALL + 1.8, 0.5); s.skin(EDGE, [e.map((v) => v[0]), e.map((v) => v[1])]); }
      }
      if (i === 2) { const d = k.front(at(g0, r0), at(g0, r1)), e = k.front(at(g0, r1), at(g0, r0)); for (const f of [d, e]) f.panel(BLOCKS, 0, f.long, WALL - 1, 9.7); }
    }
    for (const [g, turn] of [[lo, 0], [hi, 1]]) { const f = turn ? k.front(at(g, r1), at(g, r0)) : k.front(at(g, r0), at(g, r1)), T = turn ? WALL + 0.1 : 9.6, m = f.long / 2; f.panel(turn ? PLASTER : BLOCKS, 0, f.long, BASE, T); if (turn) f.fan(PLASTER, [[0, T], [f.long, T], [f.long * 0.58, WALL + 1.7]], 0); f.slab(SAND, 0, f.long, T - 0.5, T, 0, 0.6); if (!turn) { f.slab(SAND, m - 2.2, m + 2.2, BASE, 7.6, 0, 0.3); f.arch(HOLE, m, 2.6, 0, 6.2, 0.35); for (const j of [-3.1, 3.1]) f.slab(SAND, m + j - 0.5, m + j + 0.5, 0, T - 0.5, 0, 0.35); f.railing(0, f.long, T, 1.5, [m], { out: 0.2, m: SAND }); } else f.window(m, 1.9, 4.6, { top: null }); }
    first ??= k;
  }
  await first.save({ id: "guard-wings", name: "Royal Palace, guard wings", building: "w16108143", replaces: ["w16108088"], source: SELF, credit: "OpenCities, landmarks of Stockholm's old town drawn in code", notes: "Drawn in code. The plan is from OpenStreetMap, as parts of two circles. Heights, windows and colors are estimated from openly licensed photos from the tower of Storkyrkan and from the air, listed in SOURCES.md. Architect: Nicodemus Tessin the Younger." });
}

const DRAW = { storkyrkan, german, nobility, guards }, asked = process.argv.slice(2);
for (const [name, draw] of Object.entries(DRAW)) if (!asked.length || asked.includes(name)) await draw();
