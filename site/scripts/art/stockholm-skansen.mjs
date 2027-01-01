// Skansen in Stockholm, the oldest open-air museum in the world, drawn in code: farms, cottages and the town quarter, with Bredablick, two bell towers, Seglora Church, Skogaholm Manor and the windmills.
// Plans, colors and roof materials are from OpenStreetMap where it has them. Everything else is estimated from the openly licensed photos listed in SOURCES.md in Stockholm's folder.
// Run with: node site/scripts/art/stockholm-skansen.mjs. Run it after npm run new. Add names from DRAW to draw only some.
import { inset, kit, more, plan, spread, turned } from "./stockholm-kit.mjs";

const { PI, cos, sin, hypot, max, min, round } = Math, SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm-skansen.mjs", CREDIT = "Landmark drawings for OpenCities, by jgerell";
const NOTE = "Drawn in code. Plans, colors and roof materials are from OpenStreetMap where it has them. The rest is estimated from openly licensed photos, listed in SOURCES.md.";
const IRON = "metal #2f3133", GOLD = "gold #c79b45", HOLE = "paint #2b2623", FOOT = "stone #8b8780", PLASTER = "paint #e6e1d5", PANE = "glass #5f7079";

// One row for each house: its id, its kind in KINDS, how high its walls are, and its straight parts as [meters east, meters north, turn in degrees, length, width].
const TOWN = [
  ["w145404018", "redbarn", 2.3, [[1648.4,-159.3,160.4,25.4,2.4]]], ["w33272984", "red", 3, [[1683.9,56,18.6,51.7,8.8]]], ["w33407422", "yellow", 5, [[1711.6,97.7,131.2,20.5,11.8]]],
  ["w48399125", "red", 3, [[1620.8,-9.6,12.6,19.3,8.5],[1616.5,-17.1,12.6,7.5,4.3]]], ["w48399126", "jakobsberg", 3.2, [[1684.3,-2.2,89.7,19.5,9.4]]],
  ["w141416386", "hazelius", 3.2, [[1696.7,12.8,178.9,16.2,6.6]]], ["w141416392", "red", 2.8, [[1667.8,-5.3,102.3,19.3,5.9],[1658.4,-0.2,12.3,10.4,5.3]]],
  ["w141433537", "red", 2.8, [[1629.2,-61.6,3.3,14.8,6.8],[1628.1,-66.9,3.3,5.2,3.7]]], ["w141433538", "brick", 5, [[1600.5,-50.9,90,21,14.8],[1596.7,-65.3,90,7.9,7.2]]],
  ["w141433539", "iron", 3.2, [[1618.9,6,11.6,13.9,9.3],[1623.1,15.1,11.6,7.3,7],[1626.7,9,101.6,6.5,2.6]]], ["w141433541", "red", 3, [[1602.4,-83.4,155.5,15.2,9.4]]],
  ["w141433543", "redturf", 2.5, [[1648.6,-65.4,133.1,15.3,5.8]]], ["w141433545", "dark", 4.7, [[1617.1,-43.2,90,15.9,8.9]]], ["w141433547", "bank", 2.6, [[1659,-51,66.7,11.1,9.9]]],
  ["w141433552", "red", 4.6, [[1644,-44.6,95.1,7.9,6.9]]], ["w141433557", "redlow", 2.5, [[1662,-18.6,11.7,10.4,4.6]]], ["w141433560", "gungan", 3, [[1647.9,-84.5,69.1,16.8,8.8]]],
  ["w662990860", "redbarn", 2, [[1615.9,-55.3,0,6.1,3.9]]]
];
const SOUTH = [
  ["w33487075", "red", 2.4, [[1958.8,-121.5,61.3,14.1,8.2]]], ["w33488723", "redgray", 2.8, [[2006.9,-124.8,97.8,15.1,8.1]]], ["w33488768", "redbarn", 2.4, [[2021.3,-140.5,6,13.4,5.4]]],
  ["w33512775", "timber", 2.4, [[2073.4,-160.3,10.6,29.2,7.3],[2064.9,-172.8,100.6,14.3,7.9],[2079.3,-179.4,10.6,24.7,3.9],[2086.4,-166.8,100.6,10.3,6]]],
  ["w141426494", "red", 3.2, [[2129,-107.7,20.2,13.3,8.6]]], ["w666293924", "barn", 2.3, [[2030.5,-105.7,166.7,5.8,2.2]]], ["w666327987", "redbarn", 2.2, [[1942.3,-126.8,153.1,8.4,4.1]]],
  ["w23620157", "barn", 3.6, [[1842.8,-1.9,168.3,21.8,10.6]]], ["w33407200", "thatch", 2.1, [[2056.8,-57.9,9.4,19.1,5.4],[2064.6,-51.5,99.4,4.8,4.7]]], ["w33407210", "redgray", 4.7, [[2113.3,-47,6,18.3,11.6]]],
  ["w33407444", "log", 2.5, [[1842.3,70.7,120.7,21.7,7.4]]], ["w33480000", "turf", 2.6, [[1968.3,44,139.9,19.7,7.7]]], ["w33483951", "redturf", 2.2, [[2158.1,-52.4,175.1,13,5.4]]],
  ["w33487158", "barn", 2.3, [[1986.3,-66.4,87.6,11.9,4.9],[1990.3,-62.6,87.6,4,2.8]]], ["w33487811", "barn", 3.6, [[2042.6,46.9,162.9,18.3,8.3]]], ["w33487812", "redturf", 2.4, [[2033.8,24.6,157.6,18.2,8.6]]],
  ["w33487825", "barn", 3.4, [[2051.7,31.4,66.3,14.4,7.9]]], ["w33512864", "thatch", 2.1, [[2063.2,-79.7,18.4,24.2,7.2],[2068.4,-67.3,108.4,13.1,6.6],[2050.6,-73.2,108.4,13.1,4.3],[2044.3,-64,108.4,8.3,5.4]]],
  ["w33513014", "studio", 4, [[2087,57,95.5,15.8,8]]], ["w48399127", "redgray", 4.8, [[1795.3,34.5,177.6,16.5,7.9]]], ["w141416385", "log", 2.6, [[1740.2,50,11.1,11.9,9.4]]],
  ["w141425964", "barn", 2.3, [[1895.2,20.7,171.9,9.2,5.4]]], ["w141426657", "barn", 2.3, [[2086.7,1.1,0,7.7,4.8]]], ["w141431774", "barn", 2.3, [[2131.2,36.2,77.4,8.2,5.9]]],
  ["w141431775", "barn", 2.3, [[2142.2,37.9,160,5.9,4.5]]], ["w141431786", "barn", 2.3, [[2141,23.1,157,9.6,7.9]]], ["w391864359", "barn", 3.4, [[2145.7,-7,167.8,3.8,3.1]]],
  ["w662370988", "barn", 2.6, [[2029.5,62.1,32.6,5.9,5.4]]], ["w664114283", "turf", 2, [[2098,-81.9,24.6,3.9,3.7]]], ["w664364395", "barn", 2.3, [[1956.7,-29.9,147.9,5.2,3.1]]],
  ["w666342552", "turf", 2, [[2140.8,-26.4,76.8,5.3,2.9]]], ["w1048103621", "barn", 2.3, [[1928.3,29.2,59.2,4.9,4.6]]], ["w1051114345", "barn", 2.3, [[1961.5,-33.9,168.2,6.5,4.9]]],
  ["w1090603034", "barn", 2.3, [[1757.9,70.7,90,8.6,7]]]
];
const NORTH = [
  ["w33407038", "redplank", 2.6, [[1831.8,169.2,152.2,19.2,8.1]]], ["w33407097", "red", 4.6, [[1837.6,197.4,161.1,18.5,6.8]]], ["w33407152", "log", 2.5, [[1887.7,145.9,62.8,10,8.1]]],
  ["w33407153", "barn", 2.3, [[1910.9,133.5,61.3,8.5,5.5]]], ["w33407466", "barn", 2.3, [[1770.1,91.8,167.7,15.5,6.9]]], ["w33407469", "barn", 4.4, [[1781.5,75.8,77.9,18.2,6.9]]],
  ["w33407565", "barn", 2.3, [[1758.4,84.7,89.3,8.2,5.1]]], ["w33479054", "barn", 4, [[2091.3,147.5,119.9,18.5,7.3]]], ["w33513095", "redplank", 4.7, [[1845.9,181.2,71.8,19.5,6.4]]],
  ["w33513098", "redplank", 4.7, [[1823.6,186.3,68.9,22.5,6.1]]], ["w33513189", "log", 2.5, [[1903.5,145.5,154,17.7,6.9]]], ["w33513339", "barn", 2.3, [[1892.9,120.4,57.5,7.8,7.8]]],
  ["w33513353", "barn", 2.3, [[1900.2,281.6,174.4,5.2,3.8]]], ["w48399118", "stone", 1.9, [[1797.6,156,142.9,6.1,5.6]]], ["w141416372", "barn", 2.3, [[1810.4,158.8,24.3,5.6,4.7]]],
  ["w141416374", "barn", 4.6, [[1783.8,202.5,137.7,8.9,8.8]]], ["w141416375", "barn", 2.3, [[1764,112.5,56.8,6.6,5.6]]], ["w141416377", "barn", 2.3, [[1759.3,192.1,32.9,7.3,6.1]]],
  ["w141416378", "barn", 2.3, [[1808.2,165.1,7.1,5.6,4.4]]], ["w141416380", "barn", 2.3, [[1765.1,120.6,158.2,5.4,4.3]]], ["w141416381", "barn", 2.3, [[1756,130.4,159.1,4.7,4.5]]],
  ["w141416384", "barn", 2.3, [[1780.5,102.9,65.5,5.1,4.8]]], ["w141417322", "barn", 2.3, [[1882.8,136.4,69.2,8.8,5.3]]], ["w141428537", "barn", 2.3, [[1867.7,239.5,175.7,4.1,4]]],
  ["w141431770", "barn", 2.3, [[1914,104.4,144.9,4.6,4.2]]], ["w141431776", "barn", 2.3, [[1916.5,188,1.6,7.2,5.8]]], ["w141431779", "loft", 4.4, [[1914.3,116.4,141.8,10.9,8.9]]],
  ["w141431781", "barn", 2.3, [[1901.7,210.3,59.5,4.5,4.4]]], ["w141431788", "barn", 2.3, [[1945.3,205.6,20.4,4.7,3.9]]], ["w141431792", "barn", 2.3, [[1932,210.9,122.1,11.5,5.2]]],
  ["w145405447", "barn", 2.3, [[1756.9,222.1,144.8,8.4,6.5]]], ["w316667508", "barn", 2.4, [[1797.5,86.7,165.7,8.4,5.4]]], ["w769959598", "barn", 2.3, [[1980.6,180.5,160.2,6.9,4.6]]],
  ["w1090349955", "barn", 2.3, [[1885.6,123.3,146.1,8.4,4.7]]], ["w1090349956", "barn", 2.3, [[1879.6,127.6,148.4,6.2,5.2]]], ["w1090401483", "barn", 2.3, [[1906.5,125.5,61.3,8.5,5.6]]],
  ["w1090401484", "barn", 2.3, [[1903.1,118.9,150.5,6.1,6]]], ["w1090401485", "barn", 2.3, [[1900,114.4,152,5.5,4.8]]], ["w1090603033", "barn", 2.3, [[1758.4,77.8,90,5.8,5.1]]]
];

