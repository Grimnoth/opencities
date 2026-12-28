// Canterbury's city walls with their towers, drawn in code. Run: node site/scripts/art/canterbury-walls.mjs places/gb/canterbury [dane-john]
// The lines (canterbury-walls.json), the height of the wall over the street, the walk behind the battlements and the grass bank in the
// Dane John Gardens are measured from the Environment Agency's laser scan of 2017. The old town is level on the map, so each part
// stands on the street outside it. Battlements and gun holes are estimated.
import { readFileSync } from "node:fs";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { FLINT, M, around, canterbury, mix, ring, side } from "./canterbury-kit.mjs";

const { PI, cos, hypot, max, min, round } = Math, [folder, only] = process.argv.slice(2), { lines, towers } = JSON.parse(readFileSync(new URL("./canterbury-walls.json", import.meta.url), "utf8")), { trim, worn, dark, path, grass } = M;
/**
 * `walk` lists [meters along, height of the walk]. `wide` is how deep the wall is with its walk, and `bank` how far the grass slopes down behind it.
 * Towers are [name, radius, height], and a door is [meters along, width, height]. `way` is the map id that people click.
 */
const PARTS = {
  "dane-john": { way: "w340000788", walk: [[0, 2.6], [14, 3.4], [32, 4.8], [50, 5], [400, 5]], wide: 5.4, bank: 7, rim: 1.1, towers: [["d1", 4, 8.4], ["d2", 4.2, 8.4], ["d3", 4.2, 9.4], ["d4", 4.2, 9.2]] },
  "riding-gate": { title: "Riding Gate", way: "w15586568", walk: [[0, 5], [20, 4.9]], wide: 5, rim: 1.1, road: [8.1, 12, 4.4] },
  "bus-station": { way: "w339999396", walk: [[0, 4.4], [60, 4], [110, 3.8], [150, 3], [185, 1.8], [205, 1.2]], wide: 6.6, rim: 0.9, towers: [["b1", 3.8, 5.6], ["b2", 3.8, 7]] },
  "st-georges": { way: "w340009532", walk: [[0, 4.6], [30, 4], [62, 3.8]], wide: 1.6, rim: 1.1, towers: [["george", 4.4, 7.4]] },
  queningate: { way: "w342443962", walk: [[0, 4.6], [40, 5], [70, 6.2], [110, 6.2], [150, 5.2], [185, 4.6], [215, 3.6], [260, 3.4]], wide: 1.9, rim: 1.1, towers: [["horseshoe", 4.1, 10.4], ["round", 4.2, 12, true], ["square", 0, 8.2]], door: [154, 2.1, 2.7] },
  "kings-school": { way: "w342443958", walk: [[0, 3.4], [100, 3.2]], wide: 1.5, rim: 0.9, towers: [["corner", 0, 4.6]] },
};
const middle = (lat) => METERS * cos((lat * PI) / 180);

