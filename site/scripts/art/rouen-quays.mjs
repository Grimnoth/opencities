// node site/scripts/art/rouen-quays.mjs
// Each landing has a local frame. x follows the quay upstream, z runs
// towards the left bank, and zero is the river surface. See SOURCES.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, round, shape } from "./tools.mjs";
import { portable } from "./rouen.mjs";

const navy = "paint #243e56", black = "metal #333c41", silver = "metal #bac3c5", white = "paint #f4f1e4";
const grey = "metal #78858b", red = "paint #c75938", amber = "lamp #ffdf97", yellow = "paint #efbb42";
const planks = "paint #ab9171", green = "paint #52746b", glass = "glass #46738a", sides = [-1, 1];

function fittings(g, plain = false) {
  const post = (m, x, z, r, a, b) => g.skin(m, [round(r, a, 10, x, z), round(r, b, 10, x, z)]);
  function railing(x1, z1, x2, z2, y1, y2 = y1, color = silver) {
    const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 1.8);
    for (let i = 0; i <= n; i++) {
      const t = i / n, y = y1 + (y2 - y1) * t;
      g.box(color, x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, 0.065, 0.065, y, y + 1);
    }
    for (const h of [0.47, 1]) g.bar(color, [x1, y1 + h, z1], [x2, y2 + h, z2], 0.068);
  }
  function pontoon(x, z, length, width, end, high, right) {
    const r = length / 2, k = Math.sign(end - z), front = z - k * width / 2, back = z + k * width / 2;
    g.box(black, x, z, length, width, -0.5, 0.83);
    g.box(right ? green : silver, x, z, length + 0.2, width + 0.12, 0.83, 1.14);
    for (let t = -r + 1; t < r; t += 3) {
      g.box(black, x + t, front, 0.54, 0.3, 0.14, 1.02);
      g.box(yellow, x + t, front, 0.56, 0.31, 0.9, 1.04);
    }
    for (const side of sides) {
      const edge = x + side * (r - 0.3), step = x + side * r * 0.37;
      railing(edge, back, edge, front, 1.14);
      railing(edge, back, step + side * 1.36, back, 1.14);
      railing(x, back, step - side * 1.36, back, 1.14);
      g.bar(grey, [step, 1.01, back], [step, high - 0.13, end], 2.7, 0.27);
      for (const k of sides) railing(step + k * 1.27, back, step + k * 1.27, end, 1.14, high);
      for (const t of [0.56, 0.91]) {
        const u = x + side * r * t;
        post(black, u, front + k * 0.54, 0.16, 1.14, 1.56);
        post(black, u, front + k * 0.54, 0.25, 1.56, 1.66);
      }
      post(grey, edge, back, 0.14, 1.14, 5);
      post(amber, edge, back, 0.23, 5, 5.41);
      post(black, edge, back, 0.29, 5.41, 5.51);
    }
  }

  // Rounded shoulders, parallel sides and a finer bow. Each section
  // widens from below the waterline to the rubbing strake.
  function hull(x, z, length, width, top, color) {
    const plan = [[-1, 0.47], [-0.95, 0.87], [-0.8, 1], [0.67, 1], [0.83, 0.89], [0.94, 0.58], [1, 0.12]];
    const ring = (y, a, b) => sides.flatMap((k) =>
      (k < 0 ? plan : plan.toReversed()).map(([u, v]) => [x + u * length * a / 2, y, z - k * v * width * b / 2]));
    if (plain) {
      g.skin(color, [ring(-0.74, 0.87, 0.83), ring(top, 1, 1)]);
      return;
    }
    g.skin(color, [ring(-0.74, 0.87, 0.83), ring(top - 0.24, 1, 1)]);
    g.skin(black, [ring(top - 0.24, 1.006, 1.03), ring(top - 0.1, 1.006, 1.03)]);
    g.skin(white, [ring(top - 0.1, 1, 1), ring(top, 1, 1)]);
    g.skin(planks, [ring(top + 0.02, 0.98, 0.97)]);
    for (const k of sides) for (let t = -0.35; t < 0.38; t += 0.14)
      post(black, x + t * length, z + k * width / 2, 0.17, 0.19, top + 0.1);
  }
  function cabin(x, z, length, width, base, trim) {
    if (plain) {
      g.box(white, x, z, length, width, base, base + 2.28);
      return;
    }
    g.box(white, x, z, length, width, base, base + 0.66);
    g.box(glass, x, z, length, width, base + 0.66, base + 2.01);
    const n = Math.ceil(length / 1.64);
    for (const k of sides) {
      for (let i = 0; i <= n; i++) g.box(white, x + length * (i / n - 0.5), z + k * width / 2, 0.11, 0.08, base + 0.65, base + 2.02);
      for (const d of [-0.18, 0.18]) g.box(white, x + k * length / 2, z + d * width, 0.08, 0.1, base + 0.65, base + 2.03);
      g.box(amber, x, z + k * (width / 2 + 0.05), length, 0.075, base + 1.93, base + 2.01);
    }
    g.box(trim, x, z, length + 0.36, width + 0.35, base + 2.01, base + 2.18);
    g.box(white, x, z, length + 0.29, width + 0.3, base + 2.18, base + 2.28);
  }
  function mast(x, z, h) {
    post(white, x, z, 0.085, h, h + 1.83);
    g.box(silver, x, z, 0.13, 1.83, h + 1.02, h + 1.12);
    post(amber, x, z, 0.125, h + 1.83, h + 2.01);
    for (const k of sides) post(k < 0 ? red : green, x, z + k * 0.84, 0.1, h + 1.12, h + 1.29);
  }
  return { post, railing, pontoon, hull, cabin, mast };
}

