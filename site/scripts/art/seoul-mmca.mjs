// Draws the glass box of the National Museum of Modern and Contemporary Art in Seoul, which glows after dark, with the wing beside it, its slope of grass and its trees:
//   BY=your-github-username node --experimental-strip-types site/scripts/art/seoul-mmca.mjs
// The building opened in 2013 and its architects hold the rights, so this is a simple shape: a box with plain bands of glass. Don't add its panes, its rooms or its furniture. What is estimated is in `notes`.
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { withLandmarks } from "../../../packages/opencities/src/builder/tour.mjs";
import { SHAPES, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { withPictures } from "./masonry.mjs";
import { glb, shape } from "./tools.mjs";

const by = process.env.BY;
if (!by) throw new Error("Set BY to your GitHub username.");
const folder = "places/kr/seoul", json = (f) => JSON.parse(readFileSync(`${folder}/${f}`, "utf8"));
const { floor, hypot, min, max, round } = Math, soft = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const scene = json("scene.json"), p = project(json("place.json").center), ground = groundFrom(scene.hills);

// Corners from the outline of w517933798 on OpenStreetMap, in half meters from the middle of the map.
const NW = [-1114, 993], NE = [-1050, 981], SE = [-1063, 915], SW = [-1125, 926];
const WING = [[-1207, 959], [-1122, 943], [-1117, 975], [-1201, 991]];
const MIDDLE = [-1088, 954], spot = p.from(MIDDLE), at = [spot.lat, spot.lon].map((n) => round(n * 1e6) / 1e6), foot = ground(MIDDLE), base = ground(NE) - foot;
/** A spot on the map, `y` meters over the lowest corner of the glass, in the model's own meters. */
const put = ([x, y], up) => [(x - MIDDLE[0]) / 2, base + up, -(y - MIDDLE[1]) / 2];

const FRAME = "metal #2b2e30", ROOF = "concrete #9a9994", CLAY = "concrete #bda68c", DARK = "glass #39434a";
// The milky glass from far away. Up close it has the picture below.
const PANES = ["lamp #ccd3ca", "lamp #d2d7cd"];
const CLEAR = "neon #c9cbd0";
// Heights over the lowest corner: the bars between the rows of glass, and the roof.
const ROWS = [-0.6, 1.35, 3.95, 6.6, 9.42], TOP = 9.7, WING_TOP = 9.4;
const PANEL = 2.8, OPEN = { from: 6, to: 11 };

/** Milky glass, eight panels wide and four rows high: gray by day, and lit evenly from behind after dark. No two panels are quite the same, and each is dimmer beside its frame. */
const ACROSS = 8, glass = { position: [], uv: [], surface: "lamp", lit: true };
async function paintGlass() {
  const wide = 192, high = 256, long = ROWS[4] - ROWS[0], data = Buffer.alloc(wide * high * 3);
  for (let py = 0; py < high; py++) for (let px = 0; px < wide; px++) {
    const y = ROWS[4] - ((py + 0.5) / high) * long, row = max(0, ROWS.findLastIndex((r) => r <= y)), i = ((px + 0.5) / wide) * ACROSS, pane = floor(i), across = i - pane, up = (y - ROWS[row]) / (ROWS[row + 1] - ROWS[row]);
    const own = (((pane * 7 + row * 5) % 8) / 8 - 0.5) * 0.05, edge = 1 - 0.1 * (1 - soft(0, 0.16, min(across, 1 - across))) - 0.1 * (1 - soft(0, 0.14, min(up, 1 - up)));
    [0.94, 0.95, 0.97].forEach((c, k) => { data[(py * wide + px) * 3 + k] = round(255 * min(1, (c + own) * edge)); });
  }
  return sharp(data, { raw: { width: wide, height: high, channels: 3 } }).png({ palette: true }).toBuffer();
}

/** One side of the glass box, from `a` to `b` with the outside on the right. `plank(m, u0, u1, y0, y1, out)` draws a flat piece on it. */
function side(s, a, b) {
  const long = hypot(b[0] - a[0], b[1] - a[1]) / 2, dir = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], out = [dir[1], -dir[0]];
  const point = (u, y, o = 0) => put([a[0] + dir[0] * u + out[0] * o, a[1] + dir[1] * u + out[1] * o], y);
  const plank = (m, u0, u1, y0, y1, o = 0) => s.quad(m, point(u0, y0, o), point(u1, y0, o), point(u1, y1, o), point(u0, y1, o));
  /** A bar that stands `o` in front of the wall. */
  const bar = (m, u0, u1, y0, y1, o, from = 0) => {
    plank(m, u0, u1, y0, y1, o);
    s.quad(m, point(u0, y0, from), point(u0, y0, o), point(u0, y1, o), point(u0, y1, from));
    s.quad(m, point(u1, y0, o), point(u1, y0, from), point(u1, y1, from), point(u1, y1, o));
    s.quad(m, point(u0, y1, o), point(u1, y1, o), point(u1, y1, from), point(u0, y1, from));
    s.quad(m, point(u0, y0, from), point(u1, y0, from), point(u1, y0, o), point(u0, y0, o));
  };
  return { long, point, plank, bar };
}

