// Gothenburg's landmarks, drawn in code: Skansen Kronan, the Fish Church, the cathedral and Poseidon. The Museum of Art and Masthugg Church are plain volumes in buildings/, because their architect may still be protected by copyright.
// Plans are from OpenStreetMap. Windows, colors and heights that it lacks are estimated from the openly licensed photos listed in SOURCES.md in Gothenburg's folder.
// Run with: node site/scripts/art/gothenburg.mjs. Run it after npm run new. Add names from DRAW to draw only some.
process.env.PLACE = "gothenburg";
const { bow, kit, more, plan, spread } = await import("./stockholm-kit.mjs");

const { PI, cos, sin } = Math, SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/gothenburg.mjs", CREDIT = "Landmark drawings for OpenCities, by jgerell";
const GOLD = "gold #c79b45", DARK = "paint #26292b", PANE = "glass #2d353a", LOW = -4;
const at = (deg) => [cos((deg * PI) / 180), sin((deg * PI) / 180)], NOTES = "Drawn in code. The plan is from OpenStreetMap. Windows, colors and heights that it lacks are estimated from openly licensed photos, listed in SOURCES.md.";
/** A kit with a few more shapes: tall windows, cornices and roofs with their ridge along v. */
function site(o, deg, trim, bars = DARK) {
  const k = kit({ o, u: at(deg), trim, pane: PANE, bars }), x = more(k), { s, P } = k;
  const c = {
    ...k, x, plan: plan(k),
    /** A window with a round top, or a pointed one with `tip` around 0.9. */
    light(f, t, w, z0, z1, { out = 0, edge = 0.3, tip = 0, frame = trim } = {}) {
      const line = (g, a, b) => (tip ? [[t - g / 2, a], [t + g / 2, a], [t + g / 2, b - g * tip], [t + g * 0.32, b - g * tip * 0.45], [t, b], [t - g * 0.32, b - g * tip * 0.45], [t - g / 2, b - g * tip]] : [[t - g / 2, a], [t + g / 2, a], ...bow(t, g, b, 8)]);
      if (edge) f.fan(frame, line(w + edge * 2, z0 - edge, z1 + edge), out + 0.06); f.fan(PANE, line(w, z0, z1), out + 0.12);
      if (w > 1) f.panel(bars, t - 0.05, t + 0.05, z0, z1 - 0.15, out + 0.16); const n = Math.floor((z1 - w * 0.6 - z0) / 1.4); for (let i = 1; i <= n; i++) f.panel(bars, t - w / 2, t + w / 2, z0 + i * 1.4 - 0.04, z0 + i * 1.4 + 0.04, out + 0.15);
    },
    cornice(f, z, tall = 0.8, o1 = 0.6) { f.slab(trim, -o1, f.long + o1, z - tall, z - tall * 0.4, 0, o1 * 0.5); f.slab(trim, -o1, f.long + o1, z - tall * 0.4, z, 0, o1); },
    /** A roof with its ridge along v. */
    cross(mat, u0, u1, v0, v1, z0, z1, wall) { const u = (u0 + u1) / 2, a = P(u, v0, z1), b = P(u, v1, z1), [p, q, r, t] = x.rect(u0, u1, v0, v1, z0); s.quad(mat, q, r, b, a); s.quad(mat, t, p, a, b); s.tri(wall, p, q, a); s.tri(wall, r, t, b); },
    spire(m, u, v, list, n, top) { x.turned(m, u, v, list, n); const z = list.at(-1)[0]; x.turned(GOLD, u, v, [[z - 0.1, 0.1], [z + 0.25, 0.36], [z + 0.6, 0.1]], 6); x.cross(GOLD, u, v, z + 0.5, top, 0.13); },
    done: (id, name, building, more = {}) => k.save({ far: 700, id, name, building, source: SELF, credit: CREDIT, notes: NOTES, ...more }),
  };
  return c;
}