async function build(name, { title = "Canterbury City Walls", way, walk, wide, bank = 0, rim, towers: list = [], road, door }) {
  const line = lines[name], home = line[Math.floor(line.length / 2)], kx = middle(home[0]), local = ([lat, lon]) => [(lon - home[1]) * kx, (lat - home[0]) * METERS], spot = ([x, y]) => [+(home[0] + y / METERS).toFixed(6), +(home[1] + x / kx).toFixed(6)];
  const d = canterbury(), { k } = d, m = FLINT, gates = [], pts = line.map(local), up = ([x, y], z) => [x, y, z];
  const height = (s) => { const i = max(1, walk.findIndex(([a]) => a >= s)), [a, b] = [walk[i - 1], walk[i]]; return mix(a[1], b[1], (s - a[0]) / (b[0] - a[0])); };
  // Pieces share their corners, so that no gap opens where the wall turns.
  const inward = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], u = (q, r) => { const l = hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[0] - q[0]) / l, (r[1] - q[1]) / l]; }, s = i ? u(a, p) : u(p, b), t = i < pts.length - 1 ? u(p, b) : s, n = [-(s[1] + t[1]), s[0] + t[0]], l = hypot(...n), c = max(0.6, (-s[1] * n[0] + s[0] * n[1]) / l); return [n[0] / l / c, n[1] / l / c]; });
  const off = (i, w) => [pts[i][0] + inward[i][0] * w, pts[i][1] + inward[i][1] * w];
  let s = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const long = hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), n = road ? 1 : max(1, round(long / 9)), z0 = height(s), z1 = height(s + long);
    for (let j = 0; j < n; j++) {
      const at = (w, t) => { const [a, b] = [off(i, w), off(i + 1, w)]; return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; }, [t0, t1] = [j / n, (j + 1) / n], h = min(mix(z0, z1, t0), mix(z0, z1, t1)), f = side(at(0, t0), at(0, t1)), g = side(at(wide, t1), at(wide, t0)), here = s + long * t0, hole = road ?? door, has = hole && hole[0] >= here && hole[0] < here + long / n;
      const cut = (q, flip) => { if (!has) return []; const c = flip ? q.long - (hole[0] - here) * (q.long / f.long) : hole[0] - here, w = min(hole[1], q.long - 0.4), u = min(q.long - w / 2 - 0.1, max(w / 2 + 0.1, c)); return [{ u0: u - w / 2, u1: u + w / 2, y0: 0, y1: hole[2], arch: true, rise: road ? 0.9 : w / 2, deep: wide / 2, open: true }]; };
      const front = cut(f); k.wall(m, f, 0, f.long, 0, h, 0, front); k.block(worn, f, 0, f.long, 0, front.length ? 0.01 : 0.7, 0, 0.22); d.band(trim, f, 0, f.long, h - 0.1, 0.24, 0.12);
      if (front.length) { const u = (front[0].u0 + front[0].u1) / 2; gates.push({ width: hole[1] - 0.2, height: hole[2] - 0.3, ends: [spot(f.plan(u, 1)), spot(f.plan(u, -wide - 1))] }); }
      d.battlements(m, f, 0, f.long, h, { low: rim * 0.45, h: rim * 0.55, w: 1.5, gap: 0.85, d0: -0.5 });
      d.roof(path, up(at(0.4, t0), h), up(at(0.4, t1), h), up(at(wide, t1), h), up(at(wide, t0), h));
      if (bank) { d.roof(grass, up(at(wide, t0), h), up(at(wide, t1), h), up(at(wide + bank, t1), 0.05), up(at(wide + bank, t0), 0.05)); }
      else { k.wall(m, g, 0, g.long, 0, h, 0, cut(g, true)); if (wide > 3) { k.block(trim, g, 0, g.long, h, h + 0.9, -0.3, 0); d.back(trim, g, 0, g.long, h, h + 0.9, -0.3); } }
      // Where the walk steps down to the next piece, and at both ends, the side is closed.
      const next = j + 1 < n ? min(mix(z0, z1, t1), mix(z0, z1, (j + 2) / n)) : null, close = (t, dir, z) => { const [a, b] = [at(0, t), at(wide, t)], q = dir > 0 ? side(a, b) : side(b, a); k.pane(m, q, 0, q.long, z, h + 0.02, 0); if (bank && !z) { const c = at(wide + bank, t), e = dir > 0 ? side(b, c) : side(c, b); d.face(grass, [e.out[0], 0, -e.out[1]], e.at(dir > 0 ? 0 : e.long, 0), e.at(dir > 0 ? 0 : e.long, h), e.at(dir > 0 ? e.long : 0, 0)); } };
      if (i + j === 0) close(0, -1, 0); if (i === pts.length - 2 && j === n - 1) close(1, 1, 0); else if (next !== null) { if (next < h) close(t1, 1, next); }
      if (i || j) { const before = j ? min(mix(z0, z1, (j - 1) / n), mix(z0, z1, t0)) : h; if (before < h) close(t0, -1, before); }
    }
    s += long;
  }
  for (const [id, r, h, roofed] of list) {
    const c = local(towers[id]), plan = r ? ring(c, r, 20) : ring(c, 4.9, 4, id === "square" ? 45 + 17 : 45 + 40), top = roofed ? h - 2.6 : h - 1.1;
    around(plan).forEach((f, i) => {
      k.pane(m, f, 0, f.long, 0, top, 0); k.block(worn, f, 0, f.long, 0, 0.9, 0, 0.22); d.band(trim, f, 0, f.long, top, 0.28, 0.14);
      if (r) { if (!roofed && i % 5 < 3) { k.block(m, f, 0, f.long, top, h, -0.5, 0); d.back(m, f, 0, f.long, top, h, -0.5); } else if (!roofed) { k.block(m, f, 0, f.long, top, top + 0.45, -0.5, 0); d.back(m, f, 0, f.long, top, top + 0.45, -0.5); } if (i % 5 === 1) for (const y of [2.2, top - 2.6]) if (y > 1.5) { const u = f.long / 2; k.pane(dark, f, u - 0.08, u + 0.08, y + 0.3, y + 1.3, 0.03); k.pane(dark, f, u - 0.2, u + 0.2, y, y + 0.32, 0.03); } }
      else { d.battlements(m, f, 0, f.long, top, { low: 0.5, h: 0.6, w: 1.1, gap: 0.8 }); if (h > 6) { const u = f.long / 2; k.pane(dark, f, u - 0.09, u + 0.09, 3.4, 4.6, 0.03); k.pane(dark, f, u - 0.09, u + 0.09, 5.4, 6.6, 0.03); } }
    });
    if (roofed) d.slopes(M.tile, ring(c, r + 0.25, 20), top, c, h); else k.lid(path, plan, top);
  }
  d.count(name);
  if (process.env.KEEP) process.env.KEEP = `/tmp/w/${name}.glb`;
  await d.place(folder, { home, id: `canterbury-walls-${name}`, name: title, building: way, hollow: true, ...(gates.length && { gates }), notes: "The line of the wall and its height over the street outside are measured from the Environment Agency's laser scan of 2017. The size of the battlements, the gun holes and the openings are estimated." });
}
for (const [name, part] of Object.entries(PARTS)) if (!only || only.split(",").includes(name)) await build(name, part);
