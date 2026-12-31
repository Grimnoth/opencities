// Every football ground of a city, all drawn in the same plain way: gray stands that rise away from the pitch, without colors or badges of a club.
// A city's own script, such as cordoba.mjs, puts them on its map. Their outlines are in a file of the city's own, such as cordoba-grounds.json, from OpenStreetMap.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inside, METERS } from "../../../packages/opencities/src/builder/geo.mjs";

const { cos, sin, PI, atan2, hypot, max, min, round } = Math, TURN = 2 * PI;
const CONCRETE = "#c9c7c0", SEATS = "#b3b1aa", BY = "gonzalolebron";
const OSM = (id) => `https://www.openstreetmap.org/${id[0] === "w" ? "way" : "relation"}/${id.slice(1)}`;
const middle = (r) => [0, 1].map((k) => r.reduce((t, p) => t + p[k], 0) / r.length);
/** Where a ray from `c` in direction `a` crosses a ring, nearest first. */
function crossings(ring, [cx, cy], a) {
  const dx = cos(a), dy = sin(a), out = [];
  ring.forEach(([x, y], i) => {
    const [u, v] = ring[(i + 1) % ring.length], ex = u - x, ey = v - y, det = ex * dy - ey * dx;
    if (Math.abs(det) < 1e-9) return;
    const t = (ex * (y - cy) - ey * (x - cx)) / det, s = (dx * (y - cy) - dy * (x - cx)) / det;
    if (t > 0 && s >= -1e-9 && s <= 1 + 1e-9) out.push(t);
  });
  return out.sort((p, q) => p - q);
}

/** A stand cut into `steps` bands, each farther from the pitch at `c` and higher than the last. With `hole` it goes all the way around. Everything is in meters. */
export function bands(ring, c, tall, steps, hole) {
  const around = Boolean(hole) || inside(c, ring), rows = [], add = (a, near, far) => rows.push([a, near, far]);
  const corners = [...ring, ...(hole ?? [])].map(([x, y]) => atan2(y - c[1], x - c[0]));
  if (around) {
    const angles = [...new Set([...corners.map((a) => (a + TURN) % TURN), ...Array.from({ length: 24 }, (_, i) => (i * TURN) / 24)].map((a) => round(a * 500) / 500))].sort((p, q) => p - q);
    for (const a of angles) { const far = crossings(ring, c, a).at(-1), near = hole ? crossings(hole, c, a).at(-1) : 0; add(a, near, max(far, near + 2.5)); }
  } else {
    const face = atan2(...[1, 0].map((k) => middle(ring)[k] - c[k])), turned = corners.map((a) => ((a - face + 3 * PI) % TURN) - PI), low = min(...turned), high = max(...turned), wide = high - low;
    const angles = [...new Set([low + wide * 1e-4, high - wide * 1e-4, ...turned.filter((a) => a > low && a < high), ...[0.25, 0.5, 0.75].map((p) => low + wide * p)])].sort((p, q) => p - q);
    for (const a of angles) { const at = crossings(ring, c, a + face); if (at.length > 1) add(a + face, at[0], at.at(-1)); }
  }
  if (rows.length < 2) return [];
  const spot = ([a, near, far], p) => { const r = near + (far - near) * p; return [c[0] + r * cos(a), c[1] + r * sin(a)]; };
  return Array.from({ length: steps }, (_, k) => {
    const front = rows.map((r) => spot(r, k / steps)), back = rows.map((r) => spot(r, (k + 1) / steps));
    // All the way around, the ring closes on itself and goes back along the inside.
    return { ring: around ? [...back, back[0], front[0], ...front.slice(1).reverse(), front[0]] : [...front, ...back.reverse()], top: round(((tall * (k + 1)) / steps) * 10) / 10 };
  });
}
/** Leaves out corners that change the line by less than 20 cm. */
function plainer(ring) {
  const out = [];
  ring.forEach((p, i) => { const a = out.at(-1) ?? ring.at(-1), b = ring[(i + 1) % ring.length], long = hypot(b[0] - a[0], b[1] - a[1]); if (long < 0.05 || Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / long > 0.2 || (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1]) < 0) out.push(p); });
  return out.length > 2 ? out : ring;
}
/** The line around a set of spots, for a click anywhere on a ground. */
function around(spots) {
  const p = [...spots].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); };
  return [...half(p), ...half(p.reverse())];
}
/** How deep a stand is, from the side at the pitch to its back. */
const deep = (ring, c, hole) => { const m = middle(ring), a = hole ? 0 : atan2(m[1] - c[1], m[0] - c[0]), at = crossings(ring, c, a); return hole ? at.at(-1) - crossings(hole, c, a).at(-1) : (at.at(-1) ?? 0) - (at[0] ?? 0); };
/** The height of a stand that nobody measured: a bit under half as high as it is deep. */
const usual = (d) => round(max(2.5, min(22, d * 0.45)) * 10) / 10;
const larger = (ring, c, more) => ring.map(([x, y]) => { const d = hypot(x - c[0], y - c[1]); return [c[0] + ((x - c[0]) * (d + more)) / d, c[1] + ((y - c[1]) * (d + more)) / d]; });

