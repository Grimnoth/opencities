// The catalog of plants: what each one is, what lists call it, and how it looks. One small file for each, in `plants/`, so anyone can add one.
// It is read only while a place is built. The viewer gets a shape for each tree and never this list.
import { readdirSync, readFileSync } from "node:fs";
import { RED, ROUND, SHAPES, USUAL } from "../engine/tree-shapes.mjs";

const FOLDER = new URL("../plants/", import.meta.url);
const FIELDS = ["id", "name", "scientific", "parent", "alsoCalled", "shape", "leaves"];
/** The shapes an entry can name. `red` is a round tree with red leaves, so an entry says that with `leaves`. */
const DRAWN = SHAPES.filter((s, i) => i !== USUAL && i !== RED), LEAVES = ["green", "red"];
/** First words of rows that name no plant. */
const NOTHING = /^(unknown|other|non?|not|vacant|tree|n)$/;

/** A name as lists write it, without marks, ranks and the common name after a dash: "Prunus x yedoensis - Yoshino cherry" is "prunus yedoensis". */
export const plain = (name) => (name ?? "").toLowerCase().split(" - ")[0].replace(/×/g, " x ").replace(/['‘’"().,]/g, " ").replace(/\b(x|var|subsp|ssp|f|cv|species|sp|spp)\b/g, " ").replace(/\s+/g, " ").trim();

/** The entry a file holds, or null when it has a typo. Checkers name that file, so it must not stop them. */
export const entryIn = (text) => { try { return JSON.parse(text); } catch { return null; } };
const isEntry = (p) => p !== null && typeof p === "object" && !Array.isArray(p);
const files = readdirSync(FOLDER).filter((f) => f.endsWith(".json")).sort().map((f) => [f, entryIn(readFileSync(new URL(f, FOLDER), "utf8"))]), sound = files.map(([, p]) => p).filter(isEntry);
/** Every entry by its id, as its file has it. */
export const PLANTS = new Map(sound.map((p) => [p.id, p]));
const namesOf = (p) => [p.scientific, ...(Array.isArray(p.alsoCalled) ? p.alsoCalled : [])].filter((n) => typeof n === "string"), byName = new Map(sound.flatMap((p) => namesOf(p).map((n) => [plain(n), p])));
/** Plants without an entry of their own, by the entry that looks most like them: `{ "gleditsia": ["Koelreuteria"] }`. A stand-in only lends its looks. */
export const STAND_INS = JSON.parse(readFileSync(new URL("../stand-ins.json", import.meta.url), "utf8"));
const borrowed = new Map(Object.entries(STAND_INS).flatMap(([like, names]) => names.map((n) => [plain(n), PLANTS.get(like)])));
const genera = [...new Set([...byName.keys(), ...borrowed.keys()].map((n) => n.split(" ")[0]))].filter((n) => n.length > 5), spelled = new Map();

/** Whether two words differ by one letter too many, missing or wrong, or by two neighbors in the wrong order. */
function slip(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0;
  while (i < a.length && a[i] === b[i]) i++;
  while (j < Math.min(a.length, b.length) - i && a.at(-1 - j) === b.at(-1 - j)) j++;
  const x = a.slice(i, a.length - j), y = b.slice(i, b.length - j);
  return (x.length <= 1 && y.length <= 1) || (x.length === 2 && x === y[1] + y[0]);
}
/** The genus a list meant by a misspelled first word, such as "Patanus", when only one is that close. */
function meant(word) {
  if (!spelled.has(word)) { const near = word.length > 5 ? genera.filter((g) => g[0] === word[0] && slip(word, g)) : []; spelled.set(word, near.length === 1 ? near[0] : undefined); }
  return spelled.get(word);
}

/** What an entry says itself, or else its nearest parent that says it. It never looks at the same parent twice. */
export const from = (plant, field, plants = PLANTS) => { for (let p = plant, seen = new Set(); p && !seen.has(p); p = plants.get(p.parent)) { if (p[field]) return p[field]; seen.add(p); } };

/** The most exact entry for a name, with the shape and leaves it takes from its parents, or null when the catalog has none. "Fagus sylvatica 'Purpurea Pendula'" is found as "Fagus sylvatica 'Purpurea'".
 * A plant without an entry gets the one that stands in for it, and a misspelled genus the one it means. */
export function plantOf(name) {
  const all = plain(name).split(" "), genus = meant(all[0]);
  if (genus && genus !== all[0] && !genera.includes(all[0])) all[0] = genus;
  for (let words = all; words.length; words = words.slice(0, -1)) {
    const key = words.join(" "), plant = byName.get(key) ?? borrowed.get(key);
    if (plant) return { ...plant, shape: from(plant, "shape") ?? "round", leaves: from(plant, "leaves") ?? "green" };
  }
  return null;
}

/** Where a name's shape is in SHAPES. A plant that the catalog doesn't have is a round tree, and a row without a plant is the place's usual one. */
export function shapeOf(name) {
  const plant = plantOf(name);
  if (plant) return plant.leaves === "red" && plant.shape === "round" ? RED : SHAPES.indexOf(plant.shape);
  const first = plain(name).match(/^[a-z]+/)?.[0];
  return !first || NOTHING.test(first) ? USUAL : ROUND;
}

/** The shape for a list whose species column also holds empty planting sites and rows that name no plant. A genus alone gives its own shape, if the catalog has it. */
export function speciesShape(name, cultivar) {
  const full = name?.trim();
  if (!full || /^(?:na|unknown|other|tree|planting|potential|stump|shrub|landscape|pave\w*|basin)\b|\bunknown\b|\?/i.test(full)) return USUAL;
  const named = cultivar ? `${full} ${cultivar}` : full;
  return plantOf(named) || (full.includes(" ") && !/\b(?:sp|spp|sps|spec)\b/i.test(full)) ? shapeOf(named) : USUAL;
}

const BY_LEAF = { needleleaved: "Pinopsida", palm: "Palm", palms: "Palm" };
/** The shape of a tree on OpenStreetMap, from its species, or else from its leaves. */
export const shapeFrom = (tags) => shapeOf([tags.species ?? tags.taxon ?? tags.genus, tags["taxon:cultivar"] ?? tags.cultivar].filter(Boolean).join(" ")) || (tags.leaf_type === "broadleaved" ? ROUND : shapeOf(BY_LEAF[tags.leaf_type]));

/** What is wrong with the catalog, one line for each problem. Takes [file name, entry] pairs. */
export function checkPlants(list = files) {
  const bad = [], byId = new Map(list.filter(([, p]) => isEntry(p)).map(([, p]) => [p.id, p])), owner = new Map();
  for (const [file, p] of list) {
    const say = (m) => bad.push(`plants/${file}: ${m}`);
    if (!isEntry(p)) { say("isn't valid JSON. Look for a missing quote or an extra comma"); continue; }
    if (!/^[a-z0-9-]+$/.test(p.id ?? "") || file !== `${p.id}.json`) say("\"id\" must be simple, such as prunus-okame, and match the file name");
    for (const k of Object.keys(p)) if (!FIELDS.includes(k)) say(`"${k}" isn't a field we use`);
    for (const k of ["name", "scientific"]) if (typeof p[k] !== "string" || !p[k].trim() || p[k].length > 80) say(`needs "${k}"`);
    if (p.shape !== undefined && !DRAWN.includes(p.shape)) say(`"shape" must be one of ${DRAWN.join(", ")}`);
    if (p.leaves !== undefined && !LEAVES.includes(p.leaves)) say(`"leaves" must be ${LEAVES.join(" or ")}`);
    if (p.parent !== undefined && !byId.has(p.parent)) say(`its parent "${p.parent}" isn't in the catalog`);
    const seen = new Set([p.id]);
    for (let up = byId.get(p.parent); up; up = byId.get(up.parent)) { if (seen.has(up.id)) { say("is its own parent, directly or through others"); break; } seen.add(up.id); }
    if (p.alsoCalled !== undefined && (!Array.isArray(p.alsoCalled) || p.alsoCalled.some((n) => typeof n !== "string"))) { say("\"alsoCalled\" must be a list of names"); }
    for (const n of namesOf(p)) {
      const k = plain(n), had = owner.get(k);
      if (!k) say(`"${n}" holds no name`);
      else if (had && had !== p.id) say(`"${n}" already belongs to ${had}`);
      else owner.set(k, p.id);
    }
  }
  if (list === files) for (const [like, names] of Object.entries(STAND_INS)) {
    if (!byId.has(like)) bad.push(`stand-ins.json: "${like}" isn't in the catalog`);
    for (const n of names) { const k = plain(n); if (owner.has(k)) bad.push(`stand-ins.json: "${n}" already belongs to ${owner.get(k)}`); else owner.set(k, like); }
  }
  return bad;
}
