// Reads roofs from IGN's laser scan of France (LiDAR HD), and turns each part of one into a section of a contributed building.
// Cognac's quays were shaped this way first, by cybrtheque in cognac.mjs. This is the same method for any box, so that one script can shape landmarks all over a city.
import { createHash } from "node:crypto";
import fs from "node:fs";
import sharp from "sharp";
import { lambert93 } from "../../../packages/opencities/src/builder/france.mjs";

const TILE = "#b5714f", OLD = "#96604a", SLATE = "#6d7176", PALE = "#b3afa5";
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1], round = (v) => Math.round(v * 10) / 10;
const inside = ([x, y], ring) => { let yes = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) yes = !yes; } return yes; };
export { middle, round };

/** The scan, the aerial photo and the map's outlines inside a box of [south, west, north, east]. */
/** A download, kept in .cache so that drawing again is quick and doesn't ask the servers twice. */
async function kept(url) {
  const folder = new URL("../../../.cache/scans/", import.meta.url), file = new URL(createHash("sha1").update(url).digest("hex"), folder); if (fs.existsSync(file)) return fs.readFileSync(file);
  for (let i = 0; ; i++) { try { const r = await fetch(url, { headers: { "User-Agent": "opencities-builder" }, signal: AbortSignal.timeout(40_000) }); if (!r.ok) throw new Error(`${new URL(url).hostname}: ${r.status}`); const b = Buffer.from(await r.arrayBuffer()); fs.mkdirSync(folder, { recursive: true }); fs.writeFileSync(file, b); return b; } catch (e) { if (i > 1) throw e; await new Promise((go) => setTimeout(go, 1500 * (i + 1))); } }
}
export async function scanned([SOUTH, WEST, NORTH, EAST]) {
const GRAY = "#b98a70", ends = [[SOUTH, WEST], [SOUTH, EAST], [NORTH, WEST], [NORTH, EAST]].map((p) => lambert93(...p));
const x0 = Math.floor(Math.min(...ends.map((p) => p[0]))), y0 = Math.floor(Math.min(...ends.map((p) => p[1]))), wide = Math.ceil(Math.max(...ends.map((p) => p[0]))) - x0, high = Math.ceil(Math.max(...ends.map((p) => p[1]))) - y0;
const W = wide * 2, H = high * 2;
async function picture(layer, format) {
  return kept(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: layer, STYLES: "", CRS: "EPSG:2154", BBOX: [x0, y0, x0 + wide, y0 + high], WIDTH: W, HEIGHT: H, FORMAT: format })}`);
}
const heights = async (kind) => { const b = await picture(`IGNF_LIDAR-HD_${kind}_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93`, "image/x-bil;bits=32"); if (b.length !== W * H * 4) throw new Error("The heights came back in another form."); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const [top, ground, seen, map] = await Promise.all([heights("MNS"), heights("MNT"), picture("ORTHOIMAGERY.ORTHOPHOTOS", "image/jpeg").then((b) => sharp(b).removeAlpha().raw().toBuffer()),
  kept(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${[WEST, SOUTH, EAST, NORTH]}`).then((b) => JSON.parse(b))]);
const nodes = new Map(map.elements.filter((e) => e.type === "node").map((n) => [n.id, n])), ways = new Map(map.elements.filter((e) => e.type === "way").map((w) => [w.id, w])), relations = new Map(map.elements.filter((e) => e.type === "relation").map((r) => [r.id, r]));

// Between the grid, in meters from its corner, and latitude and longitude. Over 500 m a straight line is right to a few centimeters.
const local = (lat, lon) => { const [x, y] = lambert93(lat, lon); return [x - x0, y - y0]; };
const o = local(SOUTH, WEST), e = local(SOUTH, EAST), n = local(NORTH, WEST), ex = [(e[0] - o[0]) / (EAST - WEST), (e[1] - o[1]) / (EAST - WEST)], nx = [(n[0] - o[0]) / (NORTH - SOUTH), (n[1] - o[1]) / (NORTH - SOUTH)], det = ex[0] * nx[1] - ex[1] * nx[0];
const earth = ([x, y]) => { const a = x - o[0], b = y - o[1]; return [+(SOUTH + (ex[0] * b - ex[1] * a) / det).toFixed(7), +(WEST + (a * nx[1] - b * nx[0]) / det).toFixed(7)]; };
const LEAN = (Math.atan2(nx[0], nx[1]) * 180) / Math.PI;
const cell = ([x, y]) => { const c = Math.floor(x * 2), r = H - 1 - Math.floor(y * 2); return c < 0 || r < 0 || c >= W || r >= H ? -1 : r * W + c; };
/** The nodes of an outline. A relation can cut its outer line into several ways, which are joined here end to end. */
const nodesOf = (id) => { if (id[0] === "w") return ways.get(+id.slice(1)).nodes; const left = relations.get(+id.slice(1)).members.filter((m) => m.role === "outer" && ways.has(m.ref)).map((m) => [...ways.get(m.ref).nodes]), line = left.shift(); while (line[0] !== line.at(-1)) { const end = line.at(-1), k = left.findIndex((n) => n[0] === end || n.at(-1) === end); if (k < 0) break; const [n] = left.splice(k, 1); line.push(...(n[0] === end ? n : n.reverse()).slice(1)); } return line; };
const ringOf = (id) => { const n = nodesOf(id); const r = n.map((k) => local(nodes.get(k).lat, nodes.get(k).lon)); return r.slice(0, -1); };
const footOf = (ring) => ring.reduce((s, p) => s + ground[cell(p)], 0) / ring.length;

