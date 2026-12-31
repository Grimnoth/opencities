// Tools shared by the scripts that draw Stockholm and Gothenburg: a building's own axes, and upright fronts with windows, arches, railings and figures.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { MeshoptSimplifier as M } from "meshoptimizer";
import * as THREE from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { lightShape } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";


const { PI, cos, sin, round } = Math, folder = fileURLToPath(new URL(`../../../places/se/${process.env.PLACE ?? "stockholm"}/`, import.meta.url));
export const read = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
const { from } = project(read("place.json").center), ground = groundFrom(read("scene.json").hills);

/** The curved top of an arch, from its right foot to its left. */
export const bow = (t, w, top, n) => Array.from({ length: n + 1 }, (_, i) => [t + (w / 2) * cos((i / n) * PI), top - w / 2 + (w / 2) * sin((i / n) * PI)]);
export const spread = (n, t0, t1) => Array.from({ length: n }, (_, i) => t0 + ((t1 - t0) * (i + 0.5)) / n);
/** A standing figure, `tall` meters high. */
export function figure(f, t, out, z, tall, m) { const k = tall / 2.5; f.lathe(m, t, out, [[z, 0.42 * k], [z + 0.25 * k, 0.4 * k], [z + 0.3 * k, 0.3 * k], [z + 1.2 * k, 0.26 * k], [z + 1.75 * k, 0.36 * k], [z + 2 * k, 0.3 * k], [z + 2.08 * k, 0.1 * k], [z + 2.2 * k, 0.17 * k], [z + 2.42 * k, 0.15 * k], [z + 2.5 * k, 0.04 * k]], 8); }
export const fluted = (f, t, out, r, z0, z1, m) => f.lathe(m, t, out, [[z0, r * 1.3], [z0 + 0.35, r * 1.3], [z0 + 0.4, r * 1.05], [z0 + (z1 - z0) * 0.4, r], [z1 - r * 1.8, r * 0.86], [z1 - r * 1.7, r * 1.05], [z1 - 0.25, r * 1.4], [z1, r * 1.45]], 14);

/** What a building looks like from far away: walls, roofs and towers, without windows, cornices, columns and railings. Every light shape loads with the city, so these must be small.
 * Loose pieces go when they are thin or little, unless they stand tall like a mast or a spire. The rest is simplified to about `most` triangles. */
