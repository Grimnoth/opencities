// Draws the towers and cables of a place's contributed bridges on the map it already has, so one more bridge doesn't need the whole place built again.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { roadHeights, shapeBridge } from "./bridges.mjs";
import { clearRoads } from "./blocked.mjs";
import { project } from "./geo.mjs";
import { beside, floorOf, seatRails } from "./seat.mjs";
import { fingerprint } from "../engine/road-facts.ts";

const pairs = (f, step = 2) => Array.from({ length: Math.floor(f.length / step) }, (_, i) => [f[i * step], f[i * step + 1]]);

/** Whether a point lies inside a ring. */
const holds = (ring, [x, y]) => ring.reduce((inside, [a, b], i) => { const [c, d] = ring.at(i - 1); return b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a ? !inside : inside; }, false);

/** A road that hangs this much lower than its bridge says, in meters, was only a guess. */
const LOW = 8;
/** The steepest that a road comes down from a bridge that was raised. */
const SLOPE = 0.04;
/** How far beyond the end of a bridge a dip in its road is looked for, in meters. */
const DIP = 250;
/** Lifts the roads of a bridge that a map without heights drew too low, as over a deep valley or a wide river. They come down again beyond both ends. */
export function liftRoads(scene, b, center) {
  const { to } = project(center), at = beside(b, to), [, , long] = at([0, 0]), mid = b.ends.map(([lat, lon]) => to({ lat, lon })).reduce((p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
  const high = b.deck + floorOf(scene.hills), road = roadHeights(scene.decks ?? [])(mid, b.width / 2 + 20);
  if (road === null) return 0;
  // Its own roads run along most of it. One that only crosses it doesn't.
  const own = scene.decks.flatMap((d) => {
    const points = Array.from({ length: (d.length - 1) / 3 }, (_, i) => at([d[1 + i * 3], d[2 + i * 3]]));
    let along = 0, half = null;
    points.slice(1).forEach(([s, m], i) => {
      const [r, k] = points[i], t = (long / 2 - r) / (s - r || 1);
      if (Math.max(Math.abs(m), Math.abs(k)) < b.width / 2 + 20) along += Math.max(0, Math.min(long, Math.max(r, s)) - Math.max(0, Math.min(r, s)));
      if (t >= 0 && t <= 1) half = { m: k + (m - k) * t, z: (d[3 + i * 3] + (d[6 + i * 3] - d[3 + i * 3]) * t) / 2 };
    });
    return d[0] >= 2 && along >= long / 2 ? [{ d, points, half }] : [];
  });
  // Beside a road at the right height, another one can still be too low. A lower deck, right under it, belongs there.
  const under = (o) => own.some((q) => q !== o && q.half && q.half.z > o.half.z && Math.abs(q.half.m - o.half.m) < (q.d[0] + o.d[0]) / 2 - 1);
  const low = own.filter((o) => (road <= high - LOW ? !o.half || o.half.z <= high - LOW : o.half && Math.abs(o.half.m) < b.width / 2 && o.half.z <= high - LOW && !under(o)));
  // Beside a road at the right height, the low one goes as high as the nearest such road, and no higher.
  const right = road > high - LOW ? own.filter((o) => o.half && !low.includes(o) && o.half.z > high - LOW) : [];
  const top = (o, s) => {
    const side = o.half && right.reduce((p, q) => (p && Math.abs(p.half.m - o.half.m) <= Math.abs(q.half.m - o.half.m) ? p : q), null);
    if (!side) return high;
    const q = side.points, k = q.findIndex((_, i) => i && (q[i - 1][0] - s) * (q[i][0] - s) <= 0), z = (i) => side.d[3 + i * 3] / 2;
    if (k < 1) return z(Math.abs(q[0][0] - s) < Math.abs(q.at(-1)[0] - s) ? 0 : q.length - 1);
    return z(k - 1) + ((z(k) - z(k - 1)) * (s - q[k - 1][0])) / (q[k][0] - q[k - 1][0] || 1);
  };
  const old = scene.decks.map((d) => d.slice());
  for (const o of low) o.points.forEach(([s], i) => { const { d } = o, z = Math.round((top(o, Math.max(0, Math.min(long, s))) - Math.max(0, -s, s - long) * SLOPE) * 2); if (z > d[3 + i * 3]) d[3 + i * 3] = z; });
  carryOn(scene, old);
  return low.length;
}

/** The roads that go on from a lifted one rise with it and sink back to their own heights, so no road breaks off in the air. `old` holds the roads as they were. The posts under them grow too. */
function carryOn(scene, old) {
  const { decks } = scene, size = (d) => (d.length - 1) / 3, meets = (d, i, e, k) => Math.hypot(d[1 + i * 3] - e[1 + k * 3], d[2 + i * 3] - e[2 + k * 3]) <= 2 && Math.abs(d[3 + i * 3] - e[3 + k * 3]) <= 3;
  const roads = old.flatMap((d, n) => (d[0] >= 2 ? [n] : [])), raised = (n, i) => decks[n][3 + i * 3] - old[n][3 + i * 3], queue = roads.filter((n) => old[n].some((v, i) => v !== decks[n][i]));
  if (!queue.length) return;
  const last = (n, i) => i === 0 || i === size(old[n]) - 1;
  while (queue.length) {
    const n = queue.shift();
    for (let i = 0; i < size(old[n]); i++) if (raised(n, i) > 0) for (const m of roads) if (m !== n) for (let k = 0; k < size(old[m]); k++) {
      if (!(last(n, i) || last(m, k)) || decks[m][3 + k * 3] >= decks[n][3 + i * 3] || !meets(old[n], i, old[m], k)) continue;
      const e = decks[m], was = old[m], from = decks[n][3 + i * 3], far = (j) => Math.hypot(e[1 + j * 3] - e[4 + j * 3], e[2 + j * 3] - e[5 + j * 3]) / 2;
      e[3 + k * 3] = from;
      for (const step of [-1, 1]) {
        const end = step < 0 ? 0 : size(e) - 1, rise = from - was[3 + k * 3], along = [0];
        for (let j = k; j !== end; j += step) along.push(along.at(-1) + far(step < 0 ? j - 1 : j));
        // Where it reaches the ground, it has to be back at its own height.
        const loose = !roads.some((r) => r !== m && old[r].length > 4 && Array.from({ length: size(old[r]) }, (_, q) => q).some((q) => meets(was, end, old[r], q)));
        along.slice(1).forEach((far, a) => { const j = k + step * (a + 1), z = Math.round(Math.min(from - far * SLOPE * 2, loose ? was[3 + j * 3] + rise * (1 - far / along.at(-1)) : Infinity)); if (z > e[3 + j * 3]) e[3 + j * 3] = z; });
      }
      if (!queue.includes(m)) queue.push(m);
    }
  }
  growPosts(scene, old);
}

/** Posts reach up to the roads they carry, wherever those are higher now than in `old`. */
function growPosts(scene, old) {
  const before = roadHeights(old), after = roadHeights(scene.decks);
  for (const q of scene.posts ?? []) { const z = before(q, 4), now = after(q, 4); if (z !== null && now > z && Math.abs(q[2] / 2 - z) < 2) q[2] = Math.round((q[2] + (now - z) * 2) * 10) / 10; }
}

/** Fills a dip in the road just before a bridge. A map lays the end of a bridge on the ground, so a road on a bank can sink there and climb again. The road then runs straight from one high spot to the next. Returns how many spots rose. */
export function fillDips(scene, b, center) {
  const { decks = [] } = scene, { to } = project(center), at = beside(b, to), [, , long] = at([0, 0]), size = (d) => (d.length - 1) / 3, old = decks.map((d) => d.slice());
  const end = (d, last) => (last ? size(d) - 1 : 0), spot = (n, i) => decks[n].slice(1 + i * 3, 4 + i * 3), roads = decks.flatMap((d, n) => (d[0] >= 4 ? [n] : []));
  const close = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= 2 && Math.abs(p[2] - q[2]) <= 3;
  for (const n of roads) {
    const all = Array.from({ length: size(decks[n]) }, (_, i) => at(spot(n, i))), on = all.map(([s, m]) => s > -5 && s < long + 5 && Math.abs(m) < b.width / 2 + 4);
    if (!on.includes(true)) continue;
    for (const last of [false, true]) {
      // From the last spot on the bridge outward, through the roads that go on from it, until another one joins.
      const way = [], step = last ? 1 : -1; let far = 0, m = n, i = last ? on.lastIndexOf(true) : on.indexOf(true), dir = step;
      while (far < DIP) {
        const p = spot(m, i); if (way.length) far += Math.hypot(p[0] - way.at(-1).p[0], p[1] - way.at(-1).p[1]) / 2;
        way.push({ p, far, set: [[m, i]] });
        if (i !== end(decks[m], dir > 0)) { i += dir; continue; }
        const next = roads.flatMap((r) => (r === m ? [] : Array.from({ length: size(decks[r]) }, (_, k) => k).filter((k) => close(spot(r, k), p)).map((k) => [r, k])));
        if (next.length !== 1 || ![0, size(decks[next[0][0]]) - 1].includes(next[0][1])) break;
        way.at(-1).set.push(next[0]); m = next[0][0]; dir = next[0][1] ? -1 : 1; i = next[0][1] + dir;
      }
      for (let a = 0; a < way.length; a++) for (let c = a + 2; c < way.length; c++) {
        const inner = way.slice(a + 1, c), low = Math.min(...inner.map((q) => q.p[2]));
        if (low > Math.min(way[a].p[2], way[c].p[2]) - 2) continue;
        for (const q of inner) { const z = Math.round(way[a].p[2] + ((way[c].p[2] - way[a].p[2]) * (q.far - way[a].far)) / (way[c].far - way[a].far)); if (z > q.p[2]) { q.p[2] = z; for (const [r, k] of q.set) decks[r][3 + k * 3] = z; } }
      }
    }
  }
  const rose = decks.reduce((sum, d, n) => sum + d.filter((v, i) => i && i % 3 === 0 && v !== old[n][i]).length, 0);
  if (rose) growPosts(scene, old);
  return rose;
}

/** The scene with these bridges drawn on it. What stood there for them goes: their old cables and ropes, and the plain blocks of their towers. */
export function hang(scene, bridges, center) {
  // Only where the heights were a guess. A dip that a survey measured is real.
  for (const b of bridges) if (liftRoads(scene, b, center)) fillDips(scene, b, center);
  const { to } = project(center), floor = floorOf(scene.hills), roads = roadHeights(scene.decks ?? []), heightAt = (q, within) => { const z = roads(q, within); return z === null ? null : z - floor; }, made = bridges.map((b) => shapeBridge(b, center, heightAt)), counts = { ropes: 0, blocks: 0 };
  const over = bridges.map((b) => { const at = beside(b, to), wide = Math.max(b.width, b.towerWidth ?? 0) / 2 + 8; return (q) => { const [s, m, long] = at(q); return s > -30 && s < long + 30 && Math.abs(m) < wide; }; });
  // One old cable can run over two bridges in a row, with an anchorage between them.
  const mine = (points) => points.filter((q) => over.some((on) => on(q))).length > points.length * 0.8;
  const colors = scene.deckColors ?? scene.decks.map(() => ""), keep = scene.decks.map((d) => d[0] >= 2 || !mine(pairs(d.slice(1), 3)));
  counts.kept = keep;
  // Other lists name a road by its place in this one, so they move with it.
  const moved = new Map();
  keep.forEach((k, i) => k && moved.set(i, moved.size));
  const again = (list) => list.filter((i) => moved.has(i)).map((i) => moved.get(i));
  if (scene.banks) scene.banks = again(scene.banks);
  if (scene.oneWay?.decks) scene.oneWay.decks = again(scene.oneWay.decks);
  if (scene.deckPaths) scene.deckPaths = Object.fromEntries(Object.entries(scene.deckPaths).flatMap(([i, kind]) => (moved.has(Number(i)) ? [[moved.get(Number(i)), kind]] : [])));
  if (scene.drives) scene.drives = scene.drives.map((d) => d.flatMap(([list, i]) => (list !== "decks" ? [[list, i]] : moved.has(i) ? [[list, moved.get(i)]] : [])));
  scene.decks = scene.decks.filter((_, i) => keep[i]);
  scene.deckColors = colors.filter((_, i) => keep[i]);
  scene.beams = (scene.beams ?? []).filter((r) => !mine([[r[2], r[3]], [r[5], r[6]]]));
  // Small and right where a tower stands, so it is that tower.
  const towers = bridges.filter((b) => b.legs !== 0).flatMap((b) => b.towers.map((t) => ({ at: to({ lat: t.at[0], lon: t.at[1] }), top: t.top, wide: (b.towerWidth ?? b.width) + 16 })));
  const isTower = (ring) => towers.some(({ at, wide }) => ring.every(([x, y]) => Math.hypot(x - at[0], y - at[1]) < wide));
  if (scene.parts) { const before = scene.parts.length; scene.parts = scene.parts.filter((r) => !isTower(pairs(r.slice(10)))); counts.blocks = before - scene.parts.length; }
  // The map can also have a tower as a building of its own, about as high as the real one.
  const ids = new Set((scene.buildings ?? []).filter((r) => r[0] !== 0 && towers.some(({ at, top, wide }) => r[1] / 2 > top * 0.8 && r[1] / 2 < top * 1.2 && pairs(r.slice(2)).every(([x, y]) => Math.hypot(x - at[0], y - at[1]) < wide))).map((r) => r[0]));
  if (ids.size) { scene.buildings = scene.buildings.filter((r) => !ids.has(r[0])); if (scene.parts) scene.parts = scene.parts.filter((r) => !ids.has(r[9])); counts.blocks += ids.size; counts.ids = [...ids]; }
  // A laser scan can draw an anchorage as a tall block without a name, and the viewer gives it office windows.
  const spots = bridges.flatMap((b) => (b.clear ?? []).map(([lat, lon]) => to({ lat, lon })));
  if (spots.length) { const before = scene.buildings.length; scene.buildings = scene.buildings.filter((r) => r[0] !== 0 || !spots.some((q) => holds(pairs(r.slice(2)), q))); counts.blocks += before - scene.buildings.length; }
  // No longer plain roads.
  if (scene.unhung) scene.unhung = scene.unhung.filter(([, , lat, lon]) => !over.some((on) => on(to({ lat, lon }))));
  if (!scene.unhung?.length) delete scene.unhung;
  const raise = Math.round(floor * 20) / 10;
  made.forEach((m, i) => {
    for (const r of m.beams) { r[4] = Math.round((r[4] + raise) * 10) / 10; r[7] = Math.round((r[7] + raise) * 10) / 10; }
    for (const c of m.cables) for (let k = 3; k < c.length; k += 3) c[k] = Math.round(c[k] + raise);
    scene.beams.push(...m.beams);
    for (const c of m.cables) { scene.decks.push(c); scene.deckColors.push(bridges[i].color); }
    counts.ropes += m.beams.length;
  });
  return counts;
}

/** With `only`, the files to draw, every other bridge stays as it is. What stands across a road is cut under all of them. */
export function hangBridges(folder, say = () => {}, only = []) {
  const from = join(folder, "bridges");
  if (!existsSync(from)) throw new Error(`${folder} has no bridges folder. AGENTS.md says how to write one, under "Add a famous bridge".`);
  const read = (f) => JSON.parse(readFileSync(f, "utf8")), files = readdirSync(from).filter((f) => f.endsWith(".json")).sort(), named = only.map((f) => f.replace(/^.*\//, "").replace(/(\.json)?$/, ".json")), missing = named.find((f) => !files.includes(f));
  if (missing) throw new Error(`${from} has no ${missing}.`);
  const bridges = files.filter((f) => !named.length || named.includes(f)).map((f) => read(join(from, f)));
  const place = read(join(folder, "place.json")), file = join(folder, "scene.json"), scene = read(file), listed = join(folder, "road-facts.json"), about = existsSync(listed) ? read(listed) : null, fits = about?.fits === fingerprint(scene), counts = hang(scene, bridges, place.center), cleared = clearRoads(scene, files.map((f) => read(join(from, f))), place.center);
  writeFileSync(file, JSON.stringify(scene));
  // The facts of each street are listed in the order of the roads. The cables have none.
  if (fits) {
    for (const k of ["name", "kind"]) { const old = about.decks[k].filter((_, i) => counts.kept[i]); about.decks[k] = scene.decks.map((_, i) => old[i] ?? 0); }
    writeFileSync(listed, `${JSON.stringify({ ...about, fits: fingerprint(scene) })}\n`);
  }
  seatRails(folder, bridges);
  // Nothing on the map has these any more, so the search must not find them.
  const known = join(folder, "facts.json");
  if (counts.ids && existsSync(known)) { const facts = read(known); for (const id of counts.ids) delete facts[id]; writeFileSync(known, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`); }
  say(`Bridges of ${folder}: ${bridges.length}, with ${counts.ropes} towers, ropes and bars. ${counts.blocks} plain blocks of their towers are gone.${cleared ? ` ${cleared} blocks no longer stand across a road.` : ""}`);
}