// ---------------------------------------------------------------- Skansen Kronan: a stone tower from 1698 with eight sides and a golden crown
async function skansen() {
  const ROCK = "ashlar #7d6d62", EDGE = "ashlar #5f554e", LEAD = "metal #8f9aa3", COPPER = "copper #6a9a86", c = site([-217.5, -945], 57.8, EDGE), { s, P, x, plan: g } = c, EAVE = 16;
  const ring = [[-218, -960.5], [-211, -959], [-202.5, -945.5], [-203, -939.5], [-217, -930], [-223.5, -931.5], [-232.5, -945.5], [-231.5, -950.5]].map(c.local);
  g.sides(ring, (f) => {
    // The walls lean in a little toward the top.
    f.panel(ROCK, 0, f.long, LOW, EAVE - 1.4); f.slab(EDGE, -0.1, f.long + 0.1, LOW, 0.8, 0, 0.35);
    for (const t of f.long > 10 ? spread(3, 1.6, f.long - 1.6) : [f.long / 2]) for (const z of [5, 10.4]) { f.arch(EDGE, t, 3, z - 0.3, z + 2.9, 0.05); f.arch("ashlar #4d443d", t, 2.2, z, z + 2.4, 0.09); f.arch(DARK, t, 1.2, z + 0.1, z + 1.7, 0.13, 6); }
    // The overhanging edge on its row of small stones
    for (const t of spread(Math.round(f.long / 1.5), 0, f.long)) f.slab(EDGE, t - 0.35, t + 0.35, EAVE - 2.1, EAVE - 1.4, 0, 0.6); f.slab(EDGE, -0.3, f.long + 0.3, EAVE - 1.4, EAVE, 0, 0.75);
  });
  const door = c.front(ring[4], ring[5]); door.arch(EDGE, door.long / 2, 3, 0, 3.6, 0.4); door.arch("paint #3c2f27", door.long / 2, 2, 0, 3, 0.45);
  g.roof(LEAD, ring, [[EAVE, -1], [EAVE + 0.25, -1], [EAVE + 4.6, 10]]);
  x.turned(COPPER, 0, 0, [[19.6, 1.9], [20.6, 1.7], [20.8, 1.3], [22.8, 1.2], [23, 1.7], [23.3, 1.7]], 12); x.turned(GOLD, 0, 0, [[23.3, 1.25], [23.8, 1.35], [23.8, 1.2]], 12);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, p = (r, z) => P(r * cos(a), r * sin(a), z); s.bar(GOLD, p(1.3, 23.7), p(1.55, 24.7), 0.2); s.bar(GOLD, p(1.55, 24.7), p(0.9, 25.5), 0.18); s.bar(GOLD, p(0.9, 25.5), p(0, 25.6), 0.18); } x.turned(GOLD, 0, 0, [[25.4, 0.1], [25.8, 0.4], [26.2, 0.1]], 8); x.cross(GOLD, 0, 0, 26, 0.9, 0.12);
  await c.done("skansen-kronan", "Skansen Kronan", "w32871212");
}

