// Tools for the whitewashed and laterite churches of Panaji and Old Goa: tiled roofs, framed windows, columns, gables and crosses.
// Built on masonry.mjs. A plan is a list of [east, north] corners in meters, counterclockwise seen from above.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { bow, box, grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, cos, sin, max, min, round } = Math;
export { bow, box, grow, lift, sides };
export const LATERITE = "ashlar #8c5e44", LATERITE2 = "stone #7b523c", LIME = "paint #f1ede3", TRIM = "paint #dcd5c6", BASALT = "ashlar #6f6760", BASALT2 = "stone #7b726a", TILE = "tile #8d5442", RIDGE = "tile #774636", DARK = "stone #2e2925", WOOD = "wood #5b3d2a", PAVE = "stone #a08a78", CROSS = "stone #d8d2c5", SHUTTER = "wood #7a3a2c";
/** Circle points on a side. */
export const disc = (u, y, r, n = 20) => Array.from({ length: n }, (_, i) => [u + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]);

export function goan() {
  const k = masonry(), { s } = k;
  const m = {
    ...k,
    count: () => [...s.sets.values()].reduce((t, l) => t + l.length / 9, 0),
    high: () => { let h = -1e9; for (const l of s.sets.values()) for (let i = 1; i < l.length; i += 3) h = max(h, l[i]); return h; },
    /** A solid block on any plan. */
    mass(name, plan, y0, y1, top = name) { s.skin(name, [lift(plan, y0), lift(plan, y1)], { cap: false }); k.lid(top, plan, y1); },
    /** A window or door for `wall`, with a dark back and a frame that stands out a little. `y0` is its foot, `h` its height. */
    hole(f, u, y0, w, h, { deep = 0.35, back = DARK, side, frame = TRIM, line = 0.22, out = 0.1, arch = false, rise = w / 2, sill = true, bars = false, sky = false } = {}) {
      return { u0: u - w / 2, u1: u + w / 2, y0, y1: y0 + h, deep, arch, rise, side, fill(o, d) {
        const top = arch ? o.y1 - rise : o.y1, at = (q, e) => { const [a, b] = bow(w / 2 + e, rise + e, q / 12); return [u + a, o.y1 - rise + b]; };
        if (!sky) { k.pane(back, f, o.u0, o.u1, y0, top, d); if (arch) for (let i = 0; i < 12; i++) s.tri(back, f.at(u, top, d), f.at(...at(i + 1, 0), d), f.at(...at(i, 0), d)); }
        if (bars) { k.block(frame, f, u - 0.06, u + 0.06, y0, o.y1, d, d + 0.08); for (let y = y0 + 0.9; y < top; y += 0.9) k.block(frame, f, o.u0, o.u1, y - 0.04, y + 0.04, d, d + 0.07); }
        if (!frame) return;
        for (const e of [-1, 1]) k.block(frame, f, ...(e < 0 ? [o.u0 - line, o.u0] : [o.u1, o.u1 + line]), y0, top, 0, out);
        if (arch) for (let i = 0; i < 12; i++) { s.quad(frame, f.at(...at(i, 0), out), f.at(...at(i + 1, 0), out), f.at(...at(i + 1, line), out), f.at(...at(i, line), out)); s.quad(frame, f.at(...at(i, line), out), f.at(...at(i + 1, line), out), f.at(...at(i + 1, line), 0), f.at(...at(i, line), 0)); }
        else k.block(frame, f, o.u0 - line, o.u1 + line, o.y1, o.y1 + line, 0, out);
        if (sill) k.block(frame, f, o.u0 - line * 1.4, o.u1 + line * 1.4, y0 - line * 0.9, y0, 0, out * 2);
      } };
    },
    /** A pitched roof on a box [x0, x1, y0, y1]. `run` is the way its ridge goes: "x" or "y". `hips` names the ends that slope too, out of "a" (low) and "b" (high). */
    roof([x0, x1, y0, y1], eave, ridge, { run = "x", hips = "ab", over = 0.55, wall = LIME, tile = TILE, thick = 0.18 } = {}) {
      const X = run === "x", [a0, a1, b0, b1] = X ? [x0, x1, y0, y1] : [y0, y1, x0, x1], half = (b1 - b0) / 2, mid = (b0 + b1) / 2, slope = (ridge - eave) / half, low = eave - slope * over;
      const p = (a, b, y) => (X ? [a, y, -b] : [b, y, -a]), flip = (q) => (X ? q : [...q].reverse()), face = (name, ...q) => { const r = flip(q); r.length === 3 ? s.tri(name, ...r) : s.quad(name, ...r); };
      const e0 = a0 - over, e1 = a1 + over, c0 = b0 - over, c1 = b1 + over, r0 = hips.includes("a") ? min(a0 + half, (a0 + a1) / 2) : e0, r1 = hips.includes("b") ? max(a1 - half, (a0 + a1) / 2) : e1;
      face(tile, p(e0, c0, low), p(e1, c0, low), p(r1, mid, ridge), p(r0, mid, ridge));
      face(tile, p(e1, c1, low), p(e0, c1, low), p(r0, mid, ridge), p(r1, mid, ridge));
      if (hips.includes("a")) face(tile, p(e0, c1, low), p(e0, c0, low), p(r0, mid, ridge)); else { face(wall, p(a0, b1, eave - 0.05), p(a0, b0, eave - 0.05), p(a0, mid, ridge - 0.08)); face(tile, p(e0, c0, low), p(r0, mid, ridge), p(r0, mid, ridge - thick), p(e0, c0, low - thick)); face(tile, p(r0, mid, ridge), p(e0, c1, low), p(e0, c1, low - thick), p(r0, mid, ridge - thick)); }
      if (hips.includes("b")) face(tile, p(e1, c0, low), p(e1, c1, low), p(r1, mid, ridge)); else { face(wall, p(a1, b0, eave - 0.05), p(a1, b1, eave - 0.05), p(a1, mid, ridge - 0.08)); face(tile, p(r1, mid, ridge), p(e1, c0, low), p(e1, c0, low - thick), p(r1, mid, ridge - thick)); face(tile, p(e1, c1, low), p(r1, mid, ridge), p(r1, mid, ridge - thick), p(e1, c1, low - thick)); }
      // The underside and edge of the eaves.
      const ring = box(X ? e0 : c0, X ? e1 : c1, X ? c0 : e0, X ? c1 : e1); s.skin(tile, [lift(ring, low - thick), lift(ring, low)], { cap: false }); k.lid(wall, ring, low - thick, true);
      const cap = (a, b) => s.bar(RIDGE, a, b, 0.32, 0.22); cap(p(r0, mid, ridge + 0.03), p(r1, mid, ridge + 0.03));
      if (hips.includes("a")) for (const c of [c0, c1]) cap(p(e0, c, low + 0.03), p(r0, mid, ridge + 0.03)); if (hips.includes("b")) for (const c of [c0, c1]) cap(p(e1, c, low + 0.03), p(r1, mid, ridge + 0.03));
    },
    /** A roof that slopes one way from the side `high` ("n", "s", "e" or "w"). */
    lean([x0, x1, y0, y1], low, top, high, { over = 0.45, wall = LIME, tile = TILE } = {}) {
      const at = (x, y) => { const t = { n: (y - y0) / (y1 - y0), s: (y1 - y) / (y1 - y0), e: (x - x0) / (x1 - x0), w: (x1 - x) / (x1 - x0) }[high]; return [x, low + (top - low) * t, -y]; };
      const [a, b, c, d] = [[x0 - (high === "w" ? 0 : over), y0 - (high === "s" ? 0 : over)], [x1 + (high === "e" ? 0 : over), y0 - (high === "s" ? 0 : over)], [x1 + (high === "e" ? 0 : over), y1 + (high === "n" ? 0 : over)], [x0 - (high === "w" ? 0 : over), y1 + (high === "n" ? 0 : over)]].map((q) => at(...q));
      const dn = (q) => [q[0], q[1] - 0.18, q[2]]; s.quad(tile, a, b, c, d); s.quad(wall, dn(d), dn(c), dn(b), dn(a)); for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) s.quad(tile, dn(p), dn(q), q, p);
      const w = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((q) => at(...q)); w.forEach((p, i) => { const q = w[(i + 1) % 4], f = (v) => [v[0], low - 0.05, v[2]]; s.quad(wall, f(p), f(q), q, p); });
    },
    /** A round column with a base and a flared capital, on a side. */
    column(name, f, u, y0, y1, r, d) { const [x, , z] = f.at(u, 0, d), h = y1 - y0; k.turned(name, x, -z, [[r * 1.35, y0], [r * 1.35, y0 + h * 0.03], [r, y0 + h * 0.06], [r * 0.86, y1 - h * 0.13], [r * 1.05, y1 - h * 0.11], [r * 1.5, y1 - h * 0.02], [r * 1.5, y1]], 12); },
    /** A pilaster with a base and a capital. */
    pilaster(name, f, u, w, y0, y1, d = 0.3) { const a = u - w / 2, b = u + w / 2, h = y1 - y0; k.block(name, f, a, b, y0, y1, 0, d); k.block(name, f, a - w * 0.12, b + w * 0.12, y0, y0 + min(0.7, h * 0.09), 0, d + 0.12); k.block(name, f, a - w * 0.12, b + w * 0.12, y1 - min(0.55, h * 0.08), y1, 0, d + 0.14); },
    /** A stepped cornice along part of a side, closed at its ends. */
    cornice(name, f, u0, u1, y, { h = 0.7, out = 0.6 } = {}) { k.block(name, f, u0 - out * 0.35, u1 + out * 0.35, y, y + h * 0.4, 0, out * 0.35); k.block(name, f, u0 - out * 0.7, u1 + out * 0.7, y + h * 0.4, y + h * 0.72, 0, out * 0.7); k.block(name, f, u0 - out, u1 + out, y + h * 0.72, y + h, 0, out); },
    /** A triangle over a door or window. */
    pediment(name, f, u, w, y, h, d = 0.4) { const a = u - w / 2, b = u + w / 2; k.block(name, f, a, b, y, y + 0.22, 0, d + 0.1); k.slab(name, f, [[a, y + 0.22], [b, y + 0.22], [u, y + h]], 0, d * 0.6); for (const [p, q] of [[[a, y + 0.22], [u, y + h]], [[u, y + h], [b, y + 0.22]]]) s.bar(name, f.at(...p, d * 0.6), f.at(...q, d * 0.6), d * 0.8, 0.2); },
    /** A cross, `h` high, facing the way `f` does. */
    cross(name, f, u, y, h, d = 0, w = h * 0.12) { const wide = h * 0.3; k.block(name, f, u - w / 2, u + w / 2, y, y + h, d - w / 2, d + w / 2); k.block(name, f, u - wide, u + wide, y + h * 0.62, y + h * 0.62 + w, d - w / 2, d + w / 2); },
    /** A pointed stone on a square foot. */
    pinnacle(name, x, n, y, h, r) { k.square(name, x, n, [[r, y], [r, y + h * 0.3], [r * 1.25, y + h * 0.32], [r * 1.25, y + h * 0.38]]); k.turned(name, x, n, [[r * 0.5, y + h * 0.38], [r * 0.95, y + h * 0.52], [r * 0.75, y + h * 0.66], [r * 0.25, y + h * 0.84], [0.01, y + h]], 10); },
    /** A stone ball on a short neck, `h` high in all. */
    ball(name, x, n, y, h) { const r = h * 0.3, c = y + h - r; k.square(name, x, n, [[r * 1.05, y], [r * 1.05, y + h * 0.16]]); k.turned(name, x, n, [[r * 0.75, y + h * 0.16], [r * 0.42, y + h * 0.36], ...Array.from({ length: 7 }, (_, i) => { const a = -1.1 + (i / 6) * 2.67; return [r * cos(a), c + r * sin(a)]; })], 10); },
    /** A railing of small round posts along a line on a side. `y` may slope from the start to the end. */
    railing(name, f, u0, u1, y0, y1, { h = 0.95, d = 0, pitch = 0.42, thick = 0.24, ends = true } = {}) {
      const n = max(2, round((u1 - u0) / pitch)), up = (u) => y0 + ((y1 - y0) * (u - u0)) / (u1 - u0), at = (u, y) => f.at(u, up(u) + y, d);
      s.bar(name, at(u0, 0.08), at(u1, 0.08), thick, 0.16); s.bar(name, at(u0, h - 0.08), at(u1, h - 0.08), thick * 1.15, 0.16);
      for (let i = 0; i < n; i++) { const u = u0 + ((u1 - u0) * (i + 0.5)) / n, [x, y, z] = at(u, 0.12); k.turned(name, x, -z, [[0.06, y], [0.115, y + (h - 0.28) * 0.35], [0.05, y + (h - 0.28) * 0.8], [0.08, y + h - 0.26]], 5); }
      if (ends) for (const u of [u0, u1]) { const [x, y, z] = at(u, 0); k.square(name, x, -z, [[thick * 0.72, y - 0.1], [thick * 0.72, y + h + 0.05], [thick * 0.95, y + h + 0.07], [thick * 0.95, y + h + 0.17], [0.02, y + h + 0.32]]); }
    },
  };
  return m;
}

