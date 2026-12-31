// The Jordan River Utah Temple: cast-stone walls pressed into flutes with scalloped tops, tall slots of faceted glass behind bronze sheaves, and a tower that steps up in three fluted tiers to a ribbed spire.
// The plan, the two roofs, the three tiers and the top of the spire come from the public domain USGS 3DEP laser scan of 2013. The rhythm of the flutes, the windows, the canopy, the entrance and the words follow openly licensed photos on Wikimedia Commons, listed in places/us/south-jordan/SOURCES.md.
// The temple is from 1981, so its design is from before December 1, 1990, and it may have a detailed model (BUILDING.md). The spire ends in a plain cap.
//   node site/scripts/art/jordan-river-temple.mjs OUT.glb
import { gon, kit, rect } from "./temple-kit.mjs";
import { outward, text } from "./south-jordan-parts.mjs";

const [out] = process.argv.slice(2), { PI, abs, cos, max, sin, sign } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/jordan-river-temple.mjs OUT.glb");
const k = outward(kit()), WALL = "neon #c3baa8", TRIM = "neon #c8bfad", EDGE = "metal #77716a", JOINT = "neon #ada38f", BRONZE = "metal #55463a", PANE = "glass #ddd3bf", DARK = "glass #2c2b2a", ROOF = "paint #dfe1e0", SEAM = "paint #cdd0cf", GOLD = "gold #e8b63e", LOW = -7;

/**
 * A wall pressed into flutes, from `a` to `b` with `a` on the left when seen from outside. `parts` names what comes along it, each with its width in meters:
 *   ["r", w] a flat ridge   ["p", w] a flat panel, set back a little   ["f", w, deep, sag] a flute that scoops in by `deep` and whose top hangs down by `sag`
 *   ["w", w, deep, sag, slot] a flute with a slot of glass in it. slot: { wide, foot, horn, lobe }: the glass starts at `foot`, runs up in two horns to `horn`, and the wall hangs down between them to `lobe`.
 * The widths are stretched together to fill the wall.
 */