/** What each kind of house looks like: walls, roof, frames, and the shape of the roof. */
const LOG = "wood #6b4c37", GREY = "wood #57483c", PLANK = "wood #8e877b", RED = "paint #8f3b2e", TILE = "brick #a2523f", TURF = "paint #75804c", THATCH = "paint #a3926d", SLATE = "metal #55595b", WHITE = "paint #e9e3d3";
const KINDS = {
  log: { wall: LOG, roof: PLANK, trim: WHITE, logs: true, stack: PLASTER, porch: true }, barn: { wall: GREY, roof: PLANK, trim: GREY, logs: true, blind: true }, loft: { wall: GREY, roof: PLANK, trim: GREY, logs: true, blind: true, over: 0.7 },
  turf: { wall: LOG, roof: TURF, trim: WHITE, logs: true, stack: "stone #8b8780", thick: 0.3 }, thatch: { wall: GREY, roof: THATCH, trim: WHITE, logs: true, stack: PLASTER, thick: 0.45, pitch: 0.95 }, stone: { wall: "stone #96918a", roof: TURF, trim: GREY, blind: true, thick: 0.3 },
  timber: { wall: "paint #e3dccb", roof: THATCH, trim: "wood #5b4636", posts: "wood #5b4636", thick: 0.45, pitch: 0.95, stack: PLASTER },
  red: { wall: RED, roof: TILE, trim: WHITE, corners: true, stack: "brick #9c5f4b" }, redgray: { wall: RED, roof: "metal #6d6f70", trim: WHITE, corners: true, stack: PLASTER }, redplank: { wall: RED, roof: PLANK, trim: WHITE, corners: true, stack: PLASTER }, redturf: { wall: RED, roof: TURF, trim: WHITE, thick: 0.3, corners: true, stack: PLASTER }, redbarn: { wall: RED, roof: TILE, trim: RED, blind: true }, redlow: { wall: RED, roof: SLATE, trim: WHITE, pitch: 0.25 },
  dark: { wall: "wood #6a5140", roof: TILE, trim: WHITE, stack: "brick #9c5f4b" }, brick: { wall: "brick #a25c48", roof: SLATE, trim: "stone #cfc4b2", stack: "brick #9c5f4b", pitch: 0.5 }, yellow: { wall: "paint #d8b45e", roof: TILE, trim: WHITE, corners: true, stack: "brick #9c5f4b" },
  hazelius: { wall: "paint #d9a03c", roof: TILE, trim: "paint #55636c", stack: PLASTER, shape: "mansard" }, jakobsberg: { wall: "paint #a9603b", roof: TILE, trim: "paint #d8cba8", stack: "brick #9c5f4b", shape: "manor", corners: true }, bank: { wall: RED, roof: TILE, trim: WHITE, corners: true, stack: "brick #9c5f4b", shape: "mansard" }, gungan: { wall: "paint #cbb196", roof: TILE, trim: "paint #7a4a34", shutters: "paint #9aa587", stack: "brick #9c5f4b", shape: "mansard" }, iron: { wall: "paint #e6dfcd", roof: "metal #96493c", trim: "paint #8a6f55", corners: true, stack: "brick #9c5f4b", shape: "hip" }, studio: { wall: "paint #d9b662", roof: "copper #6f9582", trim: WHITE, corners: true, pitch: 0.5 },
  manor: { wall: "paint #ead9ae", roof: "metal #4b4a48", trim: "paint #c9b283", corners: true, stack: PLASTER, shape: "manor" }, wing: { wall: RED, roof: "metal #4b4a48", trim: "paint #e0c98f", corners: true, stack: "metal #4b4a48", shape: "manor" },
};
/** A slab between four spots, with a thickness, so that a roof shows from below too. */
const sheet = (s, m, a, b, c, d, t) => { const low = [a, b, c, d].map(([x, y, z]) => [x, y - t, z]), top = [a, b, c, d]; s.quad(m, ...top); s.quad(m, low[3], low[2], low[1], low[0]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.quad(m, low[i], low[j], top[j], top[i]); } };

