// Toronto Old City Hall, from the open map outline, Toronto Planning massing and
// Parks Canada's heritage description. The architectural design is by E. J. Lennox
// (died 1933). The masonry, windows, clock faces and ornament below are original geometry.
// Build: node site/scripts/art/toronto-old-city-hall.mjs .cache/old-city-hall.glb
// Install the GLB for r3116 with --at "43.652655,-79.381730" --hollow.
import { writeFileSync } from "node:fs";
import { glb, round, shape } from "./tools.mjs";

const hall = shape();
const stone = "ashlar #a99177";
const lightStone = "ashlar #c0a587";
const foundation = "ashlar #907b6c";
const russet = "ashlar #80574b";
const russetLight = "ashlar #9b6d59";
const slate = "metal #585c56";
const slateDark = "metal #50534e";
const seam = "metal #62655e";
const copper = "metal #57817b";
const bronze = "metal #383935";
const glass = "glass #303934";
const shadow = "paint #33322c";
const eaves = 26.7;
const output = process.argv[2] ?? ".cache/old-city-hall.glb";

// The building axes follow Queen Street. Corners are measured in metres from
// the model anchor, then turned to east/up/south for the finished GLB.
// OSM relation 3116, outer 12906398 and courtyard 12906420.
const outside = [
  [-13.8, 51.1], [-13.8, 46.1], [-13.8, 44.2], [-18.4, 44.2], [-18.4, 38.5],
  [-30.4, 38.5], [-30.4, 42], [-47.1, 42.1], [-47.1, 22.5], [-43.5, 22.5],
  [-43.4, 11.1], [-47.1, 11.1], [-47.1, 5.4], [-46.3, 5.4], [-46.2, -7.7],
  [-47, -7.7], [-47, -13.4], [-43.2, -13.4], [-43.3, -25], [-46.7, -25],
  [-46.9, -44], [-30.5, -44.1], [-30.5, -41.3], [-11.8, -41.2],
  [-11.7, -44.6], [5.8, -44.5], [5.9, -41.1], [24.7, -41.1], [24.7, -43.7],
  [41.2, -43.8], [41.3, -24.6], [37.5, -24.6], [37.4, -13.7], [40.3, -13.6],
  [40.2, -7.9], [39.9, -7.9], [40, 5.1], [40.4, 5.1], [40.3, 10.5],
  [37.4, 10.5], [37.3, 22.5], [40.6, 22.5], [40.9, 42.4], [24.6, 42.5],
  [24.6, 38.6], [11.5, 38.5], [12.6, 40.7], [11.9, 43.2], [10.7, 44.1],
  [10.7, 50.9],
];
const court = [
  [-18.7, -24.5], [-18.6, 14.1], [12.7, 13.8], [12.6, -13.6], [1.8, -13.5],
  [1.9, -24.5], [-4.2, -24.5], [-5.5, -22], [-7.5, -21.1], [-9.9, -21.3],
  [-11.7, -22.7], [-12.2, -24.5],
];
const point = ([x, z], y) => [x, y, z];
const range = (count, f) => Array.from({ length: count }, (_, i) => f(i));
const interpolate = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => a.map((v, i) => interpolate(v, b[i], t));

/** Local wall coordinates are along the wall, above grade and outward from the masonry. */
function face(a, b) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length;
  const at = (u, y, d = 0) => [a[0] + dx * u + dz * d, y, a[1] + dz * u - dx * d];
  return {
    length, at,
    panel(material, u0, u1, y0, y1, offset = 0) {
      hall.quad(material, at(u0, y0, offset), at(u0, y1, offset), at(u1, y1, offset), at(u1, y0, offset));
    },
  };
}

