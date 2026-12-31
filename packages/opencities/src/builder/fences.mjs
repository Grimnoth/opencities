// Fences and walls. `npm run new` runs this, and `npm run fences` reads them again. It writes only fences.json, so nothing else about a place changes.
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { kindOf, KINDS, LIMITS, paintOf, PLAIN, RETAINS, usualOf } from "../engine/fence-kinds.mjs";
import { pack } from "../engine/garden-kinds.mjs";
import { filled, metersIn } from "./gardens.mjs";
import { project, simplify } from "./geo.mjs";
import { overpass, RECENT } from "./net.mjs";

/** Everything on the map that can be a fence or a wall. `kindOf` decides. */
export const BARRIERS = "^(fence|wall|retaining_wall|city_wall|stone_wall|dry_stone_wall|guard_rail|handrail|railing|jersey_barrier|cable_barrier|wire_fence|wood_fence|chain_link|hoarding)$";
const FILTERS = [`way["barrier"~"${BARRIERS}"]`], OPEN = "^(gate|lift_gate|swing_gate|sliding_gate|sliding_beam|kissing_gate|hampshire_gate|wicket_gate|entrance|toll_booth|turnstile|full-height_turnstile|stile|cattle_grid|bollard|cycle_barrier|motorcycle_barrier|chain|sally_port|border_control|bump_gate|gap|opening|door|archway|horse_stile|lych_gate|city_gate|ticket_barrier)$";
/** How wide an opening is, in meters: for a car, and for people. */
const WIDE = 4.4, NARROW = 1.6, DRIVEN = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|service|living_street|track|road|busway)/;
/** Less than this, and nobody fits through. `THICK` is the most that a solid wall with a gate in it measures from side to side. */
const FITS = 1.2, THICK = 4;
/** Shorter than this, what is left between two gates is only a post. */
const SHORT = 0.5;