function landing(right) {
  const g = shape(), { post, railing, pontoon, hull, cabin, mast } = fittings(g);
  if (right) {
    pontoon(0, -4.4, 66, 8.6, -23.6, 2.1, right);
    // Two decks, an open seating area and a raised wheelhouse.
    hull(-1, 5.3, 35, 8.2, 1.45, navy);
    cabin(-2.4, 5.3, 24.9, 6.78, 1.45, navy);
    cabin(6.6, 5.3, 5.2, 4.6, 3.73, red);
    mast(5, 5.3, 6.01);
    for (const side of sides) {
      railing(-14.8, 5.3 + side * 3.49, 9.9, 5.3 + side * 3.49, 3.73);
      railing(-15, 5.3 + side * 3.94, 10, 5.3 + side * 3.94, 1.45, 1.45, white);
      for (let x = -13.9; x < 3.1; x += 1.42) {
        g.box(white, x, 5.3 + side * 1.88, 0.35, 2.15, 3.73, 4.17);
        g.box(red, x - 0.15, 5.3 + side * 1.88, 0.14, 2.16, 4.17, 4.5);
      }
      g.bar(black, [side * 14 - 1, 1.54, 3], [side * 19, 1.46, -0.65], 0.08);
    }
  } else {
    pontoon(4, 15, 24.6, 4, 29, 3.14, right);
    // The local shuttle at its landing.
    hull(6, 10.1, 12.8, 4.8, 1.08, green);
    cabin(5.8, 10.1, 8.8, 4.04, 1.08, green);
    for (let i = 0; i < 6; i++) g.box(navy, 2.37 + i * 1.31, 10.1, 1.22, 3.68, 3.36, 3.42);
    mast(9.7, 10.1, 3.36);
    // A long covered hold, stern accommodation, hatch covers and coamings.
    hull(86, 4.1, 66, 8.45, 1.67, black);
    cabin(61.5, 4.1, 9, 7.18, 1.67, red);
    cabin(63.3, 4.1, 3.5, 5.21, 3.95, navy);
    mast(62.1, 4.1, 6.23);
    g.box(red, 89.2, 4.1, 43.5, 7.41, 1.67, 2.29);
    for (let i = 0; i < 15; i++) {
      const x = 68.9 + i * 2.9;
      for (const k of sides) g.bar(silver, [x, 2.33, 4.1 + k * 3.58], [x, 2.76, 4.1], 2.84, 0.17);
    }
    for (const k of sides) {
      railing(57, 4.1 + k * 3.96, 66.8, 4.1 + k * 3.96, 1.67);
      g.bar(black, [86 + k * 26, 1.76, 7.95], [86 + k * 32, 2.39, 19.5], 0.095);
      post(black, 86 + k * 32, 19.5, 0.27, 0.3, 2.49);
      post(yellow, 86 + k * 32, 19.5, 0.38, 2.49, 2.6);
    }
  }
  return g.turn(right ? -23 : -20.4);
}

