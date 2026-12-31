// Keeps town lawns green under a satellite photo. Its pixels are 10 m wide, so a lawn between roofs and streets comes out khaki. Among buildings, lawns get the map's own green
// and the water beside the bank gets the river's color. Meadows, reeds and clearings farther out keep what the satellite saw.
import sharp from "sharp";

/** Each pixel of the building mask, how far a building counts, in meters, and how much of the ground around has to be built on: from FEW, where the paint starts, to MANY, where it is full. A loosely built campus has about 0.05, and the yard of a lone farmhouse 0.005. */
const CELL = 10, REACH = 70, FEW = 0.012, MANY = 0.035;
/** How far the bank's roofs and quays reach into the photo's water, and how far the river's color goes past the line on the map, in meters. */
const BANK = 30, OVER = 6;
/** Blurs a square of numbers. The shares are too small for the 256 steps of a picture. */
function blurred(from, across, sigma) {
  const wide = Math.ceil(sigma * 3), weigh = Array.from({ length: 2 * wide + 1 }, (_, i) => Math.exp(-((i - wide) ** 2) / (2 * sigma * sigma))), sum = weigh.reduce((a, b) => a + b);
  // Each pass blurs the rows and turns the square on its side, so two do both ways.
  const pass = (a) => {
    const b = new Float32Array(a.length);
    for (let y = 0; y < across; y++) for (let x = 0; x < across; x++) { let v = 0; for (let i = Math.max(-wide, -x); i <= wide && x + i < across; i++) v += a[y * across + x + i] * weigh[i + wide]; b[x * across + y] = v / sum; }
    return b;
  };
  return pass(pass(from));
}
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Paints a photo that spans `half` meters to each side of `middle`. `green`, `water` and `islands` are rings of half meters east and north of the map's center, and `buildings` rows with one after their id and height, as in `scene.json`. `color` is the green that the viewer gives lawns. */
export async function paintLawns(photo, { green = [], buildings = [], water = [], islands = [] }, { half, middle: [mx, my] = [0, 0], color }) {
  const { data, info: { width: size } } = await sharp(photo).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  /** A gray picture of some rings, `far` meters to each side, with `line` meters drawn along their edges and `cut` taken out. */
  const mask = async (rings, across, far, { line = 0, fill = "#fff", cut = [], blur = 0 } = {}) => {
    const k = across / (2 * far), n = (v) => Math.round(v * 10) / 10;
    const drawn = (list) => list.map((r) => {
      let d = "", out = [true, true, true, true];
      for (let i = 0; i + 1 < r.length; i += 2) { const x = (r[i] / 2 - mx + far) * k, y = (far + my - r[i + 1] / 2) * k; d += `${i ? "L" : "M"}${n(x)} ${n(y)}`; out = [out[0] && x < 0, out[1] && x > across, out[2] && y < 0, out[3] && y > across]; }
      return out.some(Boolean) ? "" : `<path d="${d}Z"/>`;
    }).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${across}" height="${across}"><rect width="100%" height="100%"/><g fill="${fill}" stroke="#fff" stroke-linejoin="round" stroke-width="${line * k}">${drawn(rings)}</g><g>${drawn(cut)}</g></svg>`;
    const picture = sharp(Buffer.from(svg), { unlimited: true }).removeAlpha().extractChannel(0);
    return (blur ? picture.blur(Math.max(0.3, blur * k)) : picture).raw().toBuffer();
  };
  // Drawn a little wider than the photo, so buildings just outside count too.
  const room = 3 * REACH, far = half + room, across = Math.round((2 * far) / CELL), scale = across / (2 * far);
  const built = blurred(Float32Array.from(await mask(buildings.map((b) => b.slice(2)), across, far), (v) => v / 255), across, REACH * scale);
  /** The share of the ground that is built on around a pixel of the photo, between the four nearest in the mask. */
  const town = (i) => {
    const x = ((((i % size) + 0.5) / size) * 2 * half + room) * scale - 0.5, y = (((Math.floor(i / size) + 0.5) / size) * 2 * half + room) * scale - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), k = y0 * across + x0, u = x - x0, v = y - y0;
    return (built[k] * (1 - u) + built[k + 1] * u) * (1 - v) + (built[k + across] * (1 - u) + built[k + across + 1] * u) * v;
  };
  const [lawn, wet, bank] = await Promise.all([mask(green, size, half, { line: 3, cut: water }), mask(water, size, half, { line: 2 * OVER, cut: islands }), mask(water, size, half, { line: 2 * BANK, fill: "none", blur: BANK / 4 })]);
  // The river's own color, from the water near town but away from its banks.
  const river = [0, 0, 0];
  let seen = 0;
  for (let i = 0; i < wet.length; i++) if (wet[i] === 255 && bank[i] === 0 && town(i) > FEW / 4) { seen++; for (let c = 0; c < 3; c++) river[c] += data[i * 3 + c]; }
  const paint = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  for (let i = 0; i < wet.length; i++) {
    const byBank = seen ? wet[i] * bank[i] : 0;
    if (!lawn[i] && !byBank) continue;
    const near = town(i), full = smooth(FEW, MANY, near) * (lawn[i] / 255), side = (smooth(0, FEW, near) * byBank) / 65025;
    if (full || side) for (let c = 0; c < 3; c++) { const v = data[i * 3 + c], w = side ? v + (river[c] / seen - v) * side : v; data[i * 3 + c] = Math.round(w + (paint[c] - w) * full); }
  }
  return sharp(data, { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}
