// Guesses the heights of a finished map again, where nobody recorded any. Everything else on the map stays as it is.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { area, project } from "./geo.mjs";
import { mappedBuildings } from "./overture.mjs";
import { addRecords, comparesKinds } from "./records.mjs";
import { forNearby, HIGHEST, nearbyHeight, typicalBy, varied } from "./scene.mjs";
import { heightOf, LOCAL } from "./sections.mjs";
import { lowerUnder } from "./under.mjs";

const pairs = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2], f[i * 2 + 1]]);

/** One building from Overture in the shape that the builder reads from OpenStreetMap. */
const asMapped = ({ id, kind, ring, m, floors }) => ({ type: id[0] === "w" ? "way" : "relation", id: Number(id.slice(1)), tags: { building: kind, ...(m && { height: String(m) }), ...(floors && { "building:levels": String(floors) }) }, ...(id[0] === "w" ? { geometry: ring.map(([lon, lat]) => ({ lat, lon })) } : { members: [{ role: "outer", geometry: ring.map(([lon, lat]) => ({ lat, lon })) }] }) });

/**
 * New heights in meters for the blocks of a scene whose heights were guesses: `heights` by their place in `scene.buildings`, and `parts` by their place in `scene.parts`, which holds buildings with a roof or a color of their own. `guessed` holds the map ids of all that nobody recorded.
 * `mapped` are today's buildings on the map, with the heights of the city's own source if it has one. `known` says which map ids have a recorded height on the site.
 */
export function guessesFor(scene, mapped, { center, code, known = () => false }) {
  const p = project(center), home = LOCAL[code]?.home, all = new Map(), heights = new Map(), parts = new Map();
  for (const e of mapped) {
    const id = e.type[0] + e.id, ring = (e.geometry ?? e.members[0].geometry).map(p.to), size = Math.abs(area(ring));
    // The largest piece stands for a building in several.
    if (size >= 12 && !(all.get(id)?.size >= size)) all.set(id, { id, n: e.id, t: e.tags, ring, size });
  }
  const list = [...all.values()], told = list.flatMap((b) => { const [height, how] = heightOf(b.t, 0, home); return how ? [forNearby(b, height)] : []; });
  const near = nearbyHeight(told), typical = LOCAL[code]?.towers || comparesKinds(center) ? typicalBy(list, home) : null;
  // The builder moves each guess up or down by the building's own number. Take that away, and all guesses of one kind are equal. So a height that many share was a guess, and any other was recorded, or set by a landmark's script.
  const number = (id) => Number(id.slice(1)), evened = (id, high) => (id ? high / 2 / varied(1, number(id)) : 0), sorted = scene.buildings.map((b) => evened(b[0], b[1])).filter(Boolean).sort((a, b) => a - b), many = Math.max(20, sorted.length * 0.01);
  const below = (v) => { let lo = 0, hi = sorted.length; while (lo < hi) { const k = (lo + hi) >> 1; if (sorted[k] < v) lo = k + 1; else hi = k; } return lo; };
  /** Heights are kept in half meters, so equal guesses differ by up to a quarter of a meter, give or take 15%. */
  const shared = (m) => below(m + 0.3) - below(m - 0.3) > many;
  let left = 0;
  const guessed = new Set();
  const again = (id, high, corners, out, i) => {
    if (!id || known(id) || !shared(evened(id, high))) return;
    // One that is newer than Overture's copy of the map has only its outline here.
    const ring = pairs(corners), b = all.get(id) ?? { id, n: number(id), t: { building: "yes" }, ring, size: Math.abs(area(ring)) };
    const [height, how] = heightOf(b.t, 0, home);
    if (how) { out.set(i, height); return; }
    guessed.add(id);
    const guess = near(forNearby(b)) ?? typical?.(b);
    if (guess) out.set(i, varied(Math.min(HIGHEST, guess), b.n)); else left++;
  };
  for (const [i, b] of scene.buildings.entries()) again(b[0], b[1], b.slice(2), heights, i);
  // A building in several sections was measured by whoever drew them. One that is a single block from the ground may be a guess.
  const sections = new Map();
  for (const r of scene.parts ?? []) sections.set(r[8], (sections.get(r[8]) ?? 0) + 1);
  for (const [i, r] of (scene.parts ?? []).entries()) if (!r[1] && sections.get(r[8]) === 1) again(r[9], r[0], r.slice(10), parts, i);
  return { heights, parts, left, guessed };
}

/** Guesses again for a place's files. With `under` it only lowers the guesses that reach through a raised road, and leaves every other height as it is. */
export async function addGuesses(folder, say = console.log, { read = mappedBuildings, under = false } = {}) {
  const open = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), place = open("place.json"), scene = open("scene.json"), facts = open("facts.json"), { center, reach } = place;
  if (place.kind === "park") throw new Error("In a park, the usual heights stay as they are.");
  const code = folder.split(/[\\/]/).at(-2), half = Math.round(reach * 1.05), p = project(center), a = p.from([-half * 2, -half * 2]), b = p.from([half * 2, half * 2]), box = [a.lat, a.lon, b.lat, b.lon];
  const mapped = (await read(box, say)).map(asMapped);
  await addRecords(mapped, center, box, code, say);
  const { heights, parts, left, guessed } = guessesFor(scene, mapped, { center, code, known: (id) => facts[id]?.height !== undefined });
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
  say(`${place.name}: ${changed} heights changed, of ${heights.size + parts.size} guesses.${left ? ` ${left} stay, because too little is known around them.` : ""}`);
  return { changed, guessed: heights.size + parts.size, left };
}
