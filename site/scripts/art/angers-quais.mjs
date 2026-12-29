// node site/scripts/art/angers-quais.mjs places/fr/angers
// Regenerate after angers-rails. The three platform canopies are separate
// from the newer station hall. Use the same height as the railway so that
// the train, platform and roof rise together towards the eastern bridge.
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { shape, glb } from "./tools.mjs";

const folder = process.argv[2] ?? "places/fr/angers";
const read = (file) => JSON.parse(readFileSync(join(folder, file)));
const { center } = read("place.json"), { hills } = read("scene.json"), { tracks } = read("rails.json");
const at = [47.464301, -0.556699], axes = project(center), ground = groundFrom(hills);
const local = ([lat, lon]) => axes.exact({ lat, lon }).map((q) => q / 2);
const [east, north] = local(at), foot = Math.round(10 * ground([2 * east, 2 * north])) / 10;
const spans = [];
for (const track of tracks) {
  let x = 0, y = 0, h = 0;
  for (let i = 1; i < track.length; i += 3) {
    const a = x, b = y, c = h;
    x += track[i] / 10;
    y += track[i + 1] / 10;
    h += track[i + 2] / 10;
    if (i > 1 && x !== a && Math.min(a, x) < east + 95 && Math.max(a, x) > east - 95)
      spans.push({ a, b, c, x, y, h });
  }
}
function trainHeight(u, v) {
  let nearest = 9, height;
  for (const { a, b, c, x, y, h } of spans) {
    const t = (u - a) / (x - a);
    if (t < 0 || t > 1) continue;
    const d = Math.abs(b + t * (y - b) - v);
    if (d < nearest) {
      nearest = d;
      height = c + t * (h - c);
    }
  }
  if (height === undefined) throw Error("Run the Angers rail survey before the platform canopies.");
  return height;
}

function draw(far) {
  const g = shape(), zinc = "metal #aaadae", steel = "metal #596064", glass = "glass #72868a";
  // Centre, long axis, full width. Three OSM roof footprints, west to east.
  for (const [lat, lon, length, width, angle] of [
    [47.4641187, -0.5572262, 89.2, 5.29, 0.13],
    [47.4643014, -0.5566993, 172.9, 6.09, 0.126],
    [47.4644527, -0.5565983, 154.1, 5.12, 0.129],
  ]) {
    const [x, y] = local([lat, lon]);
    const n = Math.round(length / 11), step = length / n;
    const point = (i, d, z) => {
      const along = (i - n / 2) * step;
      const u = x + along * Math.cos(angle), v = y + along * Math.sin(angle);
      return [u - d * Math.sin(angle) - east, trainHeight(u, v) + z - foot, north - v - d * Math.cos(angle)];
    };
    for (let i = 0; i < n; i++) {
      const post = point(i + 0.5, 0, 4.12);
      g.box(steel, post[0], post[2], 0.19, 0.19, post[1] - 4.24, post[1]);
      for (const e of [-1, 1]) {
        const panel = (m, d0, d1, h0, h1) => {
          const ring = (h) => [[i, d0], [i + 1, d0], [i + 1, d1], [i, d1]]
            .map(([u, v]) => point(u, v, h + Math.abs(v) * 0.075));
          g.skin(m, [ring(h0), ring(h1)], { base: true });
        };
        const a = e * width * 0.5, b = e * 0.46;
        panel(zinc, Math.min(a, b), Math.max(a, b), 3.97, 4.19);
        if (!far) {
          g.bar(steel, point(i + 0.5, 0, 3.26), point(i + 0.5, a * 0.86, 4.18), 0.11);
          g.bar(steel, point(i, a, 4.2), point(i + 1, a, 4.2), 0.15);
          g.bar("lamp #c4c3b9", point(i + 0.32, a * 0.59, 4.02), point(i + 0.68, a * 0.59, 4.02), 0.089);
        }
      }
      g.quad(glass, point(i, -0.46, 4.23), point(i + 1, -0.46, 4.23), point(i + 1, 0.46, 4.23), point(i, 0.46, 4.23));
      if (!far) for (let j = 0; j < 5; j++) {
        const s = i + j / 5;
        g.bar(steel, point(s, -0.47, 4.25), point(s, 0.47, 4.25), 0.061);
      }
    }
  }
  return glb(g);
}
const dir = mkdtempSync(join(tmpdir(), "angers-quais-"));
try {
  const plain = join(dir, "plain.glb"), detail = join(dir, "detail.glb");
  writeFileSync(plain, draw(true));
  writeFileSync(detail, draw(false));
  await addLandmark(folder, detail, {
    building: "w611770187", replaces: ["w611770186", "w611770188"], id: "marquises-saint-laud",
    name: "Marquises des quais de Saint-Laud", at, plain, open: true, hollow: true, terrainFit: true, by: "Alexandrevbr",
    source: "https://www.data.gouv.fr/datasets/mns-lidar-hd", license: "CC-BY-4.0",
    notes: "The three footprints follow OpenStreetMap. The IGN surface gives about four metres over the station. The simple sloping roofs follow the height of the mapped railways. Glazing, colours, lights and support spacing are estimates. See LESSONS.md.",
  }, console.log);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
