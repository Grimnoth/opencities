// node --experimental-strip-types site/scripts/art/honolulu-south.mjs places/us/honolulu
// Roofs and crowns in the 2020 Oahu scan (HI_NOAAMauiOahu_2_B20). Heights above the sea.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { around, build, crown, grow, post, rect, side, slab, spread, windows } from "./honolulu-kit.mjs";
import { bays } from "./london-kit.mjs";

const WHITE = "paint #f2eee4", IVORY = "paint #e8e0d0", ROOF = "dull #91877c", GLASS = "glass #42545b", RAIL = "metal #e8e6dc";
const shore = [1350, -2380], hotel = [1940, -3860];
const offset = ([x, y], turn, u, v) => {
  const a = turn * Math.PI / 180;
  return [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)];
};

/** The long open lanais have a shaded wall of sliding doors behind the rail. */
function lanais(d, f, bottom, top, floors, count, depth, color, posts = 9) {
  const pitch = f.long / count, step = (top - bottom) / floors;
  for (let i = 0; i < floors; i++) {
    const z = bottom + i * step;
    d.curb(color, f, 0, f.long, z, z + 0.24, -0.1, depth);
    d.pane(GLASS, f, 0, f.long, z + 0.24, z + step - 0.2, 0.04);
    d.curb(RAIL, f, 0, f.long, z + 1.19, z + 1.28, depth - 0.1, depth);
    for (let j = 0; j <= count; j++) {
      const x = j * pitch;
      d.curb(color, f, x - 0.1, x + 0.1, z + 0.24, z + step, 0, depth - 0.08);
      if (j === count) continue;
      d.pane(RAIL, f, x + pitch / 2 - 0.04, x + pitch / 2 + 0.04, z + 0.24, z + step, 0.09);
      for (const p of bays(x, x + pitch, posts)) d.pane(RAIL, f, p - 0.035, p + 0.035, z + 0.24, z + 1.2, depth - 0.04);
    }
  }
  d.curb(color, f, 0, f.long, top, top + 0.25, -0.1, depth);
}

/** On a phone it leaves out window bars, arch frames, cornice blocks and most railing posts. */
function moana(d, phone) {
  const plain = phone ? { frame: 0, fill: d.plain(GLASS) } : {}, posts = phone ? 1 : 9;
  // The Banyan Wing. The crossbar sets back on both sides of the central pavilion.
  const wing = (plan, eave, ridge, along, ends) => {
    for (const [i, f] of around(plan).entries()) {
      if (ends.includes(i)) continue;
      const at = bays(0, f.long, Math.round(f.long / 3.2));
      const rows = [windows(d, [3.5, 7.9], 2.35, at, { arch: true, frame: 0.17, bars: WHITE, ...plain })];
      for (let z = 9.2; z + 2.6 < eave; z += 3.55) rows.push(windows(d, [z, z + 2.3], 1.48, at, { bars: WHITE, frame: 0.12, arch: z + 6.15 >= eave, ...plain }));
      d.front(f, 0, f.long, 1.5, eave, rows, { m: WHITE });
      d.band(f, 0, f.long, 8.32, 8.7, 0.32, IVORY);
    }
    crown(d, plan, eave, { m: WHITE, out: 0.8, teeth: phone ? 0 : 0.5 });
    const [[a, b], , [c, e]] = plan;
    d.ridged(ROOF, a, c, b, e, eave, ridge, { along, hip: 4, over: 0.75, cap: IVORY });
  };
  wing(rect(-8.5, 6.5, -3, 47), 26.6, 30.2, "v", []);
  wing(rect(54, 68, -16, 47), 26.6, 30, "v", []);
  wing(rect(6.5, 54, 17, 31), 23, 26.2, "u", [1, 3]);
  wing(rect(23.5, 37.5, 16, 35.5), 26.3, 29.4, "v", []);
  for (const [u, v, z] of [[-1, 30, 32], [30.5, 21, 31], [61, 26, 32]]) {
    const top = rect(u - 3, u + 3, v - 3, v + 3);
    d.prism(WHITE, ROOF, top, 26, z);
    for (const f of around(top)) for (const p of [1.5, 3, 4.5]) d.pane(GLASS, f, p - 0.5, p + 0.5, z - 1.6, z - 0.4, 0.05);
    crown(d, top, z, { m: WHITE, h: 0.4 });
  }
  for (const [a, b, v] of [[6.5, 23.5, 17], [23.5, 37.5, 16], [37.5, 54, 17]]) lanais(d, side([a, v], [b, v]), 8.5, 19.2, 3, 5, v - 13.6, WHITE, posts);
  const porch = rect(25, 36, 35.5, 45), front = side([36, 45], [25, 45]);
  for (const x of [0.6, 10.4]) for (const y of [-0.6, -2, -7.7]) d.column(front, x, y, 2.6, 11.7, 0.44, { cap: "ionic", m: WHITE, trim: WHITE });
  slab(d, IVORY, porch, 11.4, 12.2);
  crown(d, porch, 12.3, { m: WHITE, teeth: 0.32 });
  for (const f of around(porch).slice(1)) d.balustrade(f, 0, f.long, 12.3, 13.3, { m: WHITE });
  // The taller, separate Tower Wing and the low link to the old hotel.
  const tower = rect(-39.5, -16, -39.5, 28);
  d.prism(IVORY, ROOF, tower, 1, 64.5);
  for (const [i, f] of around(tower).entries()) lanais(d, f, 12, 64.5, 17, i % 2 ? 18 : 6, 1.65, IVORY, posts);
  d.box(WHITE, -35.5, -29, -6, 8, 64.5, 71);
  d.box(IVORY, -16, -8.5, -3, 29, 1, 12);
  d.box(IVORY, -39.5, -9, 28, 40, 1, 17);
  // Shop windows at the foot of the low wing, on the street.
  const street = side([-9, 40], [-39.5, 40]);
  for (const x of bays(0, street.long, 6)) {
    d.pane(GLASS, street, x - 2.05, x + 2.05, 2.9, 5.9, 0.06);
    for (const u of [x - 2.05, x, x + 2.05]) d.curb(WHITE, street, u - 0.06, u + 0.06, 2.9, 5.9, 0.07, 0.15);
  }
  d.band(street, 0, street.long, 6.1, 6.5, 0.4, WHITE);
}

