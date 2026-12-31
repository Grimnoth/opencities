// Measures the homes and gardens around a spot in the public laser scan of the US, for `neighborhood.mjs` to draw: roofs, driveways, lawns, pools, garden walls, hedges and trees.
//   node site/scripts/art/neighborhood-scan.mjs places/us/honolulu "21.25815, -157.7983" 500 kaalawai-streets "Homes near Kaalawai Place" andyszy kaalawai
// After the spot come how far to go in meters, the name of the file to write, what to call the homes, your GitHub username, and maybe the file of a drawing whose ground to leave alone.
// It works for any place in the US with houses on the map and a scan of about ten points to a square meter. It can run again after the homes are drawn.
// Nothing here is seen by a person. Bright ground is grass, dark ground is asphalt, a pulse that comes back in several pieces hit leaves, and still water sends nothing back.
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { createLazPerf } from "laz-perf";
import { EARTH, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";
import { piecesOf, scansFor } from "../../../packages/opencities/src/builder/scan.mjs";

const { abs, atan2, ceil, cos, floor, hypot, max, min, PI, round, sin } = Math;
const Q = 0.25, inRing = (x, y, r) => { let on = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; };
const rank = (list, p) => { const s = Float64Array.from(list).sort(); return s.length ? s[min(s.length - 1, floor(p * s.length))] : NaN; };

// ---------- Roofs ----------
const KINDS = ["H", "U", "V", "P", "C"];
/** Finds the few simple roofs that together look most like what the scan saw. `T` is the highest point, `M` how much to trust it, and `on` whether a spot belongs to this house (1), lies beside it (0) or on another (-1). */
function fitRoof({ u, v, T, M, G, on, box }, seed) {
  const n = u.length; let state = seed || 1;
  const rnd = () => { state = (state * 1103515245 + 12345) & 0x7fffffff; return state / 0x7fffffff; }, bell = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * cos(2 * PI * rnd());
  /** The same as `roofAt`, for every spot at once. */
  const heights = ([k, w, e, s, t, eave, pitch, r], out = new Float32Array(n)) => {
    const kind = KINDS.indexOf(k), a = (w + e) / 2, b = (s + t) / 2;
    for (let i = 0; i < n; i++) {
      const x = u[i], y = v[i]; if (x < w || x > e || y < s || y > t) { out[i] = -Infinity; continue; }
      if (kind === 3) { out[i] = eave + pitch * (x - a) + r * (y - b); continue; }
      const l = x - w < e - x ? x - w : e - x, m = y - s < t - y ? y - s : t - y, h = kind === 1 ? (y > r ? t - y : t - 2 * r + y) : kind === 2 ? (x > r ? e - x : e - 2 * r + x) : l < m ? l : m;
      out[i] = eave + (kind === 4 && pitch * h > r ? r : pitch * h);
    }
    return out;
  };
  const cost = (a, b) => { let s = 0; for (let i = 0; i < n; i++) { const m = a[i] > b[i] ? a[i] : b[i]; if (m > -1e8) { const d = m - T[i]; s += min(abs(d), 1.2) * M[i]; if (d > 1.2) s += 0.6; if (on[i] <= 0) s += on[i] < 0 ? 1.5 : 0.45; } else if (on[i] > 0 && T[i] - G > 2.1) s += M[i] > 0.5 ? 1 : 0.2; } return s; };
  const none = new Float32Array(n).fill(-Infinity), merge = (list, skip) => { const o = none.slice(); list.forEach((h, k) => { if (k !== skip) for (let i = 0; i < n; i++) if (h[i] > o[i]) o[i] = h[i]; }); return o; };
  const good = ([k, w, e, s, t, , pitch, r]) => e - w >= 2.2 && t - s >= 2.2 && w > box[0] && e < box[1] && s > box[2] && t < box[3] && (k === "P" ? abs(pitch) < 0.12 && abs(r) < 0.12 : pitch > 0.1 && pitch < 0.75) && (k !== "U" || (r > s + 0.8 && r < t - 0.8)) && (k !== "V" || (r > w + 0.8 && r < e - 0.8)) && (k !== "C" || (r > 0.3 && r < 3));
  const polish = (parts, hs, steps, which = null, wide = 1) => {
    let rest = null, last = -1, best = cost(merge(hs), none), h = new Float32Array(n);
    for (let i = 0; i < steps; i++) {
      const j = which ?? (i % 12 ? last : floor(rnd() * parts.length));
      if (j !== last || !rest) { rest = merge(hs, j); last = j; }
      const p = [...parts[j]], size = wide * (i < steps * 0.5 ? 1 : 0.3), flat = p[0] === "P";
      for (let k = rnd() < 0.5 ? 1 : 2; k--; ) { const o = 1 + floor(rnd() * 7); if (p[0] === "H" && o === 7) continue; p[o] += bell() * size * (o < 5 ? 0.45 : o === 5 ? 0.3 : flat ? 0.02 : o === 6 ? 0.05 : 0.4); }
      if (!good(p)) continue;
      const c = cost(heights(p, h), rest);
      if (c < best) { best = c; parts[j] = p; [hs[j], h] = [h, hs[j]]; }
    }
    return best;
  };
  /** The largest rectangle of spots that nothing explains yet. */
  const S = 0.8, C = ceil((box[1] - box[0]) / S), R = ceil((box[3] - box[2]) / S);
  const widest = (want) => {
    const yes = new Float32Array(R * C), all = new Float32Array(R * C); for (let i = 0; i < n; i++) { const k = min(R - 1, floor((v[i] - box[2]) / S)) * C + min(C - 1, floor((u[i] - box[0]) / S)); all[k]++; if (want(i)) yes[k]++; }
    const up = new Int16Array(C); let best = [0];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const k = r * C + c; up[c] = yes[k] > all[k] * 0.5 ? up[c] + 1 : 0; }
    up.fill(0);
    for (let r = 0; r < R; r++) { for (let c = 0; c < C; c++) { const k = r * C + c; up[c] = yes[k] > all[k] * 0.5 ? up[c] + 1 : 0; } for (let c = 0; c < C; c++) for (let d = c, h = up[c]; d < C && h; d++) { h = min(h, up[d]); const a = h * (d - c + 1); if (a > best[0]) best = [a, c, d + 1, r + 1 - h, r + 1]; } }
    return best[0] * S * S < 5 ? null : [box[0] + best[1] * S, box[0] + best[2] * S, box[2] + best[3] * S, box[2] + best[4] * S];
  };
  const parts = [], hs = []; let now = cost(none, none);
  for (let turn = 0; turn < 14; turn++) {
    const m = merge(hs), left = (i) => on[i] > 0 && M[i] > 0.5 && T[i] - G > 2 && !(abs(m[i] - T[i]) < 0.4), over = []; for (let i = 0; i < n; i++) if (left(i)) over.push(T[i]);
    if (over.length * 0.16 < 5) break;
    const mid = rank(over, 0.5), tries = [left, (i) => left(i) && T[i] > mid, (i) => left(i) && T[i] < mid + 0.4, (i) => left(i) && abs(T[i] - mid) < 0.9].map(widest).filter(Boolean);
    let best = null;
    for (const [w, e, s, t] of tries.filter((r, i) => tries.findIndex((q) => q.every((x, k) => x === r[k])) === i)) {
      const here = []; for (let i = 0; i < n; i++) if (u[i] > w && u[i] < e && v[i] > s && v[i] < t && M[i] > 0.5) here.push(T[i]);
      if (here.length < 12) continue;
      for (const k of KINDS) {
        const eave = k === "P" ? rank(here, 0.5) : rank(here, 0.08), p = [k, w - 0.2, e + 0.2, s - 0.2, t + 0.2, eave, k === "P" ? 0 : 0.33, k === "U" ? (s + t) / 2 : k === "V" ? (w + e) / 2 : k === "C" ? 1.2 : 0];
        p[1] = max(p[1], box[0] + 0.01); p[2] = min(p[2], box[1] - 0.01); p[3] = max(p[3], box[2] + 0.01); p[4] = min(p[4], box[3] - 0.01);
        if (!good(p)) continue;
        const list = [...parts, p], h = [...hs, heights(p)], c = polish(list, h, 350, parts.length, 1.6) + (k === "C" ? 6 : 0);
        if (!best || c < best.c) best = { c, list, h };
      }
    }
    if (!best || best.c > now - 26) break;
    parts.splice(0, 99, ...best.list); hs.splice(0, 99, ...best.h);
    now = polish(parts, hs, 700);
  }
  if (!parts.length) return null;
  polish(parts, hs, 5000);
  for (let j = parts.length - 1; j >= 0 && parts.length > 1; j--) if (cost(merge(hs, j), none) < cost(merge(hs), none) + 24) { parts.splice(j, 1); hs.splice(j, 1); }
  polish(parts, hs, 2500, null, 0.5);
  const m = merge(hs), off = []; let seen = 0, held = 0; for (let i = 0; i < n; i++) if (on[i] > 0 && M[i] > 0.5 && T[i] - G > 2) { seen++; if (m[i] > -1e8) { held++; off.push(abs(m[i] - T[i])); } }
  const order = parts.map((p, i) => i).sort((a, b) => (parts[b][2] - parts[b][1]) * (parts[b][4] - parts[b][3]) - (parts[a][2] - parts[a][1]) * (parts[a][4] - parts[a][3]));
  return { parts: order.map((i) => parts[i]), tops: order.map((i) => { const at = []; for (let q = 0; q < n; q++) if (hs[i][q] > m[q] - 0.01 && hs[i][q] > -1e8 && M[q] > 0.5) at.push(q); return at; }), off: rank(off, 0.5), share: held / max(1, seen) };
}
if (!isMainThread) { parentPort.on("message", ({ i, spots, seed }) => parentPort.postMessage({ i, found: fitRoof(spots, seed) })); }