// Each berth has its own bearing. Keep its origin on the water even when
// the sampled ground already slopes up the bank beneath the shoreward hull.
function moorings(east, north, draw, plain) {
  const group = shape();
  draw((x, n, angle, build) => {
    const g = shape();
    build(g, fittings(g, plain), plain);
    for (const [material, points] of g.turn(angle).sets) {
      if (!group.sets.has(material)) group.sets.set(material, []);
      const out = group.sets.get(material);
      for (let i = 0; i < points.length; i += 3)
        out.push(x - east + points[i], points[i + 1], north - n + points[i + 2]);
    }
  });
  return group;
}

// From Pont Corneille to Pont Mathilde. The gangways stop at the inshore
// vessel. Longitudinal offsets in each row follow the IGN aerial photograph.
function paris(at) {
  // East, north, angle from east, gangway position and reach, then offsets
  // from bank outwards. Each ramp meets the sloping bank at about 3.4 m.
  const rows = [
    [244.5, -442, -17, -11, 15, [3, -3]],
    [289, -457, -17, -6, 16, [1, -1]],
    [342.5, -473, -17, 12, 21, [-5, 5]],
    [392, -489, -17, 9, 21, [-3, 3]],
    [460.5, -524, -33, 14, 17, [0, 0, 0]],
    [515, -560.5, -34, 8, 15, [-1, 0, 2, 0]],
    [565.5, -602, -43, 14, 16, [0, 4]],
    [607, -651.5, -54, -10, 18, [-1, 2]],
    [641, -701, -56, 4, 21, [1, -1]],
  ];
  rows.forEach(([east, north, angle, ramp, reach, offsets], row) => {
    at(east, north, angle, (g, { hull, cabin, railing, mast }, plain) => {
      const bank = -offsets.length * 2.92, end = bank - reach;
      g.bar(grey, [ramp, 1.53, bank + 0.7], [ramp, 1.96, end], 1.25, 0.2);
      if (!plain) for (const k of sides) railing(ramp + k * 0.57, bank + 0.7, ramp + k * 0.57, end, 1.63, 2.06);
      offsets.forEach((x, i) => {
        const z = bank + (i + 0.5) * 5.84, style = (row * 2 + i) % 5;
        const trim = [navy, green, red, grey, black][style], roof = [silver, white, planks, silver, white][style];
        hull(x, z, 38, 5.1, 1.59, trim);
        cabin(x - 13, z, 6.4, 4.12, 1.59, trim);
        const length = [23, 19, 21, 24, 20][style], top = i % 2 ? 2.43 : 2.89;
        g.box(white, x + 3, z, length, 4.17, 1.59, top);
        g.box(roof, x + 3, z, length + 0.15, 4.32, top, top + 0.16);
        if (plain) return;
        mast(x - 14.5, z, 3.87);
        for (const k of sides) {
          railing(x - 16, z + k * 2.41, x - 9.5, z + k * 2.41, 1.59);
          for (let j = -3; j <= 3; j++)
            g.box(glass, x + 3 + j * 2.4, z + k * 2.09, 1.68, 0.06, 1.93, top - 0.13);
        }
        for (let j = -2; j <= 2; j++) g.box(trim, x + 3 + j * 3.3, z, 0.13, 4.24, top + 0.16, top + 0.22);
        if (!i) for (const k of sides) g.bar(black, [x + 15 * k, 1.66, z - 2], [20 * k, 1.93, end], 0.07);
      });
    });
  });
}

