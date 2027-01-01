// How green each spot is, from the infrared light a satellite sees, for cities without open aerial photos that show single treetops.
// At 10 m in a pixel, it can't find a tree. It tells a leafy bank from a bare square, so typical trees stand close where it is green and far apart where it isn't.
// It also finds the gardens, orchards and wild slopes that nobody has drawn on the map, which would otherwise look like bare ground.
// ESA WorldCover, a map of the whole world made from the same satellites, tells farmland from trees.
import sharp from "sharp";
import { area, insideOf, METERS, simplify } from "./geo.mjs";
import { getBytes } from "./net.mjs";

const SIZE = 1024;
/** The greenness (NDVI) where trees begin, and where they stand as close as they can. */
const BARE = 0.4, LEAFY = 0.75;

/** A steady number from 0 to 1 for a spot, so the same trees come back each time the map is built. */
const chance = ([x, y]) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };

/** How green a spot is, in half meters from the center, from -1 to 1, or -1 outside the picture. `photo` has infrared and red as its first two channels, with north at the top, and reaches `half` meters each way. */
export function greenFrom(photo, size, channels, half) {
  return (x, y) => {
    const c = Math.floor(((x / 2 + half) / (2 * half)) * size), r = Math.floor(((half - y / 2) / (2 * half)) * size);
    if (c < 0 || r < 0 || c >= size || r >= size) return -1;
    const i = (r * size + c) * channels, near = photo[i], red = photo[i + 1];
    return near + red ? (near - red) / (near + red) : 0;
  };
}

/** Whether a tree stands at a spot. `share` is how close trees are next to those in a park. */
export const treesFrom = (green, [bare, leafy] = [BARE, LEAFY]) => (q, share = 1) => chance(q) < Math.min(1, Math.max(0, (green(...q) - bare) / (leafy - bare))) * share;

/** Farmland cut into typical plots with a low bank between them, as `[shade, ...corners]`. The shade is how green the satellite saw the plot: 0 is bare soil, 1 young or thin, 2 lush. Where one plot ends and the next begins is a guess. The last argument is a plot's length and width, in half meters. */
export function plotsFrom(green, farmed, half, [LONG, WIDE] = [90, 44]) {
  const BANK = 3, TURN = 0.35, c = Math.cos(TURN), s = Math.sin(TURN), n = Math.ceil((half * 3) / WIDE), plots = [];
  for (let i = -Math.ceil((half * 3) / LONG); i * LONG < half * 3; i++) for (let j = -n; j < n; j++) {
    // Each column starts elsewhere, so the banks don't run across the whole country.
    const x = i * LONG, y = j * WIDE + chance([i, 7]) * WIDE, at = ([u, v]) => [Math.round((x + u) * c - (y + v) * s), Math.round((x + u) * s + (y + v) * c)];
    const w = LONG - BANK, h = WIDE - BANK, seen = [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.8, 0.8], [0.2, 0.8]].map(([a, b]) => at([w * a, h * b]));
    if (seen.some(([a, b]) => Math.max(Math.abs(a), Math.abs(b)) > half * 2 || !farmed(a, b))) continue;
    const mean = seen.reduce((m, q) => m + green(...q), 0) / seen.length;
    plots.push([mean < 0.3 ? 0 : mean < 0.5 ? 1 : 2, ...[[0, 0], [w, 0], [w, h], [0, h]].flatMap(at)]);
  }
  return plots;
}

