// Windows, carving and tiled roofs for churches and halls drawn with masonry.mjs, and the step that puts such a model on the map.
//   const k = masonry(), w = facades(k, plain); w.block(plan, top, roof, { 0: (f, long) => [w.hole(f, 2, 1.2, 3, 6)] });
// `plain` is for the version seen from far away: flat windows and no carving, so that nothing is lost when the map loads it.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { grow, sides } from "./masonry.mjs";
import { drawingCredit } from "./san-francisco.mjs";

const { PI, cos, sin, hypot, max, sqrt } = Math;

export function facades(k, plain, { wall = "plaster #ece7db", trim = "plaster #f4f0e6", deck = "plaster #b3afa7", frame = "paint #e8e4da", glass = "glass #46525b", low = -3 } = {}) {
  const s = k.s, { pane, wall: built } = k;
  // A wall is cut at the edges of every opening over its whole height, so that no thin cracks open between its pieces.
  k.wall = (m, f, u0, u1, y0, y1, d, holes = []) => {
    if (!plain) k.pane = (n, g, a, b, y, z, e) => { const cuts = n === m && e === d ? [...new Set(holes.flatMap((h) => [h.u0, h.u1]))].filter((u) => u > a + 1e-3 && u < b - 1e-3).sort((p, q) => p - q) : []; [a, ...cuts].forEach((u, i, all) => pane(n, g, u, all[i + 1] ?? b, y, z, e)); };
    built(m, f, u0, u1, y0, y1, d, holes);
    k.pane = pane;
  };
  const w = {
    /** A side from one spot to another, seen from outside with the first spot on the left. `u` counts from there. */
    from(a, b) { const [f] = sides([a, b]); return { long: f.long, at: (u, y, d = 0) => f.at(u - f.long / 2, y, d) }; },
    /** The same side, starting `u0` meters along it. */
    shift: (f, u0) => ({ ...f, at: (u, y, d = 0) => f.at(u + u0, y, d) }),
    /** The upper half of a round window or arch, filled with one color. */
    fan(m, f, c, y, r, d, n = 12) { for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((q) => PI - (q / n) * PI); s.tri(m, f.at(c, y, d), f.at(c + r * cos(b), y + r * sin(b), d), f.at(c + r * cos(a), y + r * sin(a), d)); } },
    /** Glass in an opening, behind bars. */
    sash(f, h, e, { cols = 2, rows = 3, frame: bars = frame, glass: pale = glass, bar = 0.07 } = {}) {
      const r = h.arch ? (h.u1 - h.u0) / 2 : 0, c = (h.u0 + h.u1) / 2, top = h.y1 - r, wide = h.u1 - h.u0, tall = h.y1 - h.y0;
      if (top > h.y0 + 0.01) k.pane(pale, f, h.u0, h.u1, h.y0, top, e);
      if (r) w.fan(pale, f, c, top, r, e);
      if (plain) return;
      const strip = (u0, u1, y0, y1) => k.block(bars, f, u0, u1, y0, y1, e, e + 0.06);
      if (top > h.y0 + 0.2) { strip(h.u0, h.u0 + 0.08, h.y0, top); strip(h.u1 - 0.08, h.u1, h.y0, top); } strip(h.u0, h.u1, h.y0, h.y0 + 0.08); if (!r) strip(h.u0, h.u1, top - 0.08, top);
      for (let i = 1; i < cols; i++) { const u = h.u0 + (wide * i) / cols; strip(u - bar / 2, u + bar / 2, h.y0, top + (r ? sqrt(max(0, r * r - (u - c) ** 2)) : 0)); }
      for (let j = 1; j < rows; j++) { const y = h.y0 + (tall * j) / rows, over = max(0, y - top), q = r ? sqrt(max(0.01, r * r - over * over)) : wide / 2; strip(c - q, c + q, y - bar / 2, y + bar / 2); }
    },
    /** An opening for `wall`, `c` its middle. `fill(f, h, depth, options)` draws what is in it. */
    hole: (f, c, wide, y0, y1, o = {}) => ({ u0: c - wide / 2, u1: c + wide / 2, y0, y1, deep: plain && !o.keep ? 0 : o.deep ?? 0.24, arch: o.arch, fill: (h, e) => (o.fill ?? w.sash)(f, h, e, o) }),
    /** A gap in a wall that something else fills. */
    gap: (u0, u1, y0, y1) => ({ u0, u1, y0, y1, deep: 0, bare: true }),
    /** A raised band around an arched or square opening. */
    band(m, f, h, wide = 0.22, out = 0.1, d = 0) {
      if (plain) return;
      const r = h.arch ? (h.u1 - h.u0) / 2 : 0, top = h.y1 - r, c = (h.u0 + h.u1) / 2;
      for (const [a, b] of [[h.u0 - wide, h.u0], [h.u1, h.u1 + wide]]) if (top > h.y0 + 0.05) k.block(m, f, a, b, h.y0, top, d, d + out);
      if (r) k.hoop(m, f, [c, top], [[r + wide, d], [r + wide, d + out], [r, d + out], [r, d]], 20, 0, 0.5); else k.block(m, f, h.u0 - wide, h.u1 + wide, top, top + wide, d, d + out);
    },
    /** A flat-roofed building behind a low parapet. `faces` gives the openings of a side by its number, and `null` leaves the side out. */
    block(plan, top, roof, faces = {}, { cap = true, m = wall, foot = low, sill = trim, out = 0.12 } = {}) {
      sides(plan).forEach((side, i) => {
        if (faces[i] === null) return;
        const f = w.shift(side, -side.long / 2), holes = faces[i]?.(f, side.long) ?? [];
        k.wall(m, f, 0, side.long, foot, top, 0, holes);
        if (!plain) for (const h of holes) if (!h.bare) k.block(sill, f, h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.14, h.y0, 0, 0.1);
      });
      const inner = grow(plan, -0.3), p = ([x, n], y) => [x, y, -n];
      plan.forEach((a, i) => { const j = (i + 1) % plan.length, b = plan[j], c = inner[j], d = inner[i]; s.quad(m, p(a, top), p(b, top), p(c, top), p(d, top)); s.quad(m, p(c, roof), p(d, roof), p(d, top), p(c, top)); });
      k.lid(deck, inner, roof);
      if (cap) k.ledge(trim, plan, [[0, top - 0.3], [out, top - 0.22], [out, top + 0.02], [0, top + 0.02]]);
    },
    /** A sloping plane with rows of barrel tiles. The corners run along the eave, then along the ridge above. */
    tiles(m, a, b, c, d, pitch = 0.6) {
      s.quad(m, a, b, c, d);
      if (plain) return;
      const n = max(1, Math.round(max(hypot(b[0] - a[0], b[2] - a[2]), hypot(c[0] - d[0], c[2] - d[2])) / pitch)), mid = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), up = (p) => [p[0], p[1] + 0.1, p[2]];
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, e = 0.5 / n, l = [mid(a, b, t - e / 2), mid(d, c, t - e / 2)], r = [mid(a, b, t + e / 2), mid(d, c, t + e / 2)], q = [up(mid(a, b, t)), up(mid(d, c, t))];
        s.quad(m, l[0], q[0], q[1], l[1]); s.quad(m, q[0], r[0], r[1], q[1]); s.tri(m, l[0], r[0], q[0]);
      }
    },
    /** Carved work, as a stack of steps [height, width, how far out], drawn on three sides. */
    carve(m, f, u, d, steps) {
      if (plain) return;
      for (let i = 0; i + 1 < steps.length; i++) {
        const [y, a0, o] = steps[i], [z, b0, q] = steps[i + 1], a = (e, x, h, r) => f.at(u + (e * x) / 2, h, d + r);
        s.quad(m, a(-1, a0, y, o), a(1, a0, y, o), a(1, b0, z, q), a(-1, b0, z, q));
        s.quad(m, a(1, a0, y, o), f.at(u + a0 / 2, y, d), f.at(u + b0 / 2, z, d), a(1, b0, z, q));
        s.quad(m, f.at(u - a0 / 2, y, d), a(-1, a0, y, o), a(-1, b0, z, q), f.at(u - b0 / 2, z, d));
      }
    },
    /** A tapering shaft between carved blocks, as in Churrigueresque churches. */
    estipite(m, f, u, y0, y1, wide, o, d = 0) {
      if (plain) return void k.block(m, f, u - wide / 2, u + wide / 2, y0, y1, d, d + o * 0.9);
      const t = y1 - y0;
      w.carve(m, f, u, d, [[0, 1, 1], [0.05, 1, 1], [0.06, 0.8, 0.75], [0.1, 0.62, 0.6], [0.34, 1, 0.95], [0.36, 1.12, 1.1], [0.4, 1.12, 1.1], [0.41, 0.7, 0.6], [0.5, 1, 1], [0.6, 1, 1], [0.62, 0.7, 0.62], [0.75, 0.95, 1.05], [0.78, 0.7, 0.62], [0.9, 1.15, 1.15], [1, 1.2, 1.25]].map(([y, a, b]) => [y0 + y * t, a * wide, b * o]));
    },
    /** A small raised rosette. */
    boss(m, f, u, y, d, r) {
      if (plain) return;
      for (let i = 0; i < 8; i++) { const [a, b] = [i, i + 1].map((q) => (q * PI) / 4), at = (g, e, x) => f.at(u + r * e * cos(g), y + r * e * sin(g), d + x); s.quad(m, at(a, 1, 0), at(b, 1, 0), at(b, 0.7, r * 0.45), at(a, 0.7, r * 0.45)); s.tri(m, at(a, 0.7, r * 0.45), at(b, 0.7, r * 0.45), f.at(u, y, d + r * 0.3)); }
    },
    /** A pointed urn on a pier. */
    urn(m, x, n, y, h, r, around = 10) { k.turned(m, x, n, (plain ? [[0.5, 0], [1, 0.6], [0.01, 1]] : [[0.55, 0], [0.55, 0.07], [0.3, 0.1], [0.28, 0.16], [0.62, 0.32], [0.95, 0.52], [1, 0.62], [0.8, 0.68], [0.85, 0.72], [0.5, 0.78], [0.42, 0.86], [0.2, 0.93], [0.01, 1]]).map(([a, b]) => [a * r, y + b * h]), plain ? 6 : around); },
    /** A column with a base and a capital. */
    column(m, x, n, y0, y1, r, around = 14) { k.turned(m, x, n, plain ? [[r, y0], [r, y1]] : [[r * 1.35, y0], [r * 1.35, y0 + r * 0.4], [r * 1.05, y0 + r * 0.75], [r, y0 + r], [r * 0.86, y1 - r * 1.5], [r * 0.95, y1 - r * 1.4], [r * 0.9, y1 - r * 1.1], [r * 1.3, y1 - r * 0.3], [r * 1.35, y1]], plain ? 8 : around); },
    /** Wraps a picture around a dome or drum, `turns` times. `steps` lists [radius, height] from the bottom up. */
    skin(id, x, n, steps, turns = 1, across = 8) {
      const long = steps.reduce((l, [r, y], i) => l + (i ? hypot(r - steps[i - 1][0], y - steps[i - 1][1]) : 0), 0);
      for (let q = 0; q < turns; q++) for (let j = 0, v = 0; j + 1 < steps.length; j++) {
        const [r, y] = steps[j], [e, z] = steps[j + 1], t = v + hypot(e - r, z - y) / long;
        for (let i = 0; i < across; i++) {
          const [l, o] = [i / across - 0.5, (i + 1) / across - 0.5], f = { at: (u, h) => { const g = ((q + u + 0.5) / turns) * 2 * PI + PI / 4, over = h + 0.5 > (v + t) / 2, R = over ? e : r; return [x + R * cos(g), over ? z : y, -(n + R * sin(g))]; } };
          k.picture(id, f, [0, 0], 0, [[l, v - 0.5], [o, v - 0.5], [o, t - 0.5], [l, t - 0.5]], [1, 1]);
        }
        v = t;
      }
    },
  };
  return w;
}

