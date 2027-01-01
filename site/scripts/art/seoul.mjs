// node site/scripts/art/seoul.mjs after building Seoul. Dimensions and sources: places/kr/seoul/SOURCES.md.
import { writeFileSync, unlinkSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, mix, rect, round, shape } from "./tools.mjs";

const stone = "ashlar #d8cfc0", tile = "slate #44484b", ridge = "stone #bcb8ac";
const red = "paint #924337", jade = "paint #356458", dark = "paint #343934", gold = "gold #c09951";
const both = [-1, 1], { PI, sin, cos } = Math;

// A concave pitch, turning up at the four corners. The hip meets a shorter raised ridge.
export function roof(s, w, d, low, high, gable = false) {
  const point = (u, v, t) => {
    const lift = (0.18 + 0.68 * Math.abs(v)) * Math.abs(u) ** 6 * (1 - 0.65 * t);
    const hip = gable ? Math.min(t, 0.45) : t;
    return [u * (w / 2 - d * 0.36 * hip), mix(low, high, t ** 1.55) + lift, v * d / 2 * (1 - t)];
  };
  const edges = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  const ring = (t, dy) => edges.flatMap(([x, z], i) => {
    const [a, b] = edges[(i + 1) % 4];
    return Array.from({ length: i % 2 ? 6 : 18 }, (_, j) => {
      const k = j / (i % 2 ? 6 : 18), p = point(mix(x, a, k), mix(z, b, k), t);
      p[1] += dy;
      return p;
    });
  });
  s.skin(jade, [ring(0, -0.4), ring(0, -0.18)], { cap: false, base: true });
  s.skin(tile, [ring(0, -0.18), ...[0, 0.2, 0.45, 0.7, 0.95, 0.998].map((t) => ring(t, 0))]);
  for (const side of both) {
    if (gable) {
      const a = point(side, -1, 0.45), b = point(side, 1, 0.45), peak = point(side, 0, 1);
      for (const p of [a, b, peak]) p[0] += side * 0.025;
      if (side > 0) s.tri(red, b, a, peak);
      else s.tri(red, a, b, peak);
      s.bar(jade, a, b, 0.26);
      s.bar(jade, [peak[0], a[1], 0], peak, 0.24);
      for (const p of [a, b]) s.bar(ridge, p, peak, 0.25);
    }
    for (let i = 0; i < 32; i++) {
      const a = i / 16 - 1, b = (i + 1) / 16 - 1;
      s.bar(ridge, point(a, side, 0), point(b, side, 0), 0.13);
      for (let j = 0; j < 5; j++) s.bar(tile, point(a, side, j / 5), point(a, side, (j + 1) / 5), 0.09);
    }
    for (const end of both) for (let i = 0; i < 8; i++) s.bar(ridge, point(end, side, i / 8), point(end, side, (i + 1) / 8), 0.23);
  }
  for (let i = -8; i < 8; i++) s.bar(ridge, point(i / 8, 0, 1), point((i + 1) / 8, 0, 1), 0.38);
}

export function timber(s, w, d, base, eave, bays) {
  s.box(dark, 0, 0, w, d, base, eave);
  for (const side of both) {
    for (let i = 0; i <= bays; i++) {
      const x = w * (i / bays - 0.5), z = side * d / 2;
      s.box(red, x, z, 0.42, 0.46, base, eave);
      s.box(stone, x, z, 0.57, 0.58, base, base + 0.23);
      if (i === bays) continue;
      for (let j = 1; j < 8; j++) s.box(jade, x + j * w / (8 * bays), z, 0.085, 0.14, base + 0.3, eave - 0.6);
      for (let j = 0; j < 4; j++) {
        const u = x + j * w / (4 * bays);
        s.box(jade, u, z, 0.56, 1.1, eave - 0.8, eave - 0.35);
        s.box(red, u, z, 0.32, 1.6, eave - 0.55, eave - 0.35);
        s.box(gold, u, z + side * 0.81, 0.16, 0.05, eave - 0.51, eave - 0.39);
      }
    }
    for (let i = 1; i < 5; i++) s.box(red, side * w / 2, d * (i / 5 - 0.5), 0.42, 0.42, base, eave);
  }
  s.box(jade, 0, 0, w + 1.7, d + 1.7, eave - 0.35, eave);
}