function fluted(a, b, low, high, parts, { thick = 0.55, set = 0.16, drop = 1.2, m = WALL, edge = true, pane = PANE, fan = true, step = 1.42, joints = 0 } = {}) {
  const w = k.wall(m, a, b, low, high), all = parts.reduce((t, p) => t + p[1], 0), q = w.long / all, spots = []; let u = 0;
  const add = (x, o, z) => { const l = spots.at(-1); if (l && abs(l[0] - x) < 1e-4 && abs(l[1] - o) < 1e-4) return; spots.push([x, o, z]); };
  for (const [kind, width, deep = 0, sag = 0, slot] of parts) {
    const u1 = u + width * q, c = (u + u1) / 2, h = (u1 - u) / 2;
    if (kind === "r") { add(u, 0, high); add(u1, 0, high); }
    else if (kind === "p") { add(u, 0, high); add(u, -set, high - 0.06); add(u1, -set, high - 0.06); add(u1, 0, high); if (deep) for (const [x, wide, tall, foot, mm, hole] of deep) door(w, u + x * (u1 - u), wide, tall, foot, mm, set, hole); }
    else {
      const f = (t) => [c + h * t, -0.05 - deep * (1 - abs(t) ** 2.3), high - 0.03 - sag * (1 - abs(t) ** 2.1)], ts = Array.from({ length: (width > 2 ? 14 : width > 0.8 ? 8 : 6) + 1 }, (_, i, l) => -1 + (2 * i) / (width > 2 ? 14 : width > 0.8 ? 8 : 6));
      if (!slot) for (const t of ts) add(...f(t));
      else {
        const e = slot.wide / 2 / h, lobe = (t) => slot.lobe + (slot.horn - slot.lobe) * abs(t / e) ** 2.1, left = [...ts.filter((t) => t < -e - 0.02), -e], n = 8, mid = Array.from({ length: n + 1 }, (_, i) => -e + (2 * e * i) / n);
        for (const t of left) add(...f(t)); add(c - slot.wide / 2, NaN, 0); for (const t of left.slice().reverse()) add(...f(-t));
        // The piece of wall that hangs between the horns, and what one sees of its thickness.
        const back = -deep - 0.42;
        for (let i = 0; i < n; i++) { const [p, r] = [mid[i], mid[i + 1]], [A, B] = [f(p), f(r)], [za, zb] = [lobe(p), lobe(r)]; k.quad(m, w.p(A[0], za, A[1]), w.p(B[0], zb, B[1]), w.p(B[0], B[2], B[1]), w.p(A[0], A[2], A[1])); k.quad(m, w.p(A[0], za, back), w.p(B[0], zb, back), w.p(B[0], zb, B[1]), w.p(A[0], za, A[1])); top(A, B, 0.12); }
        const [x0, x1] = [c - slot.wide / 2, c + slot.wide / 2], o = f(e)[1];
        k.quad(m, w.p(x0, slot.foot, o), w.p(x0, slot.foot, back), w.p(x0, slot.horn, back), w.p(x0, slot.horn, o)); k.quad(m, w.p(x1, slot.foot, back), w.p(x1, slot.foot, o), w.p(x1, slot.horn, o), w.p(x1, slot.horn, back));
        k.quad(TRIM, w.p(x0, slot.foot, o + 0.02), w.p(x1, slot.foot, o + 0.02), w.p(x1, slot.foot, back), w.p(x0, slot.foot, back)); if (slot.foot > low) k.quad(m, w.p(x0, low, o), w.p(x1, low, o), w.p(x1, slot.foot, o), w.p(x0, slot.foot, o));
        k.quad(slot.pane ?? pane, w.p(x0, slot.foot, back + 0.02), w.p(x1, slot.foot, back + 0.02), w.p(x1, slot.horn, back + 0.02), w.p(x0, slot.horn, back + 0.02));
        // Bronze: a frame, crossbars, and in every pane a sheaf of thin stalks that opens upward.
        const B = back + 0.14, bar = (p, r, t) => k.bar(BRONZE, w.p(...p, B), w.p(...r, B), t, t); for (const x of [x0 + 0.04, x1 - 0.04]) bar([x, slot.foot], [x, slot.horn - 0.1], 0.08);
        const many = max(1, Math.round((slot.lobe - slot.foot) / step)), tall = (slot.lobe - slot.foot) / many;
        for (let i = 0; i <= many; i++) { const z = slot.foot + i * tall; bar([x0, z + 0.04], [x1, z + 0.04], 0.1); if (!(slot.fan ?? fan)) continue; const top2 = i < many ? tall : (slot.horn - slot.lobe) * 0.55, W = slot.wide; for (let j = -3; j <= 3; j++) { const s0 = j * W * 0.035, s1 = j * W * 0.075, s2 = j * W * 0.15; if (i === many && abs(j) < 2) continue; bar([c + s0, z + 0.05], [c + s1, z + top2 * 0.5], 0.02); bar([c + s1, z + top2 * 0.5], [c + s2, z + top2 * 0.97], 0.02); } if (i < many) for (const s of [-1, 1]) bar([c + s * W * 0.2, z + top2 * 0.36], [c + s * W * 0.47, z + top2 * 0.9], 0.024); }
      }
    }
    u = u1;
  }
  function top(A, B, down = drop) {
    const [ba, bb] = [A, B].map((q) => Math.min(-thick - 0.2, q[1] - 0.3)); k.quad(TRIM, w.p(A[0], A[2], A[1]), w.p(B[0], B[2], B[1]), w.p(B[0], B[2], bb), w.p(A[0], A[2], ba)); k.quad(m, w.p(B[0], B[2] - down, bb), w.p(A[0], A[2] - down, ba), w.p(A[0], A[2], ba), w.p(B[0], B[2], bb));
    if (edge) { const c = (P, o, z) => w.p(P[0], P[2] + z, P[1] + o); k.quad(EDGE, c(A, 0.035, -0.035), c(B, 0.035, -0.035), c(B, 0.035, 0.045), c(A, 0.035, 0.045)); k.quad(EDGE, c(A, 0.035, 0.045), c(B, 0.035, 0.045), c(B, -0.16, 0.045), c(A, -0.16, 0.045)); k.quad(EDGE, c(B, 0, -0.035), c(A, 0, -0.035), c(A, 0.035, -0.035), c(B, 0.035, -0.035)); }
  }
  for (let i = 0; i + 1 < spots.length; i++) { const [A, B] = [spots[i], spots[i + 1]]; if (Number.isNaN(A[1]) || Number.isNaN(B[1])) continue; if (abs(A[0] - B[0]) > 1e-5 || abs(A[1] - B[1]) > 1e-4) { k.quad(m, w.p(A[0], low, A[1]), w.p(B[0], low, B[1]), w.p(B[0], B[2], B[1]), w.p(A[0], A[2], A[1])); if (abs(A[0] - B[0]) > 1e-5) top(A, B); } }
  // The fine joints between the cast panels.
  if (joints) { for (let i = 1; i < joints; i++) w.block(JOINT, (w.long * i) / joints - 0.02, (w.long * i) / joints + 0.02, low, high - 0.1, -set + 0.012); for (const z of [9.4, 13.8]) w.block(JOINT, 0.02, w.long - 0.02, z - 0.02, z + 0.02, -set + 0.012); }
  // Its two ends.
  for (const [i, x] of [[0, 0], [1, w.long]]) { const P = [w.p(x, low, 0), w.p(x, low, -thick - 0.2), w.p(x, high, -thick - 0.2), w.p(x, high, 0)]; k.quad(m, ...(i ? P : P.reverse())); }
  return w;
}
/** A door on a flat panel, in a frame. */
function door(w, u, wide, tall, foot, m, set, lamps) {
  const o = -set, F = /glass/.test(m) ? BRONZE : "paint #cfcfca", h = wide / 2; w.block(F, u - h - 0.12, u + h + 0.12, foot, foot + tall + 0.12, o + 0.06, { back: o - 0.02 }); w.block(m, u - h, u + h, foot + 0.02, foot + tall, o + 0.075, { back: o - 0.02 }); if (wide > 1.4) w.block(F, u - 0.05, u + 0.05, foot, foot + tall, o + 0.11, { back: o - 0.02 });
  if (!lamps) { w.block(BRONZE, u + h - 0.22, u + h - 0.1, foot + 0.98, foot + 1.06, o + 0.14, { back: o - 0.02 }); return; } w.block(F, u - h, u + h, foot + tall * 0.72, foot + tall * 0.72 + 0.07, o + 0.1, { back: o - 0.02 });
  for (const s of [-1, 1]) { w.block(BRONZE, u + s * (h + 0.62) - 0.12, u + s * (h + 0.62) + 0.12, foot + 1.5, foot + 2.5, o + 0.12, { back: o - 0.02 }); w.block("lamp #ffe7bf", u + s * (h + 0.62) - 0.09, u + s * (h + 0.62) + 0.09, foot + 1.65, foot + 2.35, o + 0.24, { back: o + 0.1 }); w.block("metal #b9b9b5", u + s * h * 0.12 - 0.02, u + s * h * 0.12 + 0.02, foot + 0.8, foot + 1.4, o + 0.16, { back: o - 0.02 }); }
}
const mirror = (half, mid) => [...half, ...(mid ? [mid] : []), ...half.slice().reverse()];

