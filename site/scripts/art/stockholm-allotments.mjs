// The allotment gardens of Tantolunden, Eriksdal and Årstalunden, which had been cottages on bare ground, and the lawns of Södermalm, Långholmen and Reimersholme that the map had left out.
// Run with: node site/scripts/art/stockholm-allotments.mjs. The gardens' outlines, cottages and lawns are on OpenStreetMap. The plots aren't, so the hedges, picket fences, beds and bushes between the cottages are typical ones, like those in photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { area, boxOf, inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { overpass } from "../../../packages/opencities/src/builder/net.mjs";
import { kit } from "./stockholm-kit.mjs";
import { pairs, shore } from "./stockholm-shore.mjs";

const file = fileURLToPath(new URL("../../../places/se/stockholm/scene.json", import.meta.url)), scene = JSON.parse(readFileSync(file, "utf8")), { to } = project(JSON.parse(readFileSync(file.replace("scene.json", "place.json"), "utf8")).center), wetAt = shore(scene);
const { hypot, sin, floor, abs, max, round } = Math, chance = (n, salt) => abs(sin((n % 100000) * 12.9898 + salt * 78.233) * 43758.5453) % 1, pick = (l, n, salt) => l[floor(chance(n, salt) * l.length)];
const BOX = "59.3025,18.012,59.3265,18.085", found = await overpass(`[out:json][timeout:90];(way["landuse"~"^(allotments|grass)$"](${BOX});way["leisure"~"^(dog_park|garden)$"](${BOX});way["natural"="scrub"](${BOX});way["building"="allotment_house"](${BOX}););out geom;`);
const ringOf = (e) => { const r = e.geometry.map(to); return r.length > 3 && hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) < 1 ? r.slice(0, -1) : r; }, shut = (e) => e.geometry?.length > 3 && e.geometry[0].lat === e.geometry.at(-1).lat && e.geometry[0].lon === e.geometry.at(-1).lon, mid = (r) => r.reduce(([x, y], p) => [x + p[0] / r.length, y + p[1] / r.length], [0, 0]);
/** The three islands, as in stockholm-soder-trees.mjs, but without the far shores. */
const SOUTH = [[-3300, -180], [-1700, -180], [-1500, -400], [-200, -490], [330, -640], [1700, -960], [1700, -1900], [1000, -2400], [-900, -2400], [-1700, -1900], [-2150, -1540], [-2380, -1330], [-2850, -1160], [-3300, -1050]].map((p) => p.map((v) => v * 2));

// The green ground
const lots = found.filter((e) => e.tags.landuse === "allotments" && shut(e)).map(ringOf), green = scene.green.map((r) => pairs(r)), near = (a, b) => hypot(a[0] - b[0], a[1] - b[1]) < 3; let lawns = 0;
for (const e of found) { if (e.tags.building || !shut(e)) continue; const r = ringOf(e).map((p) => p.map(round)); if (area(r) < 0) r.reverse(); if (area(r) < 60 || !inside(mid(r), SOUTH) || r.some((p) => max(...p.map(abs)) > scene.reach * 2) || green.some((g) => r.slice(0, 4).every((q) => g.some((p) => near(p, q))))) continue; green.push(r); scene.green.push(r.flat()); lawns++; }

// The cottages: red, yellow, white or green boards, and low gables of tile, felt or sheet metal
const WALLS = ["#8a4034", "#8a4034", "#8a4034", "#d6b05c", "#d6b05c", "#e0dccf", "#7f9a80", "#8ea3ac"], ROOFS = ["#99573f", "#8d5140", "#3f4244", "#4a4c4d", "#5f6b5c"], houses = new Map(found.filter((e) => e.tags.building && shut(e)).map((e) => [`w${e.id}`, { n: e.id, ring: ringOf(e) }]));
// A house with sections needs a number that no other house with sections has.
const old = new Set(scene.gone ?? []), gone = new Set(old), rows = [], left = []; let at = -1, next = scene.parts.reduce((n, p) => max(n, p[8]), 0);
for (const b of scene.buildings) { do at++; while (old.has(at)); if (!houses.has(b[0])) { left.push(b); continue; } const { n } = houses.get(b[0]); rows.push([7, 0, 3, 2 + floor(chance(n, 4) * 2), 0, 0, pick(WALLS, n, 1), pick(ROOFS, n, 2), ++next, b[0], ...b.slice(2)]); gone.add(at); }
scene.buildings = left; scene.parts.push(...rows); scene.gone = [...gone].sort((a, b) => a - b);
writeFileSync(file, JSON.stringify(scene)); console.log(`${lawns} lawns, and ${rows.length} cottages with a gable.`);
const drawn = new Set(scene.parts.map((p) => p[9]));