const arches = [[-7.3, 1.88], [0, 2.24], [7.3, 1.88]];
function gate() {
  const s = shape();
  let left = -14.6;
  for (const [x, r] of arches) {
    s.box(stone, (left + x - r) / 2, 0, x - r - left, 10.5, -1.5, 7);
    left = x + r;
    // A series of stone voussoirs with a clear opening all the way through.
    const edge = (i) => [x - r * cos(i * PI / 20), 2.75 + r * sin(i * PI / 20)];
    for (let i = 0; i < 20; i++) {
      const [a, h] = edge(i), [b, k] = edge(i + 1);
      s.skin(stone, [[[a, h, 5.25], [b, k, 5.25], [b, k, -5.25], [a, h, -5.25]], rect((a + b) / 2, 0, b - a, 10.5, 7)], { base: true });
      for (const side of both) s.bar("stone #c4b9a5", [a, h, side * 5.25], [b, k, side * 5.25], 0.19);
    }
  }
  s.box(stone, (left + 14.6) / 2, 0, 14.6 - left, 10.5, -1.5, 7);
  for (const side of both) {
    s.box(stone, 19.5 * side, -1.5, 9.8, 3.5, -1.5, 6.7);
    s.box(tile, 19.5 * side, -1.5, 10, 4, 6.7, 7);
    for (let i = -10; i <= 10; i++) {
      s.box(stone, i * 1.38, side * 5, 1.13, 0.5, 7, 7.88);
      s.box(tile, i * 1.38, side * 5, 1.24, 0.65, 7.88, 8.02);
    }
  }
  timber(s, 25.5, 7.6, 7, 10.65, 7);
  roof(s, 31.6, 13.4, 10.6, 12.9);
  timber(s, 23.6, 6.9, 11.7, 14.65, 7);
  s.box("paint #272322", 0, 3.85, 4.5, 0.22, 12.5, 13.9);
  roof(s, 29.7, 12.6, 14.65, 17.65);
  return s.turn(-2);
}

function hall(w, d, top, turn, depthBays, double, rails = false) {
  const s = shape();
  const base = double ? 2 : 1.4, apron = rails ? 5 : 3;
  for (let i = 0; i < 2; i++) {
    const margin = apron - i, y = base * (i + 1) / 2;
    const cap = y - 0.14;
    s.box(stone, 0, 0, w + 2 * margin, d + 2 * margin, i ? base / 2 : -2, cap);
    s.box(ridge, 0, 0, w + 2 * margin + 0.2, d + 2 * margin + 0.2, cap, y);
  }
  for (const x of [-w / 3, 0, w / 3]) {
    const width = x ? 2.4 : 4, steps = double ? 12 : 8;
    for (let i = 0; i < steps; i++) {
      s.box(stone, x, d / 2 + apron - 1 + (i + 0.5) * 0.34, width, 0.34, -0.5, base * (1 - i / steps));
    }
    for (const side of both) {
      const u = x + side * width / 2, z = d / 2 + apron - 1;
      s.bar(ridge, [u, base + 0.15, z], [u, 0.22, z + steps * 0.34], 0.32);
    }
  }
  if (rails) for (const side of both) for (const front of [true, false]) {
    const span = (front ? w : d) + 2 * (apron - 1), edge = side * ((front ? d : w) / 2 + apron - 1);
    const at = (x, y) => front ? [side * x, y, edge] : [edge, y, -side * x];
    const count = Math.ceil(span / 1.5);
    for (let i = 0; i < count; i++) {
      const a = span * (i / count - 0.5), b = a + span / count;
      if (front && side > 0 && [-w / 3, 0, w / 3].some((x) => a < x + (x ? 1.2 : 2) && b > x - (x ? 1.2 : 2))) continue;
      s.bar(stone, at(a, base), at(a, base + 1), 0.22);
      s.bar(stone, at(a, base + 0.8), at(b, base + 0.8), 0.16);
    }
  }

  function storey(width, depth, floor, eave) {
    s.box(dark, 0, 0, width, depth, floor, eave);
    for (const side of both) for (const front of [true, false]) {
      const length = front ? width : depth, edge = (front ? depth : width) / 2, bays = front ? 5 : depthBays;
      // Traverse the perimeter in order so each corner has exactly one column.
      const at = (x, y, out = 0) => front ? [side * x, y, side * (edge + out)] : [side * (edge + out), y, -side * x];
      for (let i = 0; i < bays; i++) {
        const a = length * (i / bays - 0.5), b = a + length / bays;
        const [x, , z] = at(a, floor);
        s.skin(stone, [floor, floor + 0.26].map((y) => round(0.37, y, 12, x, z)));
        s.skin(red, [round(0.29, floor + 0.26, 12, x, z), round(0.23, eave, 12, x, z)]);
        for (let j = 1; j < 16; j++) {
          const u = mix(a, b, j / 16);
          s.bar(jade, at(u, floor + 0.3, 0.055), at(u, eave - 1, 0.055), j % 4 ? 0.048 : 0.12);
        }
        for (const y of [floor + 0.36, floor + 1, eave - 1.5, eave - 1]) s.bar(jade, at(a, y, 0.1), at(b, y, 0.1), 0.13);
        for (let j = 0; j < 3; j++) {
          const u = mix(a, b, j / 3);
          for (let k = 0; k < 3; k++) {
            const y = eave - 1 + k * 0.24;
            s.bar(k === 1 ? red : jade, at(u, y), at(u, y, 0.5 + k * 0.36), 0.38 - k * 0.05, 0.24);
          }
          s.bar(gold, at(u - 0.08, eave - 0.52, 1.23), at(u + 0.08, eave - 0.52, 1.23), 0.08);
        }
      }
      for (const y of [eave - 0.83, eave - 0.4]) s.bar(red, at(-length / 2, y, 0.32), at(length / 2, y, 0.32), 0.23);
    }
    s.box(jade, 0, 0, width + 2.5, depth + 2.5, eave - 0.36, eave);
  }
  if (double) {
    storey(w, d, base, top * 0.36);
    roof(s, w + 7, d + 7, top * 0.36, top * 0.57);
    storey(w - 3, d - 3, top * 0.37, top * 0.63);
    roof(s, w + 4, d + 4, top * 0.63, top, true);
  } else {
    storey(w, d, base, top * 0.57);
    roof(s, w + 5, d + 5, top * 0.57, top, true);
  }
  return s.turn(turn);
}