/** One straight house body, on its own axes, drawn into the shape of `into`. */
function body(into, [x0, y0, turn, L, W], kind, high, { first = true, windows } = {}) {
  const q = KINDS[kind], g = (turn * PI) / 180, k = kit({ o: [x0, y0], u: [cos(g), sin(g)], trim: q.trim, pane: PANE, bars: q.trim, into }), { s, P, front } = k, x = more(k), l = L / 2, w = W / 2;
  const lands = [[-l, -w], [l, -w], [l, w], [-l, w]].map((p) => k.land(...p)), lo = min(...lands) - 0.4, z0 = max(...lands) + 0.35, eave = z0 + high, pitch = q.pitch ?? 0.8, thick = q.thick ?? 0.16, over = L < 7 ? 0.35 : 0.5, small = L < 7;
  const fronts = x.box4(-l, l, -w, w), mans = q.shape === "mansard", hip = q.shape === "hip" || q.shape === "manor", top = eave + (mans ? min(w * 0.95, 4.2) : q.shape === "hip" ? w * 0.6 : w * pitch);
  for (const [name, f] of Object.entries(fronts)) {
    const F = f.long, m = F / 2, long = name === "S" || name === "N", end = !long && !hip;
    f.slab(FOOT, 0, F, lo, z0, 0, 0.1); f.panel(q.wall, 0, F, z0, eave);
    if (end) f.fan(q.wall, mans ? [[0, eave], [F, eave], [F - F * 0.14, eave + (top - eave) * 0.62], [m, top], [F * 0.14, eave + (top - eave) * 0.62]] : [[0, eave], [F, eave], [m, eave + w * pitch]], 0);
    if (q.logs) { for (let z = z0 + 0.45; z < eave - 0.1; z += 0.5) f.panel("wood #473728", 0, F, z, z + 0.05, 0.03); for (const t of [0.12, F - 0.12]) f.box(q.wall, t, 0.24, z0, eave, 0, 0.25); }
    if (q.corners) for (const t of [0.14, F - 0.14]) f.slab(q.trim, t - 0.14, t + 0.14, z0, eave, 0, 0.07);
    if (q.posts) { for (const t of spread(max(2, round(F / 1.8)), -0.9, F + 0.9).filter((t) => t > 0 && t < F)) f.panel(q.posts, t - 0.11, t + 0.11, z0, eave, 0.05); f.panel(q.posts, 0, F, z0 + high * 0.5, z0 + high * 0.5 + 0.18, 0.06); f.panel(q.posts, 0, F, eave - 0.2, eave, 0.06); }
    // Doors and windows. Storehouses and barns have only a door.
    const rows = high > 4.5 ? [z0 + 0.9, z0 + high * 0.55 + 0.6] : [z0 + 0.9], tall = high > 4.5 ? 1.4 : high > 4 ? 2.1 : min(1.35, high - 1.4);
    if (!q.blind && F > 3.5) for (const [r, z] of rows.entries()) for (const t of spread(max(1, windows && long ? windows : round(F / (small ? 3 : 3.3))), 0.5, F - 0.5)) {
      if (r === 0 && name === "S" && first && Math.abs(t - m) < 1.1) continue;
      f.small(t, z, z + tall, 0.95); f.panel(q.trim, t - 0.04, t + 0.04, z, z + tall, 0.16); f.panel(q.trim, t - 0.47, t + 0.47, z + tall * 0.55, z + tall * 0.55 + 0.07, 0.16);
      if (q.shutters) for (const e of [-1, 1]) f.slab(q.shutters, t + e * 0.98 - 0.26, t + e * 0.98 + 0.26, z - 0.1, z + tall + 0.1, 0, 0.09);
    }
    if (end && !q.blind && w > 2.8 && !(q.pitch < 0.6)) f.small(m, eave + 0.5, eave + 1.4, 0.75);
    if (name === "S" && first) { f.slab(q.trim, m - 0.72, m + 0.72, z0 - 0.02, z0 + 2.05, 0, 0.1); f.panel(q.blind ? "wood #3d3129" : "wood #57402f", m - 0.55, m + 0.55, z0, z0 + 1.92, 0.13); f.slab(FOOT, m - 1, m + 1, lo, z0 - 0.08, 0.1, 1); if (q.porch && L > 12) { const top = z0 + 2.9; for (const e of [-1.1, 1.1]) f.box(q.wall, m + e, 0.18, lo, z0 + 2.2, 1.3, 1.48); for (const e of [-1, 1]) { const a = f.at(m + e * 1.5, z0 + 2.05, 1.7), b = f.at(m, top, 1.7), c = f.at(m, top, 0), d = f.at(m + e * 1.5, z0 + 2.05, 0); sheet(s, q.roof, ...(e > 0 ? [a, d, c, b] : [a, b, c, d]), 0.1); } } }
  }
  // An upper floor that stands out over the lower one, as on old storehouses.
  if (q.over) for (const f of Object.values(fronts)) { f.slab(q.wall, -q.over, f.long + q.over, z0 + high * 0.5, eave - 0.02, 0, q.over); for (const t of spread(max(2, round(f.long / 1.5)), 0, f.long)) f.slab("wood #473728", t - 0.07, t + 0.07, z0 + high * 0.55, eave - 0.1, q.over, q.over + 0.05); }
  const o = over + (q.over ?? 0), e0 = o * 0.8, U = l + (q.over ? 0.6 : 0.35);
  if (q.shape === "manor") { // Two steps, with a low wall between them.
    const a = [eave - 0.25, eave + w * 0.5, eave + w * 0.5 + 0.7, eave + w * 0.5 + 0.6], ring = (z, d) => x.rect(-l + d, l - d, -w + d, w - d, z); s.skin(q.roof, [ring(eave - 0.25, -o), ring(eave, -o)], { base: true, cap: false }); s.skin(q.roof, [ring(eave, -o), ring(a[1], w * 0.45)], { cap: false }); s.skin(q.wall, [ring(a[1], w * 0.45), ring(a[2], w * 0.45)], { cap: false });
    s.skin(q.roof, [ring(a[3], w * 0.45 - 0.35), ring(a[2] + 0.1, w * 0.45 - 0.35)], { base: true, cap: false }); { const u = l - w * 0.45 + 0.35, v = w * 0.55 + 0.35; x.ridge(q.roof, -u, u, -v, v, a[2] + 0.1, a[2] + 0.1 + v * 0.8, v, v); }
  } else if (hip) { s.skin(q.roof, [x.rect(-l - o, l + o, -w - o, w + o, eave - 0.2), x.rect(-l - o, l + o, -w - o, w + o, eave)], { base: true, cap: false }); x.ridge(q.roof, -l - o, l + o, -w - o, w + o, eave, eave + (w + o) * 0.65, w + o, w + o); }
  else if (mans) { const z1 = eave + (top - eave) * 0.62, v1 = w * 0.72; for (const e of [-1, 1]) { const f = (v, z) => [P(-U, e * v, z), P(U, e * v, z)], [a, b] = f(w + o, eave - 0.1), [c, d] = f(v1 + 0.12, z1 + 0.12), [m, n] = [P(-U, 0, top + 0.18), P(U, 0, top + 0.18)]; sheet(s, q.roof, ...(e < 0 ? [a, b, d, c] : [b, a, c, d]), 0.16); sheet(s, q.roof, ...(e < 0 ? [c, d, n, m] : [d, c, m, n]), 0.16); if (L > 12) for (const t of spread(2, -l, l)) { const F = front([t - e * -0.6, e * w * 0.93], [t + e * -0.6, e * w * 0.93]), z = eave + 0.55; F.box(q.wall, 0.6, 1.3, z, z + 1.35, -1.2, 0); F.panel(PANE, 0.2, 1, z + 0.2, z + 1.15, 0.04); F.box(q.roof, 0.6, 1.6, z + 1.35, z + 1.47, -1.4, 0.2); } } }
  else for (const e of [-1, 1]) {
    const drop = e0 * pitch, a = P(-U, e * (w + e0), eave - drop + thick), b = P(U, e * (w + e0), eave - drop + thick), c = P(U, 0, eave + w * pitch + thick), d = P(-U, 0, eave + w * pitch + thick); sheet(s, q.roof, ...(e < 0 ? [a, b, c, d] : [b, a, d, c]), thick);
    // Split logs lie side by side on the roof, and thatch and turf have a row of poles along the ridge.
    if (q.roof === PLANK) for (const t of spread(max(4, round(L / 1.1)), -U, U)) { const h = 0.05, r = [[t - 0.16, w + e0], [t + 0.16, w + e0], [t + 0.16, 0.1], [t - 0.16, 0.1]].map(([u, v]) => P(u, e * v, eave + thick + h + (w - v) * pitch)); s.quad("wood #766f64", ...(e < 0 ? r : [r[1], r[0], r[3], r[2]])); }
  }
  if (q.roof === THATCH || q.roof === TURF) for (const t of spread(round(L / 1.1), -l, l)) for (const e of [-1, 1]) s.bar("wood #5e5448", P(t - 0.3 * e, -e * 0.75, eave + (w - 0.75) * pitch + thick + 0.12), P(t + 0.12 * e, e * 0.2, eave + w * pitch + thick + 0.3), 0.12);
  if (q.stack && L > 7 && first) for (const t of L > 17 ? [-L * 0.24, L * 0.24] : [L * 0.14]) { const z = mans ? top : hip ? eave + w * (q.shape === "manor" ? 0.95 : 0.6) : eave + w * pitch, v = q.stack === PLASTER || hip ? 0 : 0.7; x.tiers(q.stack, [t - 0.45, t + 0.45, v - 0.45, v + 0.45], [[z - 1.2, 0], [z + 1.3, 0]]); x.tiers(q.stack, [t - 0.56, t + 0.56, v - 0.56, v + 0.56], [[z + 1.3, 0], [z + 1.5, 0]]); }
  return { ...k, x, z0, eave, top, fronts };
}
const houses = (into, list) => { for (const [, kind, high, parts] of list) parts.forEach((p, i) => body(into, p, kind, high, { first: !i })); };
const saveAll = (k, o, list, extra = []) => { const ids = [...list.map((r) => r[0]), ...extra].filter((q) => q !== o.building); return k.save({ source: SELF, credit: CREDIT, houses: true, replaces: ids, ...o, notes: `${NOTE}${o.notes ? ` ${o.notes}` : ""}` }); };
/** A garden house with eight sides, open or glazed, under a curved roof. */
function gazebo(into, x0, y0, r, wall, roof, h = 2.6) { const k = kit({ o: [x0, y0], u: [1, 0], trim: WHITE, pane: PANE, bars: WHITE, into }), x = more(k), g = k.land(0, 0); x.turned(FOOT, 0, 0, [[g - 0.8, r + 0.1], [g + 0.25, r + 0.1]]); x.turned(wall, 0, 0, [[g + 0.25, r], [g + h, r]]); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, c = r * cos(PI / 8), t = r * 0.3, f = k.front([c * cos(a) + t * sin(a), c * sin(a) - t * cos(a)], [c * cos(a) - t * sin(a), c * sin(a) + t * cos(a)]); f.slab(WHITE, 0, t * 2, g + 0.5, g + h - 0.3, 0, 0.06); f.panel(i === 6 ? "wood #57402f" : PANE, 0.1, t * 2 - 0.1, g + 0.6, g + h - 0.4, 0.09); } x.turned(roof, 0, 0, [[g + h - 0.1, r + 0.3], [g + h + 0.05, r + 0.3], [g + h + 0.7, r * 0.82], [g + h + 1.2, r * 0.45], [g + h + 1.6, 0.18], [g + h + 1.9, 0.22], [g + h + 2.2, 0.03]]); }
/** Four sails with their lattice, round a spot, facing along `f`. */
function sails(s, f, t, z, out, r, start = PI / 4, m = "wood #a39c90") { for (let i = 0; i < 4; i++) { const a = start + (i * PI) / 2, d = [cos(a), sin(a)], n = [-d[1], d[0]], p = (l, w) => f.at(t + d[0] * l + n[0] * w, z + d[1] * l + n[1] * w, out); s.bar("wood #6d6458", p(0, 0), p(r, 0), 0.22); s.bar(m, p(1.4, 1), p(r, 1), 0.08); s.bar(m, p(1.4, -0.45), p(r, -0.45), 0.08); for (let l = 1.4; l <= r; l += 0.75) s.bar(m, p(l, -0.45), p(l, 1), 0.08); } f.lathe("wood #4b4038", t, out, [[z - 0.4, 0.01], [z - 0.4, 0.4], [z + 0.4, 0.4], [z + 0.4, 0.01]], 8); }