// ---------------------------------------------------------------- The Fish Church: a market hall from 1874 under one steep roof, with seven gables on each side
async function fish() {
  const WALL = "brick #c9b98f", TRIM = "stone #d9cfb0", SLATE = "slate #70757a", BEAM = "wood #6b5a45", c = site([-71.6, -389], -13.2, TRIM), { s, P, front } = c, U = 19.8, V = 8.8, EAVE = 3.2, TOP = 14.3, slope = (TOP - EAVE) / (V + 0.7);
  for (const k of [1, -1]) {
    const f = front([U * k, V * k], [-U * k, V * k]); f.panel(WALL, 0, f.long, LOW, EAVE); f.slab("ashlar #8f8a80", 0, f.long, LOW, 0.7, 0, 0.2);
    for (let i = -3; i <= 3; i++) {
      const t = f.long / 2 + i * 5.65, w = 2.45, peak = 8.6, deep = (peak - EAVE) / slope;
      // Each gable, with a pointed window under wooden edges and its own small roof
      f.fan(WALL, [[t - w, EAVE - 0.1], [t + w, EAVE - 0.1], [t, peak - 0.2]], 0.05); c.light(f, t, 2.5, 1.5, 6.4, { tip: 0.95, out: 0.05, edge: 0.32 });
      for (const e of [-1, 1]) { const a = [f.at(t, peak, 0.6), f.at(t, peak, -deep - 0.7), f.at(t + e * (w + 0.25), EAVE - 0.35, -0.7), f.at(t + e * (w + 0.25), EAVE - 0.35, 0.6)]; s.quad(SLATE, ...(e > 0 ? [a[3], a[2], a[1], a[0]] : a)); s.bar(TRIM, f.at(t + e * (w + 0.2), EAVE - 0.4, 0.62), f.at(t, peak - 0.05, 0.62), 0.3, 0.16); }
      if (i > -3) f.slab(TRIM, t - 2.95, t - 2.7, 0.7, EAVE, 0, 0.3);
    }
    s.quad(SLATE, f.at(-0.8, EAVE - 0.8, 0.7), f.at(f.long + 0.8, EAVE - 0.8, 0.7), P((-U - 0.8) * k, 0, TOP), P((U + 0.8) * k, 0, TOP));
    // The end wall, with a large pointed window, two lower ones and doors
    const e = front([U * k, -V * k], [U * k, V * k]), m = e.long / 2; e.panel(WALL, 0, e.long, LOW, EAVE); e.slab("ashlar #8f8a80", 0, e.long, LOW, 0.7, 0, 0.2); e.fan(WALL, [[0, EAVE], [e.long, EAVE], [m, TOP - 0.35]], 0);
    c.light(e, m, 3.4, 5.2, 10.6, { tip: 0.9 }); for (const o of [-4.6, 4.6]) c.light(e, m + o, 1.8, 1.5, 5, { tip: 0.9 }); e.arch(TRIM, m, 3.4, 0, 4, 0.1); e.arch("wood #4c3b2c", m, 2.6, 0, 3.6, 0.16);
    for (const o of [-1, 1]) { s.bar(BEAM, e.at(m + o * (V + 0.6), EAVE - 0.5, 0.7), e.at(m, TOP + 0.1, 0.7), 0.4, 0.2); s.bar(BEAM, e.at(m + o * 2.1, 11.2, 0.7), e.at(m, 11.2, 0.7), 0.25, 0.16); } s.bar(BEAM, e.at(m, 11, 0.7), e.at(m, TOP + 1.8, 0.7), 0.22);
  }
  await c.done("fish-church", "Fish Church", "w41530300");
}

