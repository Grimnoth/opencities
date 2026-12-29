// IGN LiDAR HD and BD ORTHO, sampled on the same half-metre Lambert 93 grid.
import sharp from "sharp";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";
import { lambert93 } from "../../../packages/opencities/src/builder/france.mjs";
import { area, inside, project } from "../../../packages/opencities/src/builder/geo.mjs";

const { abs, floor, hypot, max, min, round } = Math;
export const size = 1200;
const pixels = 2 * size;
export async function survey(x, y, kind) {
  const photo = kind === "photo";
  const url = "https://data.geopf.fr/wms-r?" + new URLSearchParams({
    SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap",
    LAYERS: photo ? "ORTHOIMAGERY.ORTHOPHOTOS" : "IGNF_LIDAR-HD_" + kind + "_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93",
    STYLES: "", CRS: "EPSG:2154", BBOX: [x, y, x + size, y + size].join(","),
    WIDTH: pixels, HEIGHT: pixels, FORMAT: photo ? "image/jpeg" : "image/x-bil;bits=32",
  });
  const tile = await getBytes(url, { whole: (b) => photo ? b[0] === 255 && b[1] === 216 : b.length === pixels * pixels * 4 });
  const index = (e, n) => (pixels - 1 - floor((n - y) * 2)) * pixels + floor((e - x) * 2);
  if (!photo) return (e, n) => tile.readFloatLE(4 * index(e, n));
  const rgb = await sharp(tile).removeAlpha().raw().toBuffer();
  if (rgb.length !== pixels * pixels * 3) throw Error("Unexpected IGN aerial photo size");
  return (e, n) => {
    const i = 3 * index(e, n);
    return [rgb[i], rgb[i + 1], rgb[i + 2]];
  };
}

// Use the same axes as the renderer, including for nearly square houses.
export function axes(ring) {
  let long = 0, u, v;
  ring.forEach(([x, y], i) => {
    const [a, b] = ring[(i + 1) % ring.length], length = hypot(a - x, b - y);
    if (length > long) { long = length; u = (a - x) / long; v = (b - y) / long; }
  });
  function axis(dx, dy) {
    const values = ring.map(([x, y]) => x * dx + y * dy), low = min(...values), high = max(...values);
    return { dx, dy, mid: (high + low) / 2, span: high - low };
  }
  return [axis(u, v), axis(-v, u)].sort((a, b) => b.span - a.span);
}

// The same pixel may be reached from two sample points, especially on sheds.
// Fit the centre of each distinct pixel and leave out wall returns.
function samples(ring, a, b, grid) {
  const seen = new Set(), out = [], na = min(25, Math.ceil(a.span)), nb = min(19, Math.ceil(b.span));
  const xy = (u, v) => [a.dx * u + b.dx * v, a.dy * u + b.dy * v];
  const [e0, n0] = grid(xy(a.mid, b.mid));
  const [e1, n1] = grid(xy(a.mid + 2, b.mid));
  const [e2, n2] = grid(xy(a.mid, b.mid + 2));
  // Local inverse Jacobian. Axis lengths in the scene are half metres.
  const det = (e1 - e0) * (n2 - n0) - (e2 - e0) * (n1 - n0);
  for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) {
    const u = a.span * ((i + 0.5) / na - 0.5), v = b.span * ((j + 0.5) / nb - 0.5);
    const [e, n] = grid(xy(a.mid + u, b.mid + v)).map((c) => floor(c * 2) / 2 + 0.25);
    const key = e * 1e5 + n;
    if (seen.has(key)) continue;
    seen.add(key);
    const x = 2 * ((e - e0) * (n2 - n0) - (n - n0) * (e2 - e0)) / det;
    const y = 2 * ((n - n0) * (e1 - e0) - (e - e0) * (n1 - n0)) / det;
    if (a.span / 2 - abs(x) < 1 || b.span / 2 - abs(y) < 1 || !inside(xy(a.mid + x, b.mid + y), ring)) continue;
    out.push({ e, n, x: x * 2 / a.span, y: y * 2 / b.span });
  }
  return out;
}

const rank = (a, q = 0.5) => a.sort((x, y) => x - y)[floor(a.length * q)];

// The colour is an estimate. As in the Schleswig-Holstein builder, ignore
// foliage, the darkest shadows and the brightest highlights. Use a short
// palette to keep nearby roofs coherent and avoid baking shadows into the map.
function paint(samples) {
  const bare = samples.map((p) => p.rgb).filter(([r, g, b]) => g <= max(r, b) + 4 && r + g + b > 90);
  if (bare.length < max(12, samples.length * 0.5)) return;
  const light = ([r, g, b]) => r + g + b;
  const lit = bare.sort((a, b) => light(a) - light(b)).slice(floor(bare.length * 0.4), floor(bare.length * 0.9));
  const [r, g, b] = [0, 1, 2].map((k) => rank(lit.map((p) => p[k])));
  const value = (r + g + b) / 3;
  if (r > g + 22 && r > b + 32) return r < 142 ? "#8a5949" : "#b27a5b";
  if (value >= 170) return value > 202 ? "#d9d7d1" : "#b6b6b4";
  if (r > b + 8) return value > 120 ? "#a09588" : "#807870";
  return ["#494f59", "#565d68", "#656c75", "#777d85", "#8d9297", "#a0a4a7"][min(5, max(0, floor((value - 52) / 20)))];
}

