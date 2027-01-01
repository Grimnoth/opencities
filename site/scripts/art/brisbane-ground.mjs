// The ground between the houses, painted into the satellite pictures. Run from the repository root before brisbane-lighter.mjs:
//   node site/scripts/art/brisbane-ground.mjs [place folder]
// The satellite sees 10 m at a time, so a lawn between white roofs came out as pale sand. Infrared light of the same day
// tells how much of the free ground there is grass. Those yards get the color of a lawn and the rest gets the color of paving.
// Between tall buildings a few street trees looked like a lawn across the street, so only the lawns on the map are green there.
// A painted picture carries a note and is left alone. To paint again, delete far.webp and let `npm run new` get the pictures.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { METERS, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";

const folder = process.argv[2] ?? "places/au/brisbane", read = (name) => JSON.parse(readFileSync(join(folder, name + ".json"), "utf8"));
const { id, center, photos } = read("place"), scene = read("scene"), look = read("style"), NOTE = "Ground painted by brisbane-ground.mjs";
if (id !== "au/brisbane") throw new Error("Expected the Brisbane map.");

// Red, green and blue as the map shows them by day. CAST takes the yellow out of roofs and bare ground.
const LAWN = [88, 119, 54], SHADE = [70, 95, 44], PAVING = [139, 143, 146], ROAD = [93, 96, 101], WATER = [61, 98, 120], CAST = [0.97, 1, 1.17];
const PARK = [1, 3, 5].map((i) => parseInt(look.green.slice(i, i + 2), 16));
// The two halves of Brisbane on April 8, 2026, the day of the pictures.
const ITEMS = ["JMQ", "JNQ"].map((tile) => `S2C_MSIL2A_20260408T000241_R030_T56${tile}_20260408T022510`);
// Low roofs take half of their color from the picture, so each one gets a neutral gray in its own outline, or it would look like lawn.
// Far from the center a pixel is 8 m wide and would spill onto the yard beside it, so roofs count for less there.
const ROOF = [172, 173, 172], HOLD = { near: 0.95, mid: 0.9, far: 0.55 };
// The blocks with tall buildings: the center south of Spring Hill, and South Brisbane behind the cultural buildings.
const BLOCKS = [[[-27.48, 153.028], [-27.473, 153.019], [-27.464, 153.014], [-27.4655, 153.0215], [-27.4625, 153.029], [-27.461, 153.035], [-27.469, 153.032], [-27.479, 153.032]],
  [[-27.4685, 153.0135], [-27.4715, 153.0185], [-27.48, 153.0235], [-27.4815, 153.0215], [-27.4765, 153.0165], [-27.4755, 153.0115], [-27.4715, 153.0105]]];
const SIZE = 1600, half = photos.at(-1), cell = (2 * half) / SIZE, AROUND = 14 / cell;