/** Outlines of the green ground, in half meters from the center. They are cut into squares of `TILE` cells of 20 m, usually 100 m, so none needs a hole for the houses in it. With `stray`, an outline may run that many meters beside the true one, which saves many corners. */
export function fieldsFrom(green, half, TILE = 5, stray = 0) {
  const CELL = 40, n = Math.floor((half * 2) / CELL), known = new Map(), rings = [];
  // The mean of nine spots, so one garden tree doesn't make a field.
  const at = (i, j) => {
    const k = (i + n) * (2 * n + 1) + j + n;
    if (!known.has(k)) { let s = 0; for (const a of [-14, 0, 14]) for (const b of [-14, 0, 14]) s += green(i * CELL + a, j * CELL + b); known.set(k, s / 9 - BARE); }
    return known.get(k);
  };
  for (let ti = -n; ti < n; ti += TILE) for (let tj = -n; tj < n; tj += TILE) {
    const edges = new Map(), key = (p) => p.join();
    const add = (a, b) => {
      if (key(a) === key(b)) return;
      const back = edges.get(key(b)), k = back?.findIndex((p) => key(p) === key(a)) ?? -1;
      // Two cells share this side, so it is inside the field.
      if (k >= 0) { back.splice(k, 1); if (!back.length) edges.delete(key(b)); } else edges.set(key(a), [...(edges.get(key(a)) ?? []), b]);
    };
    for (let i = ti; i < Math.min(ti + TILE, n); i++) for (let j = tj; j < Math.min(tj + TILE, n); j++) {
      const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], piece = [];
      corners.forEach((a, k) => {
        const b = corners[(k + 1) % 4], u = at(...a), v = at(...b);
        if (u > 0) piece.push(a.map((c) => c * CELL));
        // Measured from the same end in both cells, so they meet exactly.
        if (u > 0 !== v > 0) { const [p, q, s, e] = a[0] + a[1] < b[0] + b[1] ? [a, b, u, v] : [b, a, v, u], f = s / (s - e); piece.push(p.map((c, m) => Math.round((c + (q[m] - c) * f) * CELL))); }
      });
      if (piece.length > 2) piece.forEach((p, k) => add(p, piece[(k + 1) % piece.length]));
    }
    while (edges.size) {
      const [first] = edges.keys(), ring = [];
      for (let k = first; edges.has(k); ) { const next = edges.get(k), p = next.pop(); if (!next.length) edges.delete(k); ring.push(p); k = key(p); if (k === first) break; }
      const straight = ring.filter((p, k) => { const a = ring[(k + ring.length - 1) % ring.length], b = ring[(k + 1) % ring.length]; return (p[0] - a[0]) * (b[1] - p[1]) !== (p[1] - a[1]) * (b[0] - p[0]); });
      // A ring that runs the other way is a gap for houses, which stand on top anyway.
      if (straight.length < 3 || area(straight) <= 300) continue;
      const plain = stray ? simplify(straight, stray * 2) : straight;
      rings.push(plain.length > 2 && area(plain) > 0 ? plain : straight);
    }
  }
  return rings;
}

/** How much trees thin out at a spot, from 0 in the middle of a grove to 1 at half its width past its edge. Each grove is [east, north, radius], all in half meters. */
export const thinsAround = (groves) => ([x, y]) => groves.reduce((least, [a, b, r]) => Math.min(least, Math.max(0, (Math.hypot(x - a, y - b) / r - 1) * 2)), 1);

/** What WorldCover calls trees, farmland, and water that stays. */
const TREES = 10, FARMED = 40, WATER = 80;

/** The land cover at each pixel, from one or more squares of the same size, each as its pixels and how many channels they have. WorldCover is cut every 3 degrees, so a city such as Addis Ababa needs two. Outside its own square, each says 0. */
export const coverFrom = (squares) => (i) => { for (const [land, step] of squares) if (land[i * step]) return land[i * step]; return 0; };

/** One picture from one or more of the satellite's squares of the same day, each as its pixels and how many channels they have. Where a square doesn't reach, its infrared and red are 0, so the next one fills that in. */
export function dayFrom(squares, pixels) {
  if (squares.length === 1) return squares[0];
  const photo = new Uint8Array(pixels * 2);
  for (let i = 0; i < pixels; i++) for (const [data, step] of squares) if (data[i * step] || data[i * step + 1]) { photo.set(data.subarray(i * step, i * step + 2), i * 2); break; }
  return [photo, 2];
}

/** Keeps a guess at trees off some outlines, where the map already has every tree. Without any, the guess stays as it is. */
export const offPlazas = (outlines, guess) => {
  if (!outlines.length) return guess;
  const plazas = outlines.map((r) => insideOf(r));
  return (q, ...rest) => !plazas.some((holds) => holds(q)) && guess(q, ...rest);
};
/** The trees outside parks, by the same guess: none on farmland, or on water with `dry`, and few where WorldCover sees no trees. `kind` says what it sees at a spot. */
export const wildFrom = (tree, kind, dry) => (q) => { const seen = kind(...q); return seen !== FARMED && !(dry && seen === WATER) && tree(q, seen === TREES ? 1 : 0.3); };