function annex(d) {
  const plan = rect(-25, 25, -8, 7);
  d.prism(IVORY, ROOF, plan, 1.5, 31.6);
  lanais(d, around(plan)[0], 7, 31.6, 8, 15, 1.8, WHITE);
  d.box(WHITE, -26, 26, 5, 10, 1.5, 35.6);
  const back = side([26, 10], [-26, 10]);
  for (const z of spread(20, 8, 3.1)) d.pane(GLASS, back, 1, 51, z, z + 1.4, 0.05);
}

function kaimana(d) {
  const sand = "paint #e6cda3", plan = rect(-12, 15, -15, 11), court = rect(-3, 6, -4, 2);
  d.prism(sand, ROOF, plan, 1, 15.4);
  d.deck(IVORY, plan, [court], 37);
  for (const f of [...around(plan), ...around(court.reverse())]) d.pane(sand, f, 0, f.long, 15.4, 37, 0);
  const faces = around(plan);
  for (const i of [0, 1, 2]) lanais(d, faces[i], 7, 37, 9, 7, 1.9, sand);
  const end = rect(-20, -12, -15, -5);
  d.prism(sand, IVORY, end, 1, 36.9);
  lanais(d, around(end)[3], 7, 36.9, 9, 3, 2, sand);
  const dining = side([-12, 11], [-12, -5]);
  lanais(d, dining, 7, 37, 9, 4, 1.8, sand);
  for (const x of bays(0, dining.long, 5)) {
    d.pane(GLASS, dining, x - 1.42, x + 1.42, 2.55, 6.6, 0.06);
    d.curb(IVORY, dining, x - 0.05, x + 0.05, 2.55, 6.6, 0.07, 0.14);
  }
  d.box(IVORY, -6, 8, -11.5, -5.5, 37, 46.4);
  d.box(sand, 8, 14, -12, 8, 37, 40.1);
  const low = [[15, -1], [37, -1], [37, -12], [53, -12], [53, 11], [15, 11]];
  d.prism(sand, IVORY, low, 1, 11.2);
  for (const f of around(low).slice(0, 5)) for (const z of [3.4, 6.2, 9]) for (const p of bays(0, f.long, Math.round(f.long / 3.3))) d.pane(GLASS, f, p - 1.15, p + 1.15, z, z + 1.6, 0.04);
}

