// The Lyceum Theatre in Sheffield, drawn in code: a cream and red front from 1897 with a copper dome on its corner, and the later fly tower behind.
// The plan comes from OpenStreetMap, and the roofs are measured from the Environment Agency's laser scan of March 2021 (1 m).
// The front is read from openly licensed photos. The back, and everything under about half a meter, is estimated. Its name and posters are left out.
// Run with: node site/scripts/art/sheffield-lyceum.mjs places/gb/sheffield
// Or save it as a file: node site/scripts/art/sheffield-lyceum.mjs --save out.glb
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { DOWN } from "./sheffield-pieces.mjs";
import { masons } from "./sheffield-stone.mjs";
import { glb } from "./tools.mjs";

const { PI, cos, sin } = Math;
/** "u" runs north and "v" west, in meters from the middle of the outline. */
const MID = [53.380523, -1.46667], TURN = 86.31;
const CREAM = "paint #e3d7ba", TRIM = "paint #ece3cd", RED = "paint #a5453f", ROOF = "lead #8a8d8c", GLASS = "glass #39424a", DARK = "plain #2a2723", COPPER = "copper #5f7f76", GREEN = "paint #24463c", PALE = "stone #cfc7b4", BRONZE = "metal #55463a", SKYBLUE = "paint #b9c8d2", PANE = "paint #9fb3ae";