// ---- The upper hall ----

const BASE = 4.6, TOP = 18.95, FLANK = 18.15, X = 21.7, YB = 15.9, XB = 17.9, Y = 26.1, SLOT = { wide: 1.22, foot: 5.5, horn: TOP - 1.95, lobe: TOP - 3.5 }, SIDE = { wide: 0.78, foot: 5.5, horn: TOP - 2.25, lobe: TOP - 3.7 };
const thin = [["r", 0.24], ["f", 0.5, 0.2, 0.32], ["r", 0.16], ["f", 0.5, 0.2, 0.32], ["r", 0.16], ["f", 0.5, 0.2, 0.32], ["r", 0.24]], middle = [["r", 0.34], ["f", 0.88, 0.3, 0.42], ["r", 0.32], ["f", 1.05, 0.34, 0.5], ["r", 0.32], ["f", 0.8, 0.3, 0.42], ["r", 0.36]];
const LONG = mirror([...thin, ["p", 2.05], ["r", 0.34], ["w", 3.2, 0.55, 0.82, SIDE], ["r", 0.34], ["p", 2.1], ...middle], ["w", 3.5, 0.65, 0.95, SLOT]);
const SHORT = mirror([...thin.slice(0, 5), ["p", 0.5], ["r", 0.3], ["w", 2.5, 0.5, 0.75, SIDE], ["r", 0.3], ["p", 0.9], ...middle.slice(2)], ["w", 3.2, 0.6, 0.9, SLOT]);
const spin = ([x, y], s) => [s * x, s * y];
for (const s of [1, -1]) {
  // East and west: a broad fluted front, its two returns, and plain walls set back beside it.
  fluted(spin([X, -YB], s), spin([X, YB], s), BASE, TOP, LONG);
  for (const e of [1, -1]) { const A = [X - 0.02, e * YB], B = [XB - 0.6, e * YB], list = [["r", 0.24], ["f", 0.4, 0.16, 0.28], ["r", 0.16], ["p", 3.4]]; const [p, q, l] = e > 0 ? [A, B, list] : [B, A, list.slice().reverse()]; fluted(spin(p, s), spin(q, s), BASE, TOP, l); }
  fluted(spin([XB, YB], s), spin([XB, Y], s), BASE, FLANK, [["r", 1]], { set: 0, joints: 3 }); fluted(spin([XB, -Y], s), spin([XB, -YB], s), BASE, FLANK, [["r", 1]], { set: 0, joints: 3 });
  // North and south: a narrower fluted front on a plain wall.
  fluted(spin([11.2, Y + 0.75], s), spin([-11.2, Y + 0.75], s), BASE, TOP, SHORT, { thick: 0.6 });
  fluted(spin([XB, Y], s), spin([11.1, Y], s), BASE, FLANK, [["r", 1]], { set: 0, joints: 2 }); fluted(spin([-11.1, Y], s), spin([-XB, Y], s), BASE, FLANK, [["r", 1]], { set: 0, joints: 2 });
}
/** A roof with seams, and a falling edge just inside its walls. */
const roof = (x0, x1, y0, y1, z, every = 1.9) => { k.quad(ROOF, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); for (let x = x0 + every; x < x1; x += every) k.box(SEAM, x, (y0 + y1) / 2, 0.08, y1 - y0, z - 0.02, z + 0.05); };
roof(-XB, XB, -Y + 0.3, Y - 0.3, 17.72); for (const s of [-1, 1]) roof(s > 0 ? XB : -X + 1.05, s > 0 ? X - 1.05 : -XB, -YB + 0.3, YB - 0.3, 17.72);
for (const s of [-1, 1]) roof(-11, 11, s > 0 ? Y - 0.3 : -Y + 0.32, s > 0 ? Y - 0.32 : -Y + 0.3, 17.72);

