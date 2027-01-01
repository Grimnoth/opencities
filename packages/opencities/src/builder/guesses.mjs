// Guesses the heights of a finished map again, where nobody recorded any. Everything else on the map stays as it is.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { area, project } from "./geo.mjs";
import { mappedBuildings } from "./overture.mjs";
import { GOOGLE_TOPS } from "./openbuildings.mjs";
import { addRecords, comparesKinds } from "./records.mjs";
import { forNearby, HIGHEST, nearbyHeight, typicalBy, varied } from "./scene.mjs";
import { heightOf, LOCAL } from "./sections.mjs";
import { lowerUnder } from "./under.mjs";

const pairs = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2], f[i * 2 + 1]]);

/** One building from Overture in the shape that the builder reads from OpenStreetMap. */
const asMapped = ({ id, kind, ring, m, floors }) => ({ type: id[0] === "w" ? "way" : "relation", id: Number(id.slice(1)), tags: { building: kind, ...(m && { height: String(m) }), ...(floors && { "building:levels": String(floors) }) }, ...(id[0] === "w" ? { geometry: ring.map(([lon, lat]) => ({ lat, lon })) } : { members: [{ role: "outer", geometry: ring.map(([lon, lat]) => ({ lat, lon })) }] }) });

const inside = ([x, y], ring) => { let odd = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > y !== ring[j][1] > y && x < ((ring[j][0] - ring[i][0]) * (y - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) odd = !odd; return odd; };

/**
 * How high a contributed shape stands over the middle of an outline, in meters, or 0 where there is none: a building that somebody drew in `buildings/`, or a 3D model.
 * The map often has a second outline inside such a building, such as the roof of a theater. The shape hides its low block. The satellite sees the theater's own roof there, so with that height the block would stand up through the shape.
 */
export function shapesOver(center, { buildings = [], models = [] } = {}) {
  const p = project(center), half = ([lat, lon]) => p.exact({ lat, lon }), shapes = buildings.flatMap((b) => (b.sections ?? []).map((s) => [s.outline.map(half), s.top])), cells = new Map();
  // Corners are in decimeters, each written as the difference from the one before it.
  for (const { at, corners = [], faces = [] } of models) {
    const [x, y] = half(at), spots = [], last = [0, 0, 0];
    for (let i = 0; i < corners.length; i += 3) spots.push([x + (last[0] += corners[i]) / 5, y + (last[2] += corners[i + 2]) / 5, (last[1] += corners[i + 1]) / 10]);
    for (const f of faces) for (let i = 2; i < f.length; i += 3) { const three = [spots[f[i]], spots[f[i + 1]], spots[f[i + 2]]]; shapes.push([three, Math.max(...three.map((q) => q[2]))]); }
  }
  // Squares of 50 m, so each question looks only at what stands near it.
  for (const shape of shapes) {
    const [xs, ys] = [0, 1].map((k) => shape[0].map((q) => Math.floor(q[k] / 100)));
    for (let i = Math.min(...xs); i <= Math.max(...xs); i++) for (let j = Math.min(...ys); j <= Math.max(...ys); j++) { const key = `${i},${j}`; if (!cells.has(key)) cells.set(key, []); cells.get(key).push(shape); }
  }
  return (ring) => { const at = [0, 1].map((k) => ring.reduce((sum, q) => sum + q[k], 0) / ring.length); return (cells.get(at.map((v) => Math.floor(v / 100)).join()) ?? []).reduce((top, [r, high]) => (high > top && inside(at, r) ? high : top), 0); };
}

/**
 * New heights in meters for the blocks of a scene whose heights were guesses: `heights` by their place in `scene.buildings`, and `parts` by their place in `scene.parts`, which holds buildings with a roof or a color of their own. `guessed` holds the map ids of all that nobody recorded, also those that the satellite saw, because over a house under a raised road it saw the road.
 * Without a map id a row is a block of small houses, or a house that the map lacks. Those get a height only from `tops`, which gives the satellite's height of a roof by its outline.
 * `seen` counts the heights that came from the satellite, and `named` those among them on a building with a map id.
 * `over` is the height of a contributed shape over an outline. A block that such a shape hides keeps its height.
 * `mapped` are today's buildings on the map, with the heights of the city's own source if it has one. `known` says which map ids have a recorded height on the site.
 */
export function guessesFor(scene, mapped, { center, code, known = () => false, tops = null, over = () => 0 }) {
  const p = project(center), home = LOCAL[code]?.home, all = new Map(), heights = new Map(), parts = new Map();
  for (const e of mapped) {
    const id = e.type[0] + e.id, ring = (e.geometry ?? e.members[0].geometry).map(p.to), size = Math.abs(area(ring));
    // The largest piece stands for a building in several.
    if (size >= 12 && !(all.get(id)?.size >= size)) all.set(id, { id, n: e.id, t: e.tags, ring, size, rough: e.middle === "rough" });
  }
  const list = [...all.values()], told = list.flatMap((b) => { const [height, how] = heightOf(b.t, 0, home); return how ? [forNearby(b, height)] : []; });
  const near = nearbyHeight(told), typical = LOCAL[code]?.towers || comparesKinds(center) ? typicalBy(list, home) : null;
  // The builder moves each guess up or down by the building's own number. Take that away, and all guesses of one kind are equal. So a height that many share was a guess, and any other was recorded, or set by a landmark's script.
  const number = (id) => Number(id.slice(1)), evened = (id, high) => (id ? high / 2 / varied(1, number(id)) : 0), sorted = scene.buildings.map((b) => evened(b[0], b[1])).filter(Boolean).sort((a, b) => a - b), many = Math.max(20, sorted.length * 0.01);
  const below = (v) => { let lo = 0, hi = sorted.length; while (lo < hi) { const k = (lo + hi) >> 1; if (sorted[k] < v) lo = k + 1; else hi = k; } return lo; };
  /** Heights are kept in half meters, so equal guesses differ by up to a quarter of a meter, give or take 15%. */
  const shared = (m) => below(m + 0.3) - below(m - 0.3) > many;
  let left = 0, seen = 0, named = 0;
  const guessed = new Set();
  const top = (ring) => tops?.(ring.map((q) => { const { lat, lon } = p.from(q); return [lon, lat]; })) ?? null;
  const again = (id, high, corners, out, i) => {
    if (over(pairs(corners)) > high / 2) return;
    if (!id) { const m = top(pairs(corners)); if (m !== null) { out.set(i, m); seen++; } return; }
    if (known(id) || !shared(evened(id, high))) return;
    // One that is newer than Overture's copy of the map has only its outline here.
    const ring = pairs(corners), b = all.get(id) ?? { id, n: number(id), t: { building: "yes" }, ring, size: Math.abs(area(ring)) };
    const [height, how] = heightOf(b.t, 0, home);
    if (how) { out.set(i, height); if (b.rough) { seen++; named++; guessed.add(id); } return; }
    guessed.add(id);
    const guess = near(forNearby(b)) ?? typical?.(b);
    if (guess) out.set(i, varied(Math.min(HIGHEST, guess), b.n)); else left++;
  };
  for (const [i, b] of scene.buildings.entries()) again(b[0], b[1], b.slice(2), heights, i);
  // A building in several sections was measured by whoever drew them. One that is a single block from the ground may be a guess.
  const sections = new Map();
  for (const r of scene.parts ?? []) sections.set(r[8], (sections.get(r[8]) ?? 0) + 1);
  for (const [i, r] of (scene.parts ?? []).entries()) if (!r[1] && sections.get(r[8]) === 1) again(r[9], r[0], r.slice(10), parts, i);
  return { heights, parts, left, seen, named, guessed };
}

/** `place.json` as text, so its layout stays, with some of its guessed buildings counted as recorded. */
export const recounted = (text, now) => { const at = (k) => Number(text.match(new RegExp(`"${k}": ?(\\d+)`))?.[1]), move = Math.min(now, at("guessed") || 0); return move ? text.replace(/("guessed": ?)\d+/, `$1${at("guessed") - move}`).replace(/("recorded": ?)\d+/, `$1${at("recorded") + move}`) : text; };

/** The same text with one more source at the end of its list, unless it is there. */
export function credited(text, source) {
  if (text.includes(source.url)) return text;
  const from = text.indexOf("[", text.search(/^ {2}"sources":/m)), to = text.indexOf("\n  ]", from);
  if (from < 0 || to < 0) throw new Error("place.json lists no sources.");
  return `${text.slice(0, to)},\n    ${JSON.stringify(source, null, 2).replaceAll("\n", "\n    ")}${text.slice(to)}`;
}

/** Guesses again for a place's files. With `under` it only lowers the guesses that reach through a raised road, and leaves every other height as it is. */
export async function addGuesses(folder, say = console.log, { read = mappedBuildings, under = false } = {}) {
  const open = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), place = open("place.json"), scene = open("scene.json"), facts = open("facts.json"), { center, reach } = place;
  if (place.kind === "park") throw new Error("In a park, the usual heights stay as they are.");
  const code = folder.split(/[\\/]/).at(-2), half = Math.round(reach * 1.05), p = project(center), a = p.from([-half * 2, -half * 2]), b = p.from([half * 2, half * 2]), box = [a.lat, a.lon, b.lat, b.lon];
  const mapped = (await read(box, say)).map(asMapped);
  const records = await addRecords(mapped, center, box, code, say, [], [], { must: true });
  const contributed = (kind) => (existsSync(join(folder, kind)) ? readdirSync(join(folder, kind)).filter((f) => f.endsWith(".json")).map((f) => open(join(kind, f))) : []);
  const over = shapesOver(center, { buildings: contributed("buildings"), models: contributed("models") });
  const { heights, parts, left, seen, named, guessed } = guessesFor(scene, mapped, { center, code, tops: records?.tops, over, known: (id) => facts[id]?.height !== undefined });
  if (under) {
    const lowered = lowerUnder(scene, guessed);
    if (lowered.length) writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
    say(`${place.name}: ${lowered.length ? `${lowered.join(", ")} now ${lowered.length > 1 ? "stay" : "stays"} under the road above.` : "no guessed height reaches through a raised road."}`);
    return { changed: lowered.length, lowered };
  }
  if (!heights.size && !parts.size) throw new Error(`${place.name} has no guesses that can be told apart from its other heights. A map made since December 30, 2026 already guesses this way.`);
  let changed = 0;
  const set = (row, at, m) => { const v = Math.max(4, Math.round(m * 2)); if (v !== row[at]) { row[at] = v; changed++; } };
  for (const [i, m] of heights) set(scene.buildings[i], 1, m);
  // A pitched roof never takes up more than two fifths of a building, as in `rowOf`.
  for (const [i, m] of parts) { const r = scene.parts[i]; set(r, 0, m); r[3] = Math.min(r[3], Math.round(r[0] * 0.4)); }
  lowerUnder(scene, guessed);
  writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
  if (seen) {
    // A map that joins small houses into blocks counts only the other buildings.
    const now = place.counts?.blocks ? named : seen, text = readFileSync(join(folder, "place.json"), "utf8");
    writeFileSync(join(folder, "place.json"), credited(recounted(text, now), GOOGLE_TOPS));
  }
  say(`${place.name}: ${changed} heights changed, of ${heights.size + parts.size} guesses.${seen ? ` ${seen} now come from the satellite.` : ""}${left ? ` ${left} stay, because too little is known around them.` : ""}`);
  return { changed, guessed: heights.size + parts.size, left, seen };
}
