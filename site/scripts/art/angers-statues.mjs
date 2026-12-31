// node site/scripts/art/angers-statues.mjs places/fr/angers
// Portraits, drapery and cast iron drawn in metres. Each sculpture faces
// local +Z, then turns to its map bearing. References in Angers/SOURCES.md.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape, rect, round, unit, plus, sub, cross } from "./tools.mjs";

const { sin, cos, PI } = Math;
const bronze = "metal #475354", dark = "metal #323c3e", light = "metal #586663", iron = "metal #393838";
const marble = "stone #d6cbba", stone = "stone #bcb3a7", grey = "stone #928d85", recess = "stone #726f68";
const sides = [-1, 1];
function draw(far) {
  const g = shape(), n = far ? 6 : 14;
  function square(m, rows, ratio = 1) {
    g.skin(m, rows.map(([y, w]) => rect(0, 0, w, w * ratio, y)));
  }
  function body(m, rows, folds = 0) {
    const count = far || !folds ? n : 48;
    g.skin(m, rows.map(([y, x, z, w, depth = w]) => round(1, y, count).map(([a, , b], i) => {
      const drape = far ? 1 : 1 + folds * sin(2 * PI * i * 11 / count + y * 1.6);
      return [x + a * w * drape, y, z + b * depth * drape];
    })), { base: true });
  }
  function oval(m, x, y, z, w, h, d) {
    const steps = far ? 4 : 9;
    body(m, Array.from({ length: steps }, (_, i) => {
      const a = (i / (steps - 1) - 0.5) * 2.92;
      return [y + h * sin(a), x, z, w * cos(a), d * cos(a)];
    }));
  }
  function taper(m, a, b, r, end = r) {
    const along = unit(sub(b, a)), u = unit(cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(along, u);
    const ring = (p, radius) => round(radius, 0, n).map(([x, , z]) => plus(plus(p, u, x), v, -z));
    g.skin(m, [ring(a, r), ring(b, end)], { base: true });
  }
  function add(other, x, y, z, angle = 0) {
    for (const [m, a] of other.turn(angle).sets) {
      if (!g.sets.has(m)) g.sets.set(m, []);
      const p = g.sets.get(m);
      for (let i = 0; i < a.length; i += 3) p.push(a[i] + x, a[i + 1] + y, a[i + 2] + z);
    }
  }
  return Object.assign(g, { square, body, oval, taper, add, far });
}

function head(g, x, y, z, angle, king) {
  const h = draw(g.far);
  h.oval(dark, 0, 0.02, -0.07, 0.215, 0.232, 0.197);
  h.body(bronze, [[-0.205, 0, 0.089, 0.07, 0.085], [-0.12, 0, 0.055, 0.145, 0.145], [0.049, 0, 0.03, 0.165, 0.18], [0.17, 0, 0, 0.16, 0.166]]);
  if (!g.far) {
    for (const s of sides) {
      h.oval(dark, s * 0.073, 0, 0.187, 0.044, 0.016, 0.014);
      h.taper(light, [s * 0.022, 0.036, 0.204], [s * 0.123, 0.048, 0.149], 0.019, 0.009);
      for (let i = 0; i < 6; i++) {
        const f = i * 0.41;
        h.oval(dark, s * 0.177 * cos(f), -0.025, 0.091 - i * 0.07, 0.053, 0.178 + 0.026 * sin(5 * f), 0.068);
      }
    }
    h.taper(bronze, [0, 0.032, 0.194], [0, -0.067, 0.229], 0.018, 0.034);
    h.oval(dark, 0, -0.118, 0.196, 0.06, 0.009, 0.012);
    if (king) {
      h.taper(light, [0, 0.136, 0], [0, 0.198, 0], 0.216, 0.222);
      for (const [a, , b] of round(0.209, 0, 14)) h.taper(bronze, [a, 0.18, b], [a, 0.255, b], 0.04, 0.008);
    } else {
      h.taper(dark, [0, -0.046, -0.17], [0, -0.38, -0.35], 0.1, 0.045);
      for (let i = -3; i <= 3; i++) h.oval(dark, i * 0.04, 0.139 + 0.025 * cos(4 * i), 0.11, 0.061, 0.088, 0.081);
    }
  }
  g.add(h, x, y, z, angle);
}

function legs(g, stride, king) {
  for (const s of sides) {
    const x = s * 0.195, f = s < 0 ? stride : -0.13;
    g.body(bronze, [[0.08, x, f, 0.08, 0.104], [0.25, x, f, 0.087], [0.63, x, f * 0.78, 0.119, 0.147],
      [0.91, x, f * 0.78 + 0.06, 0.112, 0.135], [1.32, x * 0.9, f * 0.33, 0.157, 0.19], [1.57, x * 0.88, 0, 0.169, 0.17]]);
    g.oval(dark, x, 0.089, f + 0.094, 0.116, 0.092, 0.227);
    if (g.far) continue;
    if (king) {
      g.oval(light, x, 0.9, f * 0.78 + 0.15, 0.104, 0.1, 0.055);
      for (const y of [0.81, 0.97]) g.oval(dark, x, y, f * 0.78 + 0.055, 0.126, 0.039, 0.149);
    } else for (let i = 0; i < 5; i++) g.oval(dark, x, 0.22 + 0.109 * i, f * (1 - 0.048 * i), 0.115 + 0.005 * i, 0.055, 0.138);
  }
}

// The 12 smaller bronzes sit three to a side, each framed by a recessed arch.
function arcade(g, j) {
  const a = draw(false);
  for (const x of [-0.954, 0, 0.954]) {
    const arc = (r, z) => Array.from({ length: 17 }, (_, i) => [x + r * cos(i * PI / 16), 2.59 + r * sin(i * PI / 16), z]);
    const inner = arc(0.311, 1.516), outer = arc(0.421, 1.575);
    a.box(recess, x, 1.508, 0.622, 0.016, 1.659, 2.59);
    for (let i = 0; i < 16; i++) {
      a.tri(recess, [x, 2.59, 1.516], inner[i], inner[i + 1]);
      a.quad(marble, inner[i], outer[i], outer[i + 1], inner[i + 1]);
    }
    for (const s of sides) a.box(marble, x + s * 0.361, 1.532, 0.098, 0.081, 1.643, 2.59);
    a.box(stone, x, 1.614, 0.762, 0.346, 1.597, 1.688);
    a.body(grey, [[1.292, x, 1.518, 0.054], [1.604, x, 1.552, 0.24, 0.18]]);
    const z = 1.631, tilt = sin(j * 3 + x) * 0.059;
    a.oval(bronze, x + tilt, 2.619, z, 0.093, 0.127, 0.092);
    a.body(dark, [[1.703, x, z, j === 3 ? 0.175 : 0.1], [2.019, x, z, 0.169, 0.093], [2.219, x, z, 0.104], [2.428, x + tilt, z, 0.169, 0.102], [2.527, x + tilt, z, 0.078]], 0.101);
    for (const s of sides) {
      a.taper(bronze, [x + tilt + s * 0.129, 2.412, z], [x + s * 0.127, 2.133 + s * tilt, z + 0.094], 0.061, 0.04);
      a.oval(bronze, x + s * 0.079, 1.72, z + 0.06, 0.065, 0.04, 0.105);
    }
  }
  g.add(a, 0, 0, 0, j * 90);
}

function rene(far) {
  const g = draw(far), man = draw(far);
  g.skin(grey, [[3.38, -0.33], [3.38, 0.18], [3.09, 0.18], [3.09, 0.398]].map(([r, y]) => round(r, y, far ? 20 : 80)));
  g.square(stone, [[0.39, 3.65], [0.88, 3.65], [1.08, 3.23], [1.15, 3.23], [1.21, 3.0], [3.025, 3]]);
  g.square(marble, [[3.025, 3.0], [3.11, 3.15], [3.2, 3.15], [3.39, 1.77], [5.06, 1.77], [5.18, 1.98], [5.24, 1.98]]);
  g.box(dark, 0, 0, 1.58, 1.44, 5.23, 5.405);
  if (!far) {
    for (let i = 0; i < 4; i++) arcade(g, i);
    // Shield and fleurons above the dedication.
    g.body(stone, [[3.84, 0, 0.888, 0.004], [4.1, 0, 0.888, 0.294, 0.082], [4.58, 0, 0.888, 0.318, 0.09]]);
    for (let i = -2; i <= 2; i++) g.taper(grey, [i * 0.129, 4.55, 0.938], [i * 0.134, 4.686, 0.938], 0.039, 0.061);
    const rim = round(3.21, 0, 128);
    rim.forEach(([x, , z], i) => {
      g.taper(iron, [x, 0.138, z], [x, 1.424, z], 0.016);
      if (i % 4 === 0) g.taper(iron, [x, 1.405, z], [x, 1.569, z], 0.041, 0.004);
      for (const y of [0.326, 1.31]) g.bar(iron, [x, y, z], [rim[(i + 1) % rim.length][0], y, rim[(i + 1) % rim.length][2]], 0.035);
    });
  }
  legs(man, 0.34, true);
  man.body(bronze, [[1.245, 0, 0, 0.454, 0.318], [1.398, 0, 0, 0.391, 0.256], [1.694, 0, 0, 0.327, 0.216], [1.906, 0, 0, 0.384, 0.25], [2.328, 0, 0, 0.452, 0.289], [2.511, 0, 0, 0.389, 0.219], [2.648, 0, 0, 0.179]], 0.088);
  man.taper(dark, [0, 1.665, 0], [0, 1.756, 0], 0.341);
  man.taper(dark, [0, 2.602, 0], [0, 2.824, 0], 0.178);
  head(man, 0, 2.898, 0, 8, true);
  for (const s of sides) {
    const elbow = [s * 0.543, 1.934, -0.026], hand = s < 0 ? [-0.69, 1.36, 0.251] : [0.47, 1.599, 0.272];
    man.taper(bronze, [s * 0.311, 2.416, 0], elbow, 0.162, 0.142);
    man.taper(bronze, [s * 0.302, 2.425, 0], [s * 0.506, 2.064, 0], 0.119, 0.203);
    man.taper(dark, elbow, hand, 0.132, 0.076);
    man.oval(bronze, ...hand, 0.096, 0.134, 0.119);
    if (!far) for (let i = 0; i < 12; i++) man.oval(light, s * 0.306 * i / 12, 2.323 + 0.194 * i / 12, 0.279 - 0.115 * i / 12, 0.031, 0.031, 0.022);
  }
  man.oval(light, 0, 2.257, 0.3, 0.061, 0.085, 0.033);
  man.taper(dark, [0.554, -0.166, 0.37], [0.494, 1.819, 0.259], 0.022, 0.045);
  man.bar(bronze, [0.338, 1.461, 0.263], [0.628, 1.461, 0.263], 0.049);
  man.body(bronze, [[0, -0.648, 0.092, 0.217], [0.67, -0.668, 0.1, 0.265, 0.24]]);
  man.oval(dark, -0.692, 0.953, 0.188, 0.245, 0.313, 0.268);
  if (!far) for (let i = -2; i <= 2; i++) {
    const z = 0.464 - i * i * 0.022;
    man.bar(light, [-0.69 + i * 0.079, 0.864, z], [-0.69 + i * 0.079, 1.139, z - 0.026], 0.025);
    if (i % 2 === 0) man.bar(bronze, [-0.883, 1 + 0.058 * i, 0.446], [-0.497, 1 + 0.058 * i, 0.446], 0.023);
  }
  g.add(man, 0, 5.405, 0);
  return g;
}

// A pier projects beyond the downstream parapet. The deck here is 22.2 m
// NGF, while the map's ground under this part of the bridge is 18.6 m.
function beaurepaire(far) {
  const g = draw(far), man = draw(far), deck = 3.6, y = deck + 1.28;
  g.square(grey, [[-3.1, 1.02], [2.91, 1.38], [3.38, 1.73], [3.84, 1.73]]);
  g.square(stone, [[3.84, 1.866], [4.183, 1.866], [4.246, 1.762], [4.404, 1.762], [4.567, 1.473], [4.74, 1.38], [4.782, 1.47], [y, 1.47]]);
  g.box(dark, 0, 0, 1.08, 1.3, y, y + 0.12);
  legs(man, 0.497, false);
  man.body(bronze, [[1.382, 0, 0.013, 0.375, 0.251], [1.681, 0, -0.07, 0.302, 0.239], [2.247, 0, -0.15, 0.424, 0.308], [2.382, 0, -0.149, 0.395, 0.261], [2.486, 0, -0.13, 0.194]]);
  man.taper(dark, [0, 2.413, -0.13], [0, 2.647, -0.14], 0.179);
  head(man, -0.04, 2.718, -0.131, -58, false);
  for (const s of sides) {
    // Coat tails and lapels. His right arm lies across the chest.
    man.taper(dark, [s * 0.218, 1.517, -0.16], [s * 0.208, 0.874, -0.4], 0.169, 0.154);
    const elbow = s < 0 ? [-0.521, 2.018, 0.249] : [0.552, 1.962, -0.23];
    const hand = s < 0 ? [0.142, 2.183, 0.219] : [0.468, 1.621, 0.227];
    man.taper(bronze, [s * 0.336, 2.291, -0.15], elbow, 0.163, 0.124);
    man.taper(bronze, elbow, hand, 0.129, 0.082);
    man.oval(bronze, ...elbow, 0.133, 0.136, 0.131);
    man.oval(light, ...hand, 0.119, 0.115, 0.097);
    man.oval(light, s * 0.389, 2.371, -0.141, 0.144, 0.079, 0.192);
    if (!far) {
      man.bar(light, [s * 0.21, 2.408, 0.075], [s * 0.049, 1.867, 0.141], 0.13, 0.041);
      for (let i = 0; i < 6; i++) man.oval(light, s * (0.113 + 0.02 * i), 1.864 - i * 0.08, 0.143 + i * 0.008, 0.026, 0.026, 0.026);
    }
  }
  man.taper(dark, [0.47, 1.694, 0.21], [0.471, 0.019, -0.18], 0.045, 0.027);
  man.taper(light, [0.47, 1.55, 0.16], [0.47, 1.55, 0.325], 0.058, 0.037);
  // Table with the folded map and inkwell behind his right leg.
  man.body(dark, [[0, -0.144, -0.378, 0.277, 0.259], [1.005, -0.144, -0.35, 0.294, 0.287], [1.178, -0.144, -0.343, 0.362, 0.306]], 0.098);
  man.box(bronze, -0.171, -0.347, 0.756, 0.62, 1.176, 1.233);
  if (!far) {
    man.box(light, -0.382, -0.382, 0.315, 0.398, 1.233, 1.256);
    man.oval(dark, -0.469, 1.291, -0.329, 0.076, 0.066, 0.074);
    man.taper(light, [-0.469, 1.296, -0.329], [-0.569, 1.506, -0.358], 0.008, 0.033);
  }
  // 2.54 m including its bronze plate, after the museum's plaster.
  for (const p of man.sets.values()) for (let i = 0; i < p.length; i++) p[i] *= 2.42 / 2.946;
  g.add(man, 0, y + 0.12, -0.04);
  return g;
}

function lion(far) {
  const coat = "metal #965338", fur = "metal #82432f", highlights = "metal #a36347", brown = "metal #522e24";
  const g = draw(far), l = draw(far);
  g.square(stone, [[-0.37, 1.233], [0.165, 1.233], [0.24, 1.103], [1.248, 1.016], [1.315, 1.141], [1.504, 1.141], [1.536, 1.084]], 1.974);
  g.box(fur, 0, 0, 0.988, 1.996, 1.527, 1.677);
  // Hindquarters, tucked belly and forward weight on the forelegs.
  l.oval(coat, 0, 0.843, -0.088, 0.279, 0.301, 0.76);
  l.oval(coat, 0, 0.815, -0.554, 0.298, 0.318, 0.315);
  l.oval(fur, 0, 0.943, 0.398, 0.362, 0.516, 0.431);
  l.oval(fur, 0, 1.286, 0.553, 0.335, 0.376, 0.354);
  l.oval(coat, 0, 1.362, 0.707, 0.239, 0.223, 0.215);
  for (const s of sides) {
    const front = s * 0.222, back = s * 0.166;
    const paw = s > 0 ? 0.497 : 0.768, hock = s > 0 ? -0.881 : -0.459;
    l.body(coat, [[0.08, front, paw, 0.076], [0.218, front, paw, 0.077], [0.465, front, 0.402 + (paw - 0.44) * 0.47, 0.089], [0.844, front, 0.407, 0.122, 0.185]]);
    l.oval(coat, back, 0.741, -0.502, 0.139, 0.268, 0.224);
    l.body(coat, [[0.086, back, hock + 0.041, 0.076], [0.297, back, hock - 0.023, 0.077], [0.49, back, (hock - 0.47) / 2, 0.103, 0.134], [0.711, back, -0.49, 0.141, 0.219]]);
    for (const [x, z] of [[front, paw + 0.042], [back, hock + 0.104]]) {
      l.oval(coat, x, 0.071, z, 0.112, 0.077, 0.144);
      if (!far) for (let j = -1; j <= 1; j++) l.oval(highlights, x + j * 0.057, 0.063, z + 0.102, 0.038, 0.055, 0.052);
    }
    l.oval(coat, s * 0.172, 1.531, 0.639, 0.071, 0.078, 0.058);
    l.oval(coat, s * 0.073, 1.296, 0.892, 0.087, 0.082, 0.117);
    if (far) continue;
    l.oval(brown, s * 0.113, 1.418, 0.889, 0.034, 0.022, 0.014);
    l.taper(highlights, [s * 0.055, 1.444, 0.93], [s * 0.183, 1.466, 0.823], 0.029, 0.02);
    // Locks of the mane taper down the chest and behind the ears.
    for (let i = 0; i < 11; i++) {
      const t = i / 10, x = s * (0.062 + 0.292 * sin(PI * t * 0.73)), z = 0.846 - 0.6 * t;
      const m = i % 2 ? coat : fur;
      const tip = [x * 0.942, 0.826 + 0.164 * t + 0.055 * cos(4 * i), z - 0.066];
      l.taper(m, [x * 0.81, 1.474 - 0.115 * t, z - 0.074], [x, 1.151, z], 0.058, 0.072);
      l.taper(m, [x, 1.151, z], tip, 0.073, 0.005);
      l.taper(m, [x * 0.86, 1.048, z - 0.06], [x * 0.85, 0.487 + 0.071 * cos(i * 3), z - 0.133], 0.117, 0.014);
    }
  }
  l.oval(brown, 0, 1.338, 0.978, 0.078, 0.052, 0.055);
  l.oval(brown, 0, 1.199, 0.866, 0.119, 0.073, 0.091);
  l.oval(coat, 0, 1.138, 0.862, 0.112, 0.051, 0.11);
  const tail = [[0, 1.017, -0.71], [0.021, 0.954, -0.922], [0.055, 0.756, -1.032], [0.111, 0.576, -1.001], [0.16, 0.335, -0.812], [0.266, 0.192, -0.822], [0.323, 0.247, -0.954]];
  for (let i = 1; i < tail.length; i++) l.taper(coat, tail[i - 1], tail[i], 0.066 - i * 0.005, 0.061 - i * 0.005);
  l.taper(fur, tail.at(-1), [0.329, 0.384, -1.077], 0.072, 0.006);
  g.add(l, 0, 1.677, 0);
  return g;
}

const monuments = [
  ["roi-rene", "Statue du Roi René", "n1587802824", [47.4691796, -0.5582867], 209, rene],
  ["beaurepaire", "Statue de Beaurepaire", "n9553928291", [47.4731901, -0.5584614], 44, beaurepaire],
  ["lion-mail-1", "Lion du jardin du Mail", "n2804599577", [47.4708587, -0.5465524], 206, lion],
  ["lion-mail-2", "Lion du jardin du Mail", "n2804599578", [47.4707653, -0.5462743], 206, lion],
  ["lion-mail-3", "Lion du jardin du Mail", "n8794317949", [47.4702514, -0.5466386], 26, lion],
  ["lion-mail-4", "Lion du jardin du Mail", "n8794317950", [47.4703523, -0.5469369], 26, lion],
];
const folder = process.argv[2] ?? "places/fr/angers";
const dir = mkdtempSync(join(tmpdir(), "angers-statues-"));
try {
  const detail = join(dir, "detail.glb"), plain = join(dir, "plain.glb");
  for (const [id, name, building, at, bearing, make] of monuments) {
    writeFileSync(detail, glb(make(false).turn(180 - bearing)));
    writeFileSync(plain, glb(make(true).turn(180 - bearing)));
    await addLandmark(folder, detail, {
      id, name, building, at, terrainFit: true, plain, by: "Alexandrevbr",
      source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/angers-statues.mjs",
      credit: "Alexandrevbr", license: "CC-BY-4.0",
      notes: "Original model from OpenStreetMap positions and open photographs. Approximate sculptural details, pedestal, colours and proportions. Sources and measurements in SOURCES.md.",
    }, console.log);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