/** The part of an outline inside a rectangle. */
function clip(ring, [u0, u1, v0, v1]) {
  for (const [axis, at, sign] of [[0, u0, 1], [0, u1, -1], [1, v0, 1], [1, v1, -1]]) {
    const out = [], ok = (p) => (p[axis] - at) * sign >= -1e-9;
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (ok(a)) out.push(a); if (ok(a) !== ok(b)) { const t = (at - a[axis]) / (b[axis] - a[axis]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } });
    ring = out;
    if (ring.length < 3) return [];
  }
  return ring.filter((p, i) => Math.hypot(p[0] - ring[(i + 1) % ring.length][0], p[1] - ring[(i + 1) % ring.length][1]) > 0.05);
}
const areaOf = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * y; }, 0)) / 2;

/** How badly the best flat or evenly sloping roof fits some sums of heights. */
function fit([n, h, hh, u, uu, uh, v, vv, vh, uv]) {
  if (n < 8) return { cost: 0 };
  const flat = Math.max(0, hh - (h * h) / n), su = uu - (u * u) / n, sv = vv - (v * v) / n, suv = uv - (u * v) / n, cu = uh - (u * h) / n, cv = vh - (v * h) / n, d = su * sv - suv * suv;
  if (d < 1) return { cost: flat };
  const by = [(cu * sv - cv * suv) / d, (cv * su - cu * suv) / d], cost = Math.max(0, flat - by[0] * cu - by[1] * cv);
  // A slope has to be clearly better than a flat roof, and no steeper than a real one.
  return cost < flat * 0.75 && Math.hypot(...by) < 1.3 ? { cost, by } : { cost: flat };
}

/** Tries the direction of each long wall, and keeps the one that explains the roofs best. */
function shape(id, how) {
  const ring = ringOf(id), turns = [];
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = ((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + 360) % 90, near = turns.find((q) => Math.abs(((q.t - t + 135) % 90) - 45) < 3); if (near) near.l += l; else turns.push({ t, l }); });
  return turns.sort((a, b) => b.l - a.l).slice(0, 4).map(({ t }) => cutUp(id, how, (t * Math.PI) / 180)).reduce((a, b) => (b.left < a.left * 0.97 ? b : a));
}