// ---------- The scan ----------
async function readPoints(name, at, half, take) {
  const root = `https://s3-us-west-2.amazonaws.com/usgs-lidar-public/${name}/`, queue = [...await piecesOf(root, at, half, 99)], L = await createLazPerf(), k = PI / 180, stretch = cos(at[0] * k), mx = at[1] * k * EARTH, my = Math.asinh(Math.tan(at[0] * k)) * EARTH;
  console.log(`Reading ${queue.length} tiles of ${name}.`);
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let key; (key = queue.pop()); ) {
      const file = await getBytes(`${root}ept-data/${key}.laz`), from = L._malloc(file.length), zip = new L.LASZip(); L.HEAPU8.set(file, from); zip.open(from, file.length);
      const h = new DataView(file.buffer, file.byteOffset), [sx, sy, sz, ox, oy, oz] = [131, 139, 147, 155, 163, 171].map((o) => h.getFloat64(o, true)), size = zip.getPointLength(), kind = zip.getPointFormat(), many = zip.getCount(), p = L._malloc(size); let d = new DataView(L.HEAPU8.buffer, p, size);
      for (let i = 0; i < many; i++) {
        zip.getPoint(p); if (d.buffer !== L.HEAPU8.buffer) d = new DataView(L.HEAPU8.buffer, p, size); const x = (d.getInt32(0, true) * sx + ox - mx) * stretch, y = (d.getInt32(4, true) * sy + oy - my) * stretch;
        if (abs(x) < half && abs(y) < half) { const b = d.getUint8(14), c = d.getUint8(kind > 5 ? 16 : 15); if (c !== 7 && c !== 18) take(x, y, d.getInt32(8, true) * sz + oz, kind > 5 ? c : c & 31, kind > 5 ? b >> 4 : (b >> 3) & 7, d.getUint16(12, true)); }
      }
      zip.delete(); L._free(p); L._free(from);
    }
  }));
}

