// Parts that York's medieval buildings share: pointed windows with tracery, buttresses, pinnacles, battlements and lead roofs.
// The scripts named york-*.mjs use it. Each draws one landmark, on a plan measured from the Environment Agency's laser scan.
// A plan is a list of [u, v] corners in meters, counterclockwise seen from above. Heights are meters above the street.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { above, EA, heights } from "../../../packages/opencities/src/builder/england.mjs";
import { bow, box, grow, masonry } from "./masonry.mjs";
import { mix } from "./tools.mjs";

export { box, grow, mix };
const { PI, cos, floor, sin, hypot, max, min } = Math;

/** Magnesian limestone from Tadcaster, creamy where it was renewed and gray higher up, under lead, slate and clay pantiles. The far-away version keeps 18 colors, so use few. */
export const M = { stone: "ashlar #d5c8a9", trim: "stone #dfd4b9", worn: "ashlar #c0b498", dark: "stone #9f957f", pane: "slate #39424a", lead: "stone #a9aba8", tile: "slate #a2603f", oak: "paint #4a3b2f", iron: "metal #2c2e30", grass: "paint #6d8545", path: "stone #a79f8e", lamp: "lamp #f0d9a0" };

/** A wall from one corner to the next, with the outside on the right. `at(s, y, d)` is s meters along it as seen from outside, and d meters out. */
export function side(a, b, out = 0) {
  const long = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], o = [a[0] + t[1] * out, a[1] - t[0] * out];
  return { long, t, out: [t[1], -t[0]], plan: (s, d = 0) => [o[0] + t[0] * s + t[1] * d, o[1] + t[1] * s - t[0] * d], at: (s, y, d = 0) => [o[0] + t[0] * s + t[1] * d, y, -(o[1] + t[1] * s - t[0] * d)] };
}
export const around = (plan) => plan.map((p, i) => side(p, plan[(i + 1) % plan.length]));
/** A plan with `n` sides around a spot. `r` reaches its corners, and `turn` is where the first one is, in degrees from the u axis. */
export const ring = ([x, y], r, n = 8, turn = 0) => Array.from({ length: n }, (_, i) => { const a = ((turn + (i * 360) / n) * PI) / 180; return [x + r * cos(a), y + r * sin(a)]; });
/** The laser scan around a spot, as a function of meters east and north of it: `ground` in meters above the sea, or `last` and `first` in meters above the ground. */
export async function reader(layer, at, half) {
  const { up, n } = layer === "ground" ? await heights("ground", at, half, 1) : await above(layer, at, half);
  const get = (c, r) => { const v = up[max(0, min(n - 1, r)) * n + max(0, min(n - 1, c))]; return v < -1000 ? 0 : v / 10; };
  return (x, y) => { const c = x + half - 0.5, r = half - y - 0.5, i = floor(c), j = floor(r); return mix(mix(get(i, j), get(i + 1, j), c - i), mix(get(i, j + 1), get(i + 1, j + 1), c - i), r - j); };
}
/** Evenly spaced middles of `n` bays between two spots. */
export const bays = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);

