// node site/scripts/art/angers-stade.mjs
// A simple envelope for the four stands of Stade Raymond-Kopa. Axes in metres
// from the centre of OSM way 31053176, roofs from IGN's MNS. See SOURCES.md.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, rect, shape } from "./tools.mjs";

const concrete = "concrete #ada99e", canopy = "metal #c5c6c2", shade = "metal #555a60";
const line = "paint #edece2", dark = "paint #383a3d";
const at = [47.4604005, -0.5307817], field = 0.42;

function stadium(mode) {
  const g = shape();
  function stand(cx, cz, angle, width, depth, front, back) {
    const u = Math.cos(angle), v = Math.sin(angle);
    const point = (x, z, y) => [cx + x * u - z * v, y, cz + z * u + x * v];
    // Each rectangle goes around the stand with the inner edge facing the field.
    function slab(m, x, w, a, b, low, high, slope = 0) {
      const ring = (y) => [[x - w / 2, b], [x + w / 2, b], [x + w / 2, a], [x - w / 2, a]].map(([p, q]) => point(p, q, y + slope * (q - a)));
      g.skin(m, [ring(low), ring(high)], { base: true });
    }
    slab(concrete, 0, width, depth - 5, depth, -2, back - 1);
    slab(shade, 0, width, depth - 5.3, depth + 0.15, back - 3, back - 1);
    slab(canopy, 0, width, 0, depth, front - 0.8, front, (back - front) / depth);
    if (mode === "phone") {
      for (let i = 0; i < 20; i++) {
        const a = width * (i / 20 - .5), b = a + width / 20;
        g.quad(shade, point(a, 0, front - .96), point(a, 0, front - .56), point(b, 0, front - .56), point(b, 0, front - .96));
      }
    } else slab(shade, 0, width, 0, 0.3, front - 0.96, front - 0.56);
    // Integrated lights, without the old free-standing pylons. The count,
    // position and tilt are estimates. Keep the recent roof a simple plane.
    const groups = Math.round(width / 9);
    for (let i = 0; i < groups; i++) {
      const x = ((i + 0.5) / groups - 0.5) * (width - 7);
      slab(shade, x, 3.11, -0.15, 0.34, front - 1.41, front - 0.55);
      slab(shade, x, 3.11, -0.5, 0.1, front - 1.4, front - 1.29);
      for (const dx of [-1, 0, 1]) {
        const lens = (t, y) => point(x + dx + t, -0.18 - y * 0.46, front - 0.6 - y);
        g.quad("lamp #c4cfce", lens(-0.43, 0), lens(0.43, 0), lens(0.43, 0.63), lens(-0.43, 0.63));
      }
    }
    // Use the same plain steps under each measured roof at every distance.
    const tiers = 12, run = (depth - 5) / tiers;
    for (let j = 0; j < tiers; j++) {
      const h = 1.15 + j * (back - 6) / tiers;
      slab(j % 3 === 1 ? "paint #767a7c" : dark, 0, width - 0.25, j * run, (j + 1) * run, -1.5, h);
    }
  }
  stand(-1.5, -42, Math.PI, 125, 32, 22, 20.8);
  stand(-1, 42, 0, 116, 24, 16, 13.4);
  stand(-64, -16.5, Math.PI / 2, 117, 33, 18.1, 17);
  stand(61, -16.5, -Math.PI / 2, 117, 34, 19.1, 17.9);

  g.box("paint #588345", 0, 0, mode === "far" ? 122 : 128, mode === "far" ? 82 : 84, -0.7, field);
  // Paint on grass is a layer. Subdivision of the long, extremely thin sides
  // of boxes at close range can otherwise leave zero-area triangles.
  function paint(m, x, z, w, d, low, high) {
    if (mode === "far") g.box(m, x, z, w, d, low, high);
    else {
      const n = Math.ceil(Math.max(w, d) / 5.5);
      for (let i = 0; i < n; i++) {
        const t = (i + .5) / n - .5;
        if (w > d) g.quad(m, ...rect(x + w * t, z, w / n, d, high));
        else g.quad(m, ...rect(x, z + d * t, w, d / n, high));
      }
    }
  }
  for (let i = 0; i < 10; i++) paint("paint #628e4e", -49.875 + i * 10.5, 0, 5.25, 68, field, field + 0.02);
  function stripe(x, z, w, d) { paint(line, x, z, w, d, field + 0.025, field + 0.06); }
  stripe(0, 0, 0.17, 68);
  for (const k of [-1, 1]) {
    stripe(0, k * 34, 105, 0.17);
    stripe(k * 52.5, 0, 0.17, 68);
    for (const [d, w] of [[16.5, 40.32], [5.5, 18.32]]) {
      stripe(k * (52.5 - d), 0, 0.17, w);
      for (const j of [-1, 1]) stripe(k * (52.5 - d / 2), j * w / 2, d, 0.17);
    }
    for (const z of [-3.66, 3.66]) g.box(line, k * 52.5, z, 0.17, 0.17, field, field + 2.44);
    g.box(line, k * 52.5, 0, 0.17, 7.5, field + 2.3, field + 2.46);
    // Goal frames, nets, penalty spots and the visible part of each arc.
    const net = "paint #c9c7bc";
    for (const z of [-3.66, 3.66]) {
      g.bar(line, [52.5 * k, field + 2.38, z], [53.8 * k, field + 2.38, z], 0.079);
      g.bar(line, [53.8 * k, field + 2.38, z], [54.51 * k, field, z], 0.079);
    }
    for (let j = 0; j <= 24; j++) {
      const z = (j / 24 - 0.5) * 7.32;
      g.bar(net, [53.8 * k, field + 2.38, z], [54.51 * k, field, z], 0.022);
    }
    for (let j = 0; j <= 8; j++) {
      const x = k * (54.51 - 0.71 * j / 8), y = field + 2.38 * j / 8;
      g.bar(net, [x, y, -3.66], [x, y, 3.66], 0.023);
    }
    if (mode !== "far") {
      // Stretch a roof and sides over the net, then the corner arcs and flags.
      const spacing = mode === "full" ? 16 : 8;
      for (let j = 0; j <= spacing; j++) {
        const t = j / spacing, z = (t - .5) * 7.32;
        g.bar(net, [52.5 * k, field + 2.37, z], [53.8 * k, field + 2.37, z], .024);
        for (const z of [-3.66, 3.66]) {
          g.bar(net, [k * (52.5 + 1.3 * t), field + 2.37, z], [k * (52.5 + 2.01 * t), field, z], .024);
        }
      }
      for (const side of [-1, 1]) {
        const x = 52.5 * k, z = 34 * side;
        g.bar(line, [x, field, z], [x, field + 1.62, z], .045);
        g.tri("paint #1d2852", [x, field + 1.62, z], [x + .42, field + 1.38, z + .08], [x, field + 1.23, z]);
        const corner = (i, r) => [x - k * r * Math.cos(i * Math.PI / 20), field + .062, z - side * r * Math.sin(i * Math.PI / 20)];
        for (let j = 0; j < 10; j++) g.quad(line, corner(j, 1.07), corner(j + 1, 1.07), corner(j + 1, .93), corner(j, .93));
      }
    }
    stripe(k * 41.5, 0, 0.29, 0.29);
    const arc = (i, r) => {
      const a = (i / 18 - 0.5) * 2 * Math.acos(5.5 / 9.15);
      return [k * (41.5 - r * Math.cos(a)), field + 0.064, k * r * Math.sin(a)];
    };
    for (let j = 0; j < 18; j++) g.quad(line, arc(j, 9.22), arc(j + 1, 9.22), arc(j + 1, 9.08), arc(j, 9.08));
  }
  const circle = (a, r) => [Math.cos(a) * r, field + 0.065, -Math.sin(a) * r];
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24, b = (i + 1) * Math.PI / 24;
    g.quad(line, circle(a, 9.25), circle(b, 9.25), circle(b, 9.05), circle(a, 9.05));
  }
  return glb(g.turn(-22.57165));
}

