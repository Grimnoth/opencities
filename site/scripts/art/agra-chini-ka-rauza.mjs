// Chini Ka Rauza, Agra: a square brick tomb with a tall arch on each side and one dome, with what is left of its glazed tiles.
// The tomb is a square of 79 ft (https://www.adfagra.org/?p=123). The other sizes are read from open photos.
//   node --experimental-strip-types site/scripts/art/agra-chini-ka-rauza.mjs places/in/agra
import { about, box, grow, lift, mughal, put, sides } from "./agra-kit.mjs";

const m = mughal(), { s } = m, HALF = 24.08 / 2, LOW = 10.6, HIGH = 13.4, MID = 5.6;
const WALL = "stone #b9946a", LIGHT = "stone #c4a27a", OLD = "stone #8a7258", SHADE = "stone #6b4f39", DOOR = "paint #4a3329", STEP = "stone #a3634b", TILE = "stone #a89a7e", BLUE = "stone #66748f", CLAY = "stone #a86a50";
m.mass(STEP, box(-HALF - 2.6, HALF + 2.6, -HALF - 2.6, HALF + 2.6), -0.5, 0.42, STEP);

const body = box(-HALF, HALF, -HALF, HALF);
for (const [i, f] of sides(body).entries()) {
  const holes = [m.niche(f, 0, 7.6, 0.42, 10.5, { deep: 3.6, rise: 4.5, back: null, side: WALL, frame: LIGHT, line: 0.25 })];
  for (const e of [-1, 1]) {
    for (const u of [7.6, 10.1]) holes.push(m.niche(f, e * u, u > 8 ? 1.35 : 0.95, 0.42, 3.1, { rise: 0, deep: 0.35, back: u > 8 ? DOOR : CLAY, side: WALL }));
    holes.push(m.niche(f, e * 9.6, 0.75, 7.1, 8.1, { rise: 0, deep: 0.5, back: SHADE, side: WALL }));
  }
  m.wall(WALL, f, -HALF, HALF, 0.3, LOW, 0, holes);
  // The tall frame around the arch stands a little forward and rises above the roof.
  m.wall(WALL, f, -MID, MID, 0.3, HIGH, 0.28, [{ u0: -3.8, u1: 3.8, y0: 0.42, y1: 10.5, deep: 0.3, arch: true, rise: 4.5, open: true, side: LIGHT }]);
  for (const e of [-1, 1]) { const q = [e * MID, 0.28]; s.quad(WALL, ...(e < 0 ? [f.at(-MID, 0.3, -0.6), f.at(...[-MID, 0.3], 0.28), f.at(-MID, HIGH, 0.28), f.at(-MID, HIGH, -0.6)] : [f.at(MID, 0.3, 0.28), f.at(MID, 0.3, -0.6), f.at(MID, HIGH, -0.6), f.at(MID, HIGH, 0.28)])); }
  m.lid(OLD, [[-MID, 0.28], [MID, 0.28], [MID, -2.2], [-MID, -2.2]].map(([u, d]) => { const p = f.at(u, 0, d); return [p[0], -p[2]]; }), HIGH);
  m.pane(WALL, { at: (u, y, d) => f.at(-u, y, d) }, -MID, MID, LOW, HIGH, -2.2);
  for (const e of [-1, 1]) s.quad(WALL, ...(e < 0 ? [f.at(-MID, LOW, -2.2), f.at(-MID, LOW, -0.5), f.at(-MID, HIGH, -0.5), f.at(-MID, HIGH, -2.2)] : [f.at(MID, LOW, -0.5), f.at(MID, LOW, -2.2), f.at(MID, HIGH, -2.2), f.at(MID, HIGH, -0.5)]));
  m.outline(LIGHT, f, 0, 10.1, 0.5, 12.6, 0.32, 0.22); m.mould(OLD, f, -MID - 0.05, MID + 0.05, [[0.28, HIGH - 0.35], [0.5, HIGH - 0.25], [0.5, HIGH - 0.05], [0.28, HIGH + 0.02]]);
  for (const [a, b] of [[-HALF, -MID], [MID, HALF]]) m.mould(OLD, f, a, b, [[0, LOW - 0.35], [0.32, LOW - 0.25], [0.32, LOW - 0.08], [0, LOW + 0.05]]);
  // Inside the arch: a door, a row of small niches and a window under a half dome.
  m.wall(LIGHT, f, -3.8, 3.8, 0.42, 6, -3.6, [m.niche(f, 0, 1.5, 0.42, 3.1, { deep: 0.5, back: DOOR, side: WALL, rise: 0 }), ...[-2.6, 2.6].map((u) => m.niche(f, u, 1.1, 0.42, 2.6, { deep: 0.3, back: SHADE, side: WALL, rise: 0 })), ...[-2.9, -1.75, -0.6, 0.6, 1.75, 2.9].map((u) => m.niche(f, u, 0.75, 3.7, 5.2, { deep: 0.12, back: WALL, side: OLD, rise: 0.45 }))]);
  for (let a = 0; a < 6; a++) for (let b = 0; b < 12; b++) {
    const at = (p, q) => { const t = (q / 12) * Math.PI, v = (p / 6) * (Math.PI / 2), w = 3.8 * Math.cos(v); return f.at(-w * Math.cos(t), 6 + 4.5 * Math.sin(v), -3.6 * Math.sin(t) * Math.cos(v) * 1 - 0); };
    s.quad(LIGHT, at(a, b), at(a, b + 1), at(a + 1, b + 1), at(a + 1, b));
  }
  m.lid(LIGHT, [[-3.8, 0], [-3.8, -3.6], [3.8, -3.6], [3.8, 0]].map(([u, d]) => { const p = f.at(u, 0, d); return [p[0], -p[2]]; }), 0.44);
  // Tiles survive in patches: panels of blue and grey on the wings, most of them on two sides.
  const kept = i % 2 ? [1] : [-1, 1];
  for (const e of kept) {
    for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) { if ((x * 7 + y * 5 + i * 3 + (e > 0 ? 1 : 0)) % 6 === 0) continue; const u = e * 8.75 + (x - 1) * 1.75, y0 = 3.5 + y * 1.28; if (y === 3 || (y === 2 && x !== 1)) { if (Math.abs(u - e * 9.6) < 1.3) continue; } m.pane(TILE, f, u - 0.75, u + 0.75, y0, y0 + 1.1, 0.02); m.outline(BLUE, f, u, 1.62, y0 - 0.06, y0 + 1.16, 0.03, 0.12); }
    m.pane(BLUE, f, Math.min(e * 5.75, e * 6.15), Math.max(e * 5.75, e * 6.15), 1.2, LOW - 0.5, 0.03);
  }
}
m.lid(OLD, body, LOW + 0.05);
for (const [x, y] of body) m.pinnacle(OLD, x * 0.965, y * 0.965, LOW, 3.4, 0.36, OLD);
for (const f of sides(body)) for (const u of [-MID + 0.45, MID - 0.45]) { const p = f.at(u, 0, -0.35); m.pinnacle(OLD, p[0], -p[2], HIGH, 2.3, 0.3, OLD); }
m.turned(OLD, 0, 0, [[5.75, LOW], [5.75, 13.7], [5.95, 13.75], [5.95, 14], [5.6, 14.05]], 32);
m.dome(OLD, 0, 0, 14, 5.6, 5.6, { bulb: 0.01, cap: OLD, tip: SHADE, spike: 1.6, parts: 32 });
m.turn(-1.2);
await put(process.argv[2], m, {
  deep: 1.6,
  id: "chini-ka-rauza", name: "Chini Ka Rauza", building: "w256911883", at: [27.200871, 78.034385],
  notes: "Place and direction from OpenStreetMap. The tomb is a square of 79 ft (https://www.adfagra.org/?p=123). Its heights, with the dome about 20 m up, are estimated from photos on Wikimedia Commons, because no published height was found. The tiles are shown as simple panels where photos show that they survive.",
});
