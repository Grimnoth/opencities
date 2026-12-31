// Straightens the outlines of plain buildings in a finished map whose shapes take too much graphics memory. No building goes, and each keeps its number, height and page.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lighter } from "./blocks.mjs";

/** The most a map should take in megabytes, with its tracks and trains. The limit is 250, a graphics chip shows about 2% more than this counts, and a map needs room to grow. */
export const ROOMY = 240;
/** How far an outline may stray in meters, and how much of a rectangle a block of joined houses must fill to become one, a little plainer each time. */
const STEPS = [[0.5], [0.75], [1], [1, 0.9], [1, 0.8], [1.5, 0.8], [2, 0.7], [3, 0.6]];

/** The buildings with fewer corners, except those in `keep` and those within `near` meters of the center. Every row stays in its place, because other files count them. */
export function straighten(buildings, { stray, box, near, keep = new Set() }) {
  return buildings.map((row) => {
    const [id, high, ...flat] = row;
    if (keep.has(id) || Math.hypot(flat[0], flat[1]) / 2 < near) return row;
    const ring = []; for (let i = 0; i < flat.length; i += 2) ring.push([flat[i], flat[i + 1]]);
    const [plain] = lighter([{ ring }], { stray, least: 0, box: id ? undefined : box });
    return plain.ring.length < ring.length ? [id, high, ...plain.ring.flat()] : row;
  });
}

/** Makes one place lighter, until it takes `most` megabytes. Buildings with a name, a shape or a model of their own stay as they are, and so do all near the center. Blocks of joined houses, which have no number, may become rectangles. */
export async function makePlainer(folder, say = console.log, { most = ROOMY, near = 1500, size } = {}) {
  size ??= (await import("../weight.mjs")).sizeOfPlace;
  const open = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), list = (d) => (existsSync(join(folder, d)) ? readdirSync(join(folder, d)).filter((f) => f.endsWith(".json")).map((f) => open(join(d, f))) : []);
  const scene = open("scene.json"), facts = existsSync(join(folder, "facts.json")) ? open("facts.json") : {}, was = await size(folder, scene), before = scene.buildings;
  if (was <= most) { say(`It takes ${was} MB, which fits. Nothing changed.`); return null; }
  const keep = new Set([...Object.keys(facts.buildings ?? facts).filter((id) => (facts.buildings ?? facts)[id]?.name), ...list("buildings").map((b) => b.id), ...list("models").flatMap((m) => [m.building, ...(m.replaces ?? [])]), ...(open("place.json").landmarks ?? []).flatMap((l) => [l.id, ...(l.also ?? [])])]);
  let now = was, stray, box;
  for ([stray, box] of STEPS) {
    scene.buildings = straighten(before, { stray, box, near, keep });
    now = await size(folder, scene);
    if (now <= most) break;
  }
  const changed = scene.buildings.filter((b, i) => b !== before[i]).length;
  if (!changed || now >= was) { say(`It takes ${was} MB, and plainer outlines don't help. Nothing changed.`); return null; }
  writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
  say(`${changed} outlines are up to ${stray} m plainer${box ? ", and blocks of joined houses that nearly filled a rectangle are one now" : ""}. The map took ${was} MB of shapes, and now takes ${now}.${now > most ? ` That is still over ${most}.` : ""}`);
  return { changed, stray, was, now };
}