const detailOnly = process.argv[2] === "--near-only";
const folder = detailOnly ? process.argv[3] : "places/fr/angers";
const name = "stade-raymond-kopa", full = stadium("full");
async function pack(file) {
  const { soup, ...pictures } = await readGlb(file);
  return packNear(soup, pictures);
}
if (detailOnly) {
  const scene = JSON.parse(readFileSync(join(folder, "scene.json")));
  if (!scene.models.some(m => m.name === name && m.id === "w302691255")) throw Error("Stadium not in scene");
  const { full: bytes, faces } = await pack(full);
  writeFileSync(join(folder, "near", name + ".bin"), bytes);
  console.log("Desktop", faces, "triangles", bytes.length, "bytes");
} else {
  const file = ".cache/angers-stade.glb", plain = ".cache/angers-stade-plain.glb";
  writeFileSync(file, full);
  writeFileSync(plain, stadium("far"));
  await addLandmark(folder, file, {
    plain,
    name: "Stade Raymond-Kopa", building: "w302691255", by: "Alexandrevbr", at, terrainFit: true,
    replaces: ["w126928744", "w126965398", "w302691256", "w1087565578", "w1087579907", "w1087579908"],
    source: "https://www.data.gouv.fr/datasets/mns-lidar-hd", license: "CC-BY-4.0",
    notes: "The four main roof planes follow the IGN surface grid and the stands and field follow OpenStreetMap. The playing area is drawn at an estimated 105 × 68 m. The stands use the same plain stepped volumes and approximate colours at every distance. See SOURCES.md.",
  }, (message) => console.log(message.replace(/, or [\d,]+ KB on a phone\.$/, ".")));
}
// Keep 8 mm positions for the goal nets and thin pitch markings on phones.
const { full: small, faces: smallFaces } = await pack(stadium("phone"));
if (smallFaces > 45000 || small.length > 600 * 1024) throw Error("Reduce the stadium for phones.");
writeFileSync(join(folder, "near", name + "-small.bin"), small);
console.log("Phone", smallFaces, "triangles", small.length, "bytes");
