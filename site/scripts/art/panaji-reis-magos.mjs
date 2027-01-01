// Reis Magos Fort: laterite walls on a hill above the Mandovi, with white houses above and a battery on the river below.
//   node --experimental-strip-types site/scripts/art/panaji-reis-magos.mjs places/in/panaji
import { box, DARK, goan, groundAt, LIME, PAVE, put, SHUTTER, sides, TRIM, WOOD } from "./panaji-kit.mjs";

const AT = [15.496485, 73.809125], m = goan(), { s } = m, { hypot, max, min, round } = Math;
// The walls are damp and dark, darker than the churches of Old Goa.
const LATERITE = "ashlar #7a5642", LATERITE2 = "stone #694a3a", GRASS = "stone #66793f";
// OpenStreetMap's outline, in meters from AT.
const UP = [[-61.3, 20.2], [-12, -0.6], [-12.3, -5.8], [0, -7.5], [17.9, 6.1], [14.1, 13.2], [9.7, 11.2], [-15.3, 48.6], [-11, 52.7], [-16.2, 67.9], [-25.7, 53.2], [-23.4, 48.1], [-41.2, 26.5], [-48.7, 30.2]];
const LOW = [[17.9, 6.1], [0, -7.5], [-3.2, -59.2], [-8.1, -59.8], [-8.1, -67.9], [4.8, -66.6], [4.6, -62.7], [34, -59.5], [50.9, -35.8], [54.5, -37.4], [61.3, -26], [49.4, -16.2], [45.3, -22]];
// Without the built map, a hill that falls from the northwest to the river.
const g = groundAt(process.argv[2], AT) ?? ((x, y) => max(-9, min(6, (y - x) * 0.09))), inside = (p, x, y) => { let r = false; p.forEach(([a, b], i) => { const [c, d] = p.at(i - 1); if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) r = !r; }); return r; };
/** A yard is level, just above the highest ground in it. */
const levelOf = (p) => { let h = -99; for (let x = -62; x < 62; x += 2) for (let y = -68; y < 68; y += 2) if (inside(p, x, y)) h = max(h, g(x, y)); return h + 0.4; };
// The photo shows the upper yard about 20 m above the lower one. The map's hill is only half as high as the real one, so ours is 10 m above.
const LO = levelOf(LOW), HI = max(levelOf(UP), LO + 4) + 2, T1 = LO - 3.6;
console.log(`Upper yard ${HI.toFixed(1)} m, lower yard ${LO.toFixed(1)} m, river terrace ${T1.toFixed(1)} m from the ground at the middle.`);

/** A block that is closed on its inner side too. */
const solid = (name, f, u0, u1, y0, y1, d0, d1) => m.slab(name, f, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], d0, d1);

/** Sloping walls down into the ground, a round molding, and a plain breast wall. `free` says which sides have one. */
function yard(p, floor, free, gate) {
  sides(p).forEach((f, i) => {
    const b = p[(i + 1) % p.length], n = max(1, round(f.long / 6)), foot = (u) => { const [x, , z] = f.at(u, 0, 1); return min(g(x, -z), floor - 1) - 2.5; }, cut = -f.long / 2;
    if (!free(i)) return;
    for (let j = 0; j < n; j++) {
      const u0 = cut + (f.long * j) / n, u1 = cut + (f.long * (j + 1)) / n, y0 = foot(u0), y1 = foot(u1), out = (y) => (floor - y) * 0.09;
      s.quad(LATERITE, f.at(u0, y0, out(y0)), f.at(u1, y1, out(y1)), f.at(u1, floor, 0), f.at(u0, floor, 0));
    }
    // Where two walls meet, a wedge closes the corner.
    { const q = sides(p)[(i + 1) % p.length]; if (free((i + 1) % p.length)) { const h = f.long / 2, k = -q.long / 2, y = foot(h), o = (floor - y) * 0.09, e = [b[0], floor, -b[1]], c1 = f.at(h, y, o), c2 = q.at(k, y, o); s.tri(LATERITE, c1, c2, e); s.tri(LATERITE, c2, c1, e); } }
    m.block(LATERITE2, f, cut - 0.1, -cut + 0.1, floor - 0.25, floor + 0.1, 0, 0.28);
    solid(LATERITE, f, cut, -cut, floor, floor + 1.3, -0.9, 0);
    if (gate === i) {
      const [x, , z] = f.at(0, 0, 2), y = max(g(x, -z), floor - 9), o = (floor - y) * 0.09 + 0.7;
      m.wall(LIME, f, -2.9, 2.9, y - 1, y + 5.4, o, [m.hole({ at: (u, h, d) => f.at(u, h, d + o) }, 0, y, 2.6, 3.5, { arch: true, back: WOOD, sill: false, line: 0.35, deep: 0 })]);
      m.block(LIME, f, -2.9, -2.8, y - 1, y + 5.4, -1, o); m.block(LIME, f, 2.8, 2.9, y - 1, y + 5.4, -1, o); m.block(TRIM, f, -3.2, 3.2, y + 5.4, y + 5.8, -1, o + 0.3);
    }
  });
  m.lid(PAVE, p, floor);
}
yard(UP, HI, () => true, 4);