function arch(wall, u, sill, width, height, { band = .25, trim = russet, infill = glass, divided = false } = {}) {
  const r = width / 2, spring = sill + height - r;
  const steps = 10;
  const curve = (radius, angle, out) => wall.at(u + Math.cos(angle) * radius, spring + Math.sin(angle) * radius, out);
  wall.panel(infill, u - r, u + r, sill, spring, .035);
  wall.panel(trim, u - r - band, u - r, sill, spring, .11);
  wall.panel(trim, u + r, u + r + band, sill, spring, .11);
  const centre = wall.at(u, spring, .035);
  for (let i = 0; i < steps; i++) {
    const a = Math.PI * i / steps, b = Math.PI * (i + 1) / steps;
    hall.tri(infill, centre, curve(r, b, .035), curve(r, a, .035));
    hall.quad(i % 3 ? trim : russetLight, curve(r, a, .11), curve(r, b, .11), curve(r + band, b, .11), curve(r + band, a, .11));
    hall.quad(lightStone, curve(r, a, .035), curve(r, b, .035), curve(r, b, .11), curve(r, a, .11));
  }
  if (divided) {
    wall.panel(lightStone, u - .1, u + .1, sill, spring + r * .82, .09);
    wall.panel(lightStone, u - r, u + r, spring - .55, spring - .37, .09);
  }
}

function rectangularWindow(wall, u, sill, width, height) {
  const r = width / 2;
  wall.panel(shadow, u - r, u + r, sill, sill + height, .035);
  wall.panel(glass, u - r + .12, u + r - .12, sill + .16, sill + height - .24, .055);
  wall.panel(lightStone, u - r - .12, u + r + .12, sill - .18, sill - .02, .13);
  wall.panel(russet, u - r - .18, u + r + .18, sill + height, sill + height + .25, .11);
  wall.panel(lightStone, u - .08, u + .08, sill, sill + height, .10);
}

function corniceLine(wall, level, high, material = russet, offset = .16) {
  wall.panel(material, 0, wall.length, level, level + high, offset);
}

function masonry(ring, interior = false) {
  for (const [i, a] of ring.entries()) {
    const b = ring[(i + 1) % ring.length], wall = face(a, b), length = wall.length;
    wall.panel(foundation, 0, length, 0, 3.15);
    wall.panel(stone, 0, length, 3.15, eaves);
    corniceLine(wall, 3.15, .32, russet, .15);
    for (const level of [7.9, 13.2, 17.6, 22.15]) {
      corniceLine(wall, level, .24, russetLight, .11);
      corniceLine(wall, level + .24, .12, lightStone, .16);
    }
    corniceLine(wall, 25.65, .52, russet, .22);
    corniceLine(wall, 26.17, .26, lightStone, .32);
    if (length < 4.2 || (!interior && Math.min(a[1], b[1]) >= 46 && a[0] > -16 && b[0] > -16)) continue;
    const bays = Math.max(1, Math.round(length / (interior ? 4.2 : 3.65)));
    const spacing = length / bays;
    for (const i of range(bays, (i) => i)) {
      const u = (i + .5) * spacing;
      const width = Math.min(interior ? 1.9 : 2.25, spacing * .67);
      rectangularWindow(wall, u, 1.1, width * .74, 1.4);
      rectangularWindow(wall, u, 4.0, width, 3.35);
      arch(wall, u, 8.6, width, 3.6, { divided: !interior });
      arch(wall, u, 13.9, width, 3.05, { divided: !interior });
      arch(wall, u, 18.4, width * .88, 2.95, { band: .20, divided: !interior });
      arch(wall, u, 22.8, width * .78, 2.05, { band: .19 });
    }
  }
}

