// node site/scripts/art/angers-mail.mjs places/fr/angers
// The two fountains, the bandstand and platform shelters. Metres above
// their individual ground samples. Plans, heights and views in LESSONS.md.
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { shape, glb, round } from "./tools.mjs";

const { sin, cos, PI } = Math;
const iron = "metal #3c4442", edge = "metal #676f68", green = "metal #53665e", gold = "gold #b7985e";
const limestone = "stone #d1bc98", ochre = "stone #ac8d65", slate = "stone #918b81";
const pool = "paint #638181", wet = "paint #496365", lamp = "lamp #f7e6c1";
const at = (a, r, h) => [r * cos(a), h, -r * sin(a)];

function drawing(far) {
  const g = shape();
  const turn = (m, rows, n = far ? 10 : 24, x = 0, z = 0, cap = true) =>
    g.skin(m, rows.map(([r, h]) => round(r, h, n, x, z)), { cap });
  const bead = (m, [x, y, z], r) =>
    turn(m, [[r * 0.4, y - r], [r, y - r * 0.38], [r, y + r * 0.38], [r * 0.4, y + r]], 7, x, z);
  return Object.assign(g, { turnProfile: turn, bead });
}

function fountain(far) {
  const g = drawing(far), turn = g.turnProfile, n = far ? 36 : 100;
  // OSM w162295609 is sampled at eight points on a circle of radius 21 m.
  // Sink the apron into the sloping path and keep both water surfaces level.
  turn(ochre, [[21, -1.6], [21, 0.42]], n, 0, 0, false);
  turn(limestone, [[21, 0.37], [21.1, 0.47], [21, 0.58], [20.4, 0.58], [20.4, 0.31]], n, 0, 0, false);
  turn(pool, [[20.44, 0.42]], n);
  turn(limestone, [[3.92, 0.38], [3.92, 1.1]], n, 0, 0, false);
  turn(ochre, [[3.92, 1], [4.06, 1.13], [3.97, 1.26], [3.64, 1.26], [3.64, 1.08]], n, 0, 0, false);
  turn(wet, [[3.69, 1.16]], n);
  turn(limestone, [[1.63, 1.1], [1.63, 1.67], [1.54, 1.74]], far ? 12 : 40);
  turn(green, [[1.47, 1.71], [1.42, 1.84], [0.65, 1.95], [0.49, 3.06], [0.36, 3.15], [0.32, 3.45]]);
  // The two bowls share a turned underside, reeded lip and narrow foot.
  for (const [r, y] of [[1.94, 4.18], [0.96, 6.26]]) {
    turn(iron, [[0.38, y - 0.42 * r], [r * 0.4, y - r * 0.35], [r * 0.46, y - r * 0.21],
      [r * 0.91, y - r * 0.13], [r, y - 0.09], [r, y], [r - 0.12, y], [r - 0.18, y - 0.1]], far ? 16 : 40);
    turn(pool, [[r - 0.14, y - 0.05]], far ? 16 : 40);
    if (!far) for (let i = 0; i < 48; i++) {
      const a = i * PI / 24;
      g.bar(edge, at(a, r * 0.46, y - r * 0.218), at(a, r * 0.93, y - r * 0.132), r * 0.025);
      if (i % 2 === 0) g.bead(green, at(a, r * 0.97, y + 0.018), r * 0.048);
    }
  }
  turn(green, [[0.37, 4.07], [0.29, 4.47], [0.35, 4.6], [0.23, 4.72], [0.21, 5.79], [0.47, 5.99]]);
  turn(edge, [[0.12, 6.13], [0.09, 6.5], [0.22, 6.56], [0.22, 6.77], [0.11, 6.86], [0.13, 6.9], [0.035, 7.02]]);
  // Two groups of four. Build the tilted shoulders and flowing hems
  // separately so their outlines stay distinct in silhouette.
  for (let i = 0; i < 4; i++) for (const high of [true, false]) {
    const a = (i + (high ? 0 : 0.5)) * PI / 2, h = high ? 4.59 : 1.79, scale = high ? 0.69 : 1;
    const point = (r, y, t = 0) => at(a + t, high ? 0.27 + r * 0.19 : r, h + scale * y);
    const rows = [[1.1, 0, 0.37], [0.94, 0.24, 0.34], [0.66, 0.42, 0.24], [0.63, 0.74, 0.18], [0.67, 1.06, 0.27], [0.64, 1.16, 0.12]];
    g.skin(green, rows.map(([r, y, w]) => {
      const [x, up, z] = point(r, y);
      return round(w * scale, up, far ? 5 : 12, x, z);
    }));
    if (far) continue;
    g.bead(green, point(0.7, 1.29), 0.177 * scale);
    g.bead(iron, point(0.63, 1.38), 0.166 * scale);
    for (const e of [-1, 1]) {
      g.bar(green, point(0.7, 1.05, e * 0.25), point(0.83, 0.76, e * 0.36), 0.14 * scale);
      g.bar(green, point(0.83, 0.76, e * 0.36), point(1.02, 0.5, e * 0.18), 0.12 * scale);
      for (let k = 1; k < 4; k++)
        g.bar(edge, point(1.07, 0.38, e * 0.08 * k), point(1.39, 0.045, e * 0.08 * k), 0.054 * scale);
    }
  }
  return g;
}