/** The text of a place.json with one more credit at the end of its "sources", wherever that list stands. The rest of the text stays as it is. */
export function withCredit(text, credit) {
  if (JSON.parse(text).sources?.some((s) => s.url === credit.url)) return text;
  const out = text.replace(/(\n  "sources": \[\n[^]*?\n    \})(\n  \])/, (_, list, end) => `${list},\n${JSON.stringify(credit, null, 2).replace(/^/gm, "    ")}${end}`);
  if (out === text) throw new Error('place.json has no "sources" to add a credit to.');
  return out;
}

/** Puts a model drawn by `draw(plain)` on the map. addLandmark writes place.json again in another layout, so its text is kept and only the new credit goes in. */
export async function putModel(folder, draw, { script, used, ...landmark }) {
  const text = readFileSync(join(folder, "place.json"), "utf8"), record = `https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/${script}`, out = mkdtempSync(join(tmpdir(), `${landmark.id}-`)), file = join(out, `${landmark.id}.glb`), plain = join(out, "plain.glb");
  try {
    writeFileSync(file, draw(false));
    writeFileSync(plain, draw(true));
    await addLandmark(folder, file, { ...landmark, plain, source: record, credit: drawingCredit, license: "MIT" }, console.log);
    writeFileSync(join(folder, "place.json"), withCredit(text, { name: drawingCredit, license: "MIT", url: record, used }));
  } finally { rmSync(out, { recursive: true }); }
}
