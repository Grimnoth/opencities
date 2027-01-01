// node --experimental-strip-types site/scripts/art/england-roof-repair.mjs places/gb/hastings [--write]
// Pass all affected English folders together to share squares. Output per
// repair: folder, part index, map id, old top/rise, new top/rise (half metres),
// number of valid cells and 2022 Environment Agency composite square names.
// Read each 5 km survey square once. Keep only the cells under damaged parts.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";
import sharp from "sharp";
import { gridder, squareOf, TILE } from "../../../packages/opencities/src/builder/england.mjs";
import { boxOf, inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { filesIn } from "../../../packages/opencities/src/builder/poland.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";

const tiles = new Map(), towns = new Map();
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const cache = ".cache/roof-cells";
function collectFootprints(dir, grid) {
  const { center, region } = read(`${dir}/place.json`);
  if (region !== "England") throw new Error(`Not an English survey: ${dir}`);
  const { from } = project(center), scene = read(`${dir}/scene.json`);
  const ground = groundOf(scene.hills);
  const stacked = new Set(scene.parts.filter((p) => p[1] > 0).map((p) => p[8]));
  const at = (x, y) => { const { lat, lon } = from([x * 2, y * 2]); return grid(lat, lon); };
  const roofs = [];
  towns.set(dir, roofs);
  for (const [index, p] of scene.parts.entries()) {
    if (p[1] !== 0 || ![1, 3, 4].includes(p[2]) || p[3] <= p[0]) continue;
    const ring = [];
    for (let i = 10; i < p.length; i += 2) ring.push([p[i] / 2, p[i + 1] / 2]);
    const roof = { index, p, ring, stacked: stacked.has(p[8]), cells: [], tiles: new Set() };
    roofs.push(roof);
    // Invert the local map-to-grid transform so each pixel centre is counted once.
    const [x, y] = ring[0], [e, n] = at(x, y), [a, b] = at(x + 1, y), [c, d] = at(x, y + 1);
    const det = (a - e) * (d - n) - (b - n) * (c - e);
    const [west, south, east, north] = boxOf(ring.map(([u, v]) => at(u, v)));
    for (let i = Math.floor(west); i < east; i++) for (let j = Math.floor(south); j < north; j++) {
      const de = i + 0.5 - e, dn = j + 0.5 - n;
      const u = x + (de * (d - n) - dn * (c - e)) / det, v = y + (dn * (a - e) - de * (b - n)) / det;
      if (!inside([u, v], ring)) continue;
      const name = squareOf(i, j), k = (TILE - 1 - j % TILE) * TILE + i % TILE;
      roof.tiles.add(name);
      if (!tiles.has(name)) tiles.set(name, []);
      tiles.get(name).push({ roof, u, v, k });
    }
  }
  const bases = new Map(roofs.map(({ p }) => [p[8], []]));
  for (const p of scene.parts) {
    const base = bases.get(p[8]);
    if (!base) continue;
    for (let i = 10; i < p.length; i += 2) base.push(ground(p[i] / 2, -p[i + 1] / 2) + scene.hills.low);
  }
  for (const roof of roofs) {
    const base = bases.get(roof.p[8]);
    roof.datum = base.reduce((a, b) => a + b, 0) / base.length;
  }
}

async function layer(name, kind, keys) {
  const url = `https://environment.data.gov.uk/tiles/collections/survey/lidar_composite_${kind}/2022/1/${name}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(600000) });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const tif = filesIn(bytes).find((f) => /\.tiff?$/i.test(f.name));
  if (!tif) throw new Error(`Missing TIFF in ${url}`);
  const { data, info } = await sharp(tif.read()).toColourspace("b-w").raw({ depth: "float" }).toBuffer({ resolveWithObject: true });
  if (info.width !== TILE || info.height !== TILE || info.channels !== 1) throw new Error(url);
  return keys.map((k) => Math.round(data.readFloatLE(k * 4) * 1000) / 1000);
}

const worst = (cells) => Math.max(...cells.map(({ roof: { p } }) => p[3] - p[0]));
async function collect([name, cells]) {
  const file = `${cache}/${name}.json`, values = existsSync(file) ? read(file) : {};
  const keys = [...new Set(cells.map(({ k }) => k))].filter((k) => !values[k]);
  if (keys.length) {
    if (process.argv.includes("--cached")) throw new Error(`Incomplete cached survey ${name}`);
    console.error(name, keys.length, tiles.size);
    const layers = [];
    for (const kind of ["last_return_dsm", "dtm"]) {
      for (let attempt = 1; ; attempt++) {
        try {
          layers.push(await layer(name, kind, keys));
          break;
        } catch (e) {
          if (attempt >= 4) throw e;
          console.error(name, kind, e.message);
          await pause(15000 * attempt);
        }
      }
    }
    const [top, base] = layers;
    keys.forEach((k, i) => { values[k] = [top[i], base[i]]; });
    writeFileSync(file, JSON.stringify(values));
  }
  for (const { roof, u, v, k } of cells) {
    const [z, ground] = values[k];
    if (z > -50 && z < 1400 && ground > -50 && ground < 1400) roof.cells.push([u, v, z, ground]);
    else roof.incomplete = true;
  }
}

function median(values) {
  values.sort((a, b) => a - b);
  return (values[(values.length - 1) >> 1] + values[values.length >> 1]) / 2;
}

// Distance down the packed roof, from zero at the ridge to one at the gutter.
// Use the same longest-wall and short-ridge convention as engine/parts.ts.
function profile(ring, kind, turn) {
  const edges = ring.map(([x, y], i) => {
    const [a, b] = ring[(i + 1) % ring.length];
    return [a - x, b - y];
  });
  const [dx, dy] = edges.sort((a, b) => Math.hypot(...b) - Math.hypot(...a))[0];
  const bearing = turn * Math.PI / 180;
  function axis(x, y) {
    const dot = ([u, v]) => u * x + v * y;
    const values = ring.map(dot), low = Math.min(...values), span = Math.max(...values) - low;
    return { span, fraction: (p) => (dot(p) - low) / span };
  }
  if (kind === 4) return axis(Math.sin(bearing), Math.cos(bearing)).fraction;
  const along = axis(dx, dy), across = axis(-dy, dx);
  const [length, width] = (across.span > along.span) !== (turn === 1) ? [across, along] : [along, across];
  const side = (p) => Math.abs(2 * width.fraction(p) - 1);
  if (kind === 3) return side;
  const ratio = length.span > 1.4 * width.span ? length.span / width.span : 1;
  return (p) => Math.max(side(p), 1 - ratio * (1 - Math.abs(2 * length.fraction(p) - 1)));
}

// A slope through ground returns often points across the real pitch. Recover
// its bearing from the surface, not the ground-normalized heights on a hill.
function plane(points) {
  const [x, y, z] = [0, 1, 2].map((i) => points.reduce((sum, p) => sum + p[i], 0) / points.length);
  let xx = 0, xy = 0, yy = 0, xz = 0, yz = 0;
  for (const [u, v, h] of points) {
    xx += (u - x) ** 2;
    xy += (u - x) * (v - y);
    yy += (v - y) ** 2;
    xz += (u - x) * (h - z);
    yz += (v - y) * (h - z);
  }
  const det = xx * yy - xy * xy;
  if (det < 1e-6) return;
  const a = (yy * xz - xy * yz) / det, b = (xx * yz - xy * xz) / det;
  if (Math.hypot(a, b) > 1.25) return;
  return { turn: (Math.round(Math.atan2(-a, -b) * 180 / Math.PI) + 360) % 360,
    error: ([u, v, h]) => Math.abs(h - z - a * (u - x) - b * (v - y)) };
}

function measuredSlope({ ring, cells, stacked, p }) {
  const points = cells.filter((c) => c[2] - c[3] > 1.5);
  if (points.length < 12) return;
  // Fit the main face despite isolated chimney, wall or ground returns. Use
  // spaced triplets, then refit on all cells that agree with the best plane.
  let best = [];
  const sample = points.filter((_, i) => i % Math.ceil(points.length / 16) === 0);
  for (let i = 0; i < sample.length; i++) for (let j = 0; j < i; j++) for (let k = 0; k < j; k++) {
    const model = plane([sample[i], sample[j], sample[k]]);
    if (!model) continue;
    const close = points.filter((c) => model.error(c) < 0.45);
    if (close.length > best.length) best = close;
  }
  if (best.length < 10 || best.length < cells.length * 0.6) return;
  const model = plane(best);
  if (!model) return;
  const down = profile(ring, 4, model.turn);
  const along = profile(ring, 4, model.turn + 90);
  for (const axis of [down, along]) {
    const positions = best.map(axis);
    if (Math.min(...positions) > 0.25 || Math.max(...positions) < 0.75) return;
  }
  const ground = median(cells.map((c) => c[3]));
  const xs = best.map(down), mean = xs.reduce((s, x) => s + x, 0) / best.length;
  const rise = best.reduce((s, c, i) => s - (xs[i] - mean) * (c[2] - ground), 0) / xs.reduce((s, x) => s + (x - mean) ** 2, 0);
  const top = median(best.map((c, i) => c[2] - ground + rise * xs[i]));
  if (rise < 0.4 || top - rise < 1.5 || (stacked && Math.abs(top - p[0] / 2) > 0.35)) return;
  if (Math.abs(top - p[0] / 2) > 1 && (best.length < 16 || best.length < cells.length * 0.75)) return;
  const peak = Math.abs(top - p[0] / 2) <= 0.35 ? p[0] : Math.round(top * 20) / 10;
  if (peak / 2 - rise < 1.5) return;
  return { turn: model.turn, top: peak, rise: Math.round(rise * 20) / 10 };
}

function fit({ p, ring, cells, stacked }) {
  const turn = p[4];
  if (cells.length < 12) return;
  const down = profile(ring, p[2], turn), ground = median(cells.map((c) => c[3]));
  const points = cells.filter((c) => c[2] - c[3] > 1.5).map((c) => [down(c), c[2] - ground]);
  if (points.length < cells.length * 0.65) return;
  // The middle height in each strip discounts chimney and adjacent-wall returns.
  const strips = Array.from({ length: 4 }, (_, i) => points.filter(([x]) => Math.floor(4 * x) === i));
  if (strips.some((s) => s.length < 2)) return;
  const levels = strips.map((s) => [median(s.map(([x]) => x)), median(s.map(([, z]) => z))]);
  const slopes = levels.flatMap(([x, z], i) => levels.slice(i + 1).map(([u, h]) => (z - h) / (u - x)));
  const rise = median(slopes), top = median(levels.map(([x, z]) => z + x * rise));
  const old = p[0] / 2;
  if (rise < 0.4 || top - rise < 1.5) return;
  if (levels.some(([x, z]) => Math.abs(z - top + x * rise) > 0.5)) return;
  const good = points.filter(([x, z]) => Math.abs(z - top + x * rise) <= 0.65);
  if (good.length < cells.length * 0.65) return;
  // A bad plane can put even the ridge underground. Require stronger support
  // before moving it, and never move an interface to another storey.
  const move = Math.abs(top - old) > 0.35;
  if (move && (stacked || good.length < 16 || good.length < cells.length * 0.8)) return;
  if (!move && old - rise < 1.5) return;
  return { turn, rise: Math.round(rise * 20) / 10, top: move ? Math.round(top * 20) / 10 : p[0] };
}

// Narrow wings may have too few rows for four strips. Keep both ridge and
// bearing if measured returns support them all the way down to the eave.
function fixedRidge({ p, ring, cells, datum }) {
  if (cells.length < 12) return;
  const down = profile(ring, 4, p[4]);
  const samples = cells.filter((c) => c[2] - c[3] > 1.5).map((c) => [down(c), p[0] / 2 - c[2] + datum]);
  const slopes = samples.filter(([x]) => x > 0.25).map(([x, z]) => z / x);
  if (slopes.length < 6) return;
  const rise = median(slopes);
  if (rise < 0.4 || p[0] / 2 - rise < 1.5) return;
  const good = samples.filter(([x, z]) => Math.abs(z - rise * x) < 0.55);
  if (good.length < 10 || good.length < cells.length * 0.6) return;
  if ([0, 1, 2].some((i) => good.filter(([x]) => Math.floor(3 * x) === i).length < 2)) return;
  return { top: p[0], rise: Math.round(rise * 20) / 10, turn: p[4] };
}

function fitted(roof) {
  if (roof.incomplete || !roof.cells.length || !Number.isFinite(roof.datum)) return;
  // A false hill needs a terrain repair, not a taller building on top of it.
  if (Math.abs(roof.datum - median(roof.cells.map((c) => c[3]))) > 1) return;
  const result = fit(roof) ?? (roof.p[2] === 4 ? measuredSlope(roof) ?? fixedRidge(roof) : undefined);
  if (!result) return;
  const down = profile(roof.ring, roof.p[2], result.turn);
  const errors = roof.cells.map((c) => Math.abs(c[2] - roof.datum - (result.top - result.rise * down(c)) / 2));
  if (errors.filter((e) => e <= 0.65).length < errors.length * 0.6) return;
  return result;
}

// A doubled-back edge can project the roof tens of metres past its last
// return. Only discard a spike narrower than a survey cell whose removal
// leaves every sampled cell inside the footprint.
export function reconstruct(roof) {
  const original = fitted(roof);
  if (original || roof.p[2] !== 4) return original;
  const ring = roof.ring.slice();
  if (ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1]) ring.pop();
  for (let i = 0; i < ring.length; i++) {
    const [x, y] = ring[i], [a, b] = ring[(i + 1) % ring.length], [c, d] = ring[(i + ring.length - 1) % ring.length];
    const cross = Math.abs((x - a) * (y - d) - (y - b) * (x - c));
    const dot = (x - a) * (x - c) + (y - b) * (y - d);
    if (dot <= 0 || cross > 0.06 * dot || cross > 0.08 * roof.cells.length) continue;
    if (cross > 0.5 * Math.max(Math.hypot(x - a, y - b), Math.hypot(x - c, y - d))) continue;
    const trimmed = ring.filter((_, j) => j !== i);
    if (trimmed.length < 3 || !roof.cells.every((c) => inside(c, trimmed))) continue;
    const result = fitted({ ...roof, ring: trimmed });
    if (result) return { ...result, outline: trimmed.flat().map((v) => v * 2) };
  }
}

function update(dir, roofs, failed) {
  const file = `${dir}/scene.json`, changed = [];
  for (const roof of roofs) {
    if ([...roof.tiles].some((t) => failed.has(t))) continue;
    const result = reconstruct(roof);
    if (result) {
      console.log(dir, roof.index, roof.p[9], roof.p[0], roof.p[3], result.top, result.rise, roof.cells.length, [...roof.tiles].join(","));
      changed.push({ ...roof, ...result });
    }
  }
  console.log(dir, changed.length, "of", roofs.length);
  if (!changed.length || !process.argv.includes("--write")) return;
  const text = readFileSync(file, "utf8"), scene = JSON.parse(text);
  for (const { index, rise, top, turn, outline } of changed) {
    scene.parts[index][0] = top;
    scene.parts[index][3] = rise;
    scene.parts[index][4] = turn;
    if (outline) scene.parts[index].splice(10, Infinity, ...outline);
  }
  writeFileSync(file, JSON.stringify(scene) + text.slice(text.trimEnd().length));
}

if (import.meta.filename === process.argv[1]) {
  const grid = await gridder(), failed = new Set();
  mkdirSync(cache, { recursive: true });
  for (const dir of process.argv.slice(2).filter((s) => s !== "--write" && s !== "--cached")) collectFootprints(dir, grid);
  for (const entry of [...tiles].sort((a, b) => worst(b[1]) - worst(a[1]))) {
    try { await collect(entry); }
    catch (e) {
      console.error(entry[0], e);
      failed.add(entry[0]);
      process.exitCode = 1;
    }
  }
  for (const [dir, roofs] of towns) update(dir, roofs, failed);
}
