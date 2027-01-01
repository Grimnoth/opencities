// From the repository root: node site/scripts/art/brisbane-riverside.mjs FOLDER [name ...]
// Public paving, garden walls and railings. Buildings are sections in brisbane-towers.mjs.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { arc, london, side } from "./london-kit.mjs";
import { far as length, lerp } from "./tower-kit.mjs";

const [folder, ...only] = process.argv.slice(2);
if (!folder) throw new Error("Name a directory for the drawings");
const place = "places/au/brisbane";
const read = name => JSON.parse(readFileSync(join(place, name + ".json"), "utf8"));
const map = project(read("place").center), { hills } = read("scene");
const ground = groundFrom(hills), surface = groundFrom(hills, true);
const source = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/brisbane-riverside.mjs";
const { ceil, max, round } = Math;
const level = ([x, y]) => surface([2 * x, 2 * y]);
const point = (p, h) => [...p, level(p) + h];
const iron = "metal #245546", path = "stone #bfb6a7", grey = "concrete #53565a";

// Split a sheet to fit the bank where the ground changes slope.
function pave(d, far, colour, [a, b, c, e], lift = 0.1) {
  const step = far ? 9 : 2;
  const u = ceil(max(length(a, b), length(e, c)) / step), v = ceil(max(length(a, e), length(b, c)) / step);
  const p = (i, j) => point(lerp(lerp(a, b, i / u), lerp(e, c, i / u), j / v), lift + (far ? 0.08 : 0));
  for (let i = 0; i < u; i++) for (let j = 0; j < v; j++) d.roof(colour, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1));
}

function wall(d, material, a, b, width, top, bottom = -0.15) {
  const n = ceil(length(a, b) / 1.8), mid = (bottom + top) / 2;
  for (let i = 0; i < n; i++) {
    const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n);
    d.bar(material, point(p, mid), point(q, mid), width, top - bottom);
  }
}

function rail(d, a, b, z, high, metal) {
  const f = side(a, b), n = ceil(f.long / 1.9);
  for (let i = 0; i <= n; i++) {
    const p = f.plan(f.long * i / n);
    const low = level(p) + z, top = low + high;
    d.turned(metal, ...p, [[0.069,low], [0.069,top], [0.097,top + 0.04], [0.048,top + 0.1]], 8);
    if (i === n) break;
    const q = f.plan(f.long * (i + 1) / n);
    for (const h of [z + 0.11, z + high - 0.12, z + high]) d.bar(metal, point(p, h), point(q, h), 0.052, 0.064);
    for (let j = 1; j < 11; j++) {
      const t = lerp(p, q, j / 11);
      d.bar(metal, point(t, z + 0.01), point(t, z + high), 0.035);
    }
  }
}

function creek(d, far) {
  // The footway beside Central Plaza, the opposite pavement and the narrow lane between the shops.
  const paving = "stone #726f6c";
  pave(d, far, paving, [[-16,205], [25,155], [38,165], [0,210]]);
  pave(d, far, paving, [[25,155], [32.5,147], [42,158], [38,165]]);
  pave(d, far, paving, [[17.5,137], [21.7,140.9], [-4,169.6], [-8,166.5]]);
  pave(d, far, "concrete #ab9c87", [[-7.8,166.5], [-12.8,171.8], [-40.5,147.4], [-35.5,142.1]]);
  pave(d, far, "stone #c1ad91", [[-12.8,171.8], [-8.1,175.9], [-27.6,198.2], [-32.3,194.1]]);
}

function eagle(d, far) {
  const f = side([172.5,377], [156,362]);
  pave(d, far, "stone #ae9c88", [f.plan(0,-2), f.plan(22,-2), f.plan(22,6), f.plan(0,8)], 0.16);
  if (far) return;
  const site = buildingAt("w136558081");
  for (const s of site.sections) if ([5.46,5.6,9.24].includes(s.base)) soffit(d, site, s);
  for (const i of [0,1,2]) wall(d, "stone #74685e", f.plan(8,2 - i * 0.45), f.plan(21,2 - i * 0.45), 0.48, 0.24 + i * 0.14);
  pave(d, false, "stone #887864", [f.plan(8,1), f.plan(21,1), f.plan(21,-2.5), f.plan(8,-2.5)], 0.52);
  for (const start of [5,18]) {
    wall(d, grey, f.plan(start,2.6), f.plan(start + 3.1,2.6), 0.85, 0.8);
    wall(d, "planting #516345", f.plan(start,2.6), f.plan(start + 3.1,2.6), 0.77, 1.15, 0.78);
  }
}