/** The map's own ground in meters above the ground at `at`, by [east, north] meters from it. Undefined before the place is built. */
export function groundAt(folder, at) {
  if (!folder || !existsSync(join(folder, "scene.json"))) return undefined;
  const read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = read("place.json"), g = groundOf(read("scene.json").hills), e = (at[1] - center[1]) * 111320 * cos((center[0] * PI) / 180), n = (at[0] - center[0]) * 111320, zero = g(e, -n);
  return (x, y) => g(e + x, -(n + y)) - zero;
}

/** Carries every wall that ends at the street on below it, by `down` meters, because the ground falls away along a wide building. */
export function deepen(s, down) {
  for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => p.slice(i + k, i + k + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.abs(n[1]) < 0.05 * Math.hypot(...n)) for (const k of [1, 4, 7]) if (Math.abs(p[i + k]) < 0.03) p[i + k] = -down;
  }
}
/** With GLB=/folder in the environment, only saves the model there. Otherwise puts it on the map. */
export async function put(folder, m, { deep, ...o }) {
  if (deep) deepen(m.s, deep);
  console.log(`${o.id}: ${round(m.count()).toLocaleString("en")} triangles, highest point ${m.high().toFixed(1)} m`);
  if (process.env.GLB) { mkdirSync(process.env.GLB, { recursive: true }); writeFileSync(join(process.env.GLB, `${o.id}.glb`), m.save()); return; }
  if (!folder) throw new Error("Give the place's folder, such as places/in/panaji, or set GLB=/folder to only save the model there.");
  const tmp = mkdtempSync(join(tmpdir(), "panaji-"));
  try {
    writeFileSync(join(tmp, "a.glb"), m.save());
    await addLandmark(folder, join(tmp, "a.glb"), { by: "gdilla", source: `https://www.openstreetmap.org/${{ w: "way", r: "relation" }[o.building[0]]}/${o.building.slice(1)}`, license: "ODbL-1.0", credit: "© OpenStreetMap contributors", ...o }, console.log);
  } finally { rmSync(tmp, { recursive: true }); }
}
