// What the drawings of Stanford's Main Quad, Memorial Church and Hoover Tower share: sandstone arcades on short columns, red tile roofs, and a way to put a model on the map.
// Plans, roofs and heights follow the USGS laser scan of 2020 (public domain), read point by point. Openings, columns, colors and carving are estimated from openly licensed photos on Wikimedia Commons and from the Historic American Buildings Survey.
// A plan is in meters: x to the right and y up on a map that is turned with the quad, 14.95 degrees clockwise from north. Heights are in meters above each drawing's own zero.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { masonry, sides } from "./masonry.mjs";
import { stucco } from "./santa-barbara-stucco.mjs";

const { PI, cos, sin, hypot, max, min, round } = Math;
export const folder = fileURLToPath(new URL("../../../places/us/stanford/", import.meta.url)), TURN = -14.95, KY = 111320;
export const STONE = "ashlar #cdb181", CUT = "stone #d3ba8d", CARVED = "stone #d8c194", TILE = "slate #a45e45", OLD = "slate #a8725b", WOOD = "paint #57432f", GLASS = "glass #3b4548", DARK = "paint #3c352b", DOOR = "paint #5a4632", FLOOR = "stone #b3a48b", SASH = "paint #4c4438";
const json = (f) => JSON.parse(readFileSync(`${folder}${f}`, "utf8"));

/** A side from one spot to another. Its outside is on the right of someone who walks from a to b. */
export const face = (a, b) => sides([a, b, [(a[0] + b[0]) / 2 - (b[1] - a[1]), (a[1] + b[1]) / 2 + (b[0] - a[0])]])[0];
/** The same side seen from behind, `deep` meters further in. */
export const behind = (f, deep) => ({ long: f.long, at: (u, y, d = 0) => f.at(-u, y, -deep - d) });
/** A side bent around a corner: u runs along an arc of radius `r` around a spot, from one angle in degrees to another. */
export const curve = ([x, y], r, from, to) => { const A = (from * PI) / 180, B = (to * PI) / 180, long = r * (B - A); return { long, at: (u, h, d = 0) => { const a = (A + B) / 2 + u / r; return [x + (r + d) * cos(a), h, -(y + (r + d) * sin(a))]; } }; };