// ---- The ground floor ----

const G = 33.2, LIP = 5.42, slit = { wide: 0.5, foot: 0.12, horn: LIP - 0.75, lobe: LIP - 1.6, pane: DARK, fan: false }, group = [["r", 0.24], ["f", 0.44, 0.16, 0.26], ["r", 0.14], ["w", 0.86, 0.3, 0.34, slit], ["r", 0.14], ["f", 0.44, 0.16, 0.26], ["r", 0.24]], gap = [7.35, 10.1, 10.1, 10.1, 10.1, 7.35];
const run = (doors = {}) => gap.flatMap((g, i) => [["p", g, doors[i]], ...(i < 5 ? group : [])]);
fluted([-G, -G], [G, -G], LOW, LIP, run(), { step: 1.6 }); fluted([G, G], [-G, G], LOW, LIP, run({ 1: [[0.5, 1.1, 2.2, 0.05, "paint #dcdcd6"]], 2: [[0.5, 3.4, 3.2, -5.4, "metal #a9aaa6"]] }), { step: 1.6 });
fluted([-G, G], [-G, -G], LOW, LIP, run({ 1: [[0.42, 2.3, 2.35, 0.05, DARK, true]], 3: [[0.78, 1.15, 2.25, 0.05, "paint #e4e4df"]] }), { step: 1.6 });
{ const east = run(), half = east.slice(0, 2 * 8 + 1); half[half.length - 1] = ["p", 10.1 - 5.9]; for (const s of [1, -1]) { const [a, b] = s > 0 ? [[G, -G], [G, -7.6]] : [[G, 7.6], [G, G]]; fluted(a, b, LOW, LIP, s > 0 ? half : half.slice().reverse(), { step: 1.6 }); } }
for (const [a, b, c, d] of [[-G + 0.4, G - 0.4, -G + 0.4, -Y - 0.1], [-G + 0.4, G - 0.4, Y + 0.1, G - 0.4], [-G + 0.4, -XB, -Y - 0.1, Y + 0.1], [XB, G - 0.4, -Y - 0.1, Y + 0.1]]) roof(a, b, c, d, 4.86, 2.4);