function glassWall(s, a, b, { open, far } = {}) {
  const w = side(s, a, b), count = round(w.long / PANEL), step = w.long / count, clear = (i, row) => open && row < 2 && i >= open.from && i < open.to;
  if (far) {
    // From far away each row is one strip, and the bars between them stay.
    for (let row = 0; row < 4; row++) w.plank(PANES[row % 2], 0, w.long, ROWS[row], ROWS[row + 1]);
    for (const y of ROWS.slice(1, 4)) w.plank(FRAME, 0, w.long, y - 0.1, y + 0.1, 0.06);
    if (open) for (let i = open.from; i <= open.to; i++) w.plank(FRAME, i * step - 0.18, i * step + 0.18, ROWS[0], ROWS[2], 0.08);
  } else {
    for (let row = 0; row < 4; row++) for (let i = 0; i < count; i++) {
      if (clear(i, row)) continue;
      const u = floor(i / ACROSS), corner = (di, k) => [w.point((i + di) * step, ROWS[row + k]), [(i + di) / ACROSS - u, (ROWS[4] - ROWS[row + k]) / (ROWS[4] - ROWS[0])]], [a, b, c, d] = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
      for (const [at, uv] of [a, b, c, a, c, d]) { glass.position.push(...at); glass.uv.push(...uv); }
    }
    for (let i = 0; i <= count; i++) {
      w.bar(FRAME, i * step - 0.05, i * step + 0.05, ROWS[0], ROWS[4], 0.09);
    }
    for (const [row, y] of ROWS.slice(1, 4).entries()) for (const [u0, u1] of row === 0 && open ? [[0, open.from * step], [open.to * step, w.long]] : [[0, w.long]]) w.bar(FRAME, u0, u1, y - 0.06, y + 0.06, 0.12);
    if (open) {
      // Clear windows onto a white room: one plain band, with posts.
      w.plank(CLEAR, open.from * step, open.to * step, ROWS[0], ROWS[2]);
      for (let i = open.from; i <= open.to; i++) w.bar(FRAME, i * step - 0.18, i * step + 0.18, ROWS[0], ROWS[2], 0.12);
    }
  }
  w.bar(FRAME, -0.1, w.long + 0.1, ROWS[4], TOP, 0.16);
}

/** A flat roof or floor over a ring of spots, facing up. */
function lid(s, m, ring, y) {
  const points = ring.map((q) => new Vector2(...q)); if (ShapeUtils.isClockWise(points)) points.reverse();
  for (const t of ShapeUtils.triangulateShape(points, [])) s.tri(m, ...t.map((k) => put([points[k].x, points[k].y], y)));
}

/** The entrance hall west of the box: plain clay walls, over a strip of dark glass on the side of the main courtyard. */
function wing(s, far) {
  const [a, b, c, d] = WING;
  for (const [from, to, glazed] of [[a, b], [c, d, true], [d, a], [SW, SE], [b, SW]]) {
    const w = side(s, from, to), low = glazed ? 3 : -1;
    if (glazed) { w.plank(DARK, 0, w.long, -1, low, -0.3); if (!far) for (let u = 0; u < w.long; u += 3) w.bar(FRAME, u - 0.04, u + 0.04, -1, low, -0.2, -0.3); }
    w.bar(CLAY, 0, w.long, low, WING_TOP, 0, -0.4);
  }
  lid(s, ROOF, WING, WING_TOP - 0.05);
}

// East of the glass the lawn climbs to the south, over the lowest row of panes. `u` runs north along the glass from its south corner, and `o` away from it, in meters.
const east = side(shape(), SE, NE), MOUND = { south: -13, north: 20, wide: 24 };
const map = (u, o) => { const t = u / east.long, n = [(NE[1] - SE[1]) / 2 / east.long, -(NE[0] - SE[0]) / 2 / east.long]; return [SE[0] + (NE[0] - SE[0]) * t + n[0] * o * 2, SE[1] + (NE[1] - SE[1]) * t + n[1] * o * 2]; };
const swell = (u, o) => 2.1 * (1 - soft(6, 19, u)) * soft(MOUND.south, -4, u) * (1 - soft(5, MOUND.wide - 1, o));
/** How high the grass is over the lowest corner. It dips under the map's own ground at its edges. */
const grass = (u, o) => ground(map(u, o)) - foot - base + max(-0.12, swell(u, o) - 0.12) + (swell(u, o) > 0.02 ? 0.06 : 0);
function lawn(s, step) {
  const at = (u, o) => put(map(u, o), grass(u, o));
  for (let u = MOUND.south; u < MOUND.north; u += step) for (let o = 0; o < MOUND.wide; o += step) {
    if (max(swell(u, o), swell(u + step, o), swell(u, o + step), swell(u + step, o + step)) < 0.02) continue;
    s.quad("lawn #6f8449", at(u, o), at(u, o + step), at(u + step, o + step), at(u + step, o));
  }
}
/** The path of loose flagstones, from the top of the slope down past the windows. */
const PATH = [[-9, 8.5], [-2, 7], [5, 6.2], [11, 7], [18, 8.6], [26, 9.2], [35, 8.4]];
function path(s) {
  let seed = 4711; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k + 1 < PATH.length; k++) {
    const [a, b] = [PATH[k], PATH[k + 1]], long = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    for (let t = 0; t < long; t += 0.62) for (const lane of [-1.05, 0, 1.05]) {
      const shift = (chance() - 0.5) * 0.3, w = 0.44 + chance() * 0.05, l = 0.27, c = [a[0] + d[0] * (t + shift * 0.3) - d[1] * (lane + shift), a[1] + d[1] * (t + shift * 0.3) + d[0] * (lane + shift)];
      const corner = (i, j) => { const u = c[0] + d[0] * l * i - d[1] * w * j, o = c[1] + d[1] * l * i + d[0] * w * j; return put(map(u, o), max(grass(u, o), ground(map(u, o)) - foot - base) + 0.05); };
      s.quad(chance() > 0.5 ? "stone #a9a59c" : "stone #9d998f", corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1));
    }
  }
}
function draw(s, far) {
  glassWall(s, SE, NE, { open: OPEN, far });
  glassWall(s, NE, NW, { far });
  glassWall(s, NW, [-1117, 975], { far });
  lid(s, ROOF, [NW, NE, SE, SW], TOP - 0.08);
  wing(s, far);
  lawn(s, far ? 4 : 1);
  if (!far) path(s);
  return s;
}