// The battery on the river has two tiers. The outer one follows the map's outline, and the inner one stands back from it.
const [A, B] = LOW, M = LOW.at(-1), TIER = [A, B, [-2.85, -53], [31, -52.9], [46.6, -28.4], M];
{ const outer = [...LOW.slice(2, 12), M, [40, -30], [28, -46], [-2.5, -46]]; yard(outer, T1, (i) => i < 10); }
sides(TIER).forEach((f, i) => {
  if (i !== 2 && i !== 3) return;
  const h = f.long / 2, holes = (i === 2 ? [-h + 3, -h + 8] : [h - 8, h - 3]).map((u) => m.hole(f, u, T1 + 0.1, 2, 2.6, { arch: true, frame: LATERITE2, back: DARK, deep: 0.8, sill: false }));
  m.wall(LATERITE, f, -h, h, T1 - 0.5, LO, 0, holes); m.block(LATERITE2, f, -h, h, LO - 0.2, LO + 0.1, 0, 0.25);
  const cut = i === 2 ? h - 7 : h; solid(LATERITE, f, -h, cut, LO, LO + 1.1, -0.8, 0);
  // The breast wall steps up toward both ends.
  for (let k = 0; k < 5; k++) solid(LATERITE, f, ...(i === 2 ? [-h, -h + 10 - k * 1.7] : [h - 10 + k * 1.7, h]), LO + 1.1 + k * 0.4, LO + 1.5 + k * 0.4, -0.8, 0);
  if (i === 2) { solid(LATERITE, f, h - 2.6, h, LO, LO + 1.1, -0.8, 0); for (let k = 0; k < 20; k++) m.block(PAVE, f, h - 7, h - 2.6, T1 - 0.1, LO - (k + 1) * 0.18, 0, (k + 1) * 0.28); }
});
m.lid(PAVE, TIER, LO);
// Gun openings in the outer wall.
for (const i of [5, 6, 7]) { const f = sides(LOW)[i], n = max(1, round(f.long / 5.5)); for (let k = 0; k < n && f.long > 8; k++) { const u = -f.long / 2 + (f.long * (k + 0.5)) / n, y = T1 - 1.6; m.block(DARK, f, u - 0.35, u + 0.35, y, y + 0.7, 0, 0.09 * 2.3 + 0.03); } }

// A steep green bank between the two yards, with a stepped wall down each side.
{
  const p1 = [-1.75, -36], p2 = [38.8, -15.1], top = HI - 4.2, q = ([x, y], h) => [x, h, -y]; s.quad(GRASS, q(p1, LO + 0.02), q(p2, LO + 0.02), q(A, top), q(B, top)); s.quad(LATERITE, q(B, LO - 1), q(p1, LO - 1), q(p1, LO), q(B, top)); s.quad(LATERITE, q(p2, LO - 1), q(A, LO - 1), q(A, top), q(p2, LO));
  const run = (a, b, share) => { const f = sides([a, b, [(a[0] + b[0]) / 2 + (b[1] - a[1]) * -0.2, (a[1] + b[1]) / 2 + (b[0] - a[0]) * 0.2]])[0], n = round(f.long / 2.6), w = f.long / n; for (let k = 0; k < n; k++) { const u = -f.long / 2 + w * k, t = (k + 0.5) / n, h = LO + 1.4 + max(0, 1 - t / share) * (HI + 0.6 - LO - 1.4), [x, , z] = f.at(u + w / 2, 0, 1); solid(LATERITE, f, u, u + w, min(g(x, -z), LO) - 2, h, -0.9, 0.1); solid(LATERITE2, f, u, u + w, h, h + 0.18, -1, 0.2); } };
  run(B, [-2.85, -53], 0.65);
  // The east wall runs the other way, so its steps are counted from the river.
  { const f = sides([M, A, B])[0], n = round(f.long / 2.6), w = f.long / n; for (let k = 0; k < n; k++) { const u = -f.long / 2 + w * k, t = 1 - (k + 0.5) / n, h = LO + 1.4 + max(0, 1 - t / 0.8) * (HI + 0.6 - LO - 1.4), [x, , z] = f.at(u + w / 2, 0, 1); solid(LATERITE, f, u, u + w, min(g(x, -z), LO) - 2, h, -0.9, 0.1); solid(LATERITE2, f, u, u + w, h, h + 0.18, -1, 0.2); } }
  { const f = sides([[46.6, -28.4], M, B])[0], h = f.long / 2; solid(LATERITE, f, -h, h, T1 - 3, LO + 1.4, -0.9, 0); }
}