// The words cut in the south wall, at its eastern corner.
for (const [t, high, x, z] of [["THE HOUSE OF THE LORD \u00b7 HOLINESS TO THE LORD", 0.155, 0, 3.72], ["THE CHURCH OF JESUS CHRIST OF LATTER-DAY SAINTS", 0.135, 0, 3.4], ["JORDAN RIVER TEMPLE", 0.24, 0, 2.86], ["ERECTED", 0.095, 2.15, 0.72], ["1979 - 1981", 0.095, 2.15, 0.56]]) text(k, "metal #5f5142", t, high, (u, v) => [G - 3.95 + x + u, -G + 0.13, z + v], { gap: 0.07 });

// ---- The entrance: five bays of doors under a scalloped front, and the curved canopy ----

{
  const F = G + 1.45, H = 6.25, bay = { wide: 1.5, foot: 0, horn: 5.05, lobe: 3.05, pane: DARK, fan: false }, side = [["r", 0.28], ["f", 0.5, 0.2, 0.34], ["r", 0.24], ["p", 1.05], ["r", 0.24], ["f", 0.34, 0.16, 0.24], ["r", 0.3]];
  fluted([F, -7.6], [F, 7.6], LOW, H, [...side, ...Array.from({ length: 5 }, (_, i) => [["w", 1.68, 0.3, 0.36, bay], ["r", i < 4 ? 0.24 : 0.02]]).flat(), ...side.slice().reverse()], { step: 2.3 });
  for (const e of [1, -1]) { const a = [F, e * 7.6], b = [G - 1, e * 7.6]; fluted(...(e > 0 ? [a, b] : [b, a]), LOW, H, [["r", 1]]); }
  roof(G - 1, F - 0.5, -7.3, 7.3, 5.4, 3); k.quad(WALL, [F - 0.76, 7.3, 5.2], [F - 0.76, -7.3, 5.2], [F - 0.76, -7.3, H - 0.4], [F - 0.76, 7.3, H - 0.4]); k.quad(WALL, [G - 1, -7.6, 4.8], [G - 1, 7.6, 4.8], [G - 1, 7.6, 5.42], [G - 1, -7.6, 5.42]);
  // Doors: two leaves in each bay, with long bronze pulls and a warm lobby behind.
  for (let i = -2; i <= 2; i++) { const y = i * 1.955, x = F - 0.7; for (const s of [-0.7, 0, 0.7]) k.box(BRONZE, x + 0.05, y + s, 0.09, 0.07, 0, 2.95); k.box(BRONZE, x + 0.05, y, 0.09, 1.45, 2.28, 2.38); for (const s of [-1, 1]) k.box("gold #c9a552", x + 0.13, y + s * 0.11, 0.04, 0.035, 0.75, 1.65); k.box("lamp #f3d7a2", x + 0.03, y, 0.03, 1.3, 2.62, 2.8); }
  // The canopy: a curved slab on four piers whose heads open like a flower.
  const link = [[34.4, -4.3], [38.0, -4.35]], inner = [[39.3, -9], [40.8, -13.7], [42.1, -16.4]], front = [[46.4, -14.5], [45.2, -11.6], [43.8, -8.2], [43, -5], [42.55, -1.6]], lower = [...link, ...inner, ...front], ring = [...lower, [42.5, 0], ...lower.slice().reverse().map(([x, y]) => [x, -y])];
  // Its outline folds in, so it is filled in strips.
  const rows = [[[34.4, 0], [42.5, 0]], [[34.4, 1.6], [42.55, 1.6]], [[34.4, 4.3], [42.88, 4.3]], [[38, 4.35], [42.9, 4.36]], [[38.6, 6.6], [43.38, 6.6]], [[39.3, 9], [44.15, 9]], [[40.05, 11.4], [45.12, 11.4]], [[40.8, 13.7], [46.05, 13.7]], [[42.1, 16.4], [46.4, 14.5]]], Z0 = 3.12, Z1 = 3.78, fill = (m, z, up, grow = 0) => { for (const s of [-1, 1]) for (let i = 0; i + 1 < rows.length; i++) { const [[a, b], [c, d]] = [rows[i], rows[i + 1]], P = [[a[0] - grow, s * a[1], z], [b[0] + grow, s * b[1], z], [d[0] + grow, s * d[1], z], [c[0] - grow, s * c[1], z]]; k.quad(m, ...((s > 0) === up ? P : P.reverse())); } };
  fill(ROOF, Z1 - 0.12, true); fill("stone #e6e2d8", Z0, false);
  const r2 = ring; k.molding(TRIM, r2, [[-0.02, Z0], [0, Z0 + 0.16], [0.1, Z0 + 0.2], [0.1, Z1 - 0.1], [0.16, Z1 - 0.06], [0.16, Z1 + 0.02], [-0.25, Z1 + 0.02], [-0.25, Z1 - 0.12]]);
  for (const y of [-11.9, -4.35, 4.35, 11.9]) {
    const x = abs(y) > 8 ? 43.1 : 40.6, turn = (abs(y) > 8 ? 19 : 9) * sign(-y), R = (w, d) => rect(x, y, w, d, turn);
    k.skin(TRIM, [[R(0.98, 0.86), -2], [R(0.98, 0.86), 0.22], [R(0.9, 0.78), 0.28], [R(0.9, 0.78), 2.3], [R(1.02, 0.86), 2.62], [R(1.5, 1.15), 2.86], [R(2.5, 1.75), 3.02], [R(3.4, 2.4), 3.13]]);
    // A drop on the face of each pier, shaped like the horns of the windows.
    const a = (turn * PI) / 180; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const [v, w] = [i, i + 1].map((j) => 0.3 * (1 - (j / 6) ** 2)), [z, q] = [i, i + 1].map((j) => 2.75 - (j / 6) * 0.72), c = (o, h, t) => [x + cos(a) * s * o - sin(a) * h, y + sin(a) * s * o + cos(a) * h, t]; k.quad(TRIM, c(0.55, -v * s, z), c(0.53, -w * s, q), c(0.53, w * s, q), c(0.55, v * s, z)); }
  }
  for (const y of [-14, -9.2, -6.8, -2.2, 0, 2.2, 6.8, 9.2, 14]) { const x = 41.2 + abs(y) ** 1.75 * 0.024; k.prism("lamp #fff0d2", rect(x, y, 0.5, 0.24, 90), Z0 - 0.03, Z0 + 0.02, { base: true }); }
}