export function campus(fine) {
  const k = masonry(), { s } = k, o = stucco(k);
  k.fine = fine;
  const c = {
    k, s, o,
    /** A roof that rises evenly from the edges of a box to a ridge, or to a flat top at `top`. */
    hip([x0, x1, y0, y1], eave, rise, { top = Infinity, mat = TILE, thick = 0.24, bars = fine } = {}) {
      const w = min(x1 - x0, y1 - y0) / 2, h = min(w * rise, top - eave), i = h / rise, at = (x, y, z) => [x, z, -y];
      const e = [at(x0, y0, eave), at(x1, y0, eave), at(x1, y1, eave), at(x0, y1, eave)], r = [at(x0 + i, y0 + i, eave + h), at(x1 - i, y0 + i, eave + h), at(x1 - i, y1 - i, eave + h), at(x0 + i, y1 - i, eave + h)], low = e.map(([x, y, z]) => [x, y - thick, z]);
      const same = (p, q) => hypot(p[0] - q[0], p[2] - q[2]) < 0.05;
      e.forEach((p, n) => { const m = (n + 1) % 4; if (same(r[m], r[n])) s.tri(mat, p, e[m], r[n]); else s.quad(mat, p, e[m], r[m], r[n]); s.quad(WOOD, low[n], low[m], e[m], p); if (bars) s.bar(mat, p, r[n], 0.26, 0.12); });
      if (i < w - 0.05) s.quad(mat, ...r); else if (bars) s.bar(mat, r[0], r[2], 0.28, 0.14);
      s.quad(WOOD, ...[...low].reverse());
    },
    /** A roof between an edge and the ridge above it. Each step is [edge spot, edge height, ridge spot, ridge height], counterclockwise. */
    tent(list, { mat = TILE, thick = 0.24 } = {}) {
      const at = ([x, y], z) => [x, z, -y];
      list.forEach(([a, h, p, t], i) => { const [b, g, q, u] = list[(i + 1) % list.length]; if (hypot(p[0] - q[0], p[1] - q[1]) < 0.05) s.tri(mat, at(a, h), at(b, g), at(p, t)); else s.quad(mat, at(a, h), at(b, g), at(q, u), at(p, t)); s.quad(WOOD, at(a, h - thick), at(b, g - thick), at(b, g), at(a, h)); });
      k.lid(WOOD, list.map(([a]) => a), min(...list.map(([, h]) => h)) - thick, true);
    },
    /** A round column with its block and base. */
    column([x, , z], y0, y1, r, wide = r * 1.55) {
      const n = -z;
      k.square(CUT, x, n, [[wide, y0], [wide, y0 + 0.16]], TURN * 0); k.turned(CUT, x, n, [[r * 1.12, y0 + 0.16], [r, y0 + 0.3], [r * 0.94, y1 - 0.42]], fine ? 10 : 6);
      k.turned(CARVED, x, n, [[r, y1 - 0.42], [r * 1.15, y1 - 0.34], [r * 1.5, y1 - 0.1]], fine ? 8 : 4);
    },
    /** A wall of round arches on short columns, open on both sides. `ends` are the solid parts at its two ends. */
    arcade(f, u0, u1, { base = 0, top = 5.45, pitch = 4.15, span = 3.45, spring = 2.1, deep = 0.7, ends = [0.6, 0.6], n = max(1, round((u1 - u0 - ends[0] - ends[1]) / pitch)), blind, mat = STONE } = {}) {
      const p = (u1 - u0 - ends[0] - ends[1]) / n, r = min(span, p - 0.6) / 2, mid = Array.from({ length: n }, (_, i) => u0 + ends[0] + p * (i + 0.5));
      if (!fine) {
        k.pane(mat, f, u0, u1, base, top, 0);
        if (!blind) k.pane(mat, behind(f, deep), -u1, -u0, base, top, 0);
        for (const g of blind ? [f] : [f, behind(f, deep)]) for (const m of g === f ? mid : mid.map((v) => -v)) c.arch(DARK, g, m, r, spring, base, 0.03, 6);
        return;
      }
      const holes = (list, d) => list.map((m) => ({ u0: m - r, u1: m + r, y0: spring, y1: spring + r, deep: d, arch: true, rise: r, open: true, side: CUT }));
      k.wall(mat, f, u0, u1, spring, top, 0, holes(mid, deep));
      if (!blind) k.wall(mat, behind(f, deep), -u1, -u0, spring, top, 0, holes(mid.map((v) => -v).reverse(), 0.01));
      for (const m of mid) k.hoop(CUT, f, [m, spring], [[r + 0.55, 0], [r + 0.55, 0.05], [r, 0.05]], 14, 0, 0.5);
      for (let i = 0; i <= n; i++) {
        const u = u0 + ends[0] + p * i, a = i ? u - p / 2 + r : u0, b = i < n ? u + p / 2 - r : u1;
        k.block(CARVED, f, a - 0.08, b + 0.08, spring - 0.3, spring + 0.04, -deep - 0.06, 0.06);
        const solid = (i === 0 && ends[0] > 0.7) || (i === n && ends[1] > 0.7);
        if (solid) k.block(mat, f, a, b, base, spring - 0.3, -deep, 0); else c.column(f.at((a + b) / 2, 0, -deep / 2), base, spring - 0.28, 0.27);
      }
    },
    /** A flat arched pane, such as a dark doorway seen from far away. */
    arch(m, f, u, r, spring, y0, d, n = 10, rise = r) {
      k.pane(m, f, u - r, u + r, y0, spring, d);
      for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((q) => (q / n) * PI); s.tri(m, f.at(u, spring, d), f.at(u + r * cos(a), spring + rise * sin(a), d), f.at(u + r * cos(b), spring + rise * sin(b), d)); }
    },
    /** Windows in groups. `rows` lists [sill, height]; each group holds `n` lights `w` wide with stone posts between. */
    lights(f, middles, rows, { n = 3, w = 1.1, gap = 0.42, deep = 0.35, pane = GLASS } = {}) {
      return middles.flatMap((m) => rows.flatMap(([y, h]) => Array.from({ length: n }, (_, i) => { const a = m + (i - (n - 1) / 2) * (w + gap) - w / 2; return { u0: a, u1: a + w, y0: y, y1: y + h, deep, side: CUT, fill(q, d) { k.pane(pane, f, a, a + w, y, y + h, d); if (fine && h > 1.2) { k.pane(SASH, f, a, a + w, y + h / 2 - 0.05, y + h / 2 + 0.05, d + 0.03); } } }; })));
    },
    /** A wall with openings. From far away the openings are dark panes on it. */
    wall(f, u0, u1, y0, y1, holes = [], mat = STONE) {
      if (fine) return k.wall(mat, f, u0, u1, y0, y1, 0, holes);
      k.pane(mat, f, u0, u1, y0, y1, 0);
      // A group of lights becomes one pane.
      const rows = new Map();
      for (const h of holes) { const key = `${h.y0}|${h.y1}`; rows.set(key, [...(rows.get(key) ?? []), h]); }
      for (const list of rows.values()) { list.sort((a, b) => a.u0 - b.u0); let g = null; for (const h of list) { if (g && h.u0 - g.u1 < 0.7) g.u1 = h.u1; else { if (g) k.pane(GLASS, f, g.u0, g.u1, g.y0, g.y1, 0.03); g = { ...h }; } } if (g) k.pane(GLASS, f, g.u0, g.u1, g.y0, g.y1, 0.03); }
    },
    /** Evenly spread middles along a part of a side. */
    spread: (a, b, pitch) => { const n = max(1, round((b - a) / pitch)); return Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n); },
  };
  return c;
}