// The longer vessels alongside the right bank on either side of Pont Jeanne d'Arc.
function charcot(at) {
  for (const [east, north, angle, length, width, color] of [
    [-725, -91, -23, 73, 8.8, black],
    [-680, -110, -23, 23, 7.3, navy],
    [-550, -157, -21, 79, 8.35, red],
  ]) {
    at(east, north, angle, (g, { hull, cabin }, plain) => {
      hull(0, 0, length, width, 1.82, color);
      if (length < 30) return cabin(-1, 0, 15, 5.7, 1.82, navy);
      g.box(color, 0, 0, length - 10, width - 0.9, 1.82, 2.37);
      g.box(silver, 0, 0, length - 11, width - 1.25, 2.37, 2.52);
      if (!plain) for (let x = -30; x <= 30; x += 3) g.box(grey, x, 0, 0.12, width - 1.2, 2.52, 2.6);
    });
  }
  for (const [east, north, length, width, color] of [[-546, -169.5, 79, 9.3, navy], [-349, -238, 124, 11.5, green]]) {
    at(east, north, -21, (g, { hull, cabin, railing, mast }, plain) => {
      hull(0, 0, length, width, 2.1, color);
      for (const base of [2.1, 4.38]) cabin(-2, 0, length - 18, width - 1.3, base, color);
      const bridge = length / 2 - 15;
      cabin(bridge, 0, 5.6, 5.8, 6.66, color);
      if (plain) return;
      mast(bridge - 1, 0, 8.94);
      for (const k of sides) {
        railing(-bridge - 4, k * (width / 2 - 0.7), bridge + 3, k * (width / 2 - 0.7), 6.66);
        for (let x = -bridge + 1; x < bridge - 6; x += 3.6) {
          g.box(planks, x, k * 2.55, 1.95, 1.2, 6.66, 7.06);
          g.box(color, x, k * 3.1, 1.95, 0.13, 7.06, 7.45);
        }
      }
    });
  }
}

mkdirSync(".cache", { recursive: true });
const map = project([49.4402, 1.095]);
for (const [id, name, building, east, north, right] of [
  ["jean-ango", "Embarcadère Jean Ango", "w61459868", -1690, 347, true],
  ["ponton-107", "Ponton 107 RG", "w1373009901", -1600, 144, false],
]) {
  const file = ".cache/" + id + ".glb", { lat, lon } = map.from([east * 2, north * 2]);
  writeFileSync(file, portable(glb(landing(right)), name, "and BD ORTHO"));
  await addLandmark("places/fr/rouen", file, {
    id, name, building, by: "omartineau", at: [lat, lon], open: true,
    source: "https://geoservices.ign.fr/bdortho", credit: "IGN, BD ORTHO", license: "CC-BY-4.0",
    notes: "Drawn in site/scripts/art/rouen-quays.mjs from the OpenStreetMap pier and IGN orthophoto. The vessels are generic examples at their moorings. Colours, equipment, waterline and gangway heights are estimates. See SOURCES.md.",
  }, console.log);
}

for (const [id, name, building, east, north, draw] of [
  ["peniches-paris", "Péniches du quai de Paris", "n1583222222", 400, -565, paris],
  ["escale-charcot", "Promenade du Commandant Charcot", "n2399445016", -452, -203, charcot],
]) {
  const file = ".cache/" + id + ".glb", plain = ".cache/" + id + "-plain.glb", { lat, lon } = map.from([east * 2, north * 2]);
  for (const path of [file, plain]) writeFileSync(path, portable(glb(moorings(east, north, draw, path === plain)), name, "and BD ORTHO"));
  await addLandmark("places/fr/rouen", file, {
    id, name, building, by: "omartineau", at: [lat, lon], open: true, plain,
    source: "https://geoservices.ign.fr/bdortho", credit: "IGN, BD ORTHO", license: "CC-BY-4.0",
    notes: "The moorings follow IGN BD ORTHO and OpenStreetMap. The boats are stationary examples at the positions in the aerial survey. Waterlines, cabins, equipment and colours are estimated. See SOURCES.md and site/scripts/art/rouen-quays.mjs.",
  }, console.log);
}
