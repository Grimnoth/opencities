// node --experimental-strip-types site/scripts/art/rouen-walls.mjs
// Run after rouen-ground.mjs. See SOURCES.md for survey and estimates.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { shape, glb } from "./tools.mjs";
import { portable } from "./rouen.mjs";
import { quays } from "./rouen-wall-profiles.mjs";

const folder = "places/fr/rouen", read = (file) => JSON.parse(readFileSync(folder + "/" + file));
const map = project(read("place.json").center), { hills } = read("scene.json"), ground = groundFrom(hills);

const block = "ashlar #a79e8b", coping = "stone #d3cab8", shadow = "concrete #837e75", rail = "metal #47555a";
function retainingWall(lines, side, east, north, foot, plain) {
  const g = shape();
  for (const line of lines) {
    // At each profile put a vertical face over the steepest part of the
    // terrain and return the pavement into the ground on the uphill side.
    const sections = line.map(([x, n, h]) => {
      const point = (inland, up) => [x - east, h + up - foot, north - n + side * (0.8 - inland)];
      return { toe: point(0, 3.1 - h), lip: point(0, 0), back: point(5, -0.25), heel: point(5, 3.1 - h), point };
    });
    const face = (m, ...points) => g.quad(m, ...(side > 0 ? points : points.reverse()));
    const start = sections[0], end = sections.at(-1);
    face(block, start.toe, start.lip, start.back, start.heel);
    face(block, end.toe, end.heel, end.back, end.lip);
    for (let i = 1; i < sections.length; i++) {
      const a = sections[i - 1], b = sections[i];
      face(block, a.toe, b.toe, b.lip, a.lip);
      face("concrete #b9b1a2", a.lip, b.lip, b.back, a.back);
      face(block, a.back, b.back, b.heel, a.heel);
      g.bar(coping, a.point(0.23, 0.06), b.point(0.23, 0.06), 0.76, 0.3);
      if (plain) continue;
      g.bar(shadow, a.point(0, -0.2), b.point(0, -0.2), 0.12, 0.16);
      for (const h of [0.61, 1.14]) g.bar(rail, a.point(0.23, h), b.point(0.23, h), 0.085);
      const p = a.point(0.23, 0.2), q = b.point(0.23, 0.2);
      const count = Math.ceil(Math.hypot(p[0] - q[0], p[2] - q[2]) / 2.4);
      for (let j = i === 1 ? 0 : 1; j <= count; j++) {
        const [x, h, z] = p.map((v, k) => v + (q[k] - v) * j / count);
        g.box(rail, x, z, 0.1, 0.1, h, h + 0.98);
      }
    }
  }
  return g;
}

mkdirSync(".cache", { recursive: true });
for (const [key, name, way, side, lines] of quays) {
  const id = "quai-" + key, file = ".cache/" + id + ".glb", plain = ".cache/" + id + "-plain.glb";
  const [x, y] = lines[0][Math.floor(lines[0].length / 2)], { lat, lon } = map.from([x * 2, (y - side * 8) * 2]);
  const at = [lat, lon].map((v) => Math.round(v * 1e6) / 1e6);
  const spot = map.exact({ lat: at[0], lon: at[1] }), foot = Math.round(ground(spot) * 10) / 10;
  for (const path of [file, plain]) {
    const wall = retainingWall(lines, side, spot[0] / 2, spot[1] / 2, foot, path === plain);
    writeFileSync(path, portable(glb(wall), name, "MNT"));
  }
  await addLandmark(folder, file, {
    id, name, building: "w" + way, by: "omartineau", at, open: true, plain, terrainFit: true,
    source: "https://www.data.gouv.fr/datasets/mnt-lidar-hd", credit: "IGN, LiDAR HD", license: "CC-BY-4.0",
    notes: "Quay wall following IGN ground profiles. The face position, coping, railing design and colours are estimated. See SOURCES.md and site/scripts/art/rouen-walls.mjs.",
  }, console.log);
}