function adelaide(d, far) {
  const f = side([123,497.5], [166.5,535]);
  const panel = (material, x, y, a, b, h) => pave(d, far, material, [f.plan(x,a), f.plan(y,a), f.plan(y,b), f.plan(x,b)], h);
  panel("stone #ac8378", 10.5, 36.5, -3.5, 18, 0.13);
  if (far) return;
  for (const x of [16.5,28.9]) panel("stone #966e63", x, x + 0.21, -3, 16, 0.16);
  for (const y of [1,5.5,10,14.5]) panel("stone #98746c", 11, 36, y, y + 0.1, 0.16);
  wall(d, "stone #bcaa8c", f.plan(26,12.9), f.plan(29.3,12.9), 0.76, 0.77);
  wall(d, "planting #465f2f", f.plan(26,12.9), f.plan(29.3,12.9), 0.7, 1.18, 0.76);
}

function howard(d, far) {
  const garden = [[307,598], [347.5,659], [351.5,660.8], [360,659.4], [372.5,655.8],
    [371,664.5], [371,668], [375,672.4]];
  for (let i = 1; i < garden.length; i++) {
    if (i === 3 || i === 6) continue; // Driveway and steps down to the river
    const a = garden[i - 1], b = garden[i], f = side(a, b);
    if (far) {
      d.bar(grey, point(a, 0.7), point(b, 0.7), 0.6, 1.7);
      continue;
    }
    wall(d, grey, a, b, 0.52, 1.42);
    wall(d, "stone #737677", a, b, 0.6, 1.49, 1.4);
    const bays = ceil(f.long / 4.8);
    for (let j = 0; j < bays; j++) {
      const p = f.plan(j * f.long / bays), h = level(p);
      d.square(grey, ...p, [[0.37,h - 0.12], [0.37,h + 1.94], [0.4,h + 2.02]], 56);
      const c = f.plan(j * f.long / bays, 0.68), e = f.plan((j + 1) * f.long / bays, 0.68);
      wall(d, "planting #526636", c, e, 1.2, 1.9 + (j % 3) * 0.09, 0.8);
    }
  }
  if (far) return;
  // The taller end of the garden wall turns back beside the driveway.
  for (const [p,q,h] of [[[360,659.4], [357,660.5], 3.15], [[357,660.5], [356,660.5], 3.15],
    [[356,660.5], [353,659.4], 1.08]]) {
    wall(d, grey, p, q, 0.76, h);
    wall(d, "stone #696765", p, q, 0.87, h + 0.08, h - 0.06);
  }
}

const peach = "paint #e79b72", tile = "stone #e9804b", rim = "stone #f2bc8b";
function lamp(d, x, y) {
  const h = level([x,y]), cap = "metal #286958";
  const turn = (m, row) => d.turned(m, x, y, row.map(([r,z]) => [r,h + z]), 14);
  turn(iron, [[0.12,-0.28], [0.12,0.24], [0.085,0.32], [0.068,1.32], [0.09,1.4], [0.046,1.47], [0.045,2.97]]);
  for (const sign of [-1,1]) {
    d.bar(iron, [x,y,h + 2.83], [x,y + sign * 0.31,h + 3.19], 0.035);
    d.bar(iron, [x,y + sign * 0.31,h + 3.19], [x,y + sign * 0.34,h + 3.58], 0.035);
  }
  turn("lamp #ffefcf", [[0.17,3.48], [0.32,3.56], [0.32,3.61]]);
  turn(cap, [[0.44,3.59], [0.44,3.64], [0.36,3.73], [0.18,3.81], [0.04,3.84], [0.04,3.89]]);
}

function planter(d, x, y, r, tall) {
  const h = level([x,y]), green = ["#52642e", "#829142", "#667d35", "#485630"];
  d.turned(peach, x, y, [[r - 0.09,h - 0.65], [r,h + 0.77]], 32);
  d.turned(rim, x, y, [[r + 0.03,h + 0.76], [r + 0.03,h + 0.84]], 32);
  d.turned("planting #445023", x, y, [[r - 0.1,h + 0.84], [r - 0.14,h + 0.97]], 32);
  for (const [i, p] of arc([x,y], r * 0.69, 0, 336, 14).entries()) {
    const z = h + tall + (i * 5 % 7) * 0.043, radius = r * (0.21 + (i % 3) * 0.025);
    d.turned("planting " + green[i % 4], ...p, [[radius * 0.72,h + 0.92], [radius,z - 0.18], [radius * 0.73,z]], 7);
  }
}