// ---------------------------------------------------------------- the town quarter, with its workshops and shops, and the entrance below it
async function town() {
  const k = kit({ o: [1650, -40], u: [1, 0], trim: WHITE, pane: PANE, bars: WHITE }), { s, front, local } = k; houses(k, TOWN);
  gazebo(k, 1620.3, 39.4, 2.3, "paint #d9b662", "metal #6d6f70"); gazebo(k, 1698, -36, 2.4, WHITE, "metal #55595b"); gazebo(k, 1616, -28, 2.1, "paint #c9d0b6", "metal #55595b");
  // The sign over the main entrance: white letters between two bows.
  { const f = front(local([1667.6, -203.6]), local([1700, -214.8])), m = f.long / 2, g = k.land(...local([1684, -209.5])), half = 12.5, high = (t) => 8.6 + 2.6 * (1 - (t / half) ** 2), n = 18, G = "metal #2f4038";
    for (const e of [-1, 1]) { s.bar(G, f.at(m + e * (half + 0.2), g - 0.6, 1), f.at(m + e * (half + 0.2), g + 10.9, 1), 0.3); f.lathe(GOLD, m + e * (half + 0.2), 1, [[g + 10.9, 0.05], [g + 11.2, 0.3], [g + 11.5, 0.05]], 8); }
    for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((q) => -half + (2 * half * q) / n); for (const h of [-1.15, 1.15]) s.bar(G, f.at(m + a, g + high(a) + h, 1), f.at(m + b, g + high(b) + h, 1), 0.16); if (i % 3 === 0) s.bar(G, f.at(m + a, g + high(a) - 1.15, 1), f.at(m + a, g + high(a) + 1.15, 1), 0.08); }
    const A = { S: [[1, 0.85, 0.75, 1], [0.75, 1, 0.25, 1], [0.25, 1, 0, 0.78], [0, 0.78, 1, 0.3], [1, 0.3, 0.75, 0], [0.75, 0, 0.25, 0], [0.25, 0, 0, 0.15]], K: [[0, 0, 0, 1], [1, 1, 0, 0.42], [0.25, 0.55, 1, 0]], A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.2, 0.33, 0.8, 0.33]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.8, 0.5], [0, 0, 1, 0]] };
    [..."SKANSEN"].forEach((c, i) => { const mid = (i - 3) * 3.2, z = g + high(mid) - 0.8, lean = (-2 * 2.6 * mid) / half ** 2, at = (a, b) => f.at(m + mid + (a - 0.5) * 1.9 - (b - 0.5) * 1.6 * lean, z + b * 1.6 + (a - 0.5) * 1.9 * lean, 1.06); for (const [a, b, c2, d] of A[c]) s.bar("lamp #f3ecd2", at(a, b), at(c2, d), 0.36, 0.14); }); }
  await saveAll(k, { id: "skansen-town-quarter", name: "Town quarter at Skansen", building: "w141433560" }, TOWN);
}

