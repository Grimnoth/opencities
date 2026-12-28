// Rebuild Aqaba's models with node site/scripts/art/aqaba.mjs USERNAME.
// See places/jo/aqaba/SOURCES.md for the measurements, photographs and estimates.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, round, shape } from "./tools.mjs";

const folder = fileURLToPath(new URL("../../../places/jo/aqaba/", import.meta.url));
const by = process.argv[2], wanted = process.argv[3];
if (!by) throw new Error("Give your GitHub username.");
const read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8"));
const place = read("place.json"), ground = groundFrom(read("scene.json").hills);
const map = project(place.center), spot = ([lat, lon]) => map.exact({ lat, lon });
const { PI, sin, cos } = Math;
const stone = "ashlar #c79d76", sand = "stone #dfc297", shade = "stone #986f52";
const lime = "paint #fff6df", trim = "stone #e2d7bf", metal = "metal #b5b8b8";

function drum(s, material, x, z, profile, sides = 24) {
  s.skin(material, profile.map(([r, y]) => round(r, y, sides, x, z)), { base: true });
}

function castle() {
  const s = shape();
  // Keep the floor level above the east corner. Split the north curtain for the gate.
  s.box(sand, 0, 0, 56, 55, -5, 4.2);
  for (const side of [-1, 1]) {
    s.box(stone, side * 27, 0, 3, 56, -5, 11);
    s.box(stone, side * 15, -27, 26, 3, -5, 11.3);
    s.box(shade, side * 22, 1, 7, 47, 4, 6.1);
    for (let i = -3; i <= 3; i++) {
      s.box(stone, side * 22, i * 6.4, 8, 1, 6, 8.2 + cos(i * 4 + side));
      s.box(shade, side * 28.55, i * 6.4, 0.2, 0.36, 8.3, 9.7);
    }
    drum(s, stone, side * 5.5, -32, [[3.6,-5],[3.6,12.8],[3.25,13.1]]);
    s.box(stone, side * 5, -30, 6, 7, -5, 13);
    s.box(sand, side * 2.2, -33.6, 0.5, 0.6, 4, 7.2);
    for (const y of [7,10]) s.box(shade, side * 5.5, -35.6, 0.27, 0.2, y, y + 1);
  }
  s.box(stone, 0, 27, 56, 3, -5, 10.5);
  s.box(stone, 0, -30, 5, 7, 9.15, 14);
  s.box(sand, 0, -30, 6, 7.6, 13.7, 14.1);
  s.box(shade, 0, -33.6, 2, 0.25, 10.6, 12.7);
  // Arch stones across the depth of the passage, with a projecting outer ring.
  for (let i = 0; i < 16; i++) {
    const a = PI * (i + 0.5) / 16;
    const x = 2.24 * cos(a), y = 7.1 + 2.24 * sin(a);
    s.bar(i % 2 ? sand : stone, [x, y, -34], [x, y, -26.4], 0.56, 0.54);
    s.box(stone, x, -30, 0.46, 7, y + 0.15, 10);
  }
  for (const [x,z] of [[28,-27],[28,28],[-28,28]]) {
    drum(s, stone, x, z, [[3.9,-5],[3.9,10.7],[4,11],[4,11.4]], 18);
    drum(s, shade, x, z, [[3,11.4],[3,11.5]], 18);
  }
  return s.turn(-2);
}

// Stagger the crowns along the two curved sides of the plaza.
function palms(s, at) {
  const [east, north] = spot(at);
  for (const side of [-1, 1]) {
    for (let i = -4; i <= 4; i++) {
      const x = i * 8, z = side * (32 - i * i * 0.65);
      const base = ground([east + 2 * x, north - 2 * z]) - ground([east, north]);
      const top = base + 11 + 2.5 * sin(4 * i + side);
      drum(s, "stone #85603e", x, z, [[0.55, base - 2], [0.32, top - 1], [0.7, top]], 8);
      for (let j = 0; j < 13; j++) {
        const angle = j * 2.4 + i, lift = j % 3;
        const point = (r, y, w) => [
          x + r * cos(angle) - w * sin(angle),
          top + y,
          z + r * sin(angle) + w * cos(angle),
        ];
        const root = point(0, 0, 0), tip = point(5 - lift, 2 * lift - 2, 0);
        const left = point(2.2, lift + 0.5, -0.8), right = point(2.2, lift + 0.5, 0.8);
        const leaf = ["paint #465833", "paint #607644", "paint #839354"][lift];
        s.quad(leaf, root, right, tip, left);
        s.quad(leaf, root, left, tip, right);
      }
    }
  }
}

function pole(at) {
  const s = shape();
  palms(s, at);
  for (let i = 0; i < 4; i++) {
    const radius = 18 - 2 * i;
    drum(s, i % 2 ? sand : stone, 0, 0, [[radius,-6],[radius,0.6 + i * 0.32]], 48);
  }
  drum(s, trim, 0, 0, [[4,1.5],[4,2.2],[2.2,3]]);
  drum(s, metal, 0, 0, [[1.31,2],[0.53,132]]);
  for (let i = 1; i < 11; i++) {
    const r = 1.42 - 0.78 * i / 11, y = 2 + 130 * i / 11;
    drum(s, "metal #788184", 0, 0, [[r,y],[r,y + 0.28]]);
  }
  return s;
}