export async function farShape(s, most = 700) {
  await M.ready; M.useExperimentalFeatures = true;
  const groups = new Map(), out = { position: [], normal: [], uv: [], color: [], kind: [], picture: [], flat: [], under: [] };
  s.kind.forEach((kind, t) => {
    const key = `${kind},${s.color[t * 3]}`; if (!groups.has(key)) groups.set(key, { kind, color: s.color[t * 3], at: new Map(), place: [], index: [] });
    const g = groups.get(key); for (let c = 0; c < 3; c++) { const q = [0, 1, 2].map((j) => round(s.position[t * 9 + c * 3 + j] * 20) / 20), k = q.join(); if (!g.at.has(k)) { g.at.set(k, g.place.length / 3); g.place.push(...q); } g.index.push(g.at.get(k)); }
  });
  const kept = [...groups.values()].map((g) => {
    const up = g.place.map((_, i) => i).slice(0, g.place.length / 3), root = (v) => { while (up[v] !== v) v = up[v] = up[up[v]]; return v; }; for (let i = 0; i < g.index.length; i += 3) { up[root(g.index[i])] = root(g.index[i + 1]); up[root(g.index[i + 1])] = root(g.index[i + 2]); }
    const pieces = new Map(); up.forEach((_, v) => { const k = root(v), p = g.place.slice(v * 3, v * 3 + 3); if (!pieces.has(k)) pieces.set(k, { low: [...p], high: [...p], area: 0 }); const b = pieces.get(k); p.forEach((n, j) => { b.low[j] = Math.min(b.low[j], n); b.high[j] = Math.max(b.high[j], n); }); });
    const corner = (i) => g.place.slice(g.index[i] * 3, g.index[i] * 3 + 3); for (let i = 0; i < g.index.length; i += 3) { const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)], u = b.map((n, j) => n - a[j]), v = c.map((n, j) => n - a[j]); pieces.get(root(g.index[i])).area += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; }
    // The widest a piece can be is its area shared out along its length.
    const stays = (b) => { const [x, y, z] = b.high.map((n, j) => n - b.low[j]), long = Math.hypot(x, y, z); return y > 14 && y > 3 * Math.hypot(x, z) ? true : b.area > 14 && b.area / long > 1.8; }, index = [];
    for (let i = 0; i < g.index.length; i += 3) if (stays(pieces.get(root(g.index[i])))) index.push(...g.index.slice(i, i + 3)); return { ...g, place: new Float32Array(g.place), index };
  }).filter((g) => g.index.length);
  let made = kept; for (let e = 0.1; e < 1.6 && made.reduce((n, g) => n + g.index.length / 3, 0) > most; e *= 1.25) made = kept.map((g) => ({ ...g, index: M.simplify(new Uint32Array(g.index), g.place, 3, 0, e, ["ErrorAbsolute", "Prune"])[0] }));
  for (const g of made) for (let i = 0; i < g.index.length; i += 3) { for (let c = 0; c < 3; c++) { out.position.push(...g.place.slice(g.index[i + c] * 3, g.index[i + c] * 3 + 3)); out.normal.push(0, 1, 0); out.uv.push(0, 0); out.color.push(g.color); out.flat.push(g.color); } out.kind.push(g.kind); out.under.push(g.kind); out.picture.push(0); }
  return out;
}

/** Swaps the light shape of a saved model for a plain one of about `most` triangles. `extra` is a shape seen only from far away, for thin things that `farShape` drops. */
export async function saveFar(id, data, most, extra) {
  const { soup } = await readGlb(data), plain = await farShape(soup, most); if (extra?.sets.size) { const own = (await readGlb(glb(extra))).soup; for (const key of Object.keys(plain)) for (const v of own[key]) plain[key].push(v); }
  const light = await lightShape(plain), model = { ...read(`models/${id}.json`), ...light };
  saveModel(folder, model); writeFileSync(`${folder}scene.json`, JSON.stringify(addToScene(read("scene.json"), model, read("place.json").center)));
  console.log(`${id}: ${light.faces.reduce((n, f) => n + (f.length - 2) / 3, 0)} triangles from far away.`);
}