/** The part of a shape on the near side of a line through m, square to d. */
const cutBy = (r, m, d) => { const s = (p) => (p[0] - m[0]) * d[0] + (p[1] - m[1]) * d[1], out = []; r.forEach((p, i) => { const q = r[(i + 1) % r.length], [a, b] = [s(p), s(q)]; if (a <= 0) out.push(p); if ((a < 0 && b > 0) || (a > 0 && b < 0)) out.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]); }); return out; };
const C = { hedge: ["paint #4f6f37", "paint #5b7a3d", "paint #46653a"], fence: ["wood #8a3a30", "wood #e4e0d4", "wood #8d8272"], soil: "paint #5c4a39", leaf: ["paint #6d8f45", "paint #57793a", "paint #86a052"], bloom: ["paint #b0617c", "paint #cfae4e", "paint #937aa3", "paint #cfcdc4", "paint #b8644a"], frame: "wood #77604a", glass: "glass #a9bcbc", white: "wood #e4e0d4" };
const roads = scene.roads.filter(([w, x, y]) => w < 40 && inside([x, y], SOUTH)).map(([w, ...l]) => [w / 2 + 1.2, pairs(l)]), street = (p, room = 0) => roads.some(([w, l]) => l.some((a, i) => { const b = l[i + 1]; if (!b) return false; const [dx, dy] = [b[0] - a[0], b[1] - a[1]], t = Math.min(1, max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t) < w + room; }));