function cathedral() {
  const s = shape(), brick = "brick #ab6854", trim = "brick #80746b", copper = "copper #859486", pane = "glass #384047";
  function gable(x, z, w, d, y, top) {
    s.box(brick, x, z, w, d, -2, y);
    s.skin(copper, [rect(x, z, w + 0.6, d + 0.6, y), rect(x, z, 0.18, d + 0.6, top)]);
  }
  // Pointed pairs on the nave, belfry and transepts, set just outside their brickwork.
  function lancet(x, z, w, bottom, top, front = false) {
    const band = (y, width) => rect(x, z, front ? width : 0.16, front ? 0.16 : width, y);
    s.skin(pane, [band(bottom, w), band(top - 0.7 * w, w), band(top - 0.33 * w, 0.72 * w), band(top, 0.08)]);
    s.box(trim, x, z, front ? 0.14 : 0.26, front ? 0.26 : 0.14, bottom, top - 0.7 * w);
    s.box(trim, x, z, front ? w + 0.5 : 0.32, front ? 0.32 : w + 0.5, bottom - 0.2, bottom);
  }
  gable(0, 28, 12, 41, 17.4, 23);
  gable(0, 25, 23, 34, 10.4, 15);
  s.box(brick, 0, 42, 30, 11, -2, 17.4);
  s.skin(copper, [rect(0, 42, 30.6, 11.6, 17.4), rect(0, 42, 30.6, 0.18, 23)]);
  s.skin(brick, [round(10.5, -2, 12, 0, 47), round(10.5, 15, 12, 0, 47)]);
  s.skin(copper, [round(10.9, 15, 12, 0, 47), round(0.25, 22.8, 12, 0, 47)]);
  for (const side of both) {
    for (let i = 0; i < 6; i++) {
      const z = 10.5 + i * 4.8;
      lancet(side * 11.52, z, 2.4, 3, 9.8);
      lancet(side * 6.02, z, 2.3, 13, 16.9);
      s.box(trim, side * 11.6, z - 2.4, 1.2, 0.65, -1.5, 10.7);
      s.box(trim, side * 6.05, z - 2.4, 0.55, 0.48, 12, 17.5);
    }
    for (const z of [36.7, 47.3]) s.box(trim, side * 15, z, 1, 1, -1.5, 18.1);
    for (const z of [40.8, 43.2]) lancet(side * 15.02, z, 2, 5, 15.7);
  }
  s.box(brick, 0, 5.5, 11, 11, -2, 28);
  for (const y of [1.1, 9.6, 19.2, 22.6, 27.6]) s.box(trim, 0, 5.5, 11.5, 11.5, y, y + 0.35);
  for (const side of both) {
    for (const z of [0, 11]) {
      s.box(trim, side * 5.25, z, 1.1, 1.1, -2, 28.4);
      s.skin(copper, [round(0.9, 28.4, 8, side * 5.25, z), round(0.08, 33, 8, side * 5.25, z)]);
    }
    lancet(side * 5.54, 5.5, 3.1, 10, 18.5);
    lancet(side * 5.54, 5.5, 3.4, 23, 27.3);
    lancet(side * 1.1, -0.06, 1.9, 23, 27.3, true);
    const clock = (x, r) => round(r, x * side, 24).map(([a, b, c]) => [b, 20.95 + a, 5.5 + c * side]);
    s.skin(stone, [clock(5.52, 1.33), clock(5.72, 1.33)]);
    for (const [dy, dz] of [[0.8, 0.42], [-0.4, 0.45]]) s.bar(dark, [side * 5.77, 20.95, 5.5], [side * 5.77, 20.95 + dy, 5.5 + dz], 0.11);
  }
  lancet(0, -0.08, 4.6, 0, 8, true);
  lancet(0, -0.08, 3.7, 10, 18.6, true);
  s.skin(copper, [round(5.6, 28, 8, 0, 5.5), round(3.8, 32, 8, 0, 5.5), round(0.22, 43.5, 8, 0, 5.5)]);
  s.bar(dark, [0, 43, 5.5], [0, 45, 5.5], 0.14);
  s.bar(dark, [-0.55, 44.4, 5.5], [0.55, 44.4, 5.5], 0.14);
  return s.turn(30);
}