export function york() {
  const k = masonry(), { s } = k, d = { ...k, k }, up = ([x, y], z) => [x, z, -y];

  /** A flat piece whose front faces a direction, whichever way its corners run. */
  const face = (d.face = (m, dir, ...p) => {
    const u = p[1].map((v, i) => v - p[0][i]), w = p[2].map((v, i) => v - p[0][i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], q = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] < 0 ? [...p].reverse() : p;
    for (let i = 1; i + 1 < q.length; i++) s.tri(m, q[0], q[i], q[i + 1]);
  });
  /** A piece of roof from [u, v, height] corners. */
  const roof = (d.roof = (m, ...p) => face(m, [0, 1, 0], ...p.map(([u, v, z]) => [u, z, -v])));
  d.prism = (wall, top, plan, z0, z1) => { for (const f of around(plan)) k.pane(wall, f, 0, f.long, z0, z1, 0); if (top) k.lid(top, plan, z1); };
  /** Slopes from a plan up to another with as many corners, or up to one spot. */
  d.slopes = (m, a, z0, b, z1) => a.forEach((p, i) => { const n = (i + 1) % a.length; if (typeof b[0] === "number") s.tri(m, up(p, z0), up(a[n], z0), up(b, z1)); else s.quad(m, up(p, z0), up(a[n], z0), up(b[n], z1), up(b[i], z1)); });
  /** A roof with a ridge over a rectangle, with upright ends of `wall`, or ends that slope in by `hip`. */
  d.ridged = (m, u0, u1, v0, v1, low, high, { along = "u", hip = 0, wall = M.stone } = {}) => {
    const turn = along === "v", [a0, a1, c0, c1] = turn ? [v0, v1, u0, u1] : [u0, u1, v0, v1], c = (c0 + c1) / 2, p = (a, b, z) => (turn ? [b, a, z] : [a, b, z]);
    for (const q of [c0, c1]) roof(m, p(a0, q, low), p(a1, q, low), p(a1 - hip, c, high), p(a0 + hip, c, high));
    for (const [a, w] of [[a0, 1], [a1, -1]]) { const t = [p(a, c0, low), p(a, c1, low), p(a + w * hip, c, high)]; if (hip) roof(m, ...t); else if (wall) face(wall, turn ? [0, 0, w] : [-w, 0, 0], ...t.map(([x, y, z]) => [x, z, -y])); }
  };

  /** An upright rectangle that is seen from behind the wall. */
  const back = (d.back = (m, f, a, b, y0, y1, e) => s.quad(m, f.at(b, y0, e), f.at(a, y0, e), f.at(a, y1, e), f.at(b, y1, e)));
  /** A bar of stone along a line of [right, up] spots on a wall, `w` wide, standing `out` in front of depth `e`. */
  const rib = (d.rib = (m, f, pts, w, e, out) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(-(b[1] - a[1]) / l) * w * 0.5, ((b[0] - a[0]) / l) * w * 0.5], q = [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], at = (j, z) => f.at(...q[j], z);
      s.quad(m, at(0, e + out), at(1, e + out), at(2, e + out), at(3, e + out)); s.quad(m, at(3, e + out), at(2, e + out), at(2, e), at(3, e)); s.quad(m, at(0, e), at(1, e), at(1, e + out), at(0, e + out));
      if (out > 0.5) s.quad(m, at(3, e), at(2, e), at(1, e), at(0, e));
    }
  });
  const arch = (c, y, r, rise, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const [a, b] = bow(r, rise, i / n); return [c + a, y + b]; });
  /** Glass behind stone tracery: upright bars, a small arch over each light, and larger arches or a ring in the head. */
  const tracery = (d.tracery = (f, lights = 3, { bars = [], m = M.trim, glass = M.pane, w = 0.16, head = "ring" } = {}) => (h, e) => {
    const r = (h.u1 - h.u0) / 2, c = (h.u0 + h.u1) / 2, rise = h.rise ?? r, top = h.arch ? h.y1 - rise : h.y1, one = (2 * r) / lights, out = 0.14;
    // The glass follows the arch, or its corners would show in front of the wall.
    k.pane(glass, f, h.u0, h.u1, h.y0, top, e);
    if (h.arch) { const line = arch(c, top, r, rise, 10); for (let i = 0; i < 10; i++) s.tri(glass, f.at(c, top, e), f.at(...line[i + 1], e), f.at(...line[i], e)); }
    for (let i = 1; i < lights; i++) k.block(m, f, h.u0 + i * one - w / 2, h.u0 + i * one + w / 2, h.y0, top, e, e + out);
    for (const y of bars) k.block(m, f, h.u0, h.u1, y - w / 2, y + w / 2, e, e + out);
    if (!h.arch) return;
    const small = one * 0.75; for (let i = 0; i < lights; i++) rib(m, f, arch(h.u0 + (i + 0.5) * one, top - small * 0.35, one / 2, small, 6), w * 0.7, e, out);
    if (lights < 2) return;
    if (head === "ring") { const q = r * 0.42, y = top + rise * 0.46; rib(m, f, Array.from({ length: 13 }, (_, i) => [c + q * cos((i / 6) * PI), y + q * sin((i / 6) * PI)]), w * 0.8, e, out); if (lights > 3) for (const g of [-1, 1]) rib(m, f, arch(c + g * r * 0.5, top, r * 0.5, rise * 0.55, 6), w * 0.8, e, out); }
    // Upright bars that run on to the arch, as in windows after about 1360.
    else for (let i = 1; i < lights * 2; i++) { const u = h.u0 + (i * one) / 2, x = Math.abs(u - c) / r, y = top + rise * max(0, 1 - x ** 1.7) * 0.97; if (y > top + 0.4) k.pane(m, f, u - w * 0.35, u + w * 0.35, top + small * 0.4, y, e + out); }
  });
  /** An opening with a pointed arch. `y1` is its tip. */
  const gothic = (d.gothic = (f, c, w, y0, y1, o = {}) => ({ u0: c - w / 2, u1: c + w / 2, y0, y1, arch: true, rise: o.rise ?? w * 0.95, deep: o.deep ?? 0.55, fill: o.fill ? o.fill(f) : tracery(f, o.lights ?? 3, o) }));
  /** A molding over the arch of an opening. */
  d.hood = (f, h, m = M.trim, w = 0.28, out = 0.16) => rib(m, f, arch((h.u0 + h.u1) / 2, h.y1 - h.rise, (h.u1 - h.u0) / 2 + w * 0.5, h.rise + w * 0.6, 10), w, 0, out);
  /** A steep gable of stone bars over an opening, with a finial. */
  d.gablet = (f, c, w, y0, y1, m = M.trim, out = 0.3) => { rib(m, f, [[c - w / 2, y0], [c, y1], [c + w / 2, y0]], 0.26, 0, out); k.block(m, f, c - 0.14, c + 0.14, y1 - 0.2, y1 + 0.9, 0, out); };

  /** A band that runs along a wall. */
  d.band = (m, f, a, b, y, h = 0.35, out = 0.18) => { k.mould(m, f, a, b, [[0, y - h], [out, y - h * 0.5], [out, y], [0, y + h * 0.4]]); };
  /** Battlements that stand on a wall, seen from both sides. */
  d.battlements = (m, f, a, b, y, { low = 0.6, h = 0.8, w = 1.3, gap = 0.9, d0 = -0.45, d1 = 0 } = {}) => {
    const wall = (u0, u1, y0, y1) => { k.block(m, f, u0, u1, y0, y1, d0, d1); back(m, f, u0, u1, y0, y1, d0); };
    wall(a, b, y, y + low); const n = max(1, Math.round((b - a + gap) / (w + gap))), step = (b - a + gap) / n;
    for (let i = 0; i < n; i++) wall(a + i * step, a + (i + 1) * step - gap, y + low, y + low + h);
  };
  /** A pinnacle: a square shaft, a tall thin spire with knobs up its edges, and a finial. */
  const pinnacle = (d.pinnacle = (m, [x, y], y0, y1, r = 0.45, { shaft = 0.4, knobs = 3 } = {}) => {
    const z = mix(y0, y1, shaft); k.square(m, x, y, [[r, y0], [r, z], [r * 1.25, z + 0.05], [r * 1.25, z + 0.25], [r * 0.85, z + 0.3], [0.05, y1]]);
    for (let i = 1; i <= knobs; i++) { const t = i / (knobs + 1), h = mix(z + 0.3, y1, t), q = r * 0.85 * (1 - t) + 0.12; k.square(m, x, y, [[q * 0.6, h - 0.12], [q * 1.35, h], [q * 0.6, h + 0.14]], 45); }
    k.square(m, x, y, [[0.05, y1 - 0.45], [0.2, y1 - 0.3], [0.05, y1 - 0.12]], 45);
  });
  /** A buttress in steps: `steps` lists [height, meters out] from the bottom up, each with a sloping top. */
  d.buttress = (m, f, c, w, steps, foot = 0, trim = M.trim) => {
    let y = foot;
    steps.forEach(([h, out], i) => {
      const next = steps[i + 1]?.[1] ?? 0, a = c - w / 2, b = c + w / 2, z = h + (out - next) * 0.9;
      k.pane(m, f, a, b, y, h, out); for (const [u, g] of [[a, -1], [b, 1]]) { const p = [f.at(u, y, 0), f.at(u, y, out), f.at(u, h, out), f.at(u, z, next), f.at(u, z, 0)]; face(m, [f.t[0] * g, 0, -f.t[1] * g], ...p); }
      s.quad(trim, f.at(a, h, out), f.at(b, h, out), f.at(b, z, next), f.at(a, z, next)); y = h;
    });
  };
  /** An arched prop from a buttress to a higher wall. `d0` and `d1` are how far out it starts and ends. */
  d.flyer = (m, f, c, w, [d0, y0], [d1, y1], thick = 1) => {
    const n = 6, q = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [mix(d0, d1, t), mix(y0, y1, t), mix(y0, y1, t) - thick - (1 - Math.sqrt(1 - (1 - t) ** 2)) * (y1 - y0) * 0.55]; });
    for (let i = 0; i < n; i++) { const [a, b] = [q[i], q[i + 1]], u = [c - w / 2, c + w / 2]; for (const [x, g] of [[u[0], -1], [u[1], 1]]) face(m, [f.t[0] * g, 0, -f.t[1] * g], f.at(x, a[2], a[0]), f.at(x, b[2], b[0]), f.at(x, b[1], b[0]), f.at(x, a[1], a[0])); face(m, [0, 1, 0], f.at(u[0], a[1], a[0]), f.at(u[1], a[1], a[0]), f.at(u[1], b[1], b[0]), f.at(u[0], b[1], b[0])); face(m, [0, -1, 0], f.at(u[0], a[2], a[0]), f.at(u[1], a[2], a[0]), f.at(u[1], b[2], b[0]), f.at(u[0], b[2], b[0])); }
  };
  /** A round window with stone spokes. */
  d.rose = (f, [c, y], r, { m = M.trim, glass = M.pane, deep = 0.4, spokes = 12 } = {}) => {
    const n = 24, at = (q, i, e) => f.at(c + q * cos((i / n) * 2 * PI), y + q * sin((i / n) * 2 * PI), e);
    for (let i = 0; i < n; i++) s.tri(glass, f.at(c, y, 0.06), at(r, i, 0.06), at(r, i + 1, 0.06));
    k.hoop(m, f, [c, y], [[r + 0.35, 0], [r + 0.35, 0.3], [r, 0.22], [r, 0.06]], n); k.hoop(m, f, [c, y], [[r * 0.34, 0.06], [r * 0.34, 0.2], [r * 0.24, 0.2], [r * 0.24, 0.06]], 16);
    for (let i = 0; i < spokes; i++) { const a = (i / spokes) * 2 * PI; rib(m, f, [[c + r * 0.34 * cos(a), y + r * 0.34 * sin(a)], [c + r * cos(a), y + r * sin(a)]], 0.13, 0.06, 0.12); }
    for (let i = 0; i < spokes; i++) { const a = ((i + 0.5) / spokes) * 2 * PI, q = r * 0.84, z = r * 0.13; rib(m, f, Array.from({ length: 7 }, (_, j) => [c + q * cos(a) + z * cos((j / 3) * PI), y + q * sin(a) + z * sin((j / 3) * PI)]), 0.1, 0.06, 0.1); }
  };
  /** An eight-sided turret with a small arcade and a stone spire. */
  d.turret = (m, c, r, y0, y1, y2, top, trim = M.trim) => {
    k.turned(m, ...c, [[r, y0], [r, y1], [r * 1.12, y1 + 0.1], [r * 1.12, y1 + 0.35], [r * 0.92, y1 + 0.4], [r * 0.92, y2], [r * 1.15, y2 + 0.15], [r * 1.15, y2 + 0.4], [0.08, top]], 8);
    for (const f of around(ring(c, r * 0.93, 8))) k.pane(M.pane, f, f.long * 0.28, f.long * 0.72, y1 + 0.9, y2 - 0.5, 0.02);
    k.turned(trim, ...c, [[0.05, top - 0.5], [0.22, top - 0.2], [0.05, top + 0.1]], 6);
  };

  /** Saves the model and puts it on the map. `home` is where [0, 0] is, and `turn` is how far the u axis is turned counterclockwise from east. */
  d.place = async (folder, { home, turn = 0, notes, ...o }) => {
    k.turn(turn);
    const dir = mkdtempSync(join(tmpdir(), "york-")), file = process.env.KEEP ?? join(dir, "model.glb");
    try { writeFileSync(file, k.save()); if (!process.env.KEEP) return await addLandmark(folder, file, { at: home, by: "jasoncartwright", source: EA.url, license: "ODbL-1.0", credit: EA.name, notes, ...o }, console.log); }
    finally { rmSync(dir, { recursive: true }); }
  };
  return d;
}