const painted = async (name) => (await sharp(join(folder, `${name}.webp`)).metadata()).exif?.includes(NOTE);
const open = (name) => sharp(join(folder, `${name}.webp`)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const save = async (name, { data, info: { width, height } }, quality) => {
  const file = await sharp(data, { raw: { width, height, channels: 3 } }).withExif({ IFD0: { ImageDescription: NOTE } }).webp({ quality, effort: 6 }).toBuffer();
  writeFileSync(join(folder, `${name}.webp`), file);
  return file;
};
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const mixLight = (a, b, t) => 255 * mix((a / 255) ** 2.2, (b / 255) ** 2.2, t) ** (1 / 2.2);

/** Rings or lines of the scene as a gray picture, `reach` meters to each side. */
function mask(rows, size, reach, widths) {
  const k = size / (2 * reach), n = (v) => v.toFixed(1);
  const paths = rows.map((r, j) => {
    let d = "";
    const out = [true, true, true, true];
    for (let i = 0; i + 1 < r.length; i += 2) {
      const x = (r[i] / 2 + reach) * k, y = (reach - r[i + 1] / 2) * k;
      [x < -9, x > size + 9, y < -9, y > size + 9].forEach((far, e) => { out[e] &&= far; });
      d += `${i ? "L" : "M"}${n(x)} ${n(y)}`;
    }
    return out.some(Boolean) ? "" : widths ? `<path d="${d}" stroke-width="${(widths[j] * k).toFixed(2)}"/>` : `<path d="${d}Z"/>`;
  }).join("");
  const style = widths ? 'fill="none" stroke="#fff" stroke-linecap="round"' : 'fill="#fff"';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="100%" height="100%"/><g ${style}>${paths}</g></svg>`;
  return sharp(Buffer.from(svg), { unlimited: true }).removeAlpha().extractChannel(0).raw().toBuffer();
}
/** Roofs, mapped green, water and roads. */
const layers = (size, reach) => Promise.all([mask(scene.buildings.map((b) => b.slice(2)), size, reach), mask(scene.green, size, reach),
  mask(scene.water, size, reach), mask(scene.roads.map((r) => r.slice(1)), size, reach, scene.roads.map((r) => r[0]))]);

/** Blurs a square of numbers. Each pass blurs the rows and turns the square on its side, so two do both ways. */
function blurred(from, sigma) {
  const wide = Math.ceil(sigma * 3), weigh = Array.from({ length: 2 * wide + 1 }, (_, i) => Math.exp(-((i - wide) ** 2) / (2 * sigma * sigma)));
  const sum = weigh.reduce((a, b) => a + b);
  const pass = (a) => {
    const b = new Float32Array(a.length);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      let v = 0;
      for (let i = -wide; i <= wide; i++) v += a[y * SIZE + Math.min(SIZE - 1, Math.max(0, x + i))] * weigh[i + wide];
      b[x * SIZE + y] = v / sum;
    }
    return b;
  };
  return pass(pass(from));
}

/** Infrared and red light, two numbers for each pixel. */
async function infrared() {
  const [lat, lon] = center, kx = METERS * Math.cos((lat * Math.PI) / 180), seen = new Uint8Array(SIZE * SIZE * 2);
  const box = [lon - half / kx, lat - half / METERS, lon + half / kx, lat + half / METERS].map((v) => v.toFixed(6)).join(",");
  for (const item of ITEMS) {
    const ask = new URLSearchParams([["collection", "sentinel-2-l2a"], ["item", item], ["assets", "B08"], ["assets", "B04"], ["assets", "B03"], ["rescale", "1000,6000"], ["nodata", "0"], ["resampling", "bilinear"]]);
    const file = await getBytes(`https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/${box}/${SIZE}x${SIZE}.png?${ask}`, { timeout: 60_000 });
    const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < SIZE * SIZE; i++) if (!seen[i * 2] && !seen[i * 2 + 1]) { seen[i * 2] = data[i * info.channels]; seen[i * 2 + 1] = data[i * info.channels + 1]; }
  }
  return seen;
}

/** How green the free ground is, and how much free ground there is, both from 0 to 1. */
async function yards() {
  const { exact } = project(center), blocks = BLOCKS.map((ring) => ring.flatMap(([lat, lon]) => exact({ lat, lon })));
  const [light, [roofs, , water, roads], inner] = await Promise.all([infrared(), layers(SIZE, half), mask(blocks, SIZE, half)]);
  const [green, rate, free] = Array.from({ length: 3 }, () => new Float32Array(SIZE * SIZE));
  for (let i = 0; i < free.length; i++) {
    const dry = 1 - water[i] / 255, near = light[i * 2] / 255, red = light[i * 2 + 1] / 255, leaves = dry * Math.max(0, near - 1.15 * red);
    green[i] = leaves;
    rate[i] = leaves / (near + red + 0.1);
    free[i] = dry * Math.max(0, 1 - (roofs[i] + roads[i]) / 255);
  }
  const [a, b, room, city] = [green, rate, free, inner].map((v) => blurred(v, AROUND));
  return { room, grass: a.map((v, i) => Math.min(1, Math.max(v / 0.42, b[i] * 1.35) / Math.max(0.12, room[i])) * (1 - city[i] / 255)) };
}
/** A number between the four nearest pixels, `x` and `y` in meters. */
function at(grid, x, y) {
  const [u, v] = [(x + half) / cell - 0.5, (half - y) / cell - 0.5].map((n) => Math.min(SIZE - 1.001, Math.max(0, n)));
  const i = Math.floor(u), j = Math.floor(v), k = j * SIZE + i;
  return mix(mix(grid[k], grid[k + 1], u - i), mix(grid[k + SIZE], grid[k + SIZE + 1], u - i), v - j);
}

// The viewer shows this much of the picture in a park, and 0.52 is what it showed before. So parks and the river stay as they were.
const share = 0.4 + 0.6 * look.photo, keep = (share - 0.52) / share;
let ground;
for (const [name, reach] of [["near", photos[0]], ["mid", photos[1]], ["far", photos[2]]]) {
  if (await painted(name)) { console.log(`Brisbane ground: ${name}.webp is painted already.`); continue; }
  ground ??= await yards();
  const picture = await open(name), { data, info: { width } } = picture, [roofs, parks, water, roads] = await layers(width, reach);
  for (let i = 0; i < roofs.length; i++) {
    const x = (((i % width) + 0.5) / width) * 2 * reach - reach, y = reach - ((Math.floor(i / width) + 0.5) / width) * 2 * reach;
    const grass = at(ground.grass, x, y), dry = 1 - water[i] / 255, roof = (HOLD[name] * roofs[i]) / 255, park = parks[i] / 255;
    // A wide open space keeps some of its own picture.
    const own = smooth(0.7, 0.95, at(ground.room, x, y)) / 2, lawn = smooth(0.08, 0.55, grass), dark = smooth(0.8, 1, grass);
    const gray = 0.3 * data[i * 3] + 0.59 * data[i * 3 + 1] + 0.11 * data[i * 3 + 2];
    for (let c = 0; c < 3; c++) {
      const was = data[i * 3 + c], seen = mix(was, Math.min(255, was * CAST[c]), dry * (1 - park));
      let v = mix(seen, mix(mix(PAVING[c], mix(LAWN[c], SHADE[c], dark), lawn), seen, own), dry * (1 - park));
      v = mix(v, mix(ROOF[c], gray, 0.4), roof);
      v = mix(v, ROAD[c], (roads[i] / 255) * dry * (1 - roof));
      if (park || dry < 1) v = mixLight(v, park > 0.5 ? PARK[c] : WATER[c], keep);
      data[i * 3 + c] = Math.round(v);
    }
  }
  console.log(`Brisbane ground: ${name}.webp, ${Math.round((await save(name, picture, 46)).length / 1000)} KB`);
}

// The country beyond the map has the same yellow cast, strongest on bright sheds and dry fields.
if (await painted("beyond")) console.log("Brisbane ground: beyond.webp is painted already.");
else {
  const picture = await open("beyond"), { data } = picture, gain = [0.94, 1, 1.18];
  for (let i = 0; i < data.length; i += 3) {
    if (data[i] < data[i + 2]) continue; // water
    const light = (data[i] + 2 * data[i + 1] + data[i + 2]) / 4, full = smooth(50, 120, light), calm = light > 105 ? (105 + (light - 105) * 0.6) / light : 1;
    for (let c = 0; c < 3; c++) data[i + c] = Math.min(255, Math.round(data[i + c] * mix(1, gain[c], full) * calm));
  }
  const file = await save("beyond", picture, 66);
  await sharp(file).resize(1024).webp({ quality: 62 }).toFile(join(folder, "beyond-small.webp"));
  console.log(`Brisbane ground: beyond.webp, ${Math.round(file.length / 1000)} KB`);
}