/** A building with its own axes: `o` is its middle in meters east and north of the map's center, and `u` points along its front. v points left of u, and heights count from the street at `o`. */
export function kit({ o: O, u: U, trim: TRIM, pane: PANE, bars: BARS, into }) {
  // With `into`, everything goes into that kit's shape, so several houses become one model. Each open model takes the same room on the graphics chip, however small it is.
  const V = [-U[1], U[0]], s = into?.s ?? shape(), by = into ? [O[0] - into.o[0], O[1] - into.o[1], ground([O[0] * 2, O[1] * 2]) - ground([into.o[0] * 2, into.o[1] * 2])] : [0, 0, 0];
  const flat = (u, v) => [u * U[0] + v * V[0], u * U[1] + v * V[1]], P = (u, v, z) => { const [x, y] = flat(u, v); return [x + by[0], z + by[2], -y - by[1]]; };
  const half = (u, v) => flat(u, v).map((n, i) => (n + O[i]) * 2), street = ground(half(0, 0)), land = (u, v) => ground(half(u, v)) - street;
  const latLon = (u, v) => { const p = from(half(u, v)); return [p.lat, p.lon].map((n) => round(n * 1e7) / 1e7); };
  /** A spot on the map, in meters from its center, on the building's own axes. */
  const local = ([x, y]) => [(x - O[0]) * U[0] + (y - O[1]) * U[1], (x - O[0]) * V[0] + (y - O[1]) * V[1]];
  /** One upright front from a to b, with its outside on the right. Spots on it are meters along, meters up and meters out. */
  function front(a, b) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], at = (t, z, out = 0) => P(a[0] + d[0] * t + d[1] * out, a[1] + d[1] * t - d[0] * out, z);
    const f = {
      long, at,
      panel(m, t0, t1, z0, z1, out = 0) { s.quad(m, at(t0, z0, out), at(t1, z0, out), at(t1, z1, out), at(t0, z1, out)); },
      /** The sides, top and bottom of something that stands out from the wall. */
      edges(m, t0, t1, z0, z1, o0, o1) {
        s.quad(m, at(t0, z0, o0), at(t0, z0, o1), at(t0, z1, o1), at(t0, z1, o0)); s.quad(m, at(t1, z0, o1), at(t1, z0, o0), at(t1, z1, o0), at(t1, z1, o1));
        s.quad(m, at(t0, z1, o1), at(t1, z1, o1), at(t1, z1, o0), at(t0, z1, o0)); s.quad(m, at(t0, z0, o0), at(t1, z0, o0), at(t1, z0, o1), at(t0, z0, o1));
      },
      slab(m, t0, t1, z0, z1, o0, o1) { f.panel(m, t0, t1, z0, z1, o1); f.edges(m, t0, t1, z0, z1, o0, o1); },
      box(m, t, w, z0, z1, o0, o1) { f.slab(m, t - w / 2, t + w / 2, z0, z1, o0, o1); s.quad(m, at(t + w / 2, z0, o0), at(t - w / 2, z0, o0), at(t - w / 2, z1, o0), at(t + w / 2, z1, o0)); },
      fan(m, line, out) { for (let k = 1; k + 1 < line.length; k++) s.tri(m, at(...line[0], out), at(...line[k], out), at(...line[k + 1], out)); },
      arch(m, t, w, z0, z1, out, n = 8) { f.fan(m, [[t - w / 2, z0], [t + w / 2, z0], ...bow(t, w, z1, n)], out); },
      /** A wall with an open arch in it. */
      pierced(m, t0, t1, z0, z1, out, { t, w, h }) {
        // Cut in the open, above the doorway and below the cornice, so that their shade doesn't run along the whole wall.
        const l = bow(t, w, h, 12), cuts = z1 > 10 ? [9, 20.4, z1] : [z1];
        cuts.forEach((top, i) => {
          const low = i ? cuts[i - 1] : z0; f.panel(m, t0, t - w / 2, low, top, out); f.panel(m, t + w / 2, t1, low, top, out);
          for (let k = 0; k + 1 < l.length; k++) { const [a, b] = [l[k + 1], l[k]]; s.quad(m, at(a[0], i ? low : a[1], out), at(b[0], i ? low : b[1], out), at(b[0], top, out), at(a[0], top, out)); }
        });
        if (z0 < 0) f.panel(m, t - w / 2, t + w / 2, z0, 0, out);
      },
      /** A wall with several open arches, [{ t, w, h }] from left to right, and `deep` meters of vault behind them. */
      arcade(m, t0, t1, z0, z1, out, list, deep = 0) {
        let at0 = t0;
        for (const { t, w, h } of list) {
          f.panel(m, at0, t - w / 2, z0, z1, out); at0 = t + w / 2; const l = [[t + w / 2, z0], ...bow(t, w, h, 14), [t - w / 2, z0]];
          for (let k = 1; k + 2 < l.length; k++) { const [a, b] = [l[k + 1], l[k]]; s.quad(m, at(a[0], a[1], out), at(b[0], b[1], out), at(b[0], z1, out), at(a[0], z1, out)); }
          if (deep) for (let k = 0; k + 1 < l.length; k++) { const [a, b] = [l[k], l[k + 1]]; s.quad(m, at(...a, out), at(...b, out), at(...b, out - deep), at(...a, out - deep)); }
        }
        f.panel(m, at0, t1, z0, z1, out);
      },
      /** A window in its stone frame. `top` is "hood", "gable" or "bow". */
      window(t, z0, z1, { w = 1.55, out = 0, top = "hood", arch = false } = {}) {
        const o = out + 0.14, e = w / 2 + 0.32;
        if (arch) { f.arch(TRIM, t, w + 0.6, z0 - 0.2, z1 + 0.3, out + 0.06); f.arch(PANE, t, w, z0, z1, out + 0.1); }
        else { f.slab(TRIM, t - e, t + e, z0 - 0.2, z1 + 0.35, out, o); f.panel(PANE, t - w / 2, t + w / 2, z0, z1, o + 0.03); }
        const p = arch ? out + 0.13 : o + 0.06; f.panel(BARS, t - 0.05, t + 0.05, z0, z1 - (arch ? 0.05 : 0), p);
        for (let k = 1; k < 4; k++) { const z = z0 + ((arch ? z1 - w / 2 - z0 : z1 - z0) * k) / (arch ? 3 : 4); f.panel(BARS, t - w / 2, t + w / 2, z - 0.035, z + 0.035, p); }
        f.slab(TRIM, t - e - 0.12, t + e + 0.12, z0 - 0.42, z0 - 0.2, out, out + 0.3);
        if (top) f.slab(TRIM, t - e - 0.25, t + e + 0.25, z1 + 0.6, z1 + 0.85, out, out + 0.5);
        if (top === "gable" || top === "bow") { const g = top === "gable" ? [[t - e - 0.25, z1 + 0.85], [t + e + 0.25, z1 + 0.85], [t, z1 + 1.55]] : [[t - e - 0.25, z1 + 0.85], [t + e + 0.25, z1 + 0.85], [t + 0.7, z1 + 1.3], [t, z1 + 1.42], [t - 0.7, z1 + 1.3]]; f.fan(TRIM, g, out + 0.42); for (let k = 1; k < g.length; k++) { const p1 = g[k], p2 = g[(k + 1) % g.length]; s.quad(TRIM, at(...p1, out + 0.42), at(...p1, out), at(...p2, out), at(...p2, out + 0.42)); } }
      },
      small(t, z0, z1, w = 1.15, out = 0) { f.slab(TRIM, t - w / 2 - 0.2, t + w / 2 + 0.2, z0 - 0.18, z1 + 0.18, out, out + 0.1); f.panel(PANE, t - w / 2, t + w / 2, z0, z1, out + 0.13); },
      /** A smooth band along a line of spots, such as the edge of a curved gable. It is `thick` to each side. */
      band(m, line, thick, o0, o1) {
        const l = line.filter((p, i) => !i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 0.02), side = l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(-(b[1] - a[1]) / d) * thick, ((b[0] - a[0]) / d) * thick]; return [[p[0] + n[0], p[1] + n[1]], [p[0] - n[0], p[1] - n[1]]]; });
        for (let i = 0; i + 1 < l.length; i++) { const [a, b] = side[i], [c, d] = side[i + 1], one = (...q) => s.quad(m, ...q); one(at(...a, o1), at(...b, o1), at(...d, o1), at(...c, o1)); one(at(...a, o0), at(...c, o0), at(...d, o0), at(...b, o0)); one(at(...a, o0), at(...a, o1), at(...c, o1), at(...c, o0)); one(at(...b, o0), at(...d, o0), at(...d, o1), at(...b, o1)); }
      },
      /** A round body beside the wall, from [height, radius] pairs. */
      lathe(m, t, out, list, n = 10) { const c = at(t, 0, out); s.skin(m, list.map(([z, r]) => Array.from({ length: n }, (_, i) => { const g = (i / n) * 2 * PI; return [c[0] + r * cos(g), c[1] + z, c[2] - r * sin(g)]; }))); },
      /** A stone railing with its posts at `posts`. */
      railing(t0, t1, z, tall, posts, { out = -0.5, m = TRIM } = {}) {
        const o0 = out - 0.25, o1 = out + 0.25, mid = (t0 + t1) / 2;
        f.box(m, mid, t1 - t0, z, z + tall * 0.24, o0, o1); f.box(m, mid, t1 - t0, z + tall * 0.84, z + tall, o0 - 0.05, o1 + 0.05);
        const l = [t0 + 0.55, ...posts, t1 - 0.55]; for (const p of l) f.box(m, p, 1.1, z, z + tall * 1.05, o0 - 0.1, o1 + 0.1);
        for (let i = 0; i + 1 < l.length; i++) { const room = l[i + 1] - l[i] - 1.1, n = Math.floor(room / 0.62); for (let k = 0; k < n; k++) f.box(m, l[i] + 0.55 + (room * (k + 0.5)) / n, 0.24, z + tall * 0.24, z + tall * 0.84, out - 0.11, out + 0.11); }
      },
    };
    return f;
  }
  /** Saves the shape as a model and puts it on the map, with a light shape of about `far` triangles. `afar` is seen only from there. With FAR=1 in front of the command, only the light shape is drawn again. */
  const save = async ({ far, afar, ...o }) => {
    const out = mkdtempSync(join(tmpdir(), "stockholm-")), file = join(out, "model.glb"), data = glb(s);
    try { if (!process.env.FAR) { writeFileSync(file, data); await addLandmark(folder, file, { at: latLon(0, 0), by: "jgerell", license: "ODbL-1.0", ...o }, console.log); } } finally { rmSync(out, { recursive: true }); }
    await saveFar(o.id, data, far, afar);
  };
  return { s, o: O, P, land, latLon, local, front, save };
}