// ---- The tower: three fluted tiers, each a square set cornerwise with a deep scoop on its four sides ----

/** `tip` is how far the ridges beside each scoop are from the middle, `half` half the scoop's width, `deep` how far it goes in. */
function tier(low, high, tip, half, deep, sag, small, slot) {
  const c = [[tip, -half], [tip, half], [half, tip], [-half, tip], [-tip, half], [-tip, -half], [-half, -tip], [half, -tip]], thick = 0.3;
  for (let i = 0; i < 8; i++) {
    const a = c[i], b = c[(i + 1) % 8];
    if (i % 2 === 0) fluted(a, b, low, high, [["r", 0.16], ["w0", 2 * half - 0.32, deep, sag, slot].map((v, j) => (j ? v : slot ? "w" : "f")), ["r", 0.16]], { thick, step: 1.05, drop: 2 });
    else fluted(a, b, low, high, [["r", 0.14], ...[0, 1, 2].flatMap((j) => [["f", 1, small[0], small[1]], ["r", j < 2 ? 0.26 : 0.14]])], { thick, drop: 2 });
  }
  return c;
}
const flatOf = (tip, half, deep) => [[tip - deep, -half], [tip - deep, half], [half, tip - deep], [-half, tip - deep], [-tip + deep, half], [-tip + deep, -half], [-half, -tip + deep], [half, -tip + deep]];
tier(17.6, 24.5, 9.2, 3.55, 2.3, 3.0, [0.75, 1.25]); k.flat(ROOF, flatOf(9.2, 3.55, 2.0), 22.2);
tier(20.8, 28.4, 6.95, 2.65, 1.9, 3.2, [0.62, 1.3]); k.flat(ROOF, flatOf(6.95, 2.65, 1.6), 25.6);
tier(24.4, 40.4, 4.95, 1.86, 1.05, 3.1, [0.42, 1.15], { wide: 1.22, foot: 25.0, horn: 37.6, lobe: 37.0 });
k.flat(TRIM, gon(0, 0, 4.4, 8), 37.05);