export function lyceum() {
  const k = masons({ turn: TURN }, { wall: CREAM, trim: TRIM, roof: ROOF, glass: GLASS, dark: DARK }), { g, face, flat, side, sides, panel, block, window, turned, body, band, balustrade, tube } = k, B = -1.5;
  const TOP = 17, main = [[-33.8, -22.4], [-17.1, -22.4], [-13.8, -25.5], [-10.8, -22.9], [0.6, -22.8], [0.9, -16.2], [5, -11.1], [11.4, 0.4], [16.4, 1.2], [15.5, 7.8], [-8.3, 24.3], [-13.5, 19.7], [-21.1, 9.2], [-31.3, -7.1], [-32.9, -6.9]];
  body(main, B, 13.4, PALE); body(main, 13.4, TOP, PALE); flat(ROOF, main, TOP - 0.4);
  // The fly tower over the stage.
  { const f = [[-27, -6.2], [-14.2, -21], [-6, -12.6], [-18, 3]]; body(f, TOP - 0.5, 24.6, PALE); flat(ROOF, f, 24.6); for (const w of sides(f)) { band(w, 24.2, 0.5, 0.15); for (let s = 1.6; s < w.l - 1; s += 3.2) panel(ROOF, w, s, s + 0.25, TOP, 24.2, 0.06); } }
  // The front on Tudor Square.
  { const w = side([15.6, 7.7], [-8.3, 24.3]), n = 6, a = 3.4, end = 25.6, gap = (end - a) / n; panel(CREAM, w, 0, w.l, B, TOP, 0.015); block(CREAM, w, 0, w.l, B, 0.6, 0.25); for (const [z, h, o] of [[4.5, 0.4, 0.4], [8.9, 0.35, 0.3], [12.4, 0.5, 0.6], [16.1, 0.5, 0.55]]) block(TRIM, w, 1.6, w.l, z, z + h, o); balustrade(w, 16.6, 1.3, { from: 1.6, to: w.l, step: gap, o: 0.3 });
    for (let i = 0; i < n; i++) { const s = a + gap * (i + 0.5); for (const [z0, z1, t0, t1] of [[5.6, 8, 5, 8.8], [9.9, 11.7, 9.3, 12.2]]) { for (const d of [-1, 1]) panel(RED, w, s + d * 1.2 - 0.35, s + d * 1.2 + 0.35, t0, t1, 0.09); window(w, s, 1.3, z0, z1, { cols: 2, rows: 2, frame: 0.22, out: 0.2 }); } if (i % 2 === 0) { block(TRIM, w, s - 0.95, s + 0.95, 8.25, 8.4, 0.35); face(TRIM, [w.at(s - 0.95, 8.4, 0.3), w.at(s + 0.95, 8.4, 0.3), w.at(s, 8.85, 0.3)], w.N); }
      window(w, s, 1.2, 13.4, 14.9, { cols: 2, rows: 1, frame: 0.2, out: 0.2 }); const arc = Array.from({ length: 11 }, (_, j) => [s + 1.55 * cos(PI - (j / 10) * PI), 13.5 + 2.2 * sin((j / 10) * PI)]); face(SKYBLUE, arc.map(([x, z]) => w.at(x, z, 0.08)), w.N); face(RED, [w.at(s + gap / 2 - 0.28, 15.2, 0.09), w.at(s + gap / 2 + 0.28, 15.2, 0.09), w.at(s + gap / 2 + 0.28, 15.8, 0.09), w.at(s + gap / 2 - 0.28, 15.8, 0.09)], w.N); }
    for (let i = 0; i <= n; i++) { const s = a + gap * i; block(TRIM, w, s - 0.28, s + 0.28, 4.9, 12.4, 0.32); } for (const s of [2.4, 26.4]) for (let z = 5; z < 16; z += 0.9) panel(RED, w, s - 0.35, s + 0.35, z, z + 0.45, 0.1);
    // Doors under a glass canopy.
    for (const s of [4.6, 11.6, 18.4]) { panel(RED, w, s - 1.4, s + 1.4, 0, 3, 0.1); panel(DARK, w, s - 1.2, s + 1.2, 1.3, 2.6, 0.13); } for (const s of [8.2, 15, 22.6]) window(w, s, 1.1, 1, 2.6, { cols: 1, rows: 1, glass: DARK, frame: 0.15 });
    { const p = (s, z, o) => w.at(s, z, o); face(PANE, [p(2.2, 3.4, 3.3), p(20.6, 3.4, 3.3), p(20.6, 4.5, 0.1), p(2.2, 4.5, 0.1)], [...w.n, 2]); face(PANE, [p(2.2, 3.35, 3.3), p(20.6, 3.35, 3.3), p(20.6, 4.45, 0.1), p(2.2, 4.45, 0.1)], DOWN); block(GREEN, w, 2.2, 20.6, 3, 3.55, 3.45, 3.25); face(GREEN, [p(9, 3.55, 3.46), p(14.2, 3.55, 3.46), p(11.6, 4.9, 3.46)], w.N); face(GREEN, [p(9, 3.55, 3.4), p(14.2, 3.55, 3.4), p(11.6, 4.9, 3.4)], w.N.map((v) => -v)); for (let s = 2.2; s < 21; s += 2.3) tube(GREEN, p(s, 3.45, 3.3), p(s, 4.55, 0.1), 0.06, 0.06, 4); } }
  // The round corner with its dome, and Mercury on top.
  { const C = [16.4, 4.4], r = 3.6; turned(CREAM, C, [[r, B], [r, 4.4], [r + 0.4, 4.5], [r + 0.4, 4.9], [r, 5], [r, 12.3], [r + 0.5, 12.5], [r + 0.5, 12.9], [r, 13], [r, 15.6], [r + 0.4, 15.8], [r + 0.4, 16.2], [r, 16.3]], 20); turned(COPPER, C, [[r + 0.05, 16.3], [r - 0.15, 17.4], [r - 0.8, 18.6], [r - 1.9, 19.6], [0.6, 20.2], [0, 20.25]], 20); turned(BRONZE, C, [[0, 20.2], [0.3, 20.35], [0.3, 20.65], [0, 20.8]], 8); tube(BRONZE, [...C, 20.7], [...C, 21.9], 0.1, 0.15, 5); tube(BRONZE, [...C, 21.7], [C[0] + 0.3, C[1], 22.4], 0.06, 0.04, 4); tube(BRONZE, [...C, 21.9], [...C, 22.2], 0.1, 0.07, 5);
    for (let i = 0; i < 6; i++) { const a = -50 + i * 36, q = (d) => [C[0] + r * cos(((a + d) * PI) / 180), C[1] + r * sin(((a + d) * PI) / 180)], w = side(q(-10), q(10)); for (const [z0, z1] of [[5.6, 8], [9.9, 11.4], [13.4, 15]]) window(w, w.l / 2, 0.9, z0, z1, { cols: 2, rows: 2, frame: 0.16, out: 0.16 }); panel(RED, w, 0.1, w.l - 0.1, 0, 3, 0.1); } }
  // The plain sides, with the red window of the later stairs.
  { const w = side([-8.3, 24.3], [-13.5, 19.7]), e = side([-13.5, 19.7], [-21.1, 9.2]); panel(RED, e, 1.5, 4.6, 0, 15, 0.12); for (let z = 0.6; z < 14; z += 1.5) for (let i = 0; i < 2; i++) panel(GLASS, e, 1.7 + i * 1.45, 3 + i * 1.45, z, z + 1.25, 0.16); for (const q of [w, e]) band(q, 16.6, 0.5, 0.2, PALE); }
  { const low = [[0.8, -18.6], [11.7, -2.6], [9.9, -1.1], [-2, -14]]; body(low, B, 12, PALE); flat(ROOF, low, 12); }
  return g;
}

const save = process.argv.indexOf("--save");
if (save > 0) writeFileSync(process.argv[save + 1], glb(lyceum()));
else if (process.argv[1]?.endsWith("sheffield-lyceum.mjs")) {
  const dir = mkdtempSync(join(tmpdir(), "sheffield-lyceum-")), file = join(dir, "sheffield-lyceum.glb");
  writeFileSync(file, glb(lyceum()));
  await addLandmark(process.argv[2], file, {
    building: "w60563564", id: "lyceum-theatre", name: "Lyceum Theatre", by: "jasoncartwright", at: MID,
    source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme",
    notes: "Drawn in site/scripts/art/sheffield-lyceum.mjs. The plan comes from OpenStreetMap, and the roofs are measured from the Environment Agency's 1 m laser scan of March 2021. The front is read from openly licensed photos. The back, the statue and small ornament are estimated. Its name and posters are left out.",
  }, console.log);
  rmSync(dir, { recursive: true });
}