/** Gives every empty square the value of the nearest one that has one. */
function fill(a, n) { const q = new Int32Array(n * n); let e = 0; for (let i = 0; i < n * n; i++) if (!Number.isNaN(a[i])) q[e++] = i; for (let i = 0; i < e; i++) { const k = q[i], c = k % n; for (const o of [c ? k - 1 : -1, c < n - 1 ? k + 1 : -1, k - n, k + n]) if (o >= 0 && o < n * n && Number.isNaN(a[o])) { a[o] = a[k]; q[e++] = o; } } return a; }
/** The mean of the squares within `r`. */
function blur(a, n, r) { const pass = (src, step, line) => { const out = new Float32Array(n * n); for (let l = 0; l < n; l++) { let s = 0, m = 0; const f = l * line; for (let i = 0; i < r; i++) { s += src[f + i * step]; m++; } for (let i = 0; i < n; i++) { if (i + r < n) { s += src[f + (i + r) * step]; m++; } if (i - r - 1 >= 0) { s -= src[f + (i - r - 1) * step]; m--; } out[f + i * step] = s / m; } } return out; }; return pass(pass(a, 1, n), n, 1); }
/** Groups of squares that touch, each as a list. */
function groups(on, n) { const seen = new Uint8Array(n * n), out = []; for (let i = 0; i < n * n; i++) if (on[i] && !seen[i]) { const g = [i]; seen[i] = 1; for (let j = 0; j < g.length; j++) { const k = g[j], c = k % n; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const o = k + y * n + x; if (c + x >= 0 && c + x < n && o >= 0 && o < n * n && on[o] && !seen[o]) { seen[o] = 1; g.push(o); } } } out.push(g); } return out; }

/** The outlines of a picture of kinds. Two kinds that touch share the same simplified line, so nothing gapes or overlaps. */
function outlines(kind, n, tolerance) {
  const at = (r, c) => (r < 0 || c < 0 || r >= n || c >= n ? 0 : kind[r * n + c]), W = n + 1, nodes = new Map(), link = (a, b, l, r) => { for (const [p, q, x] of [[a, b, l], [b, a, r]]) { if (!nodes.has(p)) nodes.set(p, []); nodes.get(p).push({ to: q, kind: x }); } };
  for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) { if (c < n && at(r - 1, c) !== at(r, c)) link(r * W + c, r * W + c + 1, at(r - 1, c), at(r, c)); if (r < n && at(r, c - 1) !== at(r, c)) link(r * W + c, (r + 1) * W + c, at(r, c), at(r, c - 1)); }
  const lines = new Map(), xy = (p) => [p % W, floor(p / W)], thin = (l) => { const keep = new Uint8Array(l.length), todo = [[0, l.length - 1]]; keep[0] = keep[l.length - 1] = 1; while (todo.length) { const [a, b] = todo.pop(), [ax, ay] = xy(l[a]), [bx, by] = xy(l[b]), long = hypot(bx - ax, by - ay); let far = tolerance, k = -1; for (let i = a + 1; i < b; i++) { const [x, y] = xy(l[i]), d = long ? abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / long : hypot(x - ax, y - ay); if (d > far) { far = d; k = i; } } if (k > 0) { keep[k] = 1; todo.push([a, k], [k, b]); } } return l.filter((_, i) => keep[i]); };
  const fork = (p) => nodes.get(p).length !== 2;
  const rings = [], used = new Set();
  for (const [p, list] of nodes) for (const e of list) {
    if (!e.kind || used.has(e)) continue;
    // Keep the area on the left. At a crossing, turn left first, so the ring closes on itself.
    const ring = [p]; let a = p, now = e;
    for (;;) { used.add(now); const b = now.to; if (b === p) break; ring.push(b); const dir = atan2(xy(b)[1] - xy(a)[1], xy(b)[0] - xy(a)[0]), next = nodes.get(b).filter((o) => o.kind === e.kind && !used.has(o)).sort((q, r) => turn(q) - turn(r))[0]; function turn(o) { return (atan2(xy(o.to)[1] - xy(b)[1], xy(o.to)[0] - xy(b)[0]) - dir + 3 * PI + 1e-6) % (2 * PI); } if (!next) break; a = b; now = next; }
    // Cut it where three kinds meet, and simplify each piece once for both sides.
    let first = ring.findIndex(fork); if (first < 0) first = ring.indexOf(min(...ring)); const loop = [...ring.slice(first), ...ring.slice(0, first), ring[first]], out = [];
    for (let i = 0, j; i < loop.length - 1; i = j) { for (j = i + 1; j < loop.length - 1 && !fork(loop[j]); j++); let l = loop.slice(i, j + 1); const back = l[0] > l.at(-1) || (l[0] === l.at(-1) && l[1] > l.at(-2)); if (back) l.reverse(); const key = `${l[0]},${l[1]},${l.at(-1)}`; if (!lines.has(key)) lines.set(key, thin(l)); l = [...lines.get(key)]; if (back) l.reverse(); out.push(...l.slice(0, -1)); }
    const flat = out.map(xy), size = flat.reduce((s, [x, y], i) => { const [q, r] = flat[(i + 1) % flat.length]; return s + (x * r - q * y) / 2; }, 0);
    if (flat.length > 2) rings.push({ kind: e.kind, ring: flat, size });
  }
  return rings;
}