/** The map's outline can be the whole property. No stand here is deeper than 42 m, so a bowl ends there. */
const near = (outline, c, field) => Array.from({ length: 48 }, (_, i) => { const a = (i * TURN) / 48, r = min(crossings(outline, c, a).at(-1), crossings(field, c, a).at(-1) + 42); return [c[0] + r * cos(a), c[1] + r * sin(a)]; });

/** Every ground in a city's own file. `city` is its name for the notes, `center` the middle of its map, and `survey` the page of whoever measured stands with an `m`. */
export function groundsOf(file, city, center, survey) {
  const { grounds } = JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8"));
  return grounds.map((g) => {
    const zero = g.outline[0], kx = METERS * cos((zero[0] * PI) / 180), xy = (r) => r.map(([lat, lon]) => [(lon - zero[1]) * kx, (lat - zero[0]) * METERS]), back = (r) => r.map(([x, y]) => [round((zero[0] + y / METERS) * 1e6) / 1e6, round((zero[1] + x / kx) * 1e6) / 1e6]);
    const outline = xy(g.outline), own = g.pitch && xy(g.pitch), c = middle(own ?? outline);
    // Without a pitch on the map, a usual one lies in the middle: an oval that is two thirds of the outline.
    const field = own ? larger(own, c, 5) : outline.map(([x, y]) => [c[0] + (x - c[0]) * 0.66, c[1] + (y - c[1]) * 0.66]);
    // Where the map draws no more than the pitch, the wall stands a little outside it.
    const wall = own ? outline.map((p) => { const a = atan2(p[1] - c[1], p[0] - c[0]), r = max(hypot(p[0] - c[0], p[1] - c[1]), crossings(own, c, a).at(-1) + 3); return [c[0] + r * cos(a), c[1] + r * sin(a)]; }) : outline;
    const list = g.kind === "stands" ? g.stands.map((s) => ({ ring: xy(s.ring), hole: s.hole && xy(s.hole), m: s.m })) : [{ ring: g.kind === "bowl" ? near(outline, c, field) : wall, hole: g.kind === "bowl" ? field : larger(wall, c, -1.2), m: g.kind === "wall" ? 2.6 : undefined }];
    const sections = list.flatMap((s) => {
      const d = deep(s.ring, c, s.hole), tall = s.m ?? usual(d);
      return bands(s.ring, c, tall, g.kind === "wall" ? 1 : max(2, min(6, round(d / 5))), s.hole).map((b) => ({ outline: back(plainer(b.ring)), top: b.top, wall: CONCRETE, roofColor: SEATS, windows: "none" }));
    });
    const measured = list.some((s) => g.kind === "stands" && s.m), ringOf = (flat, center) => { const k = 2 * METERS; return Array.from({ length: flat.length / 2 }, (_, i) => [center[0] + flat[i * 2 + 1] / k, center[1] + flat[i * 2] / (k * cos((center[0] * PI) / 180))]); };
    const notes = g.kind === "wall" ? "The map has no stands here yet, so only the wall around the ground is drawn. Its height is estimated." : `Plain stands, drawn the same way for every football ground in ${city}. ${measured ? "Heights that the city measured are its own, and the others are" : "Their height is"} estimated from how deep a stand is. The steps are estimated too.`;
    const whole = around(sections.flatMap((q) => q.outline)), [low, high] = [min, max].map((f) => [0, 1].map((k) => f(...[...whole, ...g.outline].map((p) => p[k]))));
    return { ...g, survey, sections, notes, whole, lying: (p) => p.every((v, k) => v >= low[k] && v <= high[k]) && ((inside(p, whole) && (g.kind === "bowl" || inside(p, g.outline))) || sections.some((q) => inside(p, q.outline))), ringOf, under: (flat) => inside(middle(ringOf(flat, center)), whole) };
  });
}