// Fit the roof profiles the renderer can actually draw. Trim chimney and
// antenna returns in the second pass, but test errors over the full sample.
function fit(points, a, b, ground, rectangular) {
  const results = [];
  function test(shape, turn, profile, width) {
    const data = points.map((p) => ({ t: profile(p), h: p.z - ground }));
    let top = shape ? 0 : rank(data.map((p) => p.h)), rise = 0;
    const delta = ({ t, h }) => abs(h - top + rise * t);
    if (shape) {
      let use = data;
      for (let pass = 0; pass < 2; pass++) {
        let st = 0, sh = 0, stt = 0, sth = 0;
        for (const { t, h } of use) { st += t; sh += h; stt += t * t; sth += t * h; }
        const n = use.length, spread = stt - st * st / n;
        if (spread < n * 0.025) return;
        rise = (st * sh / n - sth) / spread;
        top = (sh + rise * st) / n;
        if (pass === 0) {
          const limit = max(0.55, rank(data.map(delta), 0.8));
          use = data.filter((p) => delta(p) <= limit);
        }
      }
      if (rise < 1.05 || rise > min(9, width * 0.8) || top - rise < 1.9) return;
    }
    const errors = data.map(delta), median = rank(errors), tail = rank(errors, 0.85);
    if (median > (shape ? 0.32 : 0.18) || tail > (shape ? 0.72 : 0.4)) return;
    results.push({ shape, turn, top: round(top * 2), rise: round(rise * 2), score: median + tail / 2 });
  }
  test(0, 0, () => 0);
  if (rectangular && points.length >= 40) {
    for (const [k, d] of [["x", a], ["y", b]]) {
      const along = points.map((p) => p[k]);
      if (rank(along, 0.12) > -0.5 || rank(along, 0.88) < 0.5) continue;
      test(3, k === "x" ? 1 : 0, (p) => abs(p[k]), d.span / 2);
      for (const sign of [-1, 1]) {
        const bearing = round(Math.atan2(sign * d.dx, sign * d.dy) * 180 / Math.PI);
        test(4, (bearing + 360) % 360, (p) => (1 + sign * p[k]) / 2, d.span / 2);
      }
    }
    const ratio = a.span / b.span;
    if (points.length >= 65 && rectangular > 0.95)
      test(1, 0, (p) => max(abs(p.y), ratio > 1.4 ? 1 - (1 - abs(p.x)) * ratio : abs(p.x)), b.span / 2);
  }
  results.sort((a, b) => a.score - b.score);
  if (results.length > 1 && results[1].score < results[0].score + 0.045) return;
  return results[0];
}

// Process the city one square at a time. A roof crossing a tile boundary
// needs both sides of the seam. Keep only the last few squares in memory.
export function surveyor(center) {
  const { from } = project(center), tiles = new Map();
  const grid = (p) => { const { lat, lon } = from(p); return lambert93(lat, lon); };
  const cell = (e, n) => [429400 + size * floor((e - 429400) / size), 6710900 + size * floor((n - 6710900) / size)];
  const square = (ring) => cell(...grid(ring[0])).join(",");
  async function measure(ring) {
    const [a, b] = axes(ring);
    if (!b.span) return {};
    const all = samples(ring, a, b, grid);
    let tile, last;
    for (const p of all) {
      const [x, y] = cell(p.e, p.n), key = x * 1e5 + y;
      if (key !== last) {
        tile = tiles.get(key);
        if (!tile) {
          const z = await survey(x, y, "MNS"), g = await survey(x, y, "MNT"), rgb = await survey(x, y, "photo");
          tile = { z, g, rgb };
        }
        tiles.delete(key);
        tiles.set(key, tile);
        if (tiles.size > 6) tiles.delete(tiles.keys().next().value);
        last = key;
      }
      p.z = tile.z(p.e, p.n);
      p.g = tile.g(p.e, p.n);
      p.rgb = tile.rgb(p.e, p.n);
    }
    const good = all.filter((p) => p.g > 0 && p.g < 100 && p.z >= p.g + 1.8 && p.z < 150);
    if (good.length < max(12, 0.8 * all.length)) return {};
    const ground = rank(good.map((p) => p.g)), height = rank(good.map((p) => p.z)) - ground;
    const rect = 4 * area(ring) / (a.span * b.span);
    const regular = rect >= 0.86 && b.span >= 7 && a.span <= 140 && ring.length <= 20;
    return { height, colour: paint(good), roof: fit(good, a, b, ground, regular ? rect : 0) };
  }
  return { square, measure };
}