// ---------------------------------------------------------------- the southern half: Seglora Church, Skogaholm Manor, the Hällestad bell tower and the mills
async function south() {
  const k = kit({ o: [1960, -40], u: [1, 0], trim: WHITE, pane: PANE, bars: WHITE }); houses(k, SOUTH);
  { // Seglora Church from 1730, covered in red shingles.
    const c = kit({ o: [1983, 4], u: [0.9591, -0.2832], trim: WHITE, pane: PANE, bars: WHITE, into: k }), { s, P } = c, x = more(c), R = "brick #8f3b2b", ROOF = "brick #7a3428", z0 = 0.3;
    for (const f of Object.values(x.box4(-7, 8.6, -6, 5))) { f.slab(FOOT, 0, f.long, -0.8, z0, 0, 0.12); f.panel(R, 0, f.long, z0, 5); if (f.long > 12) for (const t of spread(4, 0.8, f.long - 0.8)) f.window(t, 1.9, 4, { w: 1.1, top: null }); }
    x.ridge(ROOF, -7, 9, -6.6, 5.6, 4.8, 11.6, 0, 0, R);
    const ap = turned([[8.5, -4.3], [12, -3.6], [16.8, -3.6], [16.8, 1.8], [12.6, 2.6], [8.5, 3.3]]); ap.forEach((p, i) => { const f = c.front(p, ap[(i + 1) % ap.length]); f.slab(FOOT, 0, f.long, -0.8, z0, 0, 0.1); f.panel(R, 0, f.long, z0, 4); if (i % 2 === 0 && f.long > 4) f.window(f.long / 2, 1.8, 3.4, { w: 0.9, top: null }); }); s.skin(ROOF, [[3.9, 0], [7, 0]].map(([z], i) => ap.map(([a, b]) => (i ? P(8.5 + (a - 8.5) * 0.55, -0.6 + (b + 0.6) * 0.12, z) : P(a + 0.3, b * 1.08, z)))));
    for (const [n, f] of Object.entries(x.box4(-14, -6.4, -5, 2.8))) { f.slab(FOOT, 0, f.long, -0.8, z0, 0, 0.12); f.panel(R, 0, f.long, z0, 9.6); for (let t = 0.6; t < f.long; t += 0.75) f.panel("brick #7a3125", t, t + 0.07, z0, 9.5, 0.03); if (n === "W") { f.slab(WHITE, f.long / 2 - 1.1, f.long / 2 + 1.1, z0, 3.3, 0, 0.12); f.panel("wood #57402f", f.long / 2 - 0.85, f.long / 2 + 0.85, z0, 3.05, 0.16); } if (n !== "E") f.small(f.long / 2, 6.2, 7.3, 0.8); }
    const t = [-14, -6.4, -5, 2.8]; x.tiers(ROOF, t, [[9.4, -0.45], [9.65, -0.45], [10.5, 0.2], [11.6, 0.8], [12.6, 1.1]], false); x.tiers(R, t, [[12.6, 1.1], [15.6, 1.1]], false); for (const f of Object.values(x.box4(-12.9, -7.5, -3.9, 1.7))) f.slab(HOLE, f.long / 2 - 1.1, f.long / 2 + 1.1, 13.4, 15, 0, 0.05);
    x.tiers(ROOF, t, [[15.5, 0.75], [15.7, 0.75], [16.8, 1.7], [17.4, 2.3], [17.5, 2.4]]); x.turned(R, -10.2, -1.1, [[17.4, 1.75], [20, 1.75]]); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, f = c.front([-10.2 + 1.63 * cos(a) + 0.4 * sin(a), -1.1 + 1.63 * sin(a) - 0.4 * cos(a)], [-10.2 + 1.63 * cos(a) - 0.4 * sin(a), -1.1 + 1.63 * sin(a) + 0.4 * cos(a)]); f.arch(HOLE, 0.4, 0.7, 17.9, 19.6, 0.05); } x.turned("brick #a3402e", -10.2, -1.1, [[19.9, 2.05], [20.1, 2.05], [21, 1.65], [22, 0.75], [22.6, 0.2], [23.4, 0.05]]); s.bar(IRON, P(-10.2, -1.1, 23.2), P(-10.2, -1.1, 25), 0.09); x.disc(c.front([-11.2, -1.1], [-9.2, -1.1]), GOLD, 1, 24.6, 0.25, 0);
  }
  { // Skogaholm Manor, with its bell turret and two red wings.
    const m = body(k, [1885.8, -49.2, -13.8, 29.4, 13], "manor", 4.4, { windows: 9 }), { s, P, x } = m, f = m.front([-5.2, 6.5], [4, 9.5]), c = body(k, [1885.9, -41.3, -13.8, 9.3, 3], "manor", 4.38, { first: false }); void f; void c;
    const S = m.fronts.S, mid = S.long / 2, z = m.z0; S.slab("paint #c9b283", mid - 3, mid + 3, m.eave - 0.3, m.eave, 0, 0.7); x.gable(S, "paint #ead9ae", mid - 3, mid + 3, m.eave, m.eave + 1.9, -1.5, 0.6); S.slab("paint #a0453a", mid - 0.7, mid + 0.7, z, z + 2.3, 0.14, 0.2); for (const t of [-2.6, 2.6]) S.slab("paint #dcc88f", mid + t - 0.3, mid + t + 0.3, z, m.eave - 0.3, 0, 0.18);
    const t = m.eave + 7; x.turned("metal #4b4a48", 0, 0, [[t - 1.6, 1.3], [t, 1.1]]); x.turned("paint #ead9ae", 0, 0, [[t, 0.85], [t + 1.8, 0.85]]); x.turned("metal #4b4a48", 0, 0, [[t + 1.8, 1.3], [t + 2.1, 1.1], [t + 2.8, 0.5], [t + 3.2, 0.3], [t + 4.4, 0.04]]); s.bar(GOLD, P(0, 0, t + 4.3), P(0, 0, t + 5.4), 0.08); x.clock(m.front([-1, -0.86], [1, -0.86]), 1, t + 0.95, 0.02, 0.5);
    body(k, [1901.1, -80.5, 75.4, 15.6, 7.7], "wing", 3); body(k, [1857.6, -67, 75.4, 15.9, 8], "wing", 3);
  }
  { // The bell tower from Hällestad, 1733: a roof and a spire on bare posts.
    const c = kit({ o: [1972, -148.9], u: [0.9615, -0.2747], trim: WHITE, pane: PANE, bars: WHITE, into: k }), { s, P } = c, x = more(c), W = "wood #6b3a2c", D = "wood #57342a", R = "brick #7c3b2c", T = [-4.6, 4.6, -4.6, 4.6], h = 13.6;
    x.tiers(FOOT, T, [[-1, -0.1], [0.4, -0.1]]); for (const a of [-1, 1]) for (const b of [-1, 1]) { s.bar(W, P(a * 4.3, b * 4.3, 0.3), P(a * 3.3, b * 3.3, h), 0.6); s.bar(W, P(a * 4.3, 0, 0.3), P(a * 3.1, b * 2, h), 0.4); s.bar(W, P(0, b * 4.3, 0.3), P(a * 2, b * 3.1, h), 0.4); s.bar(D, P(a * 4.2, b * 4.2, 0.4), P(a * 0.7, b * 0.7, h), 0.42); s.bar(D, P(a * 1, b * 1, 0.4), P(a * 1, b * 1, h), 0.5); s.bar(D, P(a * 4.1, b * -3.9, 2), P(a * 3.4, b * 3.2, 11.5), 0.26); s.bar(D, P(b * -3.9, a * 4.1, 2), P(b * 3.2, a * 3.4, 11.5), 0.26); }
    x.tiers(W, T, [[h, 0.2], [h + 0.5, -0.25], [h + 0.5, 0], [h + 4.9, 0.55]], false); s.quad(D, ...x.rect(-4.4, 4.4, -4.4, 4.4, h).reverse());
    for (const f of Object.values(x.box4(-4.2, 4.2, -4.2, 4.2))) for (const t of spread(3, 0.4, f.long - 0.4)) { x.disc(f, D, t, h + 2.8, 0.95, 0.38, 12); s.bar(W, f.at(t - 0.6, h + 2.3, 0.41), f.at(t + 0.6, h + 3.3, 0.41), 0.1); }
    x.tiers(R, T, [[h + 4.7, 0.15], [h + 5, 0.15], [h + 6.2, 1.2], [h + 6.7, 1.75], [h + 7, 1.75], [h + 9, 2.15]], false); x.tiers(R, T, [[h + 9, 1.95], [h + 9.3, 2], [h + 10.4, 2.9], [h + 10.9, 3.35], [h + 11, 3.4]]); x.turned(W, 0, 0, [[h + 10.8, 1.25], [h + 12.4, 1.15]]); x.turned(R, 0, 0, [[h + 12.4, 1.55], [h + 12.7, 1.4], [h + 13.4, 1.02], [h + 19.6, 0.12]]); s.bar(IRON, P(0, 0, h + 19.4), P(0, 0, h + 21.6), 0.1); s.bar(GOLD, P(-0.5, 0, h + 20.9), P(0.5, 0, h + 20.9), 0.08, 0.35);
  }
  { // The mill from Främmestad: a small turning top on a wide house.
    const c = kit({ o: [1961, -87.6], u: [0.7071, -0.7071], trim: GREY, pane: PANE, bars: GREY, into: k }), { s, P } = c, x = more(c), b = body(k, [1961, -87.6, -45, 6.8, 6.6], "barn", 2.5), z = b.eave; void P;
    s.skin(THATCH, [[z - 0.1, -0.7], [z + 0.3, -0.7], [z + 2.4, 1.9]].map(([h, d]) => x.rect(-3.4 + d, 3.4 - d, -3.3 + d, 3.3 - d, h))); x.tiers("wood #64564a", [-1.05, 1.05, -1.05, 1.05], [[z + 2.2, 0], [z + 8, 0.12]]); x.ridge("wood #57483c", -1.3, 1.3, -1.2, 1.2, z + 7.9, z + 9.1); const f = c.front([-1, -1.05], [1, -1.05]); sails(s, f, 1, z + 7.2, 0.7, 5.8); s.bar("wood #4b4038", f.at(1, z + 7.2, -0.6), f.at(1, z + 7.2, 0.7), 0.3);
  }
  for (const [x0, y0, g, wall, h] of [[1770.8, -48.4, 0.6, RED, 1], [1742.1, -53.1, 0.9, "wood #7d766b", 0.92]]) { // The post mills from Öland.
    const c = kit({ o: [x0, y0], u: [cos(g), sin(g)], trim: GREY, pane: PANE, bars: GREY, into: k }), { s, P } = c, x = more(c), z = c.land(0, 0); for (const a of [-1, 1]) { s.bar(GREY, P(a * 1.8, 0, z - 0.3), P(0, 0, z + 2.6), 0.3); s.bar(GREY, P(0, a * 1.8, z - 0.3), P(0, 0, z + 2.6), 0.3); } s.bar(GREY, P(0, 0, z - 0.3), P(0, 0, z + 2.8), 0.5);
    for (const f of Object.values(x.box4(-1.45, 1.45, -1.8 * h, 1.8 * h))) { f.panel(wall, 0, f.long, z + 2.2, z + 7.2); for (let t = 0.5; t < f.long; t += 0.55) f.panel("wood #54332a", t, t + 0.05, z + 2.2, z + 7.2, 0.03); f.small(f.long / 2, z + 4.6, z + 5.2, 0.5); } s.quad(GREY, ...x.rect(-1.45, 1.45, -1.8 * h, 1.8 * h, z + 2.2).reverse());
    const e = 1.95 * h, F = c.front([-1.45, -1.8 * h], [1.45, -1.8 * h]); for (const q of [-1, 1]) { const a = P(q * 1.7, -e, z + 7), b = P(q * 1.7, e, z + 7), t = P(0, e, z + 8.7), d = P(0, -e, z + 8.7); s.quad("wood #6a6055", ...(q > 0 ? [a, b, t, d] : [b, a, d, t])); } s.tri(wall, P(-1.45, -1.8 * h, z + 7.2), P(1.45, -1.8 * h, z + 7.2), P(0, -1.8 * h, z + 8.6)); s.tri(wall, P(1.45, 1.8 * h, z + 7.2), P(-1.45, 1.8 * h, z + 7.2), P(0, 1.8 * h, z + 8.6)); sails(s, F, 1.45, z + 6.8, 0.6, 5.6 * h, PI / 4); s.bar("wood #4b4038", F.at(1.45, z + 6.8, -0.4), F.at(1.45, z + 6.8, 0.6), 0.26); s.bar(GREY, P(0, 1.8 * h, z + 2.6), P(0, 6, z + 0.4), 0.2);
  }
  { // The big carousel at Galejan, with a striped tent.
    const c = kit({ o: [1893, -189], u: [1, 0], trim: WHITE, pane: PANE, bars: WHITE, into: k }), { s, P } = c, x = more(c), z = c.land(0, 0), n = 16, r = 5.6, spot = (i, q) => [q * cos((i / n) * 2 * PI), q * sin((i / n) * 2 * PI)]; x.turned("wood #8a6a4a", 0, 0, [[z - 0.5, r - 0.3], [z + 0.4, r - 0.3]], n, 0); x.turned("paint #b5473a", 0, 0, [[z + 0.4, 1], [z + 4.4, 1]], n, 0);
    for (let i = 0; i < n; i++) { const a = spot(i, r), b = spot(i + 1, r), m = i % 2 ? "paint #b5473a" : "paint #efe6d0"; s.tri(m, P(...a, z + 3.7), P(...b, z + 3.7), P(0, 0, z + 5.9)); s.quad(m, P(...a, z + 3.1), P(...b, z + 3.1), P(...b, z + 3.7), P(...a, z + 3.7)); if (i % 2) { const [u, v] = spot(i, r * 0.72); s.bar(GOLD, P(u, v, z + 0.4), P(u, v, z + 4.4), 0.08); const [d, e] = spot(i + 0.45, r * 0.72); s.bar(i % 4 > 1 ? "paint #e9e3d3" : "paint #6b4c37", P(u, v, z + 1.5), P(d, e, z + 1.5), 0.5, 0.6); s.bar("paint #e9e3d3", P(d, e, z + 1.6), P(...spot(i + 0.6, r * 0.72), z + 2.3), 0.3); } }
    x.turned(GOLD, 0, 0, [[z + 5.8, 0.1], [z + 6.1, 0.35], [z + 6.4, 0.05]], 8);
  }
  await saveAll(k, { id: "skansen-south", name: "Seglora Church and the southern farms at Skansen", building: "w33407223" }, SOUTH, ["w23620156", "w33406786", "w33406872", "w33485731", "w48399119", "w48425948"]);
}