/** Cuts openings out of a line. Each one has its middle, in meters from the start, and half its width. */
export function cut(line, holes) {
  if (!holes.length) return [line];
  const ends = [0];
  for (let i = 1; i < line.length; i++) ends.push(ends[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const total = ends.at(-1), at = (d) => { let i = 1; while (i < line.length - 1 && ends[i] < d) i++; const t = (d - ends[i - 1]) / (ends[i] - ends[i - 1] || 1); return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]; };
  const out = [], keep = (a, b) => { if (b - a >= SHORT) out.push([at(a), ...line.filter((_, i) => ends[i] > a + 0.01 && ends[i] < b - 0.01), at(b)]); };
  let from = 0;
  for (const [mid, half] of [...holes].sort((a, b) => a[0] - a[1] - (b[0] - b[1]))) { keep(from, Math.min(total, mid - half)); from = Math.max(from, mid + half); }
  keep(from, total);
  return out;
}
const inside = (ring, [x, y]) => { let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) is = !is; } return is; };
/** The spot across from one on the outline of a wall, or nothing where the wall is thicker than `THICK`. */
function across(ring, i) {
  const n = ring.length, p = ring[i], a = ring[(i + n - 1) % n], b = ring[(i + 1) % n], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let [nx, ny] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long], best = THICK;
  if (!inside(ring, [p[0] + nx * 0.05, p[1] + ny * 0.05])) [nx, ny] = [-nx, -ny];
  if (!inside(ring, [p[0] + nx * 0.05, p[1] + ny * 0.05])) return;
  for (let j = 0; j < n; j++) {
    const [cx, cy] = ring[j], ex = ring[(j + 1) % n][0] - cx, ey = ring[(j + 1) % n][1] - cy, det = nx * ey - ny * ex;
    if (j === i || (j + 1) % n === i || Math.abs(det) < 1e-9) continue;
    const t = ((cx - p[0]) * ey - (cy - p[1]) * ex) / det, u = ((cx - p[0]) * ny - (cy - p[1]) * nx) / det;
    if (t > 0.05 && t < best && u >= 0 && u <= 1) best = t;
  }
  return best < THICK ? [p[0] + nx * best, p[1] + ny * best] : undefined;
}
/** Cuts ways through a wall that is drawn by its outline. Each one runs from one spot on the outline to another. `ring` doesn't repeat its first corner. */
export function passages(ring, ways) {
  let rings = [ring];
  for (const [a, b, wide] of ways) rings = rings.flatMap((r) => {
    const place = (p) => { for (let i = 0; i < r.length; i++) { const [cx, cy] = r[i], dx = r[(i + 1) % r.length][0] - cx, dy = r[(i + 1) % r.length][1] - cy, t = Math.max(0, Math.min(1, ((p[0] - cx) * dx + (p[1] - cy) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(cx + dx * t - p[0], cy + dy * t - p[1]) < 0.02) return i + t; } };
    let from = place(a), to = place(b);
    if (from === undefined || to === undefined || from === to) return [r];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, off = (p) => Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / long;
    /** The outline from one end of the passage to the other, less what stands in it. */
    const side = (p, i, q, j) => {
      if (j <= i) j += r.length;
      let line = [p];
      for (let k = Math.floor(i) + 1; k < j; k++) line.push(r[k % r.length]);
      line.push(q);
      for (let end = 0; end < 2; end++) {
        const k = line.findIndex((c) => off(c) >= wide / 2);
        if (k < 0) return [];
        const c = line[k - 1], d = line[k], t = c ? (wide / 2 - off(c)) / (off(d) - off(c) || 1) : 0;
        line = [c ? [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t] : d, ...line.slice(k)].reverse();
      }
      return line.length > 2 ? [line] : [];
    };
    return [...side(a, from, b, to), ...side(b, to, a, from)];
  });
  return rings;
}
/** Where a path crosses a fence, as meters along the fence. */
function crossed(line, paths) {
  const holes = [];
  let from = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], dx = line[i][0] - ax, dy = line[i][1] - ay, long = Math.hypot(dx, dy);
    for (const [px, py, qx, qy, wide] of paths(line[i - 1], line[i])) {
      const ex = qx - px, ey = qy - py, det = dx * ey - dy * ex;
      if (Math.abs(det) < 1e-9) continue;
      const t = ((px - ax) * ey - (py - ay) * ex) / det, u = ((px - ax) * dy - (py - ay) * dx) / det;
      // A path that runs along a fence crosses it at a flat angle, and is no way through.
      if (t < 0 || t > 1 || u < 0 || u > 1 || Math.abs(det) < 0.35 * long * Math.hypot(ex, ey)) continue;
      holes.push([from + t * long, Math.max(NARROW, wide + 0.6) / 2]);
    }
    from += long;
  }
  return holes;
}
/** Pieces of path, found by where they are. `walks` are lines of [width, east, north, ...] in half meters. */
function pathsOf(walks) {
  const CELL = 40, cells = new Map(), each = (a, b, c, d, on) => { for (let i = Math.floor(Math.min(a, c) / CELL); i <= Math.floor(Math.max(a, c) / CELL); i++) for (let j = Math.floor(Math.min(b, d) / CELL); j <= Math.floor(Math.max(b, d) / CELL); j++) on(`${i},${j}`); };
  for (const [wide, ...l] of walks) for (let i = 2; i + 1 < l.length; i += 2) { const p = [l[i - 2] / 2, l[i - 1] / 2, l[i] / 2, l[i + 1] / 2, wide]; each(p[0], p[1], p[2], p[3], (k) => cells.get(k)?.push(p) ?? cells.set(k, [p])); }
  return ([a, b], [c, d]) => { const out = new Set(); if (cells.size) each(a, b, c, d, (k) => { for (const p of cells.get(k) ?? []) out.add(p); }); return out; };
}

/** How far a house is from a garden fence, at most, in meters. A line with fewer than a fifth of its spots that close stands in the open. `buildings` are the outlines in scene.json. */
const YARD = 30;
function openOf(buildings) {
  const cells = new Map(), key = (x, y) => `${Math.floor(x / YARD)},${Math.floor(y / YARD)}`;
  const spots = (l, step) => l.slice(1).flatMap(([x, y], i) => { const [a, b] = l[i], n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / step)); return Array.from({ length: n }, (_, k) => [a + ((x - a) * k) / n, b + ((y - b) * k) / n]); });
  for (const [, , ...l] of buildings) { const ring = []; for (let i = 0; i + 1 < l.length; i += 2) ring.push([l[i] / 2, l[i + 1] / 2]); for (const p of spots([...ring, ring[0]], 15)) { const k = key(...p); cells.get(k)?.push(p) ?? cells.set(k, [p]); } }
  const housed = ([x, y]) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of cells.get(key(x + i * YARD, y + j * YARD)) ?? []) if (Math.hypot(p[0] - x, p[1] - y) < YARD) return true; return false; };
  return (line) => { if (!cells.size) return false; const all = spots(line, 15); return all.filter(housed).length < all.length / 5; };
}