// ---- The spire: four hanging lobes between ribs ----

{
  const ring = (R) => Array.from({ length: 4 }, (_, q) => [[-26, 1], [-21, 0.91], [-13, 0.845], [-5, 0.815], [5, 0.815], [13, 0.845], [21, 0.91], [26, 1], [28.5, 1], [33.5, 0.88], [38, 1], [40.5, 1], [45, 0.88], [49.5, 1], [52, 1], [56.5, 0.88], [61.5, 1]].map(([d, r]) => { const a = ((q * 90 + d) * PI) / 180; return [R * r * cos(a), R * r * sin(a)]; })).flat();
  const line = [[36.9, 4.05], [37.3, 3.85], [38, 3.5], [39, 3.16], [40.4, 2.84], [42.5, 2.5], [45.5, 2.08], [49, 1.64], [53, 1.2], [57, 0.78], [60, 0.5], [61.5, 0.36]];
  k.skin(WALL, line.map(([z, r]) => [ring(r), z])); for (const z of [44, 50.5, 56]) { const r = line.findIndex((l) => l[0] > z), [a, b] = [line[r - 1], line[r]], R = a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0]); k.skin("neon #a99f8c", [[ring(R + 0.006), z], [ring(R + 0.004), z + 0.05]], { cap: false }); }
  // A golden stem of rings, with a plain round cap.
  k.lathe(GOLD, 0, 0, [[0.34, 61.4], [0.46, 61.5], [0.46, 61.72], [0.32, 61.84], [0.3, 62.1], [0.44, 62.2], [0.44, 62.42], [0.3, 62.52], [0.27, 62.8], [0.5, 62.95], [0.56, 63.15], [0.5, 63.36], [0.26, 63.5], [0.36, 63.62], [0.36, 63.76], [0.3, 63.9], [0.16, 64], [0.01, 64.04]], 24);
}

// ---- What stands on the roofs ----

for (const [x, y, w, d, h] of [[-13, 9.5, 1.6, 1.2, 0.7], [-13.5, -8, 1.2, 1.2, 0.55], [13, 9, 1.6, 1.6, 0.6], [14, -10, 1.2, 0.9, 0.7], [4, 15.5, 1.4, 1.1, 0.6], [-6, -16, 1.2, 1.6, 0.5], [11, -18, 1, 1, 0.8]]) { k.box("metal #c6c8c6", x, y, w, d, 17.7, 17.72 + h); k.box("metal #b3b6b4", x, y, w + 0.14, d + 0.14, 17.72 + h, 17.8 + h); }
for (const [x, y] of [[-9, 13], [8, 12.5], [-16, 2], [16.5, 1.5], [9.5, -13], [-3, 21], [6, -22]]) k.lathe("metal #b9bcba", x, y, [[0.16, 17.7], [0.16, 18.25], [0.3, 18.3], [0.3, 18.42], [0.05, 18.5]], 10);
for (const [x, y] of [[-27, 12], [-27, -14], [28, 20], [27, -21], [6, 30], [-12, 30], [14, -30], [-15, -30]]) { k.lathe("metal #b9bcba", x, y, [[0.14, 4.8], [0.14, 5.3], [0.26, 5.35], [0.26, 5.46], [0.04, 5.54]], 10); }
for (const [x, y, w, d] of [[22.5, 22, 2.6, 1.8], [25.8, 22, 2.2, 1.8]]) { k.box("metal #bfc2c0", x, y, w, d, 4.86, 6.1); k.lathe("metal #8e9291", x, y, [[0.6, 6.1], [0.6, 6.2], [0.5, 6.22]], 16); }
// The heights above are from the ground at the walls, which is a little higher than the map's ground under the middle.
for (const list of k.s.sets.values()) for (let i = 1; i < list.length; i += 3) list[i] += 0.3;
k.save(out);