function plaza(d, far) {
  // Leave openings between the beds for the mapped paths to the steps.
  const paving = "stone #b6957a";
  pave(d, far, paving, [[242,500], [276,494], [285,519], [249,533]]);
  pave(d, far, paving, [[249,533], [285,519], [292,533], [251,547]]);
  if (far) return;
  for (const [a, b] of [[[248,506], [268,513]], [[268,513], [283,510]], [[268,513], [272,528]],
    [[258,523], [279,518]], [[258,523], [251,541]]]) {
    const f = side(a, b);
    pave(d, false, tile, [a, b, f.plan(f.long, 0.55), f.plan(0, 0.55)], 0.147);
  }
  for (const [x, y, r, h] of [[274,516,1.53,1.04], [278,506,1.85,1.26], [272,527,2.76,1.41],
    [264.5,505.5,2.1,1.22], [254,514,2.45,1.36], [279,531,2.55,1.25]]) {
    planter(d, x, y, r, h);
    const ring = arc([x,y], r + 0.3, 0, 360, 40);
    for (let i = 1; i < ring.length; i++) d.bar(tile, point(ring[i - 1],0.15), point(ring[i],0.15), 0.46, 0.025);
  }
  wall(d, peach, [270,514.7], [271.9,525.1], 0.52, 0.78);
  wall(d, rim, [270,514.7], [271.9,525.1], 0.6, 0.86, 0.75);
  rail(d, [270,514.7], [271.9,525.1], 0.8, 0.62, iron);
  for (const [a, b] of [[[250,498], [259,503]], [[262.5,504], [268,503]], [[270,527], [261,534]], [[274,526], [282,526]]]) {
    wall(d, peach, a, b, 0.38, 0.98);
    wall(d, rim, a, b, 0.43, 1.06, 0.97);
    for (const p of [a, b]) {
      const h = level(p);
      d.square(peach, ...p, [[0.21,h - 0.1], [0.21,h + 1.82], [0.25,h + 1.87], [0.25,h + 1.97]], -14);
    }
  }
  for (const p of [[274,516], [278,506], [268.5,517.5], [261.25,506], [252,503], [247.5,495.5],
    [245,496], [276,526], [267,530], [279.5,521.5], [267.5,502.5]]) lamp(d, ...p);
  for (const [a,b] of [[[275,499], [279,509]], [[281,512], [284.5,524]], [[284.5,524], [287,530]],
    [[248,498], [259,504]], [[263,504], [272,502]]]) rail(d, a, b, 0.13, 1.12, iron);
  // Only a plain stone block marks the spot of the artwork.
  d.box("stone #bfa78a", 268.7, 269.6, 523.4, 524.6, level([269,524]) - 0.14, level([269,524]) + 0.94);
}

// The viewer sets all of a building's floors above the mean ground level of its footings.
function buildingAt(id) {
  const { sections } = read("buildings/" + id);
  const xy = ([lat, lon]) => map.exact({ lat, lon });
  const heights = sections.filter(s => !s.base).flatMap(s => s.outline.map(p => ground(xy(p))));
  return { sections, zero: heights.reduce((a,b) => a + b) / heights.length, plan: p => xy(p).map(t => t / 2) };
}

// A section has no bottom face. Use its outline to give the sheltered footpath a pale ceiling.
function soffit(d, site, slab) {
  const ring = s => s.outline.map(p => new Vector2(...site.plan(p)));
  const all = ring(slab), h = site.zero + slab.base + 0.02;
  for (const face of ShapeUtils.triangulateShape(all, [])) {
    d.face("stone #fffced", [0,-1,0], ...face.map(i => [all[i].x,h,-all[i].y]));
  }
}