// ---------------------------------------------------------------- the northern half: Bredablick, the Håsjö bell tower, the farms from the north and the funicular
async function north() {
  const k = kit({ o: [1920, 150], u: [1, 0], trim: WHITE, pane: PANE, bars: WHITE }); houses(k, NORTH);
  { // Bredablick, 1876: a brick tower with eight sides that gets narrower with every floor.
    const c = kit({ o: [2073.35, 123.5], u: [1, 0], trim: "brick #8f4c3a", pane: "glass #6c808a", bars: "paint #9c4a3c", into: k }), { s, P } = c, x = more(c), g = plan(c), B = "brick #ab6a4c", D = "brick #8f4c3a", ring = turned([[2071.9, 130.4], [2077.5, 129.3], [2080.2, 124.7], [2079, 119.4], [2073.8, 116.4], [2068.8, 117.7], [2066.4, 122.1], [2067.5, 127.8]].map(c.local)), at = (q) => ring.map(([a, b]) => [a * q, b * q]);
    const lows = min(...ring.map((p) => c.land(...p))) - 0.4, floors = [[0, 5.6, 1, [1, 2, 1.5, 4.4]], [5.6, 10.6, 0.93, [2, 1.3, 6.9, 9.4]], [10.6, 16.8, 0.88, [1, 2.8, 11.6, 15.4]], [16.8, 22.2, 0.84, [2, 1.3, 17.8, 20.9]], [22.2, 26, 0.81, [3, 0.9, 23, 25]]];
    floors.forEach(([z0, z1, q, [n, w, a, b]], i) => {
      const r = at(q); if (i) s.skin(D, [at(floors[i - 1][2]).map((p) => P(...p, z0)), r.map((p) => P(...p, z0 + 0.7))], { cap: false });
      g.sides(r, (f, j) => { const F = f.long, m = F / 2; if (!i) f.slab(FOOT, 0, F, lows, 0.8, 0, 0.25); f.panel(B, 0, F, i ? z0 + 0.7 : 0.8, z1); for (const t of [0.22, F - 0.22]) f.slab(B, t - 0.22, t + 0.22, i ? z0 + 0.7 : 0.8, z1 - 0.2, 0, 0.16); f.slab(D, 0, F, z1 - 0.35, z1, 0, 0.3);
        const door = !i && j === 5; if (!door) for (const t of n === 1 ? [m] : spread(n, m - (n * (w + 0.35)) / 2, m + (n * (w + 0.35)) / 2)) { f.arch(D, t, w + 0.34, a - 0.17, b + 0.17, 0.08); f.arch("glass #6c808a", t, w, a, b, 0.13); f.panel("paint #9c4a3c", t - 0.06, t + 0.06, a, b - 0.05, 0.17); f.panel("paint #9c4a3c", t - w / 2, t + w / 2, b - w / 2 - 0.08, b - w / 2 + 0.04, 0.17); }
        else { f.slab(D, m - 1.6, m + 1.6, 0.8, 4.2, 0, 0.6); x.gable(f, D, m - 1.9, m + 1.9, 4.2, 5.4, 0, 0.7); f.arch("wood #8a6238", m, 1.9, 0.8, 3.8, 0.65); for (let e = 0; e < 5; e++) f.slab(FOOT, m - 1.6 - e * 0.2, m + 1.6 + e * 0.2, lows, 0.8 - e * 0.25, 0.6, 1.3 + e * 0.4); }
        if (i === 1 || i === 2) x.disc(f, D, m, z1 - 1, 0.4, 0.06, 10); if (i === 4) for (const t of spread(9, 0.2, F - 0.2)) f.slab(D, t - 0.14, t + 0.14, 25.6, 26.7, 0, 0.5);
      });
    });
    const cap = at(0.81), edge = at(0.93); g.sides(edge, (f) => { f.panel(D, 0, f.long, 26.7, 28.4); f.slab("metal #4b4a48", -0.1, f.long + 0.1, 28.4, 28.6, -0.4, 0.15); const F = f.long; for (const t of [0, F]) f.slab(D, t - 0.7, t + 0.7, 27, 29.4, -0.5, 0.12); }); s.skin(D, [cap.map((p) => P(...p, 26.5)), edge.map((p) => P(...p, 26.75))], { cap: false }); g.top("metal #6d6f70", at(0.92), 27.4); x.turned(B, 0, 0, [[27.4, 1.7], [30, 1.7]]); x.turned("metal #4b4a48", 0, 0, [[30, 1.95], [30.2, 1.95], [31, 0.3]]);
    s.bar(WHITE, P(0, 0, 30.8), P(0, 0, 38), 0.14); { const y = "paint #e2b93b", b = "paint #2f5f9c", f = c.front([0, 0], [4, 0]); for (const [z0, z1] of [[35.4, 36.3], [36.7, 37.6]]) for (const [a, d] of [[0.1, 1.1], [1.5, 3.4]]) { f.panel(b, a, d, z0, z1, 0.02); } f.panel(y, 1.1, 1.5, 35.4, 37.6, 0.02); f.panel(y, 0.1, 1.1, 36.3, 36.7, 0.02); f.panel(y, 1.5, 3.4, 36.3, 36.7, 0.02); }
  }
  { // The bell tower from Håsjö: red, with a wide skirt, an open floor for the bells and an onion top.
    const c = kit({ o: [1739.7, 164.7], u: [1, 0], trim: WHITE, pane: PANE, bars: WHITE, into: k }), { s, P } = c, x = more(c), R = "brick #b04a33", W = "paint #9b3f2f", z = c.land(0, 0), t = (m, l, n = 8) => x.turned(m, 0, 0, l.map(([h, r]) => [z + h, r]), n);
    t(FOOT, [[-1, 4.3], [0.4, 4.3]]); t(W, [[0.4, 4.1], [1.4, 4.1]]); t(R, [[1.4, 4.4], [1.6, 4.3], [3.4, 3.4], [5, 3]]); t(W, [[5, 2.9], [6.4, 2.9]]); t(R, [[6.4, 3.3], [6.6, 3.3], [7.2, 2.8]]); t("wood #6b4c37", [[7.2, 3.3], [7.4, 3.3]]); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, b = ((i + 1.5) / 8) * 2 * PI, p = (q, g, h) => P(q * cos(g), q * sin(g), z + h); s.bar(W, p(2.6, a, 7.2), p(2.4, a, 11.4), 0.3); for (const h of [8.1, 8.5]) s.bar(WHITE, p(3.2, a, h), p(3.2, b, h), 0.1); s.bar(WHITE, p(3.2, a, 7.4), p(3.2, a, 8.6), 0.14); s.bar(W, p(2.5, a, 10), p(1.6, a, 11.4), 0.18); }
    t(HOLE, [[7.4, 0.5], [11.4, 0.5]]); t(GOLD, [[8.6, 1.1], [8.9, 0.95], [9.8, 0.6], [10.1, 0.1]], 10); t(R, [[11.2, 3.3], [11.5, 3.3], [12.8, 2], [13.6, 1.5]]); t(W, [[13.6, 1.35], [14.6, 1.35]]); t(R, [[14.6, 1.7], [15, 2.1], [15.7, 2.1], [16.5, 1.3], [16.9, 0.75], [17.4, 0.7], [21.6, 0.08]]); s.bar(IRON, P(0, 0, z + 21.4), P(0, 0, z + 23), 0.09); s.bar(GOLD, P(-0.4, 0, z + 22.4), P(0.4, 0, z + 22.4), 0.07, 0.3);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, q = 3.1; x.turned(R, q * cos(a), q * sin(a), [[z + 11.4, 0.16], [z + 11.8, 0.3], [z + 12.1, 0.1], [z + 13, 0.02]], 6); }
  }
  { // The storehouse from Vastveit in Norway, from the 14th century, with grass on its roof.
    const c = kit({ o: [1993.2, 301.7], u: [-0.026, 0.9997], trim: GREY, pane: HOLE, bars: GREY, into: k }), { s, P } = c, x = more(c), z = c.land(0, 0), W = "wood #6e4d36", D = "wood #4c382b"; for (const a of [-2.4, 2.4]) for (const b of [-2.4, 2.4]) x.tiers(FOOT, [a - 0.4, a + 0.4, b - 0.4, b + 0.4], [[z - 1, 0], [z + 0.9, 0.05]]);
    for (const [n, f] of Object.entries(x.box4(-2.9, 2.9, -2.9, 2.9))) { f.slab(W, 0, f.long, z + 0.9, z + 3.6, 0, 0.1); for (let h = 1.3; h < 3.5; h += 0.45) f.panel(D, 0, f.long, z + h, z + h + 0.05, 0.13); if (n === "W") { f.slab(D, 1.7, 2.9, z + 1, z + 3.1, 0.1, 0.2); f.panel(HOLE, 1.9, 2.7, z + 1, z + 2.9, 0.23); } }
    s.quad(D, ...x.rect(-3.75, 3.75, -3.75, 3.75, z + 3.55).reverse()); for (const [n, f] of Object.entries(x.box4(-3.7, 3.7, -3.7, 3.7))) { f.panel(W, 0, f.long, z + 3.55, z + 6.4); for (let t = 0.35; t < f.long; t += 0.6) f.slab(D, t, t + 0.07, z + 3.7, z + 6.3, 0, 0.05); for (const t of [0.15, f.long - 0.15]) f.lathe(D, t, 0, [[z + 3.5, 0.3], [z + 4.2, 0.22], [z + 5.4, 0.22], [z + 6.4, 0.32]], 8); if (n === "E" || n === "W") { f.fan(W, [[0, z + 6.4], [f.long, z + 6.4], [f.long / 2, z + 9.2]], 0); f.slab(HOLE, 2.9, 4.5, z + 5, z + 5.6, 0.05, 0.09); } }
    for (const e of [-1, 1]) { const a = P(-4.5, e * 4.5, z + 5.9), b = P(4.5, e * 4.5, z + 5.9), d = P(4.5, 0, z + 9.5), f = P(-4.5, 0, z + 9.5); sheet(s, TURF, ...(e < 0 ? [a, b, d, f] : [b, a, f, d]), 0.35); for (const u of [-4.6, 4.6]) s.bar(D, P(u, e * 4.6, z + 5.75), P(u, -e * 0.5, z + 9.8), 0.2, 0.35); }
  }
  { // The maypole at Tingvallen.
    const c = kit({ o: [1934.9, 99.1], u: [0.9, 0.436], trim: WHITE, pane: PANE, bars: WHITE, into: k }), { s, P } = c, x = more(c), z = c.land(0, 0), G = "paint #55733a"; s.bar(WHITE, P(0, 0, z - 0.4), P(0, 0, z + 21), 0.32); for (let i = 0; i < 9; i++) x.turned(i % 2 ? "paint #b5473a" : G, 0, 0, [[z + 2 + i * 2, 0.24], [z + 3 + i * 2, 0.24]], 8);
    for (const [h, l] of [[17.5, 2.6], [14.2, 3.6]]) { s.bar(G, P(-l, 0, z + h), P(l, 0, z + h), 0.3); for (const e of [-1, 1]) { const n = 12; for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((q) => (q / n) * 2 * PI); s.bar(G, P(e * l + 0.65 * cos(a), 0, z + h - 0.9 + 0.65 * sin(a)), P(e * l + 0.65 * cos(b), 0, z + h - 0.9 + 0.65 * sin(b)), 0.22); } } } x.turned(GOLD, 0, 0, [[z + 21, 0.05], [z + 21.3, 0.3], [z + 21.6, 0.05]], 8);
  }
  { // The two green cars of the funicular from 1897, one on its way up and one on its way down.
    const track = [[1593.3, 159.4], [1607.9, 166.6], [1623.9, 172.2], [1642.1, 175], [1656.9, 174.6], [1675.9, 172], [1692.3, 166.7], [1703.1, 162.4], [1779.4, 139.9]];
    for (const i of [2, 7]) { const [a, b] = [track[i], track[i + 1]], q = i === 2 ? 0.4 : 0.75, d = hypot(b[0] - a[0], b[1] - a[1]), c = kit({ o: [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q], u: [(b[0] - a[0]) / d, (b[1] - a[1]) / d], trim: WHITE, pane: PANE, bars: WHITE, into: k }), { s } = c, x = more(c), z = max(c.land(-3, 0), c.land(3, 0)) + 0.5, G = "paint #1f5a48";
      x.tiers(IRON, [-3.1, 3.1, -0.9, 0.9], [[min(c.land(-3, 0), c.land(3, 0)) - 0.2, 0], [z, 0]]); for (const f of Object.values(x.box4(-3.4, 3.4, -1.15, 1.15))) { f.panel(G, 0, f.long, z, z + 2.7); for (const t of spread(f.long > 4 ? 4 : 1, 0.2, f.long - 0.2)) f.slab("glass #6c808a", t - (f.long > 4 ? 0.65 : 0.8), t + (f.long > 4 ? 0.65 : 0.8), z + 1.1, z + 2.3, 0, 0.05); f.slab("gold #c79b45", 0, f.long, z + 0.8, z + 0.86, 0, 0.04); } x.tiers("paint #d5d7d2", [-3.5, 3.5, -1.25, 1.25], [[z + 2.7, 0], [z + 2.85, 0], [z + 3.05, 0.35]]); }
  }
  await saveAll(k, { id: "skansen-north", name: "Bredablick and the northern farms at Skansen", building: "w33407172" }, NORTH, ["w141417318", "w33407164"]);
}

const DRAW = { town, south, north }, names = process.argv.slice(2);
for (const name of names.length ? names : Object.keys(DRAW)) await DRAW[name]();
