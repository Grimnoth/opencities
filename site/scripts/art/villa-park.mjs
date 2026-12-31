// Villa Park football ground in Birmingham, as four plain stands.
// Its design may still be protected, and the law's exception for buildings doesn't mention 3D models. So each stand is only a sloping block of seats, a wall and a roof. Please don't add beams, windows, gables, names or crests.
// Footprints, heights and the slopes of the roofs are measured from the Environment Agency's laser scan (LIDAR Composite 2022, first return, 1 m). Colors are estimated. The North Stand is as it stood before its rebuilding began in 2026.
// It is a light model without a close-up file, because the map draws the ground as an open bowl without a map id, which can't have sections.
// Run with: node site/scripts/art/villa-park.mjs places/gb/birmingham
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";

/** The middle of the pitch, and how many degrees north of east its long side runs. Spots are [along, across] in meters: "along" is toward the North Stand, "across" toward the Trinity Road Stand. Heights are above the pitch, and the walls reach down to the street, which is lower. */
const MID = [52.509119, -1.884791], TURN = 124.6, FOOT = -2.5;
const SEATS = "#7a3346", ROOF = "#c9cccc", WALL = "#8f7f78", GRASS = "#5f8746";

export function villaPark() {
  const c = Math.cos((TURN * Math.PI) / 180), s = Math.sin((TURN * Math.PI) / 180), corners = [], faces = new Map(), last = [0, 0, 0];
  const corner = ([u, v, z]) => { const at = [u * c - v * s, z, u * s + v * c].map((n) => Math.round(n * 10)); corners.push(...at.map((n, i) => n - last[i])); at.forEach((n, i) => { last[i] = n; }); return corners.length / 3 - 1; };
  /** A flat piece, with its corners counterclockwise as seen from outside. */
  const face = (color, points) => { const at = points.map(corner), list = faces.get(color) ?? faces.set(color, []).get(color); for (let i = 2; i < at.length; i++) list.push(at[0], at[i - 1], at[i]); };
  /** A block over a counterclockwise plan. `top` and `base` give a height at a spot. */
  const block = (plan, base, top, wall, lid) => {
    const low = plan.map(([u, v]) => [u, v, base(u, v)]), high = plan.map(([u, v]) => [u, v, top(u, v)]);
    face(lid, high); face(wall, [...low].reverse());
    plan.forEach((_, i) => { const k = (i + 1) % plan.length; face(wall, [low[i], low[k], high[k], high[i]]); });
  };
  /** One stand: seats that climb from the pitch, the wall behind them and the roof over both. `back` is the line along its back, `front` the one along the pitch, and `out` says how far a spot is from the pitch. `roof` gives the roof's height. */
  const stand = (front, back, out, roof) => {
    const wall = back.map(([u, v]) => { const far = out(u, v), k = (far - 2) / far, near = front[0][0] === front[1][0] ? [front[0][0], v] : [u, front[0][1]]; return near.map((n, i) => n + ([u, v][i] - n) * k); });
    const deep = Math.max(...wall.map(([u, v]) => out(u, v)));
    block([...front, ...wall], () => FOOT, (u, v) => 1 + (17 * out(u, v)) / deep, WALL, SEATS);
    block([...wall].reverse().concat(back), () => FOOT, (u, v) => roof(u, v) - 1, WALL, ROOF);
    block([...front, ...back], (u, v) => roof(u, v) - 1, roof, ROOF, ROOF);
  };
  face(GRASS, [[-56, -36, 0.1], [57, -36, 0.1], [57, 37, 0.1], [-56, 37, 0.1]]);
  // Trinity Road Stand, Doug Ellis Stand, Holte End and North Stand.
  stand([[-70, 38], [74, 38]], [[74, 78], [44.5, 92.5], [-36, 92.5], [-70, 74]], (u, v) => v - 38, (u, v) => 24.4 + (v - 38) * 0.137);
  stand([[72, -37], [-65, -37]], [[-65, -70], [72, -70]], (u, v) => -37 - v, (u, v) => 23.8 + (v + 37) * 0.058);
  stand([[-60, -57], [-60, 43]], [[-92, 43], [-117, 30], [-117, -57]], (u) => -60 - u, (u) => 25.2 + (-60 - u) * 0.07);
  stand([[60, 35], [60, -33]], [[102, -33], [102, 35]], (u) => u - 60, () => 23.4);
  return { corners, faces: [...faces].map(([color, list]) => [color, "plain", ...list]) };
}

const folder = process.argv[2], json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
const model = {
  id: "villa-park", name: "Villa Park", building: "w23136743", by: "jasoncartwright", at: MID, source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", replaces: [],
  notes: "Four plain stands on purpose, because the design may be protected and the law's exception for buildings doesn't mention 3D models. Footprints, heights and roof slopes are measured from the Environment Agency's 1 m laser scan. Colors are estimated. The North Stand is as it stood before its rebuilding began in 2026. Made by site/scripts/art/villa-park.mjs.",
  ...villaPark(),
};
saveModel(folder, model);
writeFileSync(join(folder, "scene.json"), JSON.stringify(addToScene(json("scene.json"), model, json("place.json").center)));
console.log(`Villa Park: ${model.faces.reduce((n, f) => n + (f.length - 2) / 3, 0)} triangles`);