const file = ".cache/seoul-mmca.glb", plain = ".cache/seoul-mmca-far.glb", source = "https://www.archdaily.com/775738/museum-of-modern-and-contemporary-art-mp-art-architects-plus-siaplan-consortium";
mkdirSync(".cache", { recursive: true });
const close = glb(draw(shape()));
writeFileSync(file, withPictures(close, [{ ...glass, png: await paintGlass() }])); writeFileSync(plain, glb(draw(shape(), true)));
try {
  await addLandmark(folder, file, {
    plain, building: "w517933798", id: "mmca-seoul", name: "National Museum of Modern and Contemporary Art, Seoul", at, by,
    source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/seoul-mmca.mjs", credit: by, license: "MIT",
    notes: `A simple shape, because the building is recent. Outline from OpenStreetMap. Bands of glass, clear windows, slope and path from the author's own photo of 2026-12-30. Height, 9.7 m over the lowest ground beside it, measured from that photo and the architects'. The wing's material and dark glass strip from the architects' page: ${source}. Estimated: the width of the panels, the slope's exact shape, the south wall and the trees' spots. The courtyards below the street are left out.`,
  }, console.log);
} finally { for (const f of [file, plain]) unlinkSync(f); }

// People stand on the map's own ground, under the slope, so strips along the glass hold them up. A strip reaches 1.8 m from its middle line. Each lies as low as the grass is anywhere under it, so nobody floats.
const REACH = 1.8, top = (u, o) => foot + base + grass(u, max(0, o)), strips = [];
for (let o = -REACH; o < MOUND.wide - 1; o += 0.5) {
  const strip = [2];
  for (let u = MOUND.south + 1; u < MOUND.north; u += 1.5) strip.push(...map(u, o).map((v) => +v.toFixed(1)), +(2 * min(...[-REACH, -REACH / 2, 0, REACH / 2, REACH].map((d) => top(u, o + d)))).toFixed(2));
  strips.push(strip);
}
/** Only this slope has strips this close to the glass, so a second run replaces them. */
const mine = ([, x, y]) => hypot(x - SE[0], y - SE[1]) < 90, laid = json("scene.json");
writeFileSync(`${folder}/scene.json`, JSON.stringify({ ...laid, floors: [...(laid.floors ?? []).filter((f) => !mine(f)), ...strips] }));
const place = json("place.json");
writeFileSync(`${folder}/place.json`, withLandmarks(`${JSON.stringify(place, null, 2)}\n`, place.landmarks));

// The young trees between the path and the glass. A tree is its spot in half meters and its height in decimeters, with the shape of its crown.
const TREES = [[-6, 5, 58], [-1, 3.6, 62], [6.5, 4.2, 60], [10, 5.4, 64], [20, 5.6, 60], [33, 3.4, 48]], OPEN_CROWN = SHAPES.indexOf("open");
const rows = TREES.map(([u, o, tall]) => { const [x, y] = map(u, o).map(round), b = Buffer.alloc(6); b.writeInt16LE(x, 0); b.writeInt16LE(y, 2); b.writeInt16LE(withShape(tall, OPEN_CROWN), 4); return b; });
const data = readFileSync(`${folder}/trees.bin`), kept = [], same = new Set(rows.map((b) => b.toString("hex")));
for (let i = 0; i < data.length; i += 6) { const b = data.subarray(i, i + 6); if (!same.has(b.toString("hex"))) kept.push(b); }
writeFileSync(`${folder}/trees.bin`, Buffer.concat([...kept, ...rows]));
console.log(`${rows.length} trees planted.`);