/** A white house with a tiled roof. `a` is the middle of its front, `face` the compass direction it looks. */
function house(a, face, long, deep, foot, wall, rise, { doors = 3, porch = false } = {}) {
  const k = goan(), b = box(-long / 2, long / 2, 0, deep);
  sides(b).forEach((f, i) => { const h = f.long / 2, n = i % 2 ? 2 : doors, w = f.long / n; k.wall(LIME, f, -h, h, foot - 0.5, foot + wall, 0, Array.from({ length: n }, (_, c) => k.hole(f, -h + w * (c + 0.5), foot + (i || porch ? 1 : 0.6), 1.2, 2, { back: i || porch ? SHUTTER : "wood #4d5a5c", frame: TRIM, line: 0.15, sill: false }))); });
  if (porch) { const f = sides(b)[0], n = round(long / 2.4); for (let c = 0; c <= n; c++) { const u = -long / 2 + 0.25 + ((long - 0.5) * c) / n; k.block(LIME, f, u - 0.22, u + 0.22, foot, foot + wall - 0.25, 1.9, 2.3); } k.block(LIME, f, -long / 2, long / 2, foot + wall - 0.4, foot + wall - 0.1, 1.85, 2.35); }
  k.roof([-long / 2, long / 2, porch ? -2.3 : 0, deep], foot + wall, foot + wall + rise, { over: 0.6 });
  k.turn(180 - face); k.move(a[0], 0, -a[1]);
  for (const [name, l] of k.s.sets) { const at = m.s.sets.get(name); if (at) for (const v of l) at.push(v); else m.s.sets.set(name, l); }
}
// Above, a house over the river with a longer one beside it along the wall, and a small one near the western corner.
house([-2.7, 0], 154, 18.5, 8.5, HI, 4.6, 3.1, { doors: 4 });
house([-25.1, 7], 203, 17.5, 7.5, HI, 4, 3, { doors: 5 });
house([-47, 16.2], 203, 7, 5, HI, 3, 1.6, { doors: 2 });
// Below, two low ones behind the battery's inner wall.
house([13, -46], 175, 15, 6, LO, 3, 2.4, { doors: 4, porch: true });
house([32.5, -37.5], 125, 15, 6, LO, 3, 2.4, { doors: 4, porch: true });
// Round lookouts on three corners.
for (const [x, y, h] of [[-7.3, -67, T1], [60, -26.3, T1], [-59.8, 20.4, HI]]) { const f = h + 1.2; m.turned(LATERITE, x, y, [[0.4, f - 1.6], [1, f - 0.6], [1, f + 1.5], [1.2, f + 1.55], [1.2, f + 1.75], [0.85, f + 2.3], [0.35, f + 2.65], [0.01, f + 2.8]], 14); }

await put(process.argv[2], m, {
  id: "reis-magos-fort", name: "Reis Magos Fort", building: "w194550880", at: AT, terrainFit: true,
  notes: "The walls follow OpenStreetMap, and the gate stands where its path meets them. The two-tier battery, stair, lookouts, stepped walls, five white houses and colors were compared with one open photo from the river. No height or plan is published, so all heights and the houses' places and depths are read from it by eye. There the upper yard is about 20 m above the lower one, here only 10 m, because the map's hill is too low. The north side is estimated.",
});