function mosque() {
  const s = shape();
  s.box(lime, 0, -5, 59, 43, -6, 12);
  s.box(lime, 0, 22, 40, 13, -6, 10);
  s.box(trim, 0, -5, 60, 44, 11.6, 12.4);
  for (const [x,z,r] of [[0,-6,11],[-13,20,4],[13,20,4]]) {
    drum(s, lime, x, z, [[r,10],[r,15],[r*1.05,15.6],[r,16]]);
    const dome = Array.from({length: 10}, (_,i) => [r*cos(i*PI/20),16+r*sin(i*PI/20)]);
    drum(s, lime, x, z, [...dome,[0.15,16+r]]);
    drum(s, "gold #ba9953", x, z, [[0.35,16+r],[0.1,18+r]]);
  }
  drum(s, lime, -25, -21, [[3,11],[3,20],[2.2,21],[2.2,35],[1.5,36],[1.5,42],[0.15,48]], 12);
  for (const y of [26,35]) drum(s, trim, -25, -21, [[2,y-1],[3.25,y],[3.25,y+1]], 12);
  return s.turn(25);
}

// Drape low ruins over the terrain, including the buried lower ring of each wall.
function follow(s, at) {
  const [east,north] = spot(at), base = ground([east,north]);
  for (const vertices of s.sets.values()) {
    for (let i = 0; i < vertices.length; i += 3) {
      vertices[i+1] += ground([east + 2*vertices[i],north - 2*vertices[i+2]]) - base;
    }
  }
  return s;
}

function ayla(at) {
  const s = shape();
  // Two cross streets between four gates. Leave the outer ends broken.
  for (const side of [-1,1]) {
    for (const end of [-1,1]) {
      for (let i = 0; i < 7; i++) {
        const run = end * (9 + i*10), top = 1.4 + 0.65*sin(i*3 + side + end);
        s.box(stone, side*68, run, 2.6, 10, -3, top);
        if (i < 6) s.box(sand, run, side*76, 10, 2.6, -3, 2.6-top);
        if (i % 2 === 0) drum(s, stone, side*68, run, [[4,-3],[4,top+0.45]], 12);
        if (i < 5) {
          s.box(stone, side*5, run, 1.4, 9.5, -3, top);
          s.box(sand, run, side*5, 9.5, 1.4, -3, top*0.7);
        }
      }
      for (const x of [14,26,38]) {
        s.box(stone, side*x, end*22, 1.4, 32, -4, 1.3);
        s.box(sand, side*20, end*x, 34, 1.2, -4, 1);
      }
    }
  }
  return follow(s.turn(-40), at);
}

function church(at) {
  const s = shape();
  for (const side of [-1,1]) {
    for (let i = 0; i < 6; i++) {
      s.box(stone, -11 + i*4, side*7.5, 4, 1, -2, 1.7+0.55*sin(i*2+side));
      s.box(sand, -10 + i*3.5, side*3.8, 1.3, 1.4, -2, 1.2+0.5*cos(i));
    }
    s.box(stone, -12.5, side*4.6, 1, 6.6, -2, 2);
    s.box(stone, 10.5, side*3.8, 5, 1, -2, 2.4);
    s.box(stone, 10, side*6, 1, 4, -2, 1.9);
    s.box(sand, -9, side*6, 1, 4, -2, 1.3);
  }
  s.box(stone, 12.5, 0, 1, 8, -2, 2.4);
  return follow(s, at);
}

const models = [
  ["aqaba-castle","w106995824",[29.521385,35.00204],castle,
    "Mapped curtain walls and three corner towers. Estimated gate and interior. Floor raised 4.2 m over center ground for the eastern slope."],
  ["aqaba-flagpole","n1507836211",[29.521472,35.000824],pole,
    "130 m tapered mast above a simplified stepped plaza. Diameter from the published technical data. Steps and palm positions estimated."],
  ["hussein-mosque","w93325184",[29.527669,35.002355],mosque,
    "Plain volumes on the mapped outline. Dome, minaret and roof heights estimated."],
  ["ayla","w107234118",[29.53059,34.99993],ayla,
    "Low remains within the mapped site. Wall runs, tower remnants and room divisions schematic. Heights follow the slope."],
  ["aqaba-church","w486154423",[29.533787,34.999025],church,
    "26 by 16 m east-west basilica with rectangular apse. Estimated surviving heights follow the ground."],
];
for (const [id, building, at, draw, notes] of models) {
  if (wanted && !process.argv.slice(3).includes(id)) continue;
  const name = place.landmarks.find((l) => l.id === building).name;
  const out = mkdtempSync(join(tmpdir(), "aqaba-")), file = join(out, "model.glb");
  try {
    writeFileSync(file, glb(draw(at)));
    await addLandmark(folder, file, {
      id, name, building, by, at, notes,
      terrainFit: ["ayla", "aqaba-church"].includes(id),
      open: ["ayla", "aqaba-church"].includes(id),
      source: "https://github.com/balwahidi/opencities/blob/6dec44948467b5a7b7759da4fb0280d60f6feaab/site/scripts/art/aqaba.mjs",
      license: "ODbL-1.0", credit: "Aqaba landmarks by balwahidi",
    }, console.log);
  } finally {
    rmSync(out, { recursive: true });
  }
}