/** Meters in a drawing's plan to latitude and longitude. `home` is where its zero lies. */
export const latlon = (home, [x, y], turn = TURN) => { const a = (turn * PI) / 180, e = x * cos(a) - y * sin(a), n = x * sin(a) + y * cos(a); return [home[0] + n / KY, home[1] + e / (KY * cos((home[0] * PI) / 180))].map((v) => round(v * 1e6) / 1e6); };

/** Puts a landmark on the map, or with GLB=folder only saves its two drawings there. `draw(fine)` returns the masonry, already turned, and `zero` is the height above the sea of its own zero. */
export async function put(id, at, zero, draw, { facts, ...o }) {
  const save = (fine, ground) => { const k = draw(fine); k.lower(ground - zero); return k.save(); };
  if (process.env.GLB) { for (const [name, fine] of [["near", true], ["far", false]]) { const file = save(fine, zero); writeFileSync(join(process.env.GLB, `${id}-${name}.glb`), file); console.log(id, name, `${round(file.length / 1024)} KB`); } return null; }
  const { hills } = json("scene.json"), p = project(json("place.json").center), ground = groundFrom(hills)(p.to({ lat: at[0], lon: at[1] })) + (hills?.low ?? 0);
  const tmp = mkdtempSync(join(tmpdir(), "stanford-")), near = join(tmp, "near.glb"), far = join(tmp, "far.glb");
  try {
    writeFileSync(near, save(true, ground)); writeFileSync(far, save(false, ground));
    const made = await addLandmark(folder, near, { id, at, by: "andyszy", license: "ODbL-1.0", credit: "© OpenStreetMap contributors", source: "https://www.openstreetmap.org/copyright", plain: far, ...o }, console.log);
    // The map calls these halls parts of one building, so their names come from here.
    if (facts) { const known = json("facts.json"); for (const [k, name] of Object.entries(facts)) known[k] = { ...known[k], name, use: k === "w836474103" ? "church" : "university" }; writeFileSync(join(folder, "facts.json"), `{\n${Object.entries(known).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`); }
    return made;
  } finally { rmSync(tmp, { recursive: true }); }
}

/** Lets people stand on level floors. Each has a `width` in meters, two `ends`, and a `height` above the sea. `npm run new` and `npm run roads` may leave them out, so run the Quad's script after those. */
export function walkOn(strips) {
  if (process.env.GLB) return;
  const scene = json("scene.json"), p = project(json("place.json").center), low = scene.hills?.low ?? 0;
  scene.floors = strips.map(({ width, ends, height }) => [round(width * 100) / 100, ...ends.flatMap(([lat, lon]) => [...p.exact({ lat, lon }).map((v) => round(v * 10) / 10), round((height - low) * 200) / 100])]);
  writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
}