function queen(d, far) {
  // The retained footpath, the ramp and the paved apron below 443 Queen Street.
  pave(d, far, path, [[237,469], [272,466], [276,494], [242,500]]);
  pave(d, far, path, [[229,447], [263,443], [272,466], [237,469]]);
  pave(d, far, "stone #99918d", [[222.7,449], [229,447], [237,469], [228.6,470]]);
  pave(d, far, "stone #99918d", [[228.6,470], [237,469], [242,500], [234.1,501]]);
  if (far) return;
  const site = buildingAt("w1568527390");
  soffit(d, site, site.sections.find((s) => s.base === 10.6));
  const a = [239.29,475], b = [244.51,503.1], f = side(a, b);
  pave(d, false, "concrete #434246", [f.plan(1,0.4), f.plan(1,4.4), f.plan(18,4.4), f.plan(18,0.4)], 0.17);
  wall(d, "stone #cdb8a6", f.plan(1,4.6), f.plan(18,4.6), 0.35, 0.66);
  const tuff = ["#9f795f", "#a78b76", "#9b7668", "#b5977f", "#73574b"];
  for (let j = 0; j < 3; j++) {
    const n = ceil(f.long / (j === 1 ? 0.86 : 0.69));
    for (let i = 0; i < n; i++) {
      const u = i * f.long / n, v = (i + 1) * f.long / n, h = 0.08 + 0.24 * j;
      d.bar("ashlar " + tuff[(i * 3 + j + (i >> 1)) % 5], point(f.plan(u,-0.07), h), point(f.plan(v - 0.01,-0.07), h), 1.25, 0.235);
    }
  }
  wall(d, "stone #bd9e87", f.plan(0,-0.07), f.plan(f.long,-0.07), 1.29, 0.78, 0.68);
  rail(d, f.plan(0, 0.16), f.plan(f.long, 0.16), 0.78, 0.89, iron);
  for (const p of [[256,475], [244,467]]) planter(d, ...p, 1.54, 1.28);
}

// OSM way 1358506442 has two rounded bays at the mast. The four feet are
// outside the through path. They lean in along the bridge as well as across it.
function mast(d, far) {
  const spec = read("bridges/kangaroo-point-bridge"), [a,b] = spec.ends.map(([lat,lon]) => map.exact({lat,lon}));
  const [lat,lon] = spec.towers[0].at, [x,y] = map.exact({lat,lon}).map(v => v / 2);
  const steel = "paint " + spec.towerColor, gold = "metal #c29557", edge = "metal #b5c2c5";
  const concrete = "concrete #c2bdb4", belly = "metal #45555d", sides = [-1, 1];
  const square = (x,y,w,h) => [[x-w,h,-y+w],[x+w,h,-y+w],[x+w,h,-y-w],[x-w,h,-y-w]];
  const h = t => 19.7 + t * (t < 0 ? 2.6 / 41.1 : 1.4 / 63.9);
  const top = spec.towers[0].top, join = spec.meet;
  // A low pile cap with rounded ends, a short neck and a fork under each pair of legs.
  const cap = [...arc([0,-3.5],6.1,180,360,far ? 4 : 10), ...arc([0,3.5],6.1,0,180,far ? 4 : 10)];
  d.prism("concrete #545558", null, cap, 3, 6.4);
  d.prism(concrete, concrete, cap, 6.4, 8.25);
  d.turned(concrete, 0, 0, [[2.6,8.15],[2.6,10.65]], 10);
  for (const i of sides) for (const j of sides) {
    d.s.skin(concrete, [square(i,j,1.4,9.95), square(i*6.3,j*6.2,1.52,h(i*6.3)-0.32)]);
    const ring = (r,w,z) => square(i*r,j*r,w,z);
    d.s.skin(steel, [ring(6.26,spec.legThickness,h(i*6.26)-0.55), ring(1.72,0.76,join), ring(0.48,0.45,top-0.46)]);
  }
  // A shallow waist in each face of the lower crosshead.
  for (const sign of sides) for (const swap of [true,false]) {
    const p = (u,v,z) => swap ? [v*sign,z,-u] : [u,z,-v*sign];
    const section = (u,w) => [p(u,4-w,49-w),p(u,4+w,49-w),p(u,4+w,49+w),p(u,4-w,49+w)];
    const rings = [section(-3.94,1.3),section(0,0.97),section(3.94,1.3)];
    d.s.skin(steel, swap !== (sign>0) ? rings : rings.reverse(), {cap:false});
  }
  d.s.skin(gold, [square(0,0,1.32,join),square(0,0,0.55,top-0.45)], {base:true});
  d.s.skin(gold, [square(0,0,0.99,top-0.5),square(0,0,0.9,top)]);
  for (const side of sides) {
    const rim = [[-8,4.9],[-12.5,7.8],[-10.7,10.3],[-8.2,12.4],[-5.3,13.9],[-1.5,14.8],
      [1.5,14.8],[5.3,13.9],[8.2,12.4],[10.7,10.3],[12.5,7.8],[8,4.9]];
    // Follow the change of grade at the mast. Leave the deck itself to the path renderer.
    const ring = (offset) => rim.map(([u,v]) => [u,h(u)+offset,-side*v]);
    const rings = [ring(-0.65),ring(0)];
    if (side>0) rings.forEach(q => q.reverse());
    d.s.skin(steel, rings, {base:true});
    if (far) continue;
    const bar = (q,r,a,b,w) => d.bar(edge, [q[0],side*q[1],h(q[0])+a], [r[0],side*r[1],h(r[0])+b], w);
    for (let i=0; i<rim.length; i++) {
      bar(rim[i],rim[i],0,1.12,0.07);
      if (i) for (const z of [0.5,1.12]) bar(rim[i-1],rim[i],z,z,0.076);
    }
    for (const u of [-6,0,6]) d.bar(belly,[u,side*3.4,h(u)-1],[u,side*12.7,h(u)-0.76],0.6,0.51);
  }
  d.s.turn(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI);
  d.move(x,0,-y);
}