/** A finished map with every ground on it, and without the plain bowls and blocks that stood there. Doing it again changes nothing. */
export function withGrounds(old, known, center, grounds) {
  const own = new Set(grounds.flatMap((g) => [...(g.also ?? []), ...g.stands.map((s) => s.id).filter(Boolean)])), ids = new Set(grounds.map((g) => g.id)), facts = { ...known }, scene = { ...old };
  const on = (flat) => { const m = middle(grounds[0].ringOf(flat, center)); return grounds.some((g) => g.lying(m)); };
  const k = 2 * METERS, east = k * cos((center[0] * PI) / 180), rowOf = (g) => [g.id, round(max(...g.sections.map((q) => q.top))), ...around([...g.outline, ...g.sections.flatMap((q) => q.outline)].map(([lat, lon]) => [round((lon - center[1]) * east), round((lat - center[0]) * k)])).flat()];
  const away = new Set(), rows = new Map(grounds.map((g) => [g.id, rowOf(g)])), here = old.buildings.some(([id]) => ids.has(id));
  const gone = [...(old.gone ?? [])], left = new Set(gone), kept = [];
  let at = -1;
  // Remember where the blocks were, so every other building keeps its look.
  for (const b of old.buildings) { do at++; while (left.has(at)); const [id, , ...flat] = b; if (here && rows.has(id)) kept.push(rows.get(id)); else if (own.has(id) || on(flat)) { gone.push(at); if (id) away.add(id); } else kept.push(b); }
  // Each ground is one building that people can click. The first time, they go before the houses that were joined into blocks, whose numbers move up.
  const from = old.joinedFrom ?? Infinity, more = here ? 0 : grounds.length;
  if (!here) kept.splice(from === Infinity ? kept.length : from - gone.filter((n) => n < from).length, 0, ...rows.values());
  scene.buildings = kept;
  if (old.joinedFrom) scene.joinedFrom = old.joinedFrom + more;
  if (gone.length) scene.gone = gone.map((n) => (n >= from ? n + more : n)).sort((p, q) => p - q);
  // Some blocks are only in the list of parts.
  scene.parts = old.parts.filter((p) => { const out = away.has(p[9]) || on(p.slice(10)); if (out && p[9]) away.add(p[9]); return !out; });
  scene.stadiums = old.stadiums.filter(([, ...flat]) => !on(flat));
  for (const id of away) if (!ids.has(id)) delete facts[id];
  for (const g of grounds) facts[g.id] = { name: g.name, use: "stadium", ...(g.wikidata && { wikidata: g.wikidata }) };
  return { scene, facts };
}

/** Writes every ground into a finished place. */
export function drawGrounds(folder, save, file, city, survey) {
  const read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = read("place.json"), grounds = groundsOf(file, city, center, survey), { scene, facts } = withGrounds(read("scene.json"), read("facts.json"), center, grounds);
  mkdirSync(join(folder, "buildings"), { recursive: true });
  for (const g of grounds) save({ id: g.id, name: g.name, by: BY, shapeSources: [OSM(g.id), ...(g.stands.some((s) => s.m) ? [g.survey] : [])], notes: g.notes, sections: g.sections });
  writeFileSync(join(folder, "scene.json"), JSON.stringify(scene)); writeFileSync(join(folder, "facts.json"), JSON.stringify(facts));
  console.log(`${grounds.length} football grounds drawn`);
}