const gateAt = [37.575928, 126.976816];
const gates = arches.map(([x, r]) => ({
  width: 2 * r - 0.4, height: 3.4,
  ends: both.map((side) => [gateAt[0] + (side * 6.5 - x * sin(PI / 90)) / 111320, gateAt[1] + (x + side * 6.5 * sin(PI / 90)) / 88230]),
}));
export async function install(drawing, building, name, at, notes, { script = "seoul.mjs", ...options } = {}) {
  const file = `.cache/${building}.glb`;
  writeFileSync(file, glb(drawing), { flag: "wx" });
  try {
    await addLandmark("places/kr/seoul", file, {
      building, name, at, ...options, by: "andyszy", credit: "OpenStreetMap contributors",
      source: `https://www.openstreetmap.org/way/${building.slice(1)}`, license: "ODbL-1.0",
      notes: `Original geometry in site/scripts/art/${script} on the mapped outline. ${notes}`,
    }, console.log);
  } finally {
    unlinkSync(file);
  }
}

export async function halls() {
  await install(hall(30, 21, 25, -2.5, 5, true, true), "w170199428", "Geunjeongjeon Hall", [37.578542, 126.976992],
    "Two tiers over five bays. Height from mapped parts. Roof curves, brackets and colors estimated. https://www.heritage.go.kr/DATA1/heritage/hub_img/html/cul_1111102230000.html");
  const estimates = "Height follows the estimate in seoul-palace.mjs. Terrace, steps, roof curves, timber, latticework and colors are estimates.";
  await install(hall(26, 21, 21.5, 7, 4, true), "w380863259", "Injeongjeon Hall", [37.57945, 126.991092], estimates);
  await install(hall(19, 11.5, 11, 93.5, 3, false), "w380863260", "Myeongjeongjeon", [37.578769, 126.994928], estimates);
  await install(hall(23, 15, 13, -12, 4, false), "w181574577", "Junghwajeon", [37.565807, 126.974818], estimates);
  await install(hall(22, 15, 11, 32, 4, false), "w196072052", "Sungjeongjeon", [37.571432, 126.968063], estimates);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await install(gate(), "w170199440", "Gwanghwamun Gate", gateAt,
    "Arch openings, brackets and roof curves estimated from the supplied photo and https://commons.wikimedia.org/wiki/File:Gwanghwamun_20240413.jpg. Height follows the mapped roof parts.", { gates });
  await halls();
  await install(cathedral(), "w210335697", "Myeongdong Cathedral", [37.56351, 126.98717],
    "The heritage record gives a 23 m nave and 45 m tower, not the separately mapped 47 m. https://www.heritage.go.kr/DATA1/heritage/hub_img/html/cul_1331102580000.html. Roof pitches, window spacing, colors and clock estimated from https://commons.wikimedia.org/wiki/File:Myeongdong_Cathedral_01_(cropped).jpg.",
    { replaces: ["w1139745172"] });
}