// Temporary works only, on the existing City Reach construction apron.
// OSM w683644801, w30968615, w33550500 and w147645671 bound the space.
// Neither finished tower is drawn. Remove the yard when it is built out.
function riverWorks(d, far) {
  const white = "paint #e2e4e1", red = "paint #a23936", mesh = "paint #ad4b49";
  const steel = "metal #33433e", dark = "metal #373538", gray = "concrete #a4a29b";
  const low = 12, signs = [-1,1];
  d.box("concrete #8d8984",139,187,-55,0,6.8,low);
  d.box(gray,149,166,-38,-15,low,41);
  for (const z of [36,39.2]) {
    d.box(mesh,148.4,166.6,-38.6,-14.4,z,z+2.2);
    d.box(dark,148.2,166.8,-38.8,-14.2,z+2.2,z+2.43);
  }
  if (!far) {
    for (let i=0; i<6; i++) {
      const z=13+i*3.8;
      for (const x of [148.97,166.03]) for (const y of [-32,-24]) d.box(dark,x-0.08,x+0.08,y,y+2.2,z,z+2.36);
      for (const y of [-38.03,-14.97]) d.box(dark,154,158,y-0.08,y+0.08,z,z+2.6);
      d.box("concrete #928f88",148.94,166.06,-38.06,-14.94,z+3.1,z+3.29);
    }
    // The upper decks of the climbing formwork and the scaffold at the river corner.
    for (const [a,b] of [[[148,-39],[167,-39]],[[167,-39],[167,-14]],[[167,-14],[148,-14]],[[148,-14],[148,-39]]]) {
      const f=side(a,b),n=ceil(f.long/2.6);
      for (const z of [34,35.65,37.1,38.75,40.3,41.8]) {
        d.bar(white,[...a,z],[...b,z],0.088);
        if (z===34 || z===38.75) d.bar(steel,[...f.plan(0,-0.54),z],[...f.plan(f.long,-0.54),z],1.45,0.23);
      }
      for (let i=0;i<=n;i++) {
        const u=i*f.long/n;
        d.bar(white,[...f.plan(u),33.9],[...f.plan(u),42.5],0.085);
        if (i) d.bar(white,[...f.plan(u-f.long/n),35.8],[...f.plan(u),39.35],0.062);
        if (i%3===0) for (let k=0;k<5;k++) {
          const p=f.plan(u+k*0.22,-1.1);
          d.bar(dark,[...p,40.8],[...p,43.3],0.098);
        }
      }
    }
    for (const [a,b] of [[[167,-20],[167,-14]],[[167,-14],[161,-14]]]) {
      const f=side(a,b);
      for (const h of [13,16,19,22,25,28,31]) {
        d.bar(steel,[...f.plan(0,-0.52),h],[...f.plan(6,-0.52),h],1.18,0.17);
        for (const z of [h+0.6,h+1.15]) d.bar(white,[...a,z],[...b,z],0.072);
        for (let i=0;i<3;i++) d.bar(white,[...f.plan(i*2),h],[...f.plan(i*2+2),h+3],0.09);
      }
      for (let i=0;i<=3;i++) d.bar(white,[...f.plan(i*2),12],[...f.plan(i*2),34],0.11);
    }
    for (const [a,b] of [[[139,-55],[187,-55]],[[187,-55],[187,0]],[[187,0],[139,0]],[[139,0],[139,-55]]]) {
      const f=side(a,b), n=ceil(f.long/3);
      for (let i=0;i<=n;i++) d.bar(dark,[...f.plan(i*f.long/n),11.9],[...f.plan(i*f.long/n),13.45],0.085);
      for (const z of [12.14,12.65,13.4]) d.bar(mesh,[...a,z],[...b,z],0.14,z<12.2?0.33:0.09);
    }
  }
  // A partial steel floor ends at the core. Only the first two pairs reach it.
  for (const x of [142,183]) {
    const ys=[-49,-36,-23,-10];
    for (const [i,y] of ys.entries()) {
      const h=[32.9,32.9,36.7,38.8][i];
      d.turned(white,x,y,[[1.38,low-0.1],[1.38,h]],far?6:16);
      if (!far) {
        d.turned(dark,x,y,[[1.4,low],[1.4,low+0.72]],16);
        if (i<2) for (const z of [22,30]) d.turned(steel,x,y,[[1.43,z],[1.43,z+0.37]],16);
        if (i>1) for (const [u,v] of arc([x,y],1.15,0,330,11)) d.bar(dark,[u,v,h],[u,v,h+2.35],0.105);
      }
      if (i) for (const e of signs) d.bar(dark,[x,y-6.5+e*6.5,13],[x,y-6.5-e*6.5,30.9],0.48);
    }
    d.bar(steel,[x,-52,33.3],[x,-30,33.3],1.08,1.48);
  }
  for (let i=0;i<=6;i++) {
    const y=-51+i*3.4;
    d.bar(steel,[140,y,33.5],[185,y,33.5],0.64,1.05);
  }
  d.box("metal #43554d",140,185,-52,-30,34,34.25);
  // The jibs luff up over the yard. Keep both tails and both falls inside the lot.
  function crane(x,y,z,striped) {
    const colors = striped ? [white,red,white] : [white,white,red];
    const frame = side([x,y],[x-0.36,y+1]), a = (s,u,h) => [...frame.plan(s,u),z+h];
    const bar = (p,q,w,c=white) => d.bar(c,a(...p),a(...q),w);
    const n=far?5:13, step=(z-low)/n;
    for (const e of signs) for (const k of signs) {
      const bottom=[1.27*e,1.27*k,low-z];
      if (striped) {
        bar(bottom,[e*1.27,k*1.27,-17],0.34);
        bar([e*1.27,k*1.27,-17],[e*1.27,k*1.27,0],0.34,red);
      } else bar(bottom,[e*1.27,k*1.27,0],0.34);
    }
    for (let i=0;i<n;i++) for (const e of signs) {
      const lo=low-z+i*step, t=i%2?1.27:-1.27, c=striped&&lo>=-18?red:white;
      bar([t,e*1.27,lo],[-t,e*1.27,lo+step],0.21,c);
      bar([e*1.27,t,lo],[e*1.27,-t,lo+step],0.21,c);
      if (!far) {
        bar([-1.27,e*1.27,lo],[1.27,e*1.27,lo],0.16,c);
        bar([e*1.27,-1.27,lo],[e*1.27,1.27,lo],0.16,c);
      }
    }
    d.bar(steel,a(-7,0,0),a(3.4,0,0),4.2,1.15);
    if (!far) {
      for (const e of signs) {
        bar([-7,e*2.1,1.72],[3.4,e*2.1,1.72],0.09);
        for (let i=-7;i<=3;i+=2) bar([i,e*2.1,0.4],[i,e*2.1,1.72],0.085);
      }
      d.bar(white,a(1.38,1.75,2.63),a(4,1.75,2.63),2.75,0.24);
      for (let i=0; i<4;i++) d.bar(gray,a(-6.8,0,0.88+i*0.65),a(-4.5,0,0.88+i*0.65),3.7,0.57);
    }
    if (far) bar([-6.8,0,1.5],[-3.8,0,1.5],3.8,gray);
    bar([1.5,1.75,1.3],[3.85,1.75,1.3],2.5,"glass #526670");
    const jib=(t,e)=>[2+t*19,e*0.95,0.46+t*31+(e?0:1.8)];
    for (const e of signs) {
      bar([-5.4,e*1.7,0.56],[-2,e,10.7],0.33);
      bar([0,e*1.7,0.5],[-2,e,10.7],0.33);
      bar([-2,e,10.7],jib(1,e),0.105,dark);
      const bays=far?5:13;
      for (let i=0;i<bays;i++) {
        const u=i/bays,v=(i+1)/bays,c=colors[Math.floor(u*3)];
        bar(jib(u,e),jib(v,e),0.26,c);
        if (e===1) bar(jib(u,0),jib(v,0),0.25,c);
        bar(jib(u,i%2?0:e),jib(v,i%2?e:0),0.18,c);
      }
    }
    bar([-2,-1,10.7],[-2,1,10.7],0.36);
    bar(jib(1,-1),jib(1,1),0.26,colors[2]);
    for (const e of signs) bar(jib(1,e),jib(1,0),0.18,colors[2]);
    bar([21,0,jib(1,1)[2]],[21,0,7],0.12,dark);
    bar([21,0,7],[21,0,5.8],0.79,red);
  }
  crane(171,-47,50,true);
  crane(160,-6,54,false);
  // Leave the river walk open. Panels follow its inland edge, including the two bends.
  const fence=[[195,-86],[198,-76],[205,-59],[199,-39],[196,-22],[188,-7],[182,41]];
  for (let i=1;i<fence.length;i++) {
    const a=fence[i-1],b=fence[i],n=ceil(length(a,b)/(far?16:3.4));
    for (let j=0;j<n;j++) {
      const p=lerp(a,b,j/n),q=lerp(a,b,(j+1)/n);
      d.bar("paint #2380b0",point(p,1.44),point(q,1.44),0.17,3.08);
      if (!far) d.bar(steel,point(p,0),point(p,3.07),0.19);
    }
  }
}