function hip(x0, x1, z0, z1, low, high, inset, material = slate) {
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const outer = [[x0, low, z1], [x1, low, z1], [x1, low, z0], [x0, low, z0]];
  const longer = x1 - x0 >= z1 - z0;
  const ridge = longer
    ? [[x0 + inset, high, z], [x1 - inset, high, z], [x1 - inset, high, z], [x0 + inset, high, z]]
    : [[x, high, z1 - inset], [x, high, z1 - inset], [x, high, z0 + inset], [x, high, z0 + inset]];
  for (const i of range(4, (i) => i)) {
    const j = (i + 1) % 4;
    const panel = i % 2 ? slateDark : material;
    hall.tri(panel, outer[i], outer[j], ridge[j]);
    if (ridge[j][0] !== ridge[i][0] || ridge[j][2] !== ridge[i][2]) hall.tri(panel, outer[i], ridge[j], ridge[i]);
    // Narrow strips are enough to suggest standing seams at roof level.
    const edge = Math.hypot(outer[i][0] - outer[j][0], outer[i][2] - outer[j][2]);
    const count = Math.floor(edge / 1.35), half = .034 / edge;
    for (let k = 1; k < count; k++) {
      const t = k / count;
      const a = mix3(outer[i], outer[j], t - half), b = mix3(outer[i], outer[j], t + half);
      const c = mix3(ridge[i], ridge[j], t + half), d = mix3(ridge[i], ridge[j], t - half);
      for (const p of [a, b, c, d]) p[1] += .045;
      if (c[0] === d[0] && c[2] === d[2]) hall.tri(seam, a, b, c);
      else hall.quad(seam, a, b, c, d);
    }
  }
}

function pavilion(x0, x1, z0, z1, high, ridge) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, width = x1 - x0, depth = z1 - z0;
  hall.box(stone, x, z, width, depth, eaves - .08, eaves + 1.5);
  hall.box(russet, x, z, width + .47, depth + .47, eaves + 1.25, eaves + 1.74);
  hall.box(lightStone, x, z, width + .64, depth + .64, eaves + 1.74, eaves + 2.13);
  hip(x0 - .33, x1 + .33, z0 - .33, z1 + .33, eaves + 2.13, high, ridge);
}

function gable(x, z, width, baseline, peak, direction = 1, depth = 4.5) {
  const at = direction > 0 ? face([x + width / 2, z], [x - width / 2, z]) : face([x - width / 2, z], [x + width / 2, z]);
  const left = at.at(0, baseline), right = at.at(width, baseline), tip = at.at(width / 2, peak);
  const back = (p) => [p[0], p[1], p[2] - direction * depth];
  hall.tri(stone, left, tip, right);
  hall.quad(slate, left, back(left), back(tip), tip);
  hall.quad(slateDark, tip, back(tip), back(right), right);
  const coping = .20;
  hall.bar(lightStone, left, tip, coping);
  hall.bar(lightStone, tip, right, coping);
  arch(at, width / 2, baseline + .18, Math.min(1.65, width * .29), Math.min(3.35, peak - baseline - .55), { band: .18, divided: true });
  if (width > 9) for (const x of [.27, .73]) arch(at, width * x, baseline + .28, 1.9, Math.min(4, peak - baseline - 1.2), { band: .22 });
}

function turret(x, z, radius, base, rim, peak, sides = 18) {
  hall.skin(stone, [base, rim].map((y) => round(radius, y, sides, x, z)));
  hall.skin(russet, [rim - .7, rim - .22].map((y) => round(radius + .16, y, sides, x, z)));
  hall.skin(lightStone, [rim - .22, rim + .12].map((y) => round(radius + .29, y, sides, x, z)));
  hall.skin(slate, [round(radius + .32, rim + .12, sides, x, z), round(.14, peak, sides, x, z)]);
  hall.bar(bronze, [x, peak, z], [x, peak + .68, z], .13);
  for (const level of [8.8, 14.1, 19.15, 23]) {
    if (level < base || level > rim - 2.6) continue;
    const points = round(radius, 0, sides, x, z);
    for (let i = 0; i < sides; i += 2) {
      const a = points[i], b = points[(i + 1) % sides];
      const wall = face([b[0], b[2]], [a[0], a[2]]);
      arch(wall, wall.length / 2, level, Math.min(.78, wall.length * .72), 2.1, { band: .13 });
    }
  }
}

masonry(outside);
masonry(court, true);