/** What the map says is fenced or walled, in order of its map id. `walks` are the place's paths. `skip` holds the ids that a 3D model already draws. */
export function fencesFrom(elements, { center, reach }, { walks = [], skip = new Set(), buildings = [] } = {}) {
  const { exact: to, from } = project(center), out = new Map(), ways = new Map(), open = new Map(), goes = new Map(), paths = pathsOf(walks), inOpen = openOf(buildings), gate = new RegExp(OPEN), on = ([x, y]) => Math.max(Math.abs(x), Math.abs(y)) <= reach;
  const opening = (node, wide) => open.set(node, Math.max(open.get(node) ?? 0, wide));
  for (const e of elements) {
    const { type, id, tags: t = {} } = e;
    if (type === "node" && (gate.test(t.barrier ?? "") || (t.entrance && t.entrance !== "no"))) opening(id, metersIn(t["maxwidth:physical"] ?? t.width ?? t.maxwidth, [0.6, 20]) ?? (/^(lift_gate|swing_gate|sliding_gate|sliding_beam|toll_booth|cattle_grid|border_control|sally_port)$/.test(t.barrier) ? WIDE : NARROW));
    // A road or a path that shares a corner with a fence goes through it there.
    else if (type === "way" && t.highway && !t.barrier) for (const n of e.nodes ?? []) { opening(n, DRIVEN.test(t.highway) ? WIDE : NARROW); goes.set(n, [...(goes.get(n) ?? []), e.nodes]); }
    else if (type === "way" && t.barrier) ways.set(id, e);
  }
  for (const [id, { tags: t, geometry, nodes = [] }] of ways) {
    // What stands on a roof, a bridge or below the street isn't on the ground.
    if (skip.has(`w${id}`) || t.indoor === "yes" || t.tunnel || (t.bridge && t.bridge !== "no") || t.building || /^(roof|rooftop|indoor|underground)$/.test(t.location ?? "") || Number(t.layer) || Number(t.level) > 0 || t.ruins === "yes") continue;
    const kind = kindOf(t);
    if (!kind || !(geometry?.length > 1)) continue;
    const spots = geometry.map((p) => p && to(p).map((v) => v / 2));
    if (!spots.some((p) => p && on(p))) continue;
    if (spots.some((p) => !p)) { // Its far end lies outside of what was downloaded.
      for (let i = spots.length - 1; i >= 0; i--) if (!spots[i]) { spots.splice(i, 1); nodes.length && nodes.splice(i, 1); }
      if (spots.length < 2) continue;
    }
    const closed = spots.length > 3 && spots[0][0] === spots.at(-1)[0] && spots[0][1] === spots.at(-1)[1], area = closed && filled(spots.slice(0, -1), t);
    const high = metersIn(t.height ?? t.est_height, LIMITS.high) ?? (t.barrier === "retaining_wall" ? RETAINS : /knee/.test(t.fence_type ?? "") ? 0.5 : 0), wide = area ? -1 : metersIn(t.width, LIMITS.wide) ?? 0;
    // People fit through between the ends of a thick wall too.
    const thick = wide > 0 ? wide : KINDS[kind]?.wide ?? (kind === "wall" || kind === "retaining" ? 0.5 : 0.1), gap = (w) => Math.max(FITS, w) + thick;
    let lines = [spots];
    if (area) {
      const ring = spots.slice(0, -1), cuts = [], done = new Set();
      ring.forEach((p, i) => { for (const line of goes.get(nodes[i]) ?? []) { // A path that comes in here and goes out over there.
        const j = nodes.indexOf(line.slice(line.indexOf(nodes[i]) + 1).find((n) => nodes.includes(n))), q = ring[j], apart = Math.abs(i - j);
        if (!q || apart < 2 || apart === ring.length - 1 || !inside(ring, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])) continue;
        cuts.push([p, q, gap(open.get(nodes[i]))]); done.add(i).add(j);
      } });
      ring.forEach((p, i) => { const w = open.get(nodes[i]), q = w && !done.has(i) && across(ring, i); if (q) cuts.push([p, q, gap(w)]); });
      lines = passages(ring, cuts).map((l) => [...l, l[0]]);
    } else {
      const holes = crossed(spots, paths).map(([at, half]) => [at, half + thick / 2]);
      let along = 0;
      spots.forEach((p, i) => { if (i) along += Math.hypot(p[0] - spots[i - 1][0], p[1] - spots[i - 1][1]); const w = open.get(nodes[i]); if (w) holes.push([along, gap(w) / 2]); });
      // An opening where a closed line begins also takes from its end.
      if (closed) for (const [at, half] of [...holes]) { if (at - half < 0) holes.push([along + at, half]); if (at + half > along) holes.push([at - along, half]); }
      lines = cut(spots, holes);
    }
    const kept = lines.filter((l) => l.some(on)).map((l) => simplify(l, 0.12)).map((l) => (area ? l.slice(0, -1) : l)).filter((l) => l.length >= (area ? 3 : 2)).map((l) => pack(l.map(([x, y]) => { const p = from([x * 2, y * 2]); return [p.lat, p.lon]; })));
    if (kept.length) out.set(id, [`w${id}`, kind === "fence" && inOpen(spots) ? "field" : kind, high, wide, paintOf(t) ?? 0, ...kept]);
  }
  return [...out].sort((a, b) => a[0] - b[0]).map(([, f]) => f);
}