/** Draws the gardens of all cottages within a shape. Spots are in half meters from the map's center, like the map's own. */
async function gardens(id, name, building, o, where) {
  const c = kit({ o, u: [1, 0] }), S = c.s, P = (p, z) => { const [x, y] = [p[0] / 2 - o[0], p[1] / 2 - o[1]]; return c.P(x, y, c.land(x, y) + z); }, all = [...houses].map(([key, h]) => ({ key, ...h, m: mid(h.ring) })).filter((h) => inside(h.m, where.map((p) => p.map((v) => v * 2))));
  /** A box from a to b, `w` half meters wide. */
  const strip = (m, a, b, w, z0, z1) => { const d = hypot(b[0] - a[0], b[1] - a[1]) || 1, k = [(-(b[1] - a[1]) / d) * (w / 2), ((b[0] - a[0]) / d) * (w / 2)], r = [[a[0] - k[0], a[1] - k[1]], [b[0] - k[0], b[1] - k[1]], [b[0] + k[0], b[1] + k[1]], [a[0] + k[0], a[1] + k[1]]]; S.skin(m, [z0, z1].map((z) => r.map((p) => P(p, z)))); };
  for (const h of all) {
    let plot = Array.from({ length: 8 }, (_, i) => [h.m[0] + 19 * Math.cos((i + 0.5) * Math.PI / 4), h.m[1] + 19 * sin((i + 0.5) * Math.PI / 4)]);
    for (const q of all) { const d = [q.m[0] - h.m[0], q.m[1] - h.m[1]], l = hypot(...d); if (l < 1 || l > 38) continue; const k = 0.5 - 0.9 / l; plot = cutBy(plot, [h.m[0] + d[0] * k, h.m[1] + d[1] * k], d); }
    const lot = lots.find((r) => inside(h.m, r)), ok = (p, room = 0) => (!lot || inside(p, lot)) && !wetAt(p) && !street(p, room), clear = (p, room) => all.every((q) => abs(q.m[0] - h.m[0]) + abs(q.m[1] - h.m[1]) > 50 || q.ring.every((a, i) => { const b = q.ring[(i + 1) % q.ring.length], [dx, dy] = [b[0] - a[0], b[1] - a[1]], t = Math.min(1, max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t) > room; }) && !inside(p, q.ring));
    const fenced = chance(h.n, 7) < 0.4, gate = floor(chance(h.n, 8) * plot.length), look = pick(C.fence, h.n, 9), leaf = pick(C.hedge, h.n, 10);
    plot.forEach((a, i) => {
      const b = plot[(i + 1) % plot.length], long = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(long / 6)); if (long < 2) return;
      for (let k = 0; k < n; k++) {
        if (i === gate && k === floor(n / 2)) continue; const p = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [q, r, m] = [p(k / n), p((k + 1) / n), p((k + 0.5) / n)]; if (![q, r, m].every((v) => ok(v) && clear(v, 1))) continue;
        if (!fenced) { strip(leaf, q, r, 1.3, -0.3, 0.95 + 0.25 * chance(h.n, 11)); continue; }
        const f = round(hypot(r[0] - q[0], r[1] - q[1]) / 1.3); for (let j = 0; j < f; j++) { const [s, t] = [j / f + 0.14 / f, j / f + 0.72 / f].map((w) => [q[0] + (r[0] - q[0]) * w, q[1] + (r[1] - q[1]) * w]); S.quad(look, P(s, 0.05), P(t, 0.05), P(t, 0.95), P(s, 0.95)); S.quad(look, P(t, 0.05), P(s, 0.05), P(s, 0.95), P(t, 0.95)); }
      }
    });
    // Beds in a row beside the cottage, bushes and flowers, and a greenhouse now and then
    const e0 = h.ring[0], e1 = h.ring[1], l = hypot(e1[0] - e0[0], e1[1] - e0[1]) || 1, u = [(e1[0] - e0[0]) / l, (e1[1] - e0[1]) / l], v = [-u[1], u[0]], turn = floor(chance(h.n, 12) * 4), [A, B] = [[u, v], [v, u], [u.map((q) => -q), v], [v.map((q) => -q), u]][turn], spot = (a, b) => [h.m[0] + A[0] * a + B[0] * b, h.m[1] + A[1] * a + B[1] * b], fits = (p, room = 0) => inside(p, plot) && ok(p, room) && clear(p, 1.4);
    for (let k = 0; k < 4; k++) { const [a, b] = [spot(8.5 + k * 3.4, -4), spot(8.5 + k * 3.4, 4)]; if (!fits(a, 1) || !fits(b, 1)) continue; strip(C.frame, a, b, 2.4, -0.3, 0.22); strip(k % 3 === 2 ? C.soil : pick(C.leaf, h.n, 20 + k), a, b, 2.1, 0.2, k % 3 === 2 ? 0.27 : 0.3 + 0.4 * chance(h.n, 30 + k)); }
    for (let k = 0; k < 7; k++) { const g = chance(h.n, 40 + k) * 2 * Math.PI, d = 8 + 9 * chance(h.n, 50 + k), p = [h.m[0] + d * Math.cos(g), h.m[1] + d * sin(g)]; if (!fits(p, 1)) continue; const w = (k % 3 ? 0.9 : 0.55) + (k % 3 ? 1.2 : 0.5) * chance(h.n, 60 + k), tall = w * (0.55 + 0.35 * chance(h.n, 70 + k)), ring = (r, z) => Array.from({ length: 6 }, (_, i) => P([p[0] + r * Math.cos((i / 6) * 2 * Math.PI), p[1] + r * sin((i / 6) * 2 * Math.PI)], z)); S.skin(k % 3 ? pick(C.hedge, h.n, 80 + k) : pick(C.bloom, h.n, 80 + k), [ring(w * 0.75, -0.2), ring(w, tall * 0.55), ring(w * 0.55, tall)]); }
    if (chance(h.n, 13) < 0.22) { const q = [[-1.8, -2.4], [1.8, -2.4], [1.8, 2.4], [-1.8, 2.4]].map(([a, b]) => spot(-9 + a, b)); if (q.every((p) => fits(p, 1))) { S.skin(C.glass, [0, 1.5].map((z) => q.map((p) => P(p, z))), { cap: false }); const [r0, r1] = [spot(-9, -2.4), spot(-9, 2.4)], s = area(q.map((p) => p)) && [q[0], q[1], q[2], q[3]].map((p) => P(p, 1.5)); for (const [a, b, d, e] of [[s[1], s[2], P(r1, 2.2), P(r0, 2.2)], [s[3], s[0], P(r0, 2.2), P(r1, 2.2)]]) { S.quad(C.glass, a, b, d, e); S.quad(C.glass, e, d, b, a); } } }
    if (drawn.has(h.key)) { if (chance(h.n, 14) < 0.12) { const p = spot(-7, 5); if (fits(p)) S.bar(C.white, P(p, 0), P(p, 6.5), 0.09); } continue; }
    // Small sheds that the map leaves out
    const r = h.ring, wall = `wood ${pick(WALLS, h.n, 1)}`, turnR = r.reduce((n, p, i) => { const q = r[(i + 1) % r.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? r : [...r].reverse(); S.skin(wall, [-0.4, 2.2].map((z) => turnR.map((p) => P(h.m, z).map((w, i) => (i === 1 ? w : P(p, 0)[i])))), { cap: false }); const top = turnR.map((p) => P(h.m, 2.2).map((w, i) => (i === 1 ? w : P([h.m[0] + (p[0] - h.m[0]) * 1.15, h.m[1] + (p[1] - h.m[1]) * 1.15], 0)[i]))), peak = P(h.m, 2.9); top.forEach((p, i) => S.tri(`paint ${pick(ROOFS, h.n, 2)}`, p, top[(i + 1) % top.length], peak));
  }
  await c.save({ far: 60, id, name, building, open: true, hollow: true, notes: "The outlines and the cottages are on OpenStreetMap. The hedges, fences, beds and bushes are typical ones, since no map has the plots.", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm.mjs", credit: "Landmark drawings for OpenCities, by jgerell" });
  console.log(`${name}: ${all.length} plots.`);
}
await gardens("tanto-allotments", "Tantolunden allotments", "w23912754", [-1590, -1420], [[-2050, -1150], [-1150, -1150], [-1150, -1800], [-2050, -1800]]);
await gardens("eriksdal-allotments", "Eriksdal allotments", "w36992362", [-340, -2190], [[-770, -1950], [100, -1950], [100, -2420], [-770, -2420]]);