const terrace = rect(-2.3, 6.6, -5.2, 5.9);
/** The low, twisting boughs run along the edge of the dining lanai, not up like the palms. */
function hau(d) {
  const bark = "dull #68503d", leaves = ["dull #496735", "dull #668244", "dull #547639"];
  d.prism("stone #b09b80", "stone #d6c6ac", terrace, 1.5, 2.7);
  for (const x of [1.75, 4.75]) for (const y of [-3.6, -0.9, 1.8, 4.5]) {
    post(d, bark, x, y, 0.14, 0.14, 2.7, 3.42);
    slab(d, IVORY, rect(x - 0.45, x + 0.45, y - 0.42, y + 0.42), 3.42, 3.5);
    for (const s of [-1, 1]) {
      const v = y + s * 0.74;
      post(d, bark, x, v, 0.42, 0.4, 2.7, 3.12);
      post(d, bark, x, v + s * 0.2, 0.42, 0.06, 3.12, 3.5);
    }
  }
  for (const [i, v] of [-4.5, 0, 4.4].entries()) {
    const knee = [0.5 - i * 0.45, v - 0.28, 3.55], joint = [i - 1, v + 0.4, 4.35];
    d.limb(bark, [0, v, 2.6], knee, 0.4, 0.29);
    d.limb(bark, knee, joint, 0.31, 0.23);
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4 + i, x = 2.2 * Math.cos(a), y = v + 2.6 * Math.sin(a), z = 5.5 + 0.36 * Math.cos(3 * a);
      const bend = [x * 0.7, (v + y) / 2, z - 0.6];
      d.limb(bark, joint, bend, 0.19, 0.13);
      d.limb(bark, bend, [x, y, z], 0.14, 0.06);
      d.turned(leaves[(i + j) % 3], x, y, [[0.1, z - 0.38], [1.65, z], [2, z + 0.55], [1.48, z + 1.26], [0.1, z + 1.72]], 9);
      for (let k = 0; k < 6; k++) {
        const angle = a + k * 1.05, height = z + Math.sin(3 * angle) * 0.4;
        d.turned(leaves[(i + j + k) % 3], x + 1.66 * Math.cos(angle), y + 1.66 * Math.sin(angle), [[0.06, height], [0.75, height + 0.47], [0.58, height + 0.94], [0.08, height + 1.19]], 6);
      }
    }
  }
}

function lifeguard(d) {
  const base = rect(-1.15, 1.15, -1.2, 1.2), roof = grow(base, 0.45);
  post(d, "concrete #a29c90", 0, 0, 1.15, 1.2, 0.8, 3.8);
  slab(d, IVORY, base, 3.8, 4.6);
  d.slopes(GLASS, base, 4.6, grow(base, 0.25), 5.6);
  for (const [u, v] of base) d.bar(WHITE, [u, v, 4.5], [u * 1.22, v * 1.21, 5.65], 0.17);
  slab(d, WHITE, roof, 5.6, 5.75);
  d.mansard(IVORY, IVORY, roof, 5.75, 6.45, 1.55);
  for (let i = 0; i < 8; i++) d.box(ROOF, -3.65 + i * 0.32, -3.3 + i * 0.32, -0.5, 0.5, 1.76 + i * 0.26, 2 + i * 0.26);
  for (const y of [-0.5, 0.5]) {
    d.bar(RAIL, [-3.6, y, 2], [-3.6, y, 2.95], 0.07);
    d.bar(RAIL, [-3.6, y, 2.95], [-1.1, y, 4.85], 0.07);
    d.bar(ROOF, [-3.6, y, 1.8], [-1.1, y, 3.72], 0.14);
  }
}

function queen(d) {
  // The fly loft is at the west end, behind the street shops. The auditorium has a shallow ridge.
  const gray = "paint #928f85", yellow = "paint #d6b04f", closed = "paint #555756";
  d.box(IVORY, -17.5, -10, -7, 14, 51, 70);
  d.box(gray, -16, -11, 2, 10, 70, 72);
  d.box(IVORY, -10, 17.5, -7, 12, 51, 63.6);
  d.ridged(ROOF, -10, 17.5, -7, 12, 63.6, 66);
  d.box(IVORY, -17.5, 17.5, -13, -7, 51, 62);
  const front = side([-17.5, -13], [17.5, -13]);
  for (const x of bays(0, 35, 10)) d.pane(x < 10 ? closed : GLASS, front, x - 1.5, x + 1.5, 54, 57.6, 0.06);
  for (const z of [58.1, 61.2, 62]) d.band(front, 0, 35, z - 0.23, z, 0.28, gray);
  const marquee = [[-17, -13], [-17, -16], [-15, -17], [-8, -17], [-6, -16], [-6, -13]];
  slab(d, gray, marquee, 57.9, 59.6);
  for (const z of [58.1, 59.5]) slab(d, yellow, grow(marquee, 0.12), z, z + 0.16);
  d.box(gray, -12.3, -10.7, -16, -12, 59.6, 68);
  for (const x of [-12.35, -10.75]) d.box(yellow, x, x + 0.1, -16.1, -15.7, 59.6, 68.1);
  const strokes = {
    Q: [[1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 1, 3, 0, 1, 0], [2, 2, 4.5, -0.5]],
    U: [[0, 6, 0, 1, 1, 0, 3, 0, 4, 1, 4, 6]],
    E: [[4, 6, 0, 6, 0, 0, 4, 0], [0, 3, 3.5, 3]],
    N: [[0, 0, 0, 6, 4, 0, 4, 6]],
  };
  for (const s of [-1, 1]) for (const [i, letter] of [..."QUEEN"].entries()) {
    const point = (x, y) => [-11.5 + s * 0.86, -14.6 + s * (x - 2) * 0.24, 66.35 - i * 1.55 + y * 0.19];
    for (const line of strokes[letter]) for (let k = 2; k < line.length; k += 2) d.bar(yellow, point(line[k - 2], line[k - 1]), point(line[k], line[k + 1]), 0.12);
  }
}