if (isMainThread) {
  const [folder, spot, reach, out, title, by, without] = process.argv.slice(2), at = spot.split(",").map(Number), RR = Number(reach), half = RR + 30, n = round((2 * half) / Q), json = (f) => JSON.parse(readFileSync(`${folder}/${f}`, "utf8")), place = json("place.json"), scene = json("scene.json"), p = project(place.center), [e0, n0] = p.exact({ lat: at[0], lon: at[1] });
  const near = (list) => Array.from({ length: list.length / 2 }, (_, i) => [(list[i * 2] - e0) / 2, (list[i * 2 + 1] - n0) / 2]);
  /** The outline of a home in a model, which is in decimeters instead of half meters. */
  const drawn = (list) => near(list.map((v) => v / 5));
  const top = new Float32Array(n * n).fill(NaN), low = new Float32Array(n * n).fill(NaN), many = new Uint16Array(n * n), split = new Uint16Array(n * n), shine = new Float32Array(n * n), shrub = new Uint16Array(n * n);
  const [{ name, year }] = await scansFor(at, half), late = [];
  await readPoints(name, at, half, (x, y, z, kind, pieces, light) => { const k = min(n - 1, floor((half - y) / Q)) * n + min(n - 1, floor((x + half) / Q)); if (!(z <= top[k])) top[k] = z; if (kind === 2 && !(z >= low[k])) low[k] = z; many[k]++; if (pieces > 1) split[k]++; shine[k] += light; if (kind !== 2) late.push(k, z); });
  const G = blur(fill(low, n), n, 2), empty = many.map((m) => (m ? 0 : 1)); for (let i = 0; i < n * n; i++) shine[i] = many[i] ? shine[i] / many[i] : NaN;
  for (let i = 0; i < late.length; i += 2) { const h = late[i + 1] - G[late[i]]; if (h > 0.4 && h < 3.4) shrub[late[i]]++; }
  fill(top, n); fill(shine, n);
  const leafy = blur(Float32Array.from(split, (s, i) => (many[i] ? s / many[i] : 0)), n, 1), high = top.map((t, i) => t - G[i]), spotOf = (i) => [(i % n) * Q - half + Q / 2, half - floor(i / n) * Q - Q / 2], cell = (x, y) => floor((half - y) / Q) * n + floor((x + half) / Q);

  // ---------- Homes ----------
  // Homes that an earlier run drew are measured again.
  const mine = new Map((scene.models ?? []).filter((m) => m.name.startsWith(`${out}-`)).flatMap((m) => m.houses.map(([id, , ...l]) => [id, drawn(l)])).reverse()), others = (scene.models ?? []).filter((m) => !m.name.startsWith(`${out}-`)).flatMap((m) => m.houses ?? []), skip = new Set(others.map((h) => h[0])), all = [...scene.buildings.map(([id, , ...l]) => ({ id, ring: near(l) })), ...[...mine].map(([id, ring]) => ({ id, ring }))].filter(({ ring }) => ring.every(([x, y]) => abs(x) < half - 6 && abs(y) < half - 6));
  const taken = others.map(([, , ...l]) => drawn(l)).filter((r) => r.length && r.every(([x, y]) => abs(x) < half && abs(y) < half));
  const area = (r) => abs(r.reduce((s, [x, y], i) => { const [q, w] = r[(i + 1) % r.length]; return s + (x * w - q * y) / 2; }, 0)), middle = (r) => [0, 1].map((k) => (min(...r.map((q) => q[k])) + max(...r.map((q) => q[k]))) / 2);
  const owner = new Int16Array(n * n), paint = (ring, v, grow = 0) => { const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]); for (let r = floor((half - max(...ys) - grow) / Q); r <= (half - min(...ys) + grow) / Q; r++) for (let c = floor((min(...xs) + half - grow) / Q); c <= (max(...xs) + half + grow) / Q; c++) { const x = c * Q - half + Q / 2, y = half - r * Q - Q / 2; if (inRing(x, y, ring) || (grow && beside(x, y, ring) < grow)) if (!owner[r * n + c]) owner[r * n + c] = v; } };
  const beside = (x, y, ring) => min(...ring.map(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length], l = (c - a) ** 2 + (d - b) ** 2 || 1, t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)); return hypot(a + (c - a) * t - x, b + (d - b) * t - y); }));
  const homes = all.filter(({ id, ring }) => { const [x, y] = middle(ring), a = area(ring); if (!id || skip.has(id) || hypot(x, y) > RR || a < 22 || a > 2600) return false; let up = 0, on = 0; for (let i = min(...ring.map((q) => q[0])); i < max(...ring.map((q) => q[0])); i += 0.5) for (let j = min(...ring.map((q) => q[1])); j < max(...ring.map((q) => q[1])); j += 0.5) if (inRing(i, j, ring)) { on++; if (high[cell(i, j)] > 2) up++; } return up > on * 0.55; });
  all.filter((b) => !homes.includes(b)).forEach((b) => paint(b.ring, -1)); taken.forEach((r) => paint(r, -1));
  homes.forEach((b, i) => paint(b.ring, i + 1)); homes.forEach((b, i) => paint(b.ring, i + 1, 1));
  const roads = scene.roads.map(([w, ...l]) => ({ w, line: near(l) })).filter(({ line }) => line.some(([x, y]) => abs(x) < half + 200 && abs(y) < half + 200)), onRoad = (x, y) => { let best = [1e9]; for (const { w, line } of roads) for (let i = 0; i + 1 < line.length; i++) { const [a, b, c, d] = [...line[i], ...line[i + 1]], l = (c - a) ** 2 + (d - b) ** 2 || 1, t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)), dx = a + (c - a) * t - x, dy = b + (d - b) * t - y, h = hypot(dx, dy) - w / 2; if (h < best[0]) best = [h, atan2(dy, dx)]; } return best; };
  const jobs = homes.map(({ id, ring }, i) => {
    let s = 0, c = 0; ring.forEach(([x, y], j) => { const [a, b] = ring[(j + 1) % ring.length], l = hypot(a - x, b - y), t = 4 * atan2(b - y, a - x); s += sin(t) * l * l; c += cos(t) * l * l; });
    // The street is to the east of its plan, so doors and garages know where to look.
    const mid = middle(ring), street = onRoad(...mid)[1]; let turn = atan2(s, c) / 4; turn += round((street - turn) / (PI / 2)) * (PI / 2);
    const [ct, st] = [cos(turn), sin(turn)], plan = ring.map(([x, y]) => [(x - mid[0]) * ct + (y - mid[1]) * st, -(x - mid[0]) * st + (y - mid[1]) * ct]), us = plan.map((q) => q[0]), vs = plan.map((q) => q[1]), box = [min(...us) - 1.6, max(...us) + 1.6, min(...vs) - 1.6, max(...vs) + 1.6], cols = { u: [], v: [], T: [], M: [], on: [] }, under = []; cols.light = [];
    for (let v = box[2] + 0.2; v < box[3]; v += 0.4) for (let u = box[0] + 0.2; u < box[1]; u += 0.4) { const k = cell(mid[0] + u * ct - v * st, mid[1] + u * st + v * ct); cols.u.push(u); cols.v.push(v); cols.T.push(top[k]); cols.M.push(leafy[k] < 0.4 ? 1 : 0.25); cols.on.push(owner[k] === i + 1 ? 1 : owner[k] ? -1 : 0); cols.light.push(shine[k]); if (owner[k] === i + 1) under.push(G[k]); }
    return { id, mid, turn, light: cols.light, spots: { u: Float32Array.from(cols.u), v: Float32Array.from(cols.v), T: Float32Array.from(cols.T), M: Float32Array.from(cols.M), on: Int8Array.from(cols.on), G: rank(under, 0.5), box } };
  });
  console.log(`Fitting the roofs of ${jobs.length} homes.`);
  const found = new Array(jobs.length); let next = 0, done = 0;
  await Promise.all(Array.from({ length: availableParallelism() }, () => new Promise((end, fail) => { const w = new Worker(new URL(import.meta.url)), go = () => { if (next >= jobs.length) return w.terminate().then(end); const i = next++; w.postMessage({ i, spots: jobs[i].spots, seed: i + 7 }); }; w.on("error", fail); w.on("message", ({ i, found: f }) => { found[i] = f; if (!(++done % 50)) console.log(`  ${done} done`); go(); }); go(); })));
  const r2 = (x) => round(x * 100) / 100, houses = jobs.flatMap((j, i) => (found[i] ? [{ id: j.id, at: j.mid.map(r2), turn: r2((j.turn * 180) / PI), ground: r2(j.spots.G), parts: found[i].parts.map(([k, ...q]) => [k, ...q.map(r2)]), tone: found[i].tops.map((l) => (l.length > 4 ? round(rank(l.map((q) => j.light[q]), 0.5) / 100) / 10 : 9)), off: r2(found[i].off), share: r2(found[i].share) }] : []));
  console.log(`${houses.length} homes. Half of all roof heights are within ${rank(houses.map((h) => h.off), 0.5)} m, and in the worst tenth within ${rank(houses.map((h) => h.off), 0.9)} m. Share explained: ${rank(houses.map((h) => h.share), 0.1)} to ${rank(houses.map((h) => h.share), 0.5)}.`);
  // Blocks of neighbors, so each can load its detail by itself.
  const blocks = []; (function halve(list) { if (list.length <= 26) return blocks.push(list); const size = [0, 1].map((k) => max(...list.map((h) => h.at[k])) - min(...list.map((h) => h.at[k]))), k = size[0] > size[1] ? 0 : 1, s = [...list].sort((a, b) => a.at[k] - b.at[k]), m = s.length >> 1; halve(s.slice(0, m)); halve(s.slice(m)); })(houses);

  // ---------- Gardens ----------
  const N = n / 2, half1 = (a, f) => { const o = new Float32Array(N * N); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const k = r * 2 * n + c * 2; o[r * N + c] = f(a[k], a[k + 1], a[k + n], a[k + n + 1]); } return o; }, mean = (a, b, c, d) => (a + b + c + d) / 4;
  const light = blur(half1(shine, mean), N, 1), rise = half1(high, mean), leaf = half1(leafy, mean), at5 = (i) => [(i % N) * 0.5 - half + 0.25, half - floor(i / N) * 0.5 - 0.25];
  // Each square belongs to the block of the nearest home, up to 20 m away.
  const block = new Int16Array(N * N), away = new Uint8Array(N * N), queue = [], homeOf = new Map(jobs.map((j, i) => [i + 1, blocks.findIndex((b) => b.some((h) => h.id === j.id)) + 1]));
  for (let i = 0; i < N * N; i++) { const o = owner[floor(i / N) * 2 * n + (i % N) * 2]; if (o > 0 && homeOf.get(o)) { block[i] = homeOf.get(o); queue.push(i); } else if (o < 0) away[i] = 255; }
  // Streets that the map draws (2), and a strip beside them (1).
  const street = new Uint8Array(N * N); for (const { w, line } of roads) for (let i = 0; i + 1 < line.length; i++) { const [a, b, c, d] = [...line[i], ...line[i + 1]], g = w / 2 + 1.6, l = (c - a) ** 2 + (d - b) ** 2 || 1; for (let r = max(0, floor((half - max(b, d) - g) * 2)); r < min(N, (half - min(b, d) + g) * 2); r++) for (let q = max(0, floor((min(a, c) - g + half) * 2)); q < min(N, (max(a, c) + g + half) * 2); q++) { const [x, y] = at5(r * N + q), t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)), h = hypot(a + (c - a) * t - x, b + (d - b) * t - y); if (h < g) street[r * N + q] = max(street[r * N + q], h < w / 2 + 0.3 ? 2 : 1); } }
  const wet = new Uint8Array(N * N), land = (scene.land ?? []).map(near), sand = (scene.sand ?? []).map((l) => near(l.flat(2).filter(Number.isFinite)));
  // Ground that a script of its own already drew.
  const there = (without ? [JSON.parse(readFileSync(new URL(`${without}.json`, import.meta.url)))] : []).flatMap((o) => { const A = (o.turn * PI) / 180; return [o.edge, o.lane].map((r) => r.map(([u, v]) => [(o.at[1] - at[1]) * 111320 * cos((at[0] * PI) / 180) + u * cos(A) - v * sin(A), (o.at[0] - at[0]) * 111320 + u * sin(A) + v * cos(A)])); });
  for (let i = 0; i < N * N; i++) { const [x, y] = at5(i); if ((land.length && !land.some((l) => inRing(x, y, l))) || sand.some((l) => l.length > 2 && inRing(x, y, l)) || there.some((l) => inRing(x, y, l))) wet[i] = 1; }
  for (let i = 0; i < queue.length; i++) { const k = queue[i]; if (away[k] >= 40) continue; for (const o of [k - 1, k + 1, k - N, k + N]) if (o >= 0 && o < N * N && !block[o] && !away[o] && !wet[o] && (street[k] < 2 || (street[o] > 1 && hypot(...at5(o)) < RR))) { block[o] = block[k]; away[o] = away[k] + (street[o] > 1 ? 0 : 1); queue.push(o); } }
  // 1 asphalt, 2 other paving, 3 lawn, 4 soil under plants, 5 a street, which the map draws by itself. Homes stand on paving.
  const roof = (i) => owner[floor(i / N) * 2 * n + (i % N) * 2] > 0; let kind = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) kind[i] = !block[i] ? 0 : street[i] > 1 ? 5 : roof(i) ? 2 : leaf[i] > 0.3 && rise[i] > 0.4 ? 4 : light[i] < 6000 ? 1 : light[i] < 15500 ? 2 : 3;
  for (let turn = 0; turn < 3; turn++) { const was = kind.slice(); for (let r = 2; r < N - 2; r++) for (let c = 2; c < N - 2; c++) { const k = r * N + c; if (!was[k] || was[k] === 5) continue; const votes = [0, 0, 0, 0, 0, 0]; for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) votes[was[k + y * N + x]]++; votes[0] = votes[5] = 0; votes[was[k]] += 2; kind[k] = votes.indexOf(max(...votes)); } }
  for (const v of [1, 2, 3, 4]) for (const g of groups(kind.map((k) => (k === v ? 1 : 0)), N)) if (g.length < 24) { const votes = [0, 0, 0, 0, 0, 0]; for (const k of g) for (const o of [k - 1, k + 1, k - N, k + N]) if (kind[o] !== v) votes[kind[o]]++; votes[0] = votes[5] = 0; const to = votes.indexOf(max(...votes)); if (to) for (const k of g) kind[k] = to; }
  // Each block reaches half a meter into the next one, so no gap shows between them.
  const shapes = blocks.flatMap((_, b) => { const own = new Uint8Array(N * N); for (let i = N; i < N * N - N; i++) if (kind[i] && [i, i - 1, i + 1, i - N, i + N].some((k) => block[k] === b + 1)) own[i] = kind[i]; return outlines(own, N, 1.3).map((s) => ({ block: b, kind: s.kind, size: s.size, ring: s.ring.map(([c, r]) => [round((c * 0.5 - half) * 10), round((half - r * 0.5) * 10)]) })); });
  // A hole belongs to the smallest area around it.
  const solid = shapes.filter((s) => s.size < 0), grounds = blocks.map(() => []); solid.forEach((s) => { s.holes = []; });
  for (const h of shapes) { if (h.size <= 0) continue; const [x, y] = [(h.ring[0][0] + h.ring[1][0]) / 2, (h.ring[0][1] + h.ring[1][1]) / 2], o = solid.filter((s) => s.block === h.block && s.kind === h.kind && -s.size > h.size && inRing(x + 0.01, y + 0.013, s.ring)).sort((a, b) => b.size - a.size)[0]; if (o && h.size > 6) o.holes.push(h.ring); }
  for (const s of solid) if (-s.size > 6) grounds[s.block].push([s.kind, s.ring.flat(), ...s.holes.map((r) => r.flat())]);

  /** The block that a spot belongs to, or -1. */
  const whose = (x, y) => block[floor((half - y) * 2) * N + floor((x + half) * 2)] - 1;
  /** The tilted box around some squares: middle, half its sides, and its angle. */
  const boxAround = (pts) => { let best = null; for (let a = 0; a < 90; a += 2) { const c = cos((a * PI) / 180), s = sin((a * PI) / 180), us = pts.map(([x, y]) => x * c + y * s), vs = pts.map(([x, y]) => -x * s + y * c), q = [rank(us, 0.02), rank(us, 0.98), rank(vs, 0.02), rank(vs, 0.98)], size = (q[1] - q[0]) * (q[3] - q[2]); if (!best || size < best.size) best = { size, a, c, s, q }; } const { q, c, s, a } = best, u = (q[0] + q[1]) / 2, v = (q[2] + q[3]) / 2; return { mid: [u * c - v * s, u * s + v * c], wide: (q[1] - q[0]) / 2 + Q / 2, deep: (q[3] - q[2]) / 2 + Q / 2, turn: a }; };
  const pools = blocks.map(() => []), still = blur(Float32Array.from(empty), n, 2).map((e, i) => (e > 0.55 && !owner[i] && high[i] < 0.9 ? 1 : 0));
  for (const g of groups(still, n)) { const size = g.length * Q * Q; if (size < 9 || size > 160) continue; const b = boxAround(g.map(spotOf)), w = whose(...b.mid); if (w < 0 || min(b.wide, b.deep) < 1.1 || size < 4 * b.wide * b.deep * 0.6) continue; pools[w].push([...b.mid, b.wide, b.deep, b.turn].map(r2)); }
  // Something thin, long and of one height is a garden wall.
  const walls = blocks.map(() => []), stands = high.map((h, i) => (h > 0.7 && h < 2.8 && leafy[i] < 0.25 && !owner[i] ? 1 : 0));
  for (const g of groups(stands, n)) {
    if (g.length < 60 || g.length > 6000) continue; let pts = g.map((i) => [...spotOf(i), high[i]]), state = g[0];
    for (let turn = 0; turn < 6 && pts.length > 50; turn++) {
      let best = null; for (let t = 0; t < 90; t++) { state = (state * 1103515245 + 12345) & 0x7fffffff; const a = pts[state % pts.length], b = pts[(state >> 9) % pts.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 2) continue; const [dx, dy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], on = pts.filter(([x, y]) => abs((x - a[0]) * dy - (y - a[1]) * dx) < 0.32); if (!best || on.length > best.on.length) best = { a, dx, dy, on }; }
      if (!best) break; const s = best.on.map(([x, y]) => (x - best.a[0]) * best.dx + (y - best.a[1]) * best.dy).sort((a, b) => a - b); let i0 = 0, run = [0, 0]; for (let i = 1; i <= s.length; i++) if (i === s.length || s[i] - s[i - 1] > 0.8) { if (s[i - 1] - s[i0] > run[1] - run[0]) run = [s[i0], s[i - 1]]; i0 = i; }
      const long = run[1] - run[0], inside = best.on.filter(([x, y]) => { const t = (x - best.a[0]) * best.dx + (y - best.a[1]) * best.dy; return t >= run[0] - 0.01 && t <= run[1] + 0.01; });
      // A low roof or a car is as wide as it is long.
      const wide = pts.filter(([x, y]) => { const t = (x - best.a[0]) * best.dx + (y - best.a[1]) * best.dy, d = abs((x - best.a[0]) * best.dy - (y - best.a[1]) * best.dx); return t > run[0] && t < run[1] && d > 0.5 && d < 1.6; }).length;
      if (long < 4.5) break;
      const ends = run.map((t) => [best.a[0] + best.dx * t, best.a[1] + best.dy * t]), w = whose((ends[0][0] + ends[1][0]) / 2, (ends[0][1] + ends[1][1]) / 2);
      if (w >= 0 && wide < inside.length * 0.5 && inside.length * Q * Q > long * 0.22) walls[w].push([...ends.flat(), rank(inside.map((q) => q[2]), 0.6)].map(r2));
      const gone = new Set(inside); pts = pts.filter((q) => !gone.has(q));
    }
  }
  // Hedges and bushes on squares of a meter: many echoes between knee and head height.
  const hedges = blocks.map(() => new Map()), M = n / 4;
  for (let r = 0; r < M; r++) for (let c = 0; c < M; c++) { const x = c - half + 0.5, y = half - r - 0.5, w = whose(x, y); if (w < 0) continue; let s = 0, m = 0, l = 0, o = 0; const hs = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const k = (r * 4 + j) * n + c * 4 + i; s += shrub[k]; m += many[k]; l += leafy[k]; if (owner[k]) o++; hs.push(min(3.4, high[k])); } if (o > 3 || s < 3 || s < m * 0.22 || l / 16 < 0.22) continue; const up = rank(hs, 0.6); if (up > 0.45) hedges[w].set(r * M + c, round(up * 5)); }
  // One bush alone looks like a rock.
  // Nothing grows or stands on a street of the map, which can be wider than the real one.
  const onStreet = (x, y) => street[floor((half - y) * 2) * N + floor((x + half) * 2)] > 1;
  for (const h of hedges) for (const k of [...h.keys()]) if (onStreet((k % M) - half + 0.5, half - floor(k / M) - 0.5)) h.delete(k);
  walls.forEach((l, b) => { walls[b] = l.filter(([x, y, u, v]) => ![0, 0.25, 0.5, 0.75, 1].some((t) => onStreet(x + (u - x) * t, y + (v - y) * t))); });
  for (const h of hedges) for (const k of h.keys()) { const g = [k], seen = new Set(g); for (let i = 0; i < g.length && g.length < 3; i++) for (const o of [1, -1, M, -M, M + 1, M - 1, 1 - M, -1 - M]) if (h.has(g[i] + o) && !seen.has(g[i] + o)) { seen.add(g[i] + o); g.push(g[i] + o); } if (g.length < 3) for (const o of g) h.delete(o); }
  const rows = hedges.map((cells) => { if (!cells.size) return null; const rs = [...cells.keys()].map((k) => floor(k / M)), cs = [...cells.keys()].map((k) => k % M), r0 = min(...rs), c0 = min(...cs), w = max(...cs) - c0 + 1; return { west: c0 - half, north: half - r0, rows: Array.from({ length: max(...rs) - r0 + 1 }, (_, r) => Array.from({ length: w }, (_, c) => String.fromCharCode(48 + (cells.get((r + r0) * M + c + c0) ?? 0))).join("").replace(/0+$/, "")) }; });
  // Trees: the tops of leafy squares over 4 m, near homes and in the parks between them.
  const crown = blur(blur(high.map((h, i) => (h > 2.5 && leafy[i] > 0.22 && !owner[i] ? h : 0)), n, 3), n, 3), trees = [], reachOf = new Uint8Array(N * N); { const q = queue.slice(); q.forEach((k) => { reachOf[k] = 1; }); for (let i = 0; i < q.length; i++) { const k = q[i]; if (reachOf[k] >= 90) continue; for (const o of [k - 1, k + 1, k - N, k + N]) if (o >= 0 && o < N * N && !reachOf[o] && !wet[o]) { reachOf[o] = reachOf[k] + 1; q.push(o); } } }
  for (let r = 10; r < n - 10; r++) for (let c = 10; c < n - 10; c++) {
    const k = r * n + c, v = crown[k]; if (v < 2.6 || !reachOf[(r >> 1) * N + (c >> 1)]) continue; let best = true; for (let j = -9; j <= 9 && best; j++) for (let i = -9; i <= 9; i++) if (crown[k + j * n + i] > v || (crown[k + j * n + i] === v && (j < 0 || (!j && i < 0)))) { best = false; break; } if (!best) continue;
    const near1 = []; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) near1.push(high[k + j * n + i]); const tall = rank(near1, 0.95); if (tall < 4 || tall > 32) continue;
    let wide = 0; const R = 36; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const o = k + j * n + i; if (o > 0 && o < n * n && hypot(i, j) <= R && high[o] > tall * 0.62 && leafy[o] > 0.2) wide++; }
    const [x, y] = spotOf(k); if (hypot(x, y) < half) trees.push([x, y, tall, Math.sqrt((wide * Q * Q) / PI)].map((q) => round(q * 10) / 10));
  }
  // A wide crown has several tops. The highest stands for the tree.
  trees.sort((a, b) => b[2] - a[2]); for (let i = 0; i < trees.length; i++) for (let j = trees.length - 1; j > i; j--) if (hypot(trees[i][0] - trees[j][0], trees[i][1] - trees[j][1]) < min(7, trees[i][3] * 0.75)) trees.splice(j, 1);
  const D = { name: title, by, at, reach: RR, scan: name, year, trees, blocks: blocks.map((b, i) => ({ houses: Object.fromEntries(b.map(({ id, off, share, ...h }) => [id, h])), ground: grounds[i].filter(([k]) => k !== 5), pools: pools[i], walls: walls[i], hedge: rows[i] })) };
  const text = `{\n${Object.entries(D).filter(([k]) => k !== "blocks").map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")},\n"blocks":[\n${D.blocks.map((b) => `{${Object.entries(b).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}}`).join(",\n")}\n]}\n`;
  writeFileSync(new URL(`${out}.json`, import.meta.url), text);
  console.log(`${blocks.length} blocks, ${grounds.flat().length} pieces of ground, ${pools.flat().length} pools, ${walls.flat().length} walls, ${hedges.reduce((s, h) => s + h.size, 0)} m² of hedges and ${trees.length} trees. ${round(text.length / 1024)} KB.`);
}