function cutUp(id, { most = 60, gain = 60, wall = GRAY, windows = "separate", skip = [], tiled = false }, turn) {
  const ring = ringOf(id), foot = footOf(ring);
  const c = Math.cos(turn), s = Math.sin(turn), to = ([x, y]) => [x * c + y * s, y * c - x * s], back = ([u, v]) => [u * c - v * s, v * c + u * s], turned = ring.map(to);
  const us = turned.map((p) => p[0]), vs = turned.map((p) => p[1]), box = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)], nu = Math.ceil((box[1] - box[0]) * 2), nv = Math.ceil((box[3] - box[2]) * 2);
  const grid = new Float32Array(nu * nv).fill(NaN);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const uv = [box[0] + (i + 0.5) / 2, box[2] + (j + 0.5) / 2], p = back(uv), k = cell(p);
    if (k < 0 || !inside(uv, turned) || skip.some(([x, y, r]) => Math.hypot(p[0] - x, p[1] - y) < r)) continue;
    // Open ground is all one height, so its bumps cost nothing.
    grid[i * nv + j] = top[k] - ground[k] < 2.2 ? 0 : top[k] - foot;
  }
  const sums = (i0, i1, j0, j1) => { const t = Array(10).fill(0); for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) { const h = grid[i * nv + j]; if (h !== h) continue; const u = i / 2, v = j / 2; t[0]++; t[1] += h; t[2] += h * h; t[3] += u; t[4] += u * u; t[5] += u * h; t[6] += v; t[7] += v * v; t[8] += v * h; t[9] += u * v; } return t; };
  const leaf = (i0, i1, j0, j1) => {
    const all = sums(i0, i1, j0, j1), own = fit(all), me = { at: [i0, i1, j0, j1], own, all, gain: 0 };
    for (const across of [false, true]) {
      const [from, till] = across ? [j0, j1] : [i0, i1], left = Array(10).fill(0);
      for (let k = from; k < till - 5; k++) {
        const line = across ? sums(i0, i1, k, k + 1) : sums(k, k + 1, j0, j1);
        line.forEach((x, q) => (left[q] += x));
        if (k - from < 4) continue;
        const g = own.cost - fit(left).cost - fit(all.map((x, q) => x - left[q])).cost;
        if (g > me.gain) Object.assign(me, { gain: g, cut: across ? [[i0, i1, j0, k + 1], [i0, i1, k + 1, j1]] : [[i0, k + 1, j0, j1], [k + 1, i1, j0, j1]] });
      }
    }
    return me;
  };
  const leaves = [leaf(0, nu, 0, nv)];
  while (leaves.length < most) {
    const next = leaves.reduce((a, b) => (b.gain > a.gain ? b : a));
    if (next.gain < gain) break;
    leaves.splice(leaves.indexOf(next), 1, ...next.cut.map((q) => leaf(...q)));
  }
  const sections = [];
  for (const { at: [i0, i1, j0, j1], own, all } of leaves) {
    if (all[0] < 12) continue;
    const list = [], colors = [[], [], []];
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) { const h = grid[i * nv + j]; if (h !== h) continue; list.push(h); const k = cell(back([box[0] + (i + 0.5) / 2, box[2] + (j + 0.5) / 2])); colors.forEach((q, z) => q.push(seen[k * 3 + z])); }
    const usual = middle(list);
    if (usual < 2.5) continue;
    const piece = clip(turned, [box[0] + i0 / 2, box[0] + i1 / 2, box[2] + j0 / 2, box[2] + j1 / 2]);
    if (piece.length < 3 || areaOf(piece) < 2) continue;
    const [r, g, b] = colors.map(middle), roofColor = r / b > 1.55 ? TILE : r / b > 1.12 || tiled ? OLD : g > 135 ? PALE : SLATE;
    const one = { outline: piece.map(back).map(earth), top: round(usual), wall, roofColor, windows };
    if (own.by) {
      const steep = Math.hypot(...own.by), down = own.by.map((q) => -q / steep), mid = [all[3] / all[0], all[6] / all[0]], far = piece.map((p) => (p[0] - box[0] - mid[0]) * down[0] + (p[1] - box[2] - mid[1]) * down[1]), mean = all[1] / all[0], 
        // Never beyond what was measured, or a narrow piece would grow a spike. `middle` has sorted the list.
        a = Math.min(mean - steep * Math.min(...far), list[Math.floor(list.length * 0.97)] + 0.3), z = Math.max(mean - steep * Math.max(...far), list[Math.floor(list.length * 0.05)] - 0.3);
      if (a - z > 0.6 && z > 1.5) {
        const d = back(down);
        Object.assign(one, { top: round(a), roof: "slope", roofHeight: round(a - z), slopeToward: Math.round(((Math.atan2(d[0], d[1]) * 180) / Math.PI - LEAN + 720) % 360) % 360 });
      }
    }
    sections.push(one);
  }
  return { sections, foot, left: Math.sqrt(leaves.reduce((t, l) => t + l.own.cost, 0) / leaves.reduce((t, l) => t + l.all[0], 0)) };
}

const circle = ([x, y], r, sides = 24, from = 0) => Array.from({ length: sides }, (_, i) => { const a = ((i + from) / sides) * 2 * Math.PI; return earth([x + r * Math.cos(a), y + r * Math.sin(a)]); });
/** The usual height above `foot` at each distance from a spot, every half meter. */
const profile = (c, r, foot) => Array.from({ length: Math.round(r * 2) }, (_, k) => { const l = []; for (let a = 0; a < 72; a++) { const q = (a / 72) * 2 * Math.PI, p = [c[0] + (k / 2 + 0.25) * Math.cos(q), c[1] + (k / 2 + 0.25) * Math.sin(q)]; l.push(top[cell(p)] - foot); } return middle(l); });
const heightAt = (p) => top[cell(p)], groundAt = (p) => ground[cell(p)];
return { map: { nodes, ways, relations }, nodesOf, local, earth, ringOf, footOf, shape, circle, profile, heightAt, groundAt, LEAN };
}