await build([
  { id: "moana-surfrider", building: "w49427658", name: "Moana Surfrider", mid: shore, turn: -45, draw: moana, phone: true, ways: [[8, 7, [30.5, 49], [30.5, 36.5]], [30, 7, [30.5, -42], [30.5, 12]]],
    notes: "Banyan and Tower wings from the 2020 USGS scan. The white arcades, cornices, paired columns and court galleries follow the Commons views credited in SOURCES.md. Window spacing, roof trim, rear walls, balcony divisions and the shop windows of the low wing are estimates." },
  { id: "surfrider-wing", building: "w372462745", name: "Moana Surfrider Annex", mid: offset(shore, -45, 98, 26), turn: -45,
    draw: annex, notes: "The 2020 USGS scan gives the slab, recessed beach side and higher street side. Colors, windows and balcony spacing are estimates." },
  { id: "kaimana-beach-hotel", building: "w374639928", name: "Kaimana Beach Hotel", mid: hotel, turn: 24, draw: kaimana,
    notes: "Tower, light well, roof housing and low wing from the 2020 USGS scan. Balcony slabs and light rails follow davidpinter’s Commons view credited in SOURCES.md. Colors, window sizes and the hidden sides are estimated." },
  { id: "hau-tree", building: "n6095283389", name: "Hau Tree Lanai", mid: offset(hotel, 24, -18.6, 5), turn: 24, open: true, floors: [[terrace, 2.7]], draw: hau,
    notes: "The grove at the restaurant, identified by https://www.kaimana.com/our-story/history/. Spread and height from the 2020 USGS scan. The twisting trunks, terrace and outdoor seating are estimates. Open below for walkers." },
  { id: "kaimana-beach", building: "n10172103224", name: "Kaimana Beach Lifeguard Tower", mid: offset(hotel, 24, -35, 40.8), turn: 24, draw: lifeguard,
    notes: "The stand on Kaimana Beach (OpenStreetMap way 117315648). Position, roof and steps from the 2020 USGS scan, a few meters inland of the mapped node. Typical Waikīkī stand colors, rails and windows after Janine’s Commons photograph, not a record of the exact equipment." },
  { id: "queen-theater", building: "w889466823", name: "Queen Theater", mid: offset([4283, -1700.2], -28, -72, 15), turn: -28, draw: queen, ways: [[3, 3.5, [-19, -15], [-4, -15]]],
    notes: "Fly loft, auditorium and storefront heights from the 2020 USGS scan, aligned to the mapped lot. The marquee and fin are simplified, with yellow and gray trim based on Civil Beat’s description. Lettering estimated, not lit. See SOURCES.md." },
]);

// Only missing crowns, in half meters east and north, height in decimeters and estimated tree shape.
// Leave every existing tree in place, also after a fresh scan or tree inventory.
if (process.argv.length === 3) {
  const folder = process.argv[2], file = join(folder, "trees.bin"), bytes = readFileSync(file);
  const trees = Array.from({ length: bytes.length / 6 }, (_, i) => [0, 2, 4].map((k) => bytes.readInt16LE(i * 6 + k)));
  const crowns = JSON.parse(readFileSync(new URL("waikiki-trees.json", import.meta.url), "utf8"));
  for (const [x, y, h, shape] of Object.values(crowns).flat()) {
    if (!trees.some(([a, b]) => (x - a) ** 2 + (y - b) ** 2 < 64)) trees.push([x, y, withShape(h, shape)]);
  }
  trees.sort(([x, y], [u, v]) => x * x + y * y - u * u - v * v);
  const out = Buffer.alloc(trees.length * 6);
  trees.forEach((tree, i) => tree.forEach((n, j) => out.writeInt16LE(n, i * 6 + j * 2)));
  writeFileSync(file, out);
  const path = join(folder, "place.json"), text = readFileSync(path, "utf8");
  writeFileSync(path, text.replace(/"trees": \d+/, `"trees": ${trees.length}`));
  console.log(`${trees.length - bytes.length / 6} trees added.`);
}