/** Shapes that several of the buildings use. */
export function more({ s, P, front }) {
  const box4 = (u0, u1, v0, v1) => ({ S: front([u0, v0], [u1, v0]), E: front([u1, v0], [u1, v1]), N: front([u1, v1], [u0, v1]), W: front([u0, v1], [u0, v0]) });
  const rect = (u0, u1, v0, v1, z) => [P(u0, v0, z), P(u1, v0, z), P(u1, v1, z), P(u0, v1, z)];
  const m = {
    box4, rect,
    /** Rings with n sides round a spot, from [height, radius] pairs. `turn` is a share of one side. */
    turned(mat, u, v, list, n = 8, turn = 0.5) { s.skin(mat, list.map(([z, r]) => Array.from({ length: n }, (_, i) => { const g = ((i + turn) / n) * 2 * PI; return P(u + r * cos(g), v + r * sin(g), z); }))); },
    /** A block that gets narrower in steps, from [height, how far in] pairs. */
    tiers(mat, [u0, u1, v0, v1], list, cap = true) { s.skin(mat, list.map(([z, i]) => rect(u0 + i, u1 - i, v0 + i, v1 - i, z)), { cap }); },
    /** A roof with its ridge along u. `h0` and `h1` are how far its ends slope in. */
    ridge(mat, u0, u1, v0, v1, z0, z1, h0 = 0, h1 = 0, wall = mat) {
      const v = (v0 + v1) / 2, a = P(u0 + h0, v, z1), b = P(u1 - h1, v, z1), [p, q, r, t] = rect(u0, u1, v0, v1, z0);
      s.quad(mat, p, q, b, a); s.quad(mat, r, t, a, b); s.tri(h1 ? mat : wall, q, r, b); s.tri(h0 ? mat : wall, t, p, a);
    },
    clock(f, t, z, out, r) {
      const ring = (q) => Array.from({ length: 20 }, (_, i) => [t + q * cos((i / 20) * 2 * PI), z + q * sin((i / 20) * 2 * PI)]);
      f.fan("gold #c79b45", ring(r), out + 0.05); f.fan("paint #24272a", ring(r * 0.93), out + 0.09);
      for (let i = 0; i < 12; i++) { const g = (i / 12) * 2 * PI, a = [t + r * 0.68 * cos(g), z + r * 0.68 * sin(g)], b = [t + r * 0.86 * cos(g), z + r * 0.86 * sin(g)]; s.bar("gold #c79b45", f.at(...a, out + 0.11), f.at(...b, out + 0.11), r * 0.07, 0.04); }
      s.bar("gold #c79b45", f.at(t, z, out + 0.13), f.at(t - r * 0.35, z + r * 0.42, out + 0.13), r * 0.08, 0.04); s.bar("gold #c79b45", f.at(t, z, out + 0.13), f.at(t + r * 0.25, z + r * 0.72, out + 0.13), r * 0.06, 0.04);
    },
    disc(f, mat, t, z, r, out, n = 14) { f.fan(mat, Array.from({ length: n }, (_, i) => [t + r * cos((i / n) * 2 * PI), z + r * sin((i / n) * 2 * PI)]), out); },
    cross(mat, u, v, z, h, w = 0.14) { s.bar(mat, P(u, v, z), P(u, v, z + h), w); s.bar(mat, P(u, v - h * 0.27, z + h * 0.62), P(u, v + h * 0.27, z + h * 0.62), w); },
    gable(f, mat, t0, t1, z0, z1, o0, o1) { const mid = (t0 + t1) / 2, g = [[t0, z0], [t1, z0], [mid, z1]]; f.fan(mat, g, o1); for (let k = 1; k < 3; k++) { const a = g[k], b = g[(k + 1) % 3]; s.quad(mat, f.at(...a, o1), f.at(...a, o0), f.at(...b, o0), f.at(...b, o1)); } },
  };
  return m;
}