/** The fences and walls that a place's own 3D models already draw. A model lists them in `fences`. */
export const drawnBy = (models) => new Set(models.flatMap((m) => m.fences ?? []));

/** Writes `fences.json`. `extract` is a downloaded map, which saves asking at all, and `read` another way to get the same. */
export async function addFences(folder, say, { extract, read, day = new Date().toISOString().slice(0, 10) } = {}) {
  const json = (f) => (existsSync(join(folder, f)) ? JSON.parse(readFileSync(join(folder, f), "utf8")) : undefined), place = json("place.json"), file = join(folder, "fences.json"), [lat, lon] = place.center;
  const dLat = place.reach / 111320, dLon = dLat / Math.cos((lat * Math.PI) / 180), edges = [lat - dLat, lon - dLon, lat + dLat, lon + dLon], box = edges.map((n) => n.toFixed(5)).join(",");
  const found = read ? await read(edges) : extract ? (await import("./extract.mjs")).readExtract(extract, [[...FILTERS, 'way["highway"]', `node["barrier"~"${OPEN}"]`, 'node["entrance"]']], edges)[0]
    : await overpass(`[out:json][timeout:180];way["barrier"~"${BARRIERS}"](${box})->.f;.f out body geom;node(w.f)->.n;(node.n["barrier"];node.n["entrance"];);out body;way(bn.n)["highway"];out body;`, { maxAge: RECENT });
  const models = existsSync(join(folder, "models")) ? readdirSync(join(folder, "models")).filter((f) => f.endsWith(".json")).map((f) => json(`models/${f}`)) : [], paths = json("street.json")?.paths, fences = fencesFrom(found, place, { walks: paths ? [...(paths.walk ?? []), ...(paths.cycles ?? [])] : [], skip: drawnBy(models), buildings: json("scene.json")?.buildings });
  if (!fences.length) { if (existsSync(file)) rmSync(file); return say(`Fences: the map has no fences or walls in ${place.name}.`); }
  const usual = usualOf(found.map((e) => e.tags ?? {}));
  writeFileSync(file, `{"source":"${SOURCE}","license":"${LICENSE}","read":"${day}",${Object.keys(usual).length ? `"usual":${JSON.stringify(usual)},` : ""}"fences":[\n${fences.map((p) => JSON.stringify(p)).join(",\n")}\n]}\n`);
  const plain = fences.filter((f) => PLAIN.includes(f[1])).length;
  say(`Fences: ${fences.length} fences and walls in ${place.name}. The map says what ${fences.length - plain} of them are made of.`);
}

const SOURCE = "OpenStreetMap contributors", LICENSE = "ODbL";
const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** What is wrong with a `fences.json`. */
export function checkFences({ source, license, read, usual = {}, fences, ...more }, { center, reach }, unpack) {
  // Nobody reads these files by eye, so nothing but what the command writes may stand in them.
  if (source !== SOURCE || license !== LICENSE || Object.keys(more).length || !DAY.test(read ?? "") || !Array.isArray(fences) || !Object.entries(usual).every(([k, v]) => PLAIN.includes(k) && Object.hasOwn(KINDS, v))) return ["must be made with npm run fences"];
  const bad = [], ids = new Set(), { exact } = project(center), within = (v, [least, most]) => v === 0 || (v >= least && v <= most);
  for (const [id, kind, high, wide, paint, ...lines] of fences) {
    const say = (m) => bad.push(`${id}: ${m}`);
    if (!/^w\d{1,15}$/.test(id ?? "") || ids.has(id)) say("needs its own map id");
    ids.add(id);
    if (!(PLAIN.includes(kind) || Object.hasOwn(KINDS, kind)) || !within(high, LIMITS.high) || !(wide === -1 || within(wide, LIMITS.wide)) || !(paint === 0 || /^#[0-9a-f]{6}$/.test(paint))) { say("has a kind, a size or a color we don't use"); continue; }
    if (!lines.length || !lines.every((l) => Array.isArray(l) && l.length >= (wide < 0 ? 6 : 4) && l.length % 2 === 0 && l.every(Number.isInteger))) { say("needs lines of two or more corners"); continue; }
    const far = lines.map((l) => unpack(l).map(([lat, lon]) => Math.max(...exact({ lat, lon }).map(Math.abs)) / 2));
    if (far.some((l) => Math.min(...l) > reach + 5)) say("is outside this map");
  }
  return bad;
}