// The long street blocks form the photographed roof quadrangle. The four
// corners step forward and rise higher than the roof ridges over the wings.
hip(-43.8, 37.7, -44.85, -23.6, eaves, 43.9, 10.2);
hip(-47.5, -17.85, -24.1, 23.3, eaves, 47.3, 12.5);
hip(12.4, 41.0, -24.1, 23.2, eaves, 47.3, 12.2);
hip(-31.1, 25.4, 13.5, 39.15, eaves, 47.3, 13);
pavilion(-47.7, -30.2, 22.2, 42.3, 54.6, 7.1);
pavilion(24.3, 41.25, 22.2, 42.65, 54.0, 7.1);
pavilion(-47.4, -30.15, -44.45, -24.75, 53.7, 7.1);
pavilion(24.45, 41.6, -44.2, -24.3, 53.4, 7.1);

for (const [x, z] of [[-38.8, 42.68], [32.9, 43.03]]) gable(x, z, 5.0, 31.8, 40.6);
for (const [x, z, top] of [[-24.2, 39.25, 38.8], [17.1, 39.25, 39.1], [-20.8, -45.03, 38.7], [16, -45.03, 38.7]]) {
  gable(x, z, 4.5, 28, top, z > 0 ? 1 : -1);
}
gable(1.5, 42.95, 16.5, 28.5, 48.6, 1, 7.3);
gable(-2.5, -45.0, 15.5, 29.3, 47.4, -1, 7.2);
turret(10.05, 40.8, 3.45, 1.0, 32.5, 46.7);
turret(-22.8, 37.7, 2.25, 21.9, 33.8, 43.2);
turret(-10.2, -43.7, 2.15, 20.0, 33.6, 43.0);
turret(5.3, -43.7, 2.15, 20.0, 33.6, 43.0);

// On the main entrance, the sandstone loggia sits above the steps at the foot
// of the tower. The dark reveals and mullions read well from Queen Street.
const entry = face([10.65, 51.16], [-13.8, 51.16]);
for (const u of [4.25, 12.0, 19.75]) {
  arch(entry, u, 2.45, 5.85, 6.45, { band: .63, infill: shadow });
  for (const off of [-1.55, -.78, 0, .78, 1.55]) {
    entry.panel(bronze, u + off - .045, u + off + .045, 2.45, 6.35, .09);
  }
  entry.panel(bronze, u - 2.20, u + 2.2, 4.75, 4.88, .10);
  for (const off of [-1.35, 1.35]) arch(entry, u + off, 10.1, 2.15, 5.3, { divided: true, band: .28 });
  arch(entry, u, 17.45, 3.4, 5.5, { divided: true, band: .25 });
}
for (let i = 0; i < 10; i++) {
  const front = 56.15 - i * .48, back = 51.03, high = .245 * (i + 1);
  hall.box(i % 2 ? foundation : lightStone, -1.56, (front + back) / 2, 22.3, front - back, high - .245, high);
}
for (const x of [-25.0, 20.3, 34.4, -37.2]) {
  hall.box(stone, x, x < -25 ? -15 : 22, 1.65, 1.45, 43.1, 49.6);
  hall.box(lightStone, x, x < -25 ? -15 : 22, 1.94, 1.70, 49.6, 49.95);
}

