// What the scripts named exeter-*.mjs share: the stone and brick of the city, and a way to put many landmarks on the map.
// Spots are meters east and north of the map's center. Heights in a drawing are meters above the ground beside the building.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { M } from "./college-kit.mjs";
import { london } from "./london-kit.mjs";

const { cos, min, PI, sin } = Math, CENTER = [50.717, -3.513], METERS = 111320, EAST = METERS * cos((CENTER[0] * PI) / 180);
M.lead = "lead #7f8486"; M.slate = "slate #62656a";

/** The buff and gray limestone of the cathedral. Few colors, because the version for far away keeps only 18. The viewer's sun makes stone paler up close, so these are deeper than the real ones. */
export const BEER = { wall: "stone #8d826d", trim: "stone #a2967f", dark: "stone #766c59", roof: "lead #6e6c68" };
/** Heavitree stone, the red-brown rock of the city's walls and old churches. */
export const RED = { wall: "stone #94604a", trim: "stone #b9a88c", dark: "stone #7c4f3e", roof: M.slate };
/** The gray and purple volcanic stone of Rougemont. */
export const TRAP = { wall: "stone #7a6a62", trim: "stone #a0947f", dark: "stone #665650", roof: M.slate };
export const BRICK = "brick #8f5141";

/** Plain shapes look darker than detailed ones, so stone and brick are lighter from far away. */
const far = (c) => { const v = [c >> 16, (c >> 8) & 255, c & 255], k = v[0] - v[2] > 25 ? [1.3, 1.28, 1.22] : [1.06, 1.06, 1.06]; return v.reduce((t, q, i) => t * 256 + min(255, Math.round(q * k[i])), 0); };

/**
 * Puts one landmark on the map. `at` is the spot that its drawing counts from and `turn` the direction of the drawing's u axis, in degrees from east toward north.
 * `building` is the map id that opens its page, and `replaces` lists others that the drawing stands in for. `plain` draws a simpler version for far away.
 * `ways` lists the arches that people can walk through: [width, height, one end, the other end], with the ends in the drawing's own meters.
 */
async function build({ building, name, notes, replaces = [], at, turn = 0, draw, plain, ways, ...rest }, folder) {
  const shape = (f) => { const d = london(); f(d); d.k.turn(turn); return d.save(); }, file = shape(draw);
  if (!folder) return file;
  const dir = mkdtempSync(join(tmpdir(), "exeter-")), a = (turn * PI) / 180, spot = ([u, v]) => { const x = at[0] + cos(a) * u - sin(a) * v, y = at[1] + sin(a) * u + cos(a) * v; return [CENTER[0] + y / METERS, CENTER[1] + x / EAST].map((q) => Math.round(q * 1e6) / 1e6); };
  writeFileSync(join(dir, "model.glb"), file); if (plain) writeFileSync(join(dir, "plain.glb"), shape(plain));
  await addLandmark(folder, join(dir, "model.glb"), { building, name, at: spot([0, 0]), by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme", replaces, notes, far, ...(plain && { plain: join(dir, "plain.glb") }), ...(ways && { gates: ways.map(([width, height, ...ends]) => ({ width, height, ends: ends.map(spot) })) }), ...rest }, console.log);
  rmSync(dir, { recursive: true });
}
/** Draws every landmark in a list, or only those that are named: node exeter-churches.mjs places/gb/exeter stdavid. With `--save folder` it only writes files to look at. */
export async function run(list) {
  const [where, ...rest] = process.argv.slice(2), save = where === "--save", folder = save ? rest.shift() : where, known = Object.keys(list), wrong = rest.find((n) => !known.includes(n));
  if (!folder) return;
  if (wrong) throw new Error(`Choose from ${known.join(", ")}.`);
  for (const n of rest.length ? rest : known) { if (save) writeFileSync(join(folder, `${n}.glb`), await build(list[n])); else await build(list[n], folder); }
}