const sites = [
  ["eagle-street-works", "Eagle Street construction site", "w683644801", [164,-27], riverWorks,
    "The work area is between Eagle Street and City Reach Boardwalk on OpenStreetMap. The low concrete core, columns, scaffolding, cranes and fence are estimates from photos by jernejk. No planned towers are shown."],
  ["kangaroo-point-mast", "Kangaroo Point Bridge mast", "w1358506442", [330,-319.5], mast,
    "The bays follow the bridge outline on OpenStreetMap. The four tapered legs, crosshead, gold panels and forked pier are estimated from the bridge sources and photos by jernejk."],
  ["riverside-plaza", "Riverside plaza", "w683644799", [265,516], plaza,
    "The park edges and paths follow OpenStreetMap. The paving, planters, lamps, railings and colours are estimated from street photos."],
  ["creek-street-walk", "Creek Street footpath", "w583696422", [16,178], creek,
    "The footpaths and lane follow OpenStreetMap. Their widths and paving colours are estimated from street photos."],
  ["eagle-street-steps", "Eagle Street steps", "w1253619586", [162,371], eagle,
    "The footpath follows OpenStreetMap. The paving, steps, planting and ceiling above them are estimated from street photos."],
  ["adelaide-street-paving", "Adelaide Street paving", "w992657747", [145,508], adelaide,
    "The footpath and building line follow OpenStreetMap. The paving and planter are estimated from street photos."],
  ["howard-street-garden", "Howard Street garden wall", "w1067437170", [342,643], howard,
    "The wall follows the mapped footpath. The height, hedge and colours are estimated from street photos."],
  ["queen-street-river-walk", "Queen Street river walk", "w1067437171", [250,483], queen,
    "The wall follows OpenStreetMap. The paving, stone courses, rails, flat soffit and planting are estimated from street photos."],
];
for (const [id, name, building, [x, y], draw, notes] of sites) {
  if (only.length && !only.includes(id)) continue;
  const at = Object.values(map.from([2 * x, 2 * y])).map(v => round(v * 1e6) / 1e6);
  const [east, north] = map.exact({ lat: at[0], lon: at[1] });
  const foot = round(ground([east, north]) * 10) / 10;
  const file = join(folder, id + ".glb"), plain = join(folder, id + "-far.glb");
  for (const far of [true, false]) {
    const d = london();
    draw(d, far);
    d.move(-east / 2, -foot, north / 2);
    writeFileSync(far ? plain : file, d.save());
  }
  if (!process.env.DRAW_ONLY) await addLandmark(place, file,
    { id, name, building, at, plain, notes, source, by: "jernejk", license: "MIT", land: true, open: true, paving: true, terrainFit: true }, console.log);
}