// ---------------------------------------------------------------- The cathedral from 1815: pale brick, a portal with four columns and a tower with a copper lantern
async function cathedral() {
  const WALL = "brick #bfae84", TRIM = "stone #d8d2c0", ROOF = "copper #7c9c8c", C = "copper #5d8b7c", c = site([353, 0.9], 7.2, TRIM), { s, P, x, front } = c, EAVE = 16.5, V0 = -12.3, V1 = 12.4;
  const wall = (f, top, windows, { w = 2.8, z0 = 3.4, z1 = 11.4, round = true } = {}) => { f.panel(WALL, 0, f.long, LOW, top); f.slab("ashlar #a09a8c", 0, f.long, LOW, 1, 0, 0.22); c.cornice(f, top, 1.1, 0.7); for (const t of windows) { c.light(f, t, w, z0, z1, { edge: 0.4 }); if (round) { x.disc(f, TRIM, t, z1 + 2.3, 1.15, 0.06); x.disc(f, PANE, t, z1 + 2.3, 0.85, 0.12); } } };
  // The nave, with its round east end
  const apse = [[43, V0], [47.6, -9.4], [50.6, -5], [51.7, 0], [50.6, 5], [47.6, 9.4], [43, V1]];
  for (const [a, b] of [[[6, V0], [15.4, V0]], [[29.8, V0], [43, V0]], [[43, V1], [29.8, V1]], [[15.4, V1], [6, V1]]]) { const f = front(a, b); wall(f, EAVE, spread(f.long > 11 ? 2 : 1, 0.6, f.long - 0.6)); }
  for (let i = 0; i < 6; i++) { const f = front(apse[i], apse[i + 1]); wall(f, EAVE, [f.long / 2], { w: 2.2 }); }
  x.ridge(ROOF, 5, 43, V0 - 0.7, V1 + 0.7, EAVE, 21.6, 0, 0); for (let i = 0; i < 6; i++) s.tri(ROOF, P(...apse[i].map((n) => n * 1.013), EAVE), P(...apse[i + 1].map((n) => n * 1.013), EAVE), P(43, 0, 21.6));
  // The transept, with a pediment on each end
  for (const k of [1, -1]) {
    const L = k > 0 ? 20.9 : -20.2, [a, b] = k > 0 ? [29.8, 15.4] : [15.4, 29.8], f = front([a, L], [b, L]), m = f.long / 2; wall(f, EAVE, [2.9, f.long - 2.9], { w: 2 }); x.gable(f, TRIM, -0.7, f.long + 0.7, EAVE, EAVE + 4.4, -0.3, 0.7); x.gable(f, WALL, 1.6, f.long - 1.6, EAVE + 0.5, EAVE + 3.5, 0.6, 0.75); f.fan(PANE, bow(m, 3, EAVE + 2.3, 8), 0.8);
    f.slab(TRIM, m - 2.2, m + 2.2, 0, 6.4, 0, 0.5); f.panel("wood #4c3b2c", m - 1.2, m + 1.2, 0, 4.4, 0.55); x.gable(f, TRIM, m - 2.7, m + 2.7, 6.4, 7.8, 0, 0.8); c.light(f, m, 2.2, 9, 13.4);
    for (const [p, q] of k > 0 ? [[[29.8, V1], [29.8, L]], [[15.4, L], [15.4, V1]]] : [[[15.4, V0], [15.4, L]], [[29.8, L], [29.8, V0]]]) wall(front(p, q), EAVE, [4.2], { w: 2 });
  }
  c.cross(ROOF, 14.7, 30.5, -20.2, 20.9, EAVE, 20.9, WALL);
  // The west front: two floors of windows, and four columns under a pediment
  const F = 18.5; for (const f of [front([-6.5, V1], [-6.5, V0]), front([-6.5, V0], [6, V0]), front([6, V1], [-6.5, V1])]) { f.panel(WALL, 0, f.long, LOW, F); f.slab("ashlar #a09a8c", 0, f.long, LOW, 1.2, 0, 0.25); c.cornice(f, F, 1.4, 0.8); for (const t of f.long > 20 ? [3, f.long - 3] : spread(2, 1, f.long - 1)) { f.window(t, 3.2, 6.4, { w: 1.7 }); f.window(t, 9.4, 12.4, { w: 1.7, top: null }); } }
  x.tiers(ROOF, [-6.5, 6, V0, V1], [[F, 0], [F + 0.4, 0.4]]);
  const w = front([-6.5, V1], [-6.5, V0]), m = w.long / 2; w.slab(TRIM, m - 6.4, m + 6.4, 12.9, 14.8, 0, 2.4); x.gable(w, TRIM, m - 6.8, m + 6.8, 14.8, 18, 0, 2.7); x.gable(w, WALL, m - 5, m + 5, 15.2, 17.4, 2.6, 2.75); w.slab("ashlar #a09a8c", m - 7, m + 7, LOW, 0.8, 0, 3.4);
  for (const t of [-5.4, -3, 3, 5.4]) w.lathe(TRIM, m + t, 1.6, [[0.8, 0.85], [1.2, 0.85], [1.3, 0.68], [5, 0.68], [12.2, 0.56], [12.4, 0.78], [12.9, 0.85]], 14); w.arch(TRIM, m, 4, 0.8, 7.6, 0.1); w.arch("wood #3f4a3c", m, 3, 0.8, 6.9, 0.16);
  // The tower: a brick block, a copper drum with clocks, a dome and a small lantern
  const T = 5.9; for (const f of Object.values(x.box4(-T, T, -T, T))) { f.panel(WALL, 0, f.long, F, 28); for (const t of [0.7, f.long - 0.7]) f.slab(TRIM, t - 0.7, t + 0.7, F, 27, 0, 0.2); c.cornice(f, 28, 1.3, 0.8); c.light(f, f.long / 2, 2, 20.6, 25.4); }
  x.tiers(TRIM, [-T, T, -T, T], [[28, -0.6], [28.8, 0.5]]); x.turned(C, 0, 0, [[28.8, 5], [29.6, 5], [29.6, 4.3], [34.2, 4.2], [34.4, 4.9], [34.9, 4.9]], 8);
  const eight = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * PI; return [4.3 * cos(a), 4.3 * sin(a)]; }); eight.forEach((p, i) => { const f = front(p, eight[(i + 1) % 8]); if (i % 2) x.clock(f, f.long / 2, 32, 0.15, 1.3); else c.light(f, f.long / 2, 1.4, 30.4, 33.6, { frame: C, out: 0.02 }); });
  x.turned(C, 0, 0, [[34.9, 4.5], [36.2, 4], [37.4, 2.8], [38, 1.5], [38.2, 1.1], [40.4, 1.05], [40.6, 1.4], [40.8, 1.4]], 16); c.spire(C, 0, 0, [[40.8, 1.2], [41.6, 0.8], [42.2, 0.2]], 12, 1.8);
  await c.done("gothenburg-cathedral", "Gothenburg Cathedral", "w24059735");
}

