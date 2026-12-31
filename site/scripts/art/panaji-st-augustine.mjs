// The Tower of St Augustine, Old Goa: what is left of a 46 m belfry of laterite. The north front stands whole. The side walls are broken off toward the church on the south.
//   node --experimental-strip-types site/scripts/art/panaji-st-augustine.mjs places/in/panaji
import { bow, box, DARK, goan, LATERITE, LATERITE2, put, sides } from "./panaji-kit.mjs";

const m = goan(), { s } = m, NORTH = 4.95, THICK = 2.2, PLASTER = "paint #b9a98f", GRAY = "paint #8b8478", GRASS = "lawn #8d8a4c";
// Five stories between ledges: their feet, half their width, how far their side walls still reach back from the front, and their walls.
const L = [0, 10, 19.2, 27.6, 35.3, 43], HALF = [10.2, 9.9, 9.6, 9.3, 9], BACK = [9.9, 8.9, 8.2, 7.8, 4.6], WALL = [LATERITE, LATERITE, LATERITE, PLASTER, GRAY], SIDE = 3.4;
/** An arched way through the front, from north to south. */
function through(name, w, y0, y1, d0, d1) {
  const r = w / 2, top = y1 - r;
  s.quad(name, [-r, y0, d0], [-r, y0, d1], [-r, top, d1], [-r, top, d0]); s.quad(name, [r, y0, d1], [r, y0, d0], [r, top, d0], [r, top, d1]); s.quad(name, [-r, y0, d1], [-r, y0, d0], [r, y0, d0], [r, y0, d1]);
  for (let i = 0; i < 10; i++) { const [a, b] = [i, i + 1].map((q) => { const [x, y] = bow(r, r, q / 10); return [x, top + y]; }); s.quad(name, [...a, d0], [...a, d1], [...b, d1], [...b, d0]); }
}
for (let i = 0; i < 5; i++) {
  const [y0, y1, half, name] = [L[i], L[i + 1], HALF[i], WALL[i]], south = NORTH - THICK, p = box(-half, half, south, NORTH), window = i === 1 ? [2.4, y0 + 1.4, y0 + 6] : i === 4 ? [2.2, y0 + 1.4, y0 + 5.6] : null;
  for (const [j, f] of sides(p).entries()) {
    const long = f.long / 2, holes = [];
    if (window && j % 2 === 0) holes.push({ u0: -window[0] / 2, u1: window[0] / 2, y0: window[1], y1: window[2], deep: 0.02, arch: true, open: true });
    // The large arch toward the church is walled up.
    if (i === 0 && j === 0) holes.push(m.hole(f, 0, 0, 9, 9.2, { arch: true, frame: null, back: LATERITE2, deep: 0.7 }));
    m.wall(name, f, -long, long, y0, y1, 0, holes);
  }
  if (window) through(name, window[0], window[1], window[2], -NORTH, -south);
  m.lid(LATERITE2, p, y1);
  // The side walls end in broken steps.
  const n = Math.round((y1 - y0) / 1.9), next = i < 4 ? BACK[i + 1] : 3.9;
  for (const e of [-1, 1]) for (let k = 0; k < n; k++) {
    const back = BACK[i] + ((next - BACK[i]) * k) / n + [0.25, -0.2, 0.1, -0.35][(k + i + (e > 0 ? 1 : 0)) % 4], [a, b] = e < 0 ? [-half, -half + SIDE] : [half - SIDE, half];
    m.mass(name, box(a, b, NORTH - back, south + 0.01), y0 + ((y1 - y0) * k) / n, y0 + ((y1 - y0) * (k + 1)) / n, LATERITE2);
  }
  const whole = sides(box(-half, half, NORTH - next + 0.4, NORTH));
  for (const [j, f] of whole.entries()) {
    if (j === 0) continue;
    const long = f.long / 2; m.cornice(i < 3 ? LATERITE2 : GRAY, f, -long, long, y1 - 0.8, { h: 0.8, out: 0.6 });
    for (const e of j === 2 ? [-1, 1] : [j === 1 ? 1 : -1]) m.pilaster(i < 3 ? LATERITE : name, f, e * (long - 0.9), 1.5, y0, y1 - 0.8, 0.3);
    // Small arched windows in the sides.
    if (j !== 2 && (i === 1 || i === 3)) { const u = j === 1 ? -0.8 : 0.8; m.pane(DARK, f, u - 0.6, u + 0.6, y0 + 1.5, y0 + 4, 0.03); m.pane(DARK, f, u - 0.4, u + 0.4, y0 + 4, y0 + 4.5, 0.03); if (i === 3) m.pediment(name, f, u, 2.2, y0 + 4.9, 0.9); }
  }
}
// Plaster that is left on the lower stories.
{ const f = sides(box(-10.2, 10.2, 0, NORTH))[2]; for (const [u0, u1, y0, y1] of [[7.4, 8.4, 2, 8.6], [-8.4, -7.6, 11, 17.5], [6.6, 8.2, 12, 18], [-8, -7, 21, 26]]) m.pane(PLASTER, f, u0, u1, y0, y1, 0.02); }
// The top: a balustrade along the front and what is left of the sides, and three pointed stones.
for (const [j, f] of sides(box(-9, 9, NORTH - 3.9, NORTH)).entries()) if (j) m.railing(GRAY, f, -f.long / 2 + 0.2, f.long / 2 - 0.2, L[5], L[5], { d: -0.25, h: 1.4, pitch: 0.75, thick: 0.3 });
for (const [x, h] of [[-8.7, 3], [0, 2.3], [8.7, 3]]) m.pinnacle(GRAY, x, NORTH - 0.3, L[5], h, 0.42);
// Broken walls behind the side walls, and the earth between them.
for (const e of [-1, 1]) for (const [far, top] of [[1.4, 17.5], [3, 14], [4.4, 9.5], [5.6, 6]]) { const [a, b] = e < 0 ? [-9.4, -6.6] : [6.6, 9.4]; m.mass(LATERITE, box(a, b, -NORTH - far, -NORTH + 0.6), 0, top - (e < 0 ? 1.2 : 0), LATERITE2); }
s.quad(GRASS, [-6.7, 0, NORTH + 7], [6.7, 0, NORTH + 7], [6.7, 5.2, -NORTH + THICK], [-6.7, 5.2, -NORTH + THICK]);

m.turn(13);
await put(process.argv[2], m, {
  id: "st-augustines-tower", deep: 1, name: "Tower of the Church of St Augustine", building: "w1349501088", at: [15.500493, 73.906336],
  notes: "The plan follows OpenStreetMap. The sign at the ruins gives a height of 46 m and four stories. Open photos show five between ledges, so five are drawn. The ledges, windows, walled-up arch, plaster, balustrade and broken side walls were compared with open photos from the east, the south and the air. Nothing but the 46 m is published, so the heights of the stories are read from the photos by eye. The broken edges are simplified, and the west side is estimated from the east.",
});