/** Reads one clear day of Sentinel-2 and the land cover, as kept by Microsoft's Planetary Computer. `day` and `cover` are their names there. `day` can be a list too, for a city where two of the satellite's own squares meet: name the same day in both. `cover` can be a list, for a city where two squares of WorldCover meet. `mapped` is an outline of [lat, lon] corners where the map already draws every lawn and path, so the satellite adds no green ground there. `lawns` are outlines of [lat, lon] corners of lawns that nobody has drawn yet. `open` are outlines of [lat, lon] corners where the map already has every tree, such as a plaza, so none is guessed there. `dry` keeps wild trees off what WorldCover calls water, for a coast where the shadow of a cloud on the sea looks green. `everywhere` plants gardens and streets too, for a leafy city in a dry season, when only the trees are green. `range` is the greenness where trees begin and where they stand as close as they can, for a day when the leaves are duller than usual. `stray` is how many meters the edge of the green ground may move to save corners, for a wide leafy map that takes too long to open. `cleared` are outlines of [lat, lon] corners where no wood of the map grows either, such as the view from a lookout. */
export async function greeneryFor([lat0, lon0], half, { day, cover, groves, mapped, lawns = [], open = [], cleared = [], dry, plot, tile, stray, everywhere, range }) {
  const kx = METERS * Math.cos((lat0 * Math.PI) / 180), spot = ([lat, lon]) => [(lon - lon0) * kx * 2, (lat - lat0) * METERS * 2], box = [lon0 - half / kx, lat0 - half / METERS, lon0 + half / kx, lat0 + half / METERS];
  const read = async (ask, channels) => {
    const { data, info } = await sharp(await getBytes(`https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/${box.map((v) => v.toFixed(6)).join(",")}/${SIZE}x${SIZE}.png?${new URLSearchParams(ask)}`, { timeout: 60_000 })).raw().toBuffer({ resolveWithObject: true });
    if (info.width !== SIZE || info.channels < channels) throw new Error("The satellite's picture came back in another form.");
    return [data, info.channels];
  };
  const days = [day].flat(), pictures = await Promise.all([
    // Since 2022, a reading of 1000 means no light at all.
    ...days.map((item) => read([["collection", "sentinel-2-l2a"], ["item", item], ["assets", "B08"], ["assets", "B04"], ["assets", "B03"], ["rescale", "1000,6000"], ["nodata", "0"], ["resampling", "bilinear"]], 3)),
    ...[cover].flat().map((item) => read([["collection", "esa-worldcover"], ["item", item], ["assets", "map"], ["rescale", "0,255"], ["resampling", "nearest"]], 1)),
  ]);
  const [photo, layers] = dayFrom(pictures.slice(0, days.length), SIZE * SIZE), squares = pictures.slice(days.length);
  const green = greenFrom(photo, SIZE, layers, half), tree = offPlazas([...open, ...cleared].map((r) => r.map(spot)), treesFrom(green, range)), land = coverFrom(squares);
  const kind = (x, y) => { const c = Math.floor(((x / 2 + half) / (2 * half)) * SIZE), r = Math.floor(((half - y / 2) / (2 * half)) * SIZE); return c < 0 || r < 0 || c >= SIZE || r >= SIZE ? 0 : land(r * SIZE + c); };
  const farmed = (x, y) => kind(x, y) === FARMED, holds = mapped && insideOf(mapped.map(spot));
  return Object.assign(tree, {
    ...(everywhere && { everywhere }),
    ...(cleared.length && { grows: offPlazas(cleared.map((r) => r.map(spot)), () => true) }),
    ...(groves && { thins: thinsAround(groves.map(([lat, lon, r]) => [(lon - lon0) * kx * 2, (lat - lat0) * METERS * 2, r * 2])) }),
    // Outside parks, a green spot may also be a crop or a lawn.
    wild: wildFrom(tree, kind, dry),
    fields: [...lawns.map((r) => r.map((q) => spot(q).map(Math.round))), ...fieldsFrom((x, y) => (holds?.([x, y]) ? -1 : farmed(x, y) ? 0.8 : green(x, y)), half, tile, stray)],
    plots: plotsFrom(green, farmed, half, plot),
  });
}