/** The corners of an outline, counterclockwise. */
export const turned = (ring) => (ring.reduce((n, p, i) => { const q = ring[(i + 1) % ring.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? [...ring].reverse() : ring);
/** An outline moved `d` meters inward. */
export const inset = (ring, d) => ring.map((p, i) => {
  const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], n = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; }, m = n(a, p), o = n(p, b), k = Math.max(0.35, 1 + m[0] * o[0] + m[1] * o[1]);
  return [p[0] + ((m[0] + o[0]) * d) / k, p[1] + ((m[1] + o[1]) * d) / k];
});
/** Roofs and walls for a building with any outline. */
export function plan({ s, P, front }) {
  const v2 = (l) => l.map((p) => new THREE.Vector2(...p));
  const g = {
    /** A flat top over an outline, with `holes` left open for courtyards. */
    top(m, ring, z, holes = []) { const all = [ring, ...holes].flat(); for (const t of THREE.ShapeUtils.triangulateShape(v2(ring), holes.map(v2))) { let [a, b, c] = t.map((i) => all[i]); if ((b[0] - a[0]) * (c[1] - a[1]) < (b[1] - a[1]) * (c[0] - a[0])) [b, c] = [c, b]; s.tri(m, P(...a, z), P(...b, z), P(...c, z)); } },
    /** A roof that slopes in from every side, from [height, how far in] pairs, and is flat on top. */
    roof(m, ring, list, { holes, lid = m } = {}) { s.skin(m, list.map(([z, d]) => inset(ring, d).map((p) => P(...p, z))), { cap: false }); g.top(lid, inset(ring, list.at(-1)[1]), list.at(-1)[0], holes); },
    /** Calls `draw` with the front of every side of an outline. */
    sides(ring, draw) { ring.forEach((p, i) => draw(front(p, ring[(i + 1) % ring.length]), i)); },
    /** A courtyard: walls that look inward, and its ground. */
    court(ring, z0, z1, wall, draw) { const r = [...ring].reverse(); r.forEach((p, i) => { const f = front(p, r[(i + 1) % r.length]); f.panel(wall, 0, f.long, z0, z1); draw?.(f); }); g.top("stone #8f8a80", ring, z0); },
  };
  return g;
}
