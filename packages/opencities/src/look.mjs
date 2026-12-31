// A place's own colors, from the style.json in its folder. The site puts them into the place.json that the viewer reads first, so they cost no extra request.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** The place with its own colors as `look`. A place without a style.json uses the shared style it names. */
export function withLook(folder, place) {
  const file = join(folder, "style.json");
  if (!existsSync(file)) return place;
  const { about, ...look } = JSON.parse(readFileSync(file, "utf8"));
  return { ...place, look };
}

const HEX = /^#[0-9a-f]{6}$/i, color = (v) => typeof v === "string" && HEX.test(v), colors = (least) => (v) => Array.isArray(v) && v.length >= least && v.length <= 12 && v.every(color);
const flag = (v) => typeof v === "boolean", number = (most) => (v) => Number.isFinite(v) && v >= 0 && v <= most;
const NEEDS = { walls: [colors(6), "six or more colors"], roofs: [colors(3), "three or more colors"], ground: [color, "a color"], road: [color, "a color"], green: [color, "a color"] };
const MAY = { about: [(v) => typeof v === "string" && v.length <= 600, "a text of at most 600 letters"], wild: [color, "a color"], water: [color, "a color"], rock: [color, "a color"], tiles: [colors(1), "a list of colors"], clay: [colors(1), "a list of colors"], pitched: [number(1), "a number from 0 to 1"], tanks: [(v) => colors(1)(v?.colors) && number(1)(v.share), "a list of colors and a share from 0 to 1"], conifers: [flag, "true or false"], country: [flag, "true or false"], concrete: [flag, "true or false"], scrub: [flag, "true or false"], fades: [flag, "true or false"], glass: [number(2), "a number from 0 to 2"], photo: [number(1), "a number from 0 to 1"], close: [number(20_000), "a number of meters"], open: [number(9000), "a number of meters"], brickTo: [(v) => Number.isFinite(v) && v >= 5 && v <= 200, "a number of meters from 5 to 200"], clear: [number(100_000), "a number of meters"] };
const between = (low, high) => [(v) => Number.isFinite(v) && v >= low && v <= high, `a number from ${low} to ${high}`];
// The window shader varies each inset by ±0.03 and sets the head at 0.82 of a floor.
const FRONT = { bay: between(1, 10), inset: between(0.03, 0.46), sill: between(0.09, 0.81), frame: between(-1, 1), brick: between(1, 10) };
const share = between(0, 1), SHARES = { bars: share, gates: share, porches: share };
const PAINTS = { coping: [colors(1), "a list of colors"], iron: [colors(1), "a list of colors"], doors: [colors(1), "a list of colors"] };
const TOWN = { at: [(v) => Array.isArray(v) && v.length === 2 && Math.abs(v[0]) <= 90 && Math.abs(v[1]) <= 180 && v.every(Number.isFinite), "a latitude and a longitude"], reach: between(100, 5000) };
const STREET = { curb: [color, "a color"], median: [color, "a color"], twinLamps: [flag, "true or false"], awnings: [colors(1), "a list of colors"] };
const thing = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
/** What is wrong with the small houses and the streets of a style, which most places leave out. */
function local({ homes, street }) {
  const out = [];
  if (homes !== undefined) {
    if (!thing(homes)) out.push('"homes" must be an object');
    else {
      const { town, ...own } = homes;
      out.push(...fields(own, { ...SHARES, ...PAINTS }, {}).map((m) => `homes: ${m}`));
      if (town !== undefined) out.push(...(thing(town) ? fields(town, { ...SHARES, ...TOWN }, {}) : ["must be an object"]).map((m) => `homes, town: ${m}`));
    }
  }
  if (street !== undefined) out.push(...(thing(street) ? fields(street, {}, STREET).map((m) => `street: ${m}`) : ['"street" must be an object']));
  return out;
}
function fields(value, needs, may) {
  const all = { ...needs, ...may };
  return [
    ...Object.keys(needs).filter((k) => value[k] === undefined).map((k) => `needs "${k}", ${needs[k][1]}`),
    ...Object.entries(value).flatMap(([k, v]) => (!Object.hasOwn(all, k) ? [`has "${k}", which isn't a field we use`] : all[k][0](v) ? [] : [`"${k}" must be ${all[k][1]}`])),
  ];
}
/** What is wrong with a style.json. Colors look like "#a4694f". */
export function checkStyle(style) {
  if (!style || typeof style !== "object" || Array.isArray(style)) return ["must be one style"];
  const { front, homes, street, ...palette } = style, errors = [...fields(palette, NEEDS, MAY), ...local({ homes, street })];
  if (!Object.hasOwn(style, "front")) return errors;
  if (!front || typeof front !== "object" || Array.isArray(front)) return [...errors, '"front" must be an object'];
  return [...errors, ...fields(front, FRONT, { balconies: [flag, "true or false"] }).map((m) => `front: ${m}`)];
}
/** What is wrong with the style that a place names. `shared` are the names in styles.ts, and `places` are the ids of all places that name it. */
export function checkStyleName({ id, style }, own, shared, places) {
  const file = `places/${id}/style.json`;
  if (own) return shared.includes(style) ? [`"style" is "${style}", a shared style, but the place has its own style.json. Name it after the place`] : [];
  if (!shared.includes(style)) return [`there is no shared style "${style}". Put the place's own colors in ${file}`];
  return places.length === 1 && !["city", "park"].includes(style) ? [`only this place uses the style "${style}" in packages/opencities/src/engine/styles.ts. Move it from there to ${file}, so it doesn't collide with other pull requests`] : [];
}

/** What becomes wrong with the unchanged places that still name a style which a changed or deleted place used before. `left` are those styles. */
export function checkOtherStyles(folders, touched, left, shared) {
  if (!left.size) return [];
  // One that can't be read is left to the check of that place, which says what is wrong with it.
  const places = folders.flatMap((folder) => { try { return [{ folder, place: JSON.parse(readFileSync(join(folder, "place.json"), "utf8")) }]; } catch { return []; } });
  return places.filter(({ folder, place }) => left.has(place.style) && !touched.includes(folder)).flatMap(({ folder, place }) =>
    checkStyleName(place, existsSync(join(folder, "style.json")), shared, places.filter((p) => p.place.style === place.style)).map((m) => `${folder}: after this change, ${m}`));
}