// ---------------------------------------------------------------- Poseidon by Carl Milles from 1931 on Götaplatsen, 7 meters tall in his round pool
async function poseidon() {
  const STONE = "ashlar #8f8778", c = site([1224.5, -815], 37.5, STONE), { s, P, land, local } = c;
  const [u, v] = local([1224.5, -815]), z = land(u, v), b = "copper #4f6f62", p = (a, q, h) => P(u + a, v + q, z + h); c.x.turned(STONE, u, v, [[z - 1.5, 9.5], [z + 0.8, 9.5], [z + 0.8, 8.9], [z + 0.5, 8.9]], 28); c.x.turned("glass #3f6d7c", u, v, [[z + 0.45, 8.9], [z + 0.55, 0.1]], 28); c.x.turned(STONE, u, v, [[z + 0.4, 2.6], [z + 1.6, 2.4], [z + 2, 1.9], [z + 3, 1.7]], 14);
  for (const e of [-1, 1]) { s.bar(b, p(e * 0.55, 0, 3), p(e * 0.4, 0, 6.3), 0.62); s.bar(b, p(e * 0.95, 0, 8.6), p(e * 1.35, 0.3, 6.8), 0.4); s.bar(b, p(e * 1.35, 0.3, 6.8), p(e * 1.5, 1, 5.6), 0.34); } c.x.turned(b, u, v, [[z + 6, 0.75], [z + 7, 0.72], [z + 8.3, 1.05], [z + 8.8, 0.8], [z + 8.95, 0.3], [z + 9.2, 0.42], [z + 9.7, 0.5], [z + 10, 0.15]], 10); s.bar(b, p(-1.5, 0.9, 5.7), p(-1.5, 1.7, 5.7), 0.5); 
  await c.done("poseidon", "Poseidon", "n6700471929");
}

const DRAW = { skansen, fish, cathedral, poseidon }, wanted = process.argv.slice(2);
for (const [name, draw] of Object.entries(DRAW)) if (!wanted.length || wanted.includes(name)) await draw();