function kiosk(far) {
  const g = drawing(far), turn = g.turnProfile;
  const shell = (m, rows) => turn(m, rows, 12);
  shell(slate, [[5.55, -0.75], [5.55, 0.96]]);
  shell(limestone, [[5.65, 0.89], [5.72, 1], [5.72, 1.14]]);
  shell(edge, [[6.24, 6.22], [6.3, 6.58]]);
  shell("paint #bdad8e", [[6.27, 6.21]]);
  shell("metal #7a807a", [[6.3, 6.58], [3.6, 6.94], [1.07, 7.68]]);
  shell(iron, [[1.02, 7.48], [1.19, 8.08], [1.3, 8.15], [1.3, 8.28]]);
  shell(edge, [[1.28, 8.24], [0.41, 8.57], [0.15, 8.94], [0.06, 9.55]]);
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6, b = a + PI / 6, [x, , z] = at(a, 5.32, 0);
    const bay = (t, h, r = 5.32) => at(a, r, h).map((v, j) => v * (1 - t) + at(b, r, h)[j] * t);
    if (i === 4) {
      for (let j = 0; j < 6; j++) {
        const [u, , v] = bay(0.5, 0, 7.42 - 0.32 * j);
        g.box(slate, u, v, 2.49, 0.36, -0.34, 0.19 * (j + 1));
      }
    } else {
      g.bar(iron, bay(0, 2.14), bay(1, 2.14), 0.061);
      if (!far) for (const h of [1.19, 2.06]) {
        g.bar(iron, bay(0, h), bay(1, h), 0.032);
        for (const t of [0, 0.5]) g.bar(iron, bay(t, h), bay(t + 0.5, 3.25 - h), 0.028);
      }
    }
    turn(green, [[0.21, 1.14], [0.15, 2.16], [0.085, 2.23], [0.085, 5.35], [0.21, 5.65], [0.21, 6.28]], far ? 5 : 10, x, z);
    g.bar(iron, at(a, 6.29, 6.58), at(a, 1.05, 7.78), 0.061);
    if (far) continue;
    // Scroll brackets and the festoon of small globes above each bay.
    for (let j = 0; j < 10; j++) {
      const upper = (t) => bay(t, 6.99 + 1.08 * (t - 0.5) ** 2, 6.23);
      const lower = (t) => bay(t, 6.05 - 0.59 * (2 * t - 1) ** 4);
      g.bar(iron, upper(j / 10), upper((j + 1) / 10), 0.035);
      g.bead(lamp, upper(j / 10), 0.074);
      g.bar(iron, lower(j / 10), lower((j + 1) / 10), 0.061);
    }
    for (const e of [-1, 1]) {
      const volute = (j) => {
        const r = 0.23 - j * 0.008;
        return bay(0.5 + e * (0.32 + r * sin(j * 0.42) / 2.75), 5.86 + r * cos(j * 0.42));
      };
      for (let j = 0; j < 20; j++) g.bar(iron, volute(j), volute(j + 1), 0.033);
      g.bar(iron, bay(0, 7.52, 6.23), bay(e * 0.09, 7.72, 6.23), 0.039);
      g.bead(lamp, bay(e * 0.09, 7.77, 6.23), 0.08);
    }
    g.bar(iron, at(a, 6.23, 6.36), at(a, 6.23, 7.91), 0.048);
    g.bead(lamp, at(a, 6.23, 7.96), 0.091);
    g.bead(gold, bay(0.5, 5.99), 0.12);
  }
  return g.turn(12.1);
}

function ralliement(far) {
  const g = drawing(far);
  g.box(slate, 0, 0, 13.42, 6.02, -0.68, 0.18);
  g.box(wet, 0, 0, 12.52, 5.1, 0.16, 0.32);
  for (const e of [-1, 1]) {
    for (let j = 0; j < 11; j++) {
      const x = (j - 5) * 1.22;
      g.box("stone #bcb8ae", x, 2.75 * e, 1.207, 0.5, 0.06, 0.45);
      if (!far) for (let i = -1; i <= 1; i++)
        g.turnProfile(edge, [[0.06, 0.31], [0.06, 0.345]], 7, x, i * 1.5);
    }
    g.box(slate, 6.46 * e, 0, 0.5, 5, 0.06, 0.45);
  }
  return g.turn(46.6);
}

const folder = process.argv[2] ?? "places/fr/angers", dir = mkdtempSync(join(tmpdir(), "angers-mail-"));
try {
  const plain = join(dir, "plain.glb"), detail = join(dir, "detail.glb");
  for (const [draw, id, name, building, at, notes] of [
    [fountain, "fontaine-mail", "Fontaine du Mail", "n7874993446", [47.470556, -0.546606],
      "Two cast iron bowls and a pair of figure groups in the circular basin of OSM way 162295609. The municipal history gives the seven metre height. Faces, folds, rim and colours are estimated."],
    [kiosk, "kiosque-mail", "Kiosque à musique du Mail", "w162295597", [47.470235, -0.545665],
      "The city records twelve sides. The eaves follow the mapped outline and the finial stands 9.55 m above the garden on IGN LiDAR HD. Screens, access, festoons, cast ironwork and colours are estimates."],
    [ralliement, "fontaine-ralliement", "Fontaine du Ralliement", "w193089523", [47.471353, -0.552080],
      "The basin follows the mapped rectangle. The coping height, nozzles, water and stone colours are estimates."],
  ]) {
    writeFileSync(plain, glb(draw(true)));
    writeFileSync(detail, glb(draw(false)));
    await addLandmark(folder, detail, {
      building, id, name, at, plain, open: draw !== fountain, terrainFit: true, by: "Alexandrevbr",
      source: "https://www.data.gouv.fr/datasets/mns-lidar-hd", license: "CC-BY-4.0", notes: notes + " See LESSONS.md.",
    }, console.log);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
