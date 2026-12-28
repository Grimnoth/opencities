import { EA, above, englandGround, englandRoofs, englandTrees } from "../england.mjs";
import { inside, project, tidy } from "../geo.mjs";
import { cells, towersOf } from "../measure.mjs";

/** Two sheds that the map gives a height of 30 m and two floors. The scan and the floors agree on about 7 m, so 30 was probably feet. */
const FEET = new Set([298592262, 1528781629]);
/** The tower at the end of Nottingham One stands just outside its outline on the map, 45 m tall on the scan. */
const TOWER = [[52.94919, -1.14229], [52.94926, -1.14211], [52.94918, -1.142], [52.94908, -1.14202], [52.94914, -1.14229]];
const outer = (b) => (b.geometry ? [b.geometry] : (b.members ?? []).filter((m) => m.role === "outer" && m.geometry).map((m) => m.geometry));

/** The usual roofs, and then the wings that they miss. A hospital or a hotel over a shopping street is one outline on the map with many levels, and the usual way draws two of them. So whatever still stands 6 m above what is drawn gets a section of its own, level by level. */
async function roofs(buildings, box, options) {
  const { center, drawn = [], say = () => {} } = options, { to, from } = project(center);
  const { up, n, half } = await above("last", center, Math.ceil(((box[2] - box[0]) * 111320) / 2)), has = new Uint16Array(up.length), line = TOWER.map(([lat, lon]) => ({ lat, lon })), sections = [{ type: "way", id: 3423354699, tags: { "building:part": "yes", height: "45" }, geometry: [...line, line[0]] }];
  for (const b of buildings) {
    const t = b.tags ?? {};
    if (FEET.has(b.id)) delete t.height;
    // A few houses have their house number as their number of floors.
    if (/house|terrace|detached/.test(t.building) && parseFloat(t["building:levels"]) > 6) delete t["building:levels"];
    const said = parseFloat(t.height) || parseFloat(t["building:levels"]) * 3, ring = tidy((outer(b)[0] ?? []).filter(Boolean).map(to)), seen = [];
    if (!(said > 18) || !ring) continue;
    cells(ring, half, n, (k) => { if (up[k] >= 0) seen.push(up[k] / 10); });
    seen.sort((p, q) => p - q);
    // The map's height is the tower's, and much of the outline is the lower floors around it. The scan knows both.
    if (seen.length > 200 && seen[Math.floor(seen.length * 0.97)] > said * 0.75 && seen[Math.floor(seen.length * 0.25)] < said * 0.6) { delete t.height; delete t["building:levels"]; }
  }
  const found = await englandRoofs(buildings, box, options);
  const raise = (ring, top) => cells(ring, half, n, (k) => { has[k] = Math.max(has[k], top); });
  for (const p of [...drawn, ...found.sections]) for (const line of outer(p)) { const ring = tidy(line.filter(Boolean).map(to)), t = p.tags, top = parseFloat(t.height) || parseFloat(t["building:levels"]) * 3.4; if (ring && top > 0) raise(ring, top * 10); }
  let taller = 0;
  for (const b of buildings) {
    const t = b.tags ?? {}, said = parseFloat(t.height), known = b.official ? b.official.eaves + b.official.rise : said > 0 ? said : parseFloat(t["building:levels"]) * 3.4, ring = outer(b).map((l) => tidy(l.filter(Boolean).map(to))).filter(Boolean)[0];
    if (!ring || b.official?.church || /^(roof|carport|bridge)$/.test(t.building)) continue;
    const holes = (b.members ?? []).filter((m) => m.role === "inner" && m.geometry).map((m) => tidy(m.geometry.filter(Boolean).map(to))).filter(Boolean), mine = [];
    cells(ring, half, n, (k, c, r) => { const at = [(c + 0.5 - half) * 2, (half - r - 0.5) * 2]; if (!holes.some((h) => inside(at, h))) mine.push([k, ...at]); });
    // A hall with a tower on it, such as the Victoria Centre with its old station clock, gets no height from the usual way.
    const top = known > 0 ? known * 10 : mine.length > 1500 && mine.map(([i]) => up[i]).sort((p, q) => p - q)[Math.floor(mine.length * 0.35)];
    if (!(top > 0)) continue;
    raise(ring, top);
    let k = 0;
    // Each round draws the lowest level that is still missing, and the next one stands on it.
    for (let round = 0; round < 8 && k < 40; round++) {
      const left = mine.filter(([i]) => up[i] > has[i] + 60).map(([i, x, y]) => [x, y, up[i]]);
      if (left.length < 60) break;
      const made = towersOf(ring, left);
      if (!made.length) break;
      for (const r of made) {
        const over = left.filter((q) => inside(q, r)).map((q) => q[2]).sort((p, q) => p - q), height = over[Math.floor(over.length * 0.3)];
        if (!(height > 0)) continue;
        raise(r, height);
        sections.push({ type: "way", id: b.id * 100 + 50 + k++, tags: { "building:part": "yes", height: (height / 10).toFixed(1) }, geometry: [...r, r[0]].map(from) });
      }
    }
    if (k) taller++;
  }
  say(`${taller} buildings got ${sections.length} more sections for wings that stand higher than the rest.`);
  return { ...found, sections: [...found.sections, ...sections] };
}

// Nottingham, on sandstone hills above the Trent. The castle's rock stands about 40 m over the street, so the ground needs a height every 10 m. The laser scan measures its roofs, bare ground and trees.
export default {
  box: [52.85, -1.29, 53.05, -1.02], ground: englandGround, whole: true, hilly: true, step: 10, joins: true, rails: true, roofs,
  // The tallest chimneys are narrow, and stay themselves when small buildings are joined into blocks.
  clay: (t) => (t.man_made === "chimney" ? { keep: true } : undefined),
  source: { ...EA, used: "Heights and shapes of roofs" }, groundSource: { ...EA, used: "Bare ground" },
  trees: { source: { ...EA, used: "Positions and heights of trees" }, read: englandTrees },
};
