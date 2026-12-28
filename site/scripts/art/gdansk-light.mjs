// Lighter shapes of Gdańsk's landmarks for the far view, so that the old town opens fast. The close-up models stay as they are.
// `npm run landmark` fills a light shape with up to 5,000 triangles. From 560 m, where the close-up takes over, about half of them look the same.
// Every landmark drawn by gdansk-mariacka-gate.mjs or gdansk.mjs goes through here. Run it again after another tool draws one.
// Run with: node site/scripts/art/gdansk-light.mjs [model ...]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { MeshoptSimplifier as M } from "meshoptimizer";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";

const FOLDER = fileURLToPath(new URL("../../../places/pl/gdansk/", import.meta.url)), json = (f) => JSON.parse(readFileSync(join(FOLDER, f), "utf8"));
/** Enough triangles for a building seen from far away, and how far a surface may move, in meters. */
const ENOUGH = 2500, FAR = 0.8;
/** The old town's landmarks. St. Mary's Church needs all of its shape: with less, its gables and tower bend. The Great Armoury and the Green Gate would lose statues and spikes before they got lighter. */
const CENTER = ["anchorsmiths-tower", "artus-court", "baltic-philharmonic", "chlebnicka-gate", "gdansk-g-owny-station", "golden-gate", "golden-house", "great-mill", "holy-ghost-gate", "holy-trinity-church", "house-of-the-research-society", "lowland-gate", "main-town-hall", "mariacka-street", "market-hall", "national-maritime-museum-granaries", "national-museum-in-gdansk", "neptune-s-fountain", "prison-tower", "royal-chapel", "royal-granary", "ss-so-dek", "st-bridget-s-church", "st-catherine-s-church", "st-george-s-mansion", "st-john-s-church", "st-john-s-gate", "st-mary-s-gate", "st-nicholas-church", "stagiewna-gate", "the-crane-zuraw", "torture-house", "upland-gate"];

const count = (faces) => faces.reduce((n, f) => n + (f.length - 2) / 3, 0);
/** The lowest and highest east, up and north of the corners that are in use, in decimeters. */
const box = (faces, at) => { const low = [Infinity, Infinity, Infinity], high = low.map((v) => -v); for (const f of faces) for (let i = 2; i < f.length; i++) for (const j of [0, 1, 2]) { const v = at[f[i] * 3 + j]; low[j] = Math.min(low[j], v); high[j] = Math.max(high[j], v); } return [...low, ...high]; };

/** The same model with fewer triangles. Its size and its height never change by more than 1.5 m, the tip of a thin spike, because the map also measures by them. */
export function lighter(m) {
  const at = []; m.corners.forEach((v, i) => at.push(i < 3 ? v : at[i - 3] + v));
  const place = new Float32Array(at.map((v) => v / 10)), whole = box(m.faces, at);
  let faces = m.faces;
  for (let far = 0.05; far <= FAR && count(faces) > ENOUGH; far *= 1.15) {
    const next = m.faces.map(([color, kind, ...f]) => [color, kind, ...M.simplify(new Uint32Array(f), place, 3, 0, far, ["ErrorAbsolute", "Prune"])[0]]).filter((f) => f.length > 2);
    if (box(next, at).some((v, i) => Math.abs(v - whole[i]) > 15)) break;
    faces = next;
  }
  const used = new Map(), corners = [], own = faces.map(([color, kind, ...f]) => [color, kind, ...f.map((v) => { if (!used.has(v)) { used.set(v, corners.length); corners.push(at.slice(v * 3, v * 3 + 3)); } return used.get(v); })]);
  return { ...m, corners: corners.flatMap((c, i) => (i ? c.map((v, j) => v - corners[i - 1][j]) : c)), faces: own };
}

/** Lightens the models of these buildings, or with these ids, where they belong to the old town. Do it once after a drawing: a second time would start from the lighter shape. */
export async function lighten(ids) {
  await M.ready; M.useExperimentalFeatures = true;
  const { center } = json("place.json"); let scene = json("scene.json");
  for (const id of CENTER) {
    if (!existsSync(join(FOLDER, `models/${id}.json`))) continue;
    const m = json(`models/${id}.json`);
    if (count(m.faces) <= ENOUGH || !(ids.includes(id) || ids.includes(m.building))) continue;
    const light = lighter(m);
    saveModel(FOLDER, light); scene = addToScene(scene, light, center);
    console.log(`${m.name}: ${count(m.faces)} triangles from far away became ${count(light.faces)}`);
  }
  writeFileSync(join(FOLDER, "scene.json"), JSON.stringify(scene));
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await lighten(process.argv.length > 2 ? process.argv.slice(2) : CENTER);