const TX = -13.65, TZ = 39.30, shaft = 9.4;
hall.box(stone, TX, TZ, shaft, shaft, 0, 86.3);
for (const [y, thickness, offset] of [[27, .52, .35], [56.2, .62, .30], [68.5, .44, .32], [76.8, .58, .45], [77.7, .33, .68], [86.3, .42, .46]]) {
  hall.box(russet, TX, TZ, shaft + offset * 2, shaft + offset * 2, y, y + thickness);
  hall.box(lightStone, TX, TZ, shaft + offset * 2 + .18, shaft + offset * 2 + .18, y + thickness, y + thickness + .20);
}
const edges = [
  [[TX + shaft / 2, TZ + shaft / 2], [TX - shaft / 2, TZ + shaft / 2]],
  [[TX - shaft / 2, TZ + shaft / 2], [TX - shaft / 2, TZ - shaft / 2]],
  [[TX - shaft / 2, TZ - shaft / 2], [TX + shaft / 2, TZ - shaft / 2]],
  [[TX + shaft / 2, TZ - shaft / 2], [TX + shaft / 2, TZ + shaft / 2]],
];
for (const [a, b] of edges) {
  const wall = face(a, b);
  for (const u of [1.35, shaft - 1.35]) wall.panel(lightStone, u - .16, u + .16, 28.15, 55.95, .16);
  for (const y of [29, 33.7, 38.4, 43.1, 47.8, 52.5]) for (const u of [2.25, 4.7, 7.15]) {
    wall.panel(shadow, u - .09, u + .09, y, y + 1.24, .07);
  }
  for (const u of [2.15, 4.7, 7.25]) arch(wall, u, 56.8, 1.35, 10.8, { band: .18, infill: shadow, divided: true });
  for (const u of [1.48, 3.09, 4.7, 6.31, 7.92]) arch(wall, u, 70, 1.02, 4.35, { band: .16, infill: shadow });
  const dialY = 81.92, dialX = shaft / 2;
  const clockPoint = (radius, angle, offset) => wall.at(dialX + Math.sin(angle) * radius, dialY + Math.cos(angle) * radius, offset);
  for (let i = 0; i < 36; i++) {
    const a = Math.PI * 2 * i / 36, b = Math.PI * 2 * (i + 1) / 36;
    hall.tri(copper, wall.at(dialX, dialY, .11), clockPoint(2.98, a, .11), clockPoint(2.98, b, .11));
    hall.quad(bronze, clockPoint(2.98, a, .15), clockPoint(3.17, a, .15), clockPoint(3.17, b, .15), clockPoint(2.98, b, .15));
    hall.quad(lightStone, clockPoint(3.17, a, .19), clockPoint(3.32, a, .19), clockPoint(3.32, b, .19), clockPoint(3.17, b, .19));
  }
  for (let i = 0; i < 60; i++) {
    const angle = Math.PI * 2 * i / 60;
    hall.bar(bronze, clockPoint(i % 5 ? 2.77 : 2.20, angle, .22), clockPoint(2.93, angle, .22), i % 5 ? .055 : .15, .06);
  }
  for (const [angle, length, width] of [[-.98, 1.97, .19], [.84, 2.62, .14]]) {
    hall.bar(bronze, wall.at(dialX, dialY, .31), clockPoint(length, angle, .31), width, .08);
  }
}

// The steep copper pyramidal roof and the four corner gargoyles are the
// tower's distinctive skyline details. The top is 103.6 m above its foot.
hip(TX - 4.87, TX + 4.87, TZ - 4.87, TZ + 4.87, 86.95, 101.93, 4.87);
hall.bar(bronze, [TX, 101.66, TZ], [TX, 103.6, TZ], .16);
for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
  const foot = [TX + dx * 4.55, 77.8, TZ + dz * 4.55];
  const chest = [TX + dx * 5.23, 78.35, TZ + dz * 5.23];
  const head = [TX + dx * 5.78, 78.23, TZ + dz * 5.78];
  hall.bar(stone, foot, chest, .78, .60);
  hall.bar(stone, chest, head, .51, .43);
  hall.bar(stone, head, [head[0] + dx * .37, head[1] - .10, head[2] + dz * .37], .30, .22);
  for (const sign of [-1, 1]) {
    const away = [chest[0] + sign * dz * .62 - dx * .27, chest[1] + .32, chest[2] - sign * dx * .62 - dz * .27];
    const back = [foot[0] + sign * dz * .08, foot[1] + .32, foot[2] - sign * dx * .08];
    hall.tri(lightStone, chest, away, back);
    hall.tri(stone, chest, back, away);
  }
}

hall.turn(16.73);
writeFileSync(output, glb(hall));
