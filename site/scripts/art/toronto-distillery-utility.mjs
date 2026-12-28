// Original models for the Distillery District. Run with the output directory
// for the two GLBs. Map anchors and source notes are in Toronto's SOURCES.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { glb, shape } from "./tools.mjs";

const output = process.argv[2] ?? ".cache/toronto-landmarks/distillery";
mkdirSync(output, { recursive: true });

const pumpAt = [43.649785, -79.359098];
const stackAt = [43.650683, -79.359240];
const meters = 111320;

function local(at, [lat, lon]) {
  return [(lon - at[1]) * meters * Math.cos(at[0] * Math.PI / 180), (at[0] - lat) * meters];
}

function frame(at, from, to) {
  const [ax, az] = local(at, from), [bx, bz] = local(at, to);
  const length = Math.hypot(bx - ax, bz - az);
  const east = (bx - ax) / length, south = (bz - az) / length;
  return { length, anchor: ([x, y, z]) => [x * east - z * south, y, x * south + z * east] };
}

function save(mesh, frame, id) {
  for (const points of mesh.sets.values()) {
    for (let i = 0; i < points.length; i += 3) {
      const [x, y, z] = frame.anchor(points.slice(i, i + 3));
      points[i] = x;
      points[i + 1] = y;
      points[i + 2] = z;
    }
  }
  writeFileSync(join(output, `${id}.glb`), glb(mesh));
}

// A wall's horizontal coordinate runs left to right from outside the building.
function facade(mesh, at) {
  const panel = (material, left, base, right, top, depth) => {
    mesh.quad(material, at(left, base, depth), at(right, base, depth), at(right, top, depth), at(left, top, depth));
  };
  const arch = (material, cx, spring, halfWidth, rise, thickness, depth) => {
    const curve = (a, offset) => at(cx + (halfWidth + offset) * Math.cos(a), spring + (rise + offset) * Math.sin(a), depth);
    for (let i = 0; i < 12; i++) {
      const start = i * Math.PI / 12, end = (i + 1) * Math.PI / 12;
      mesh.quad(material, curve(start, 0), curve(start, thickness), curve(end, thickness), curve(end, 0));
    }
  };
  return { at, panel, arch };
}

// Municipal building 5225 supplies the 6.168 m roof height. Its flat massing
// leaves out the pitch and recesses described and pictured in the HCD Study.
function pumpHouse() {
  const northWest = [43.6498221, -79.359212], southWest = [43.6497087, -79.3591632];
  const northEast = [43.6498628, -79.3590323];
  const axis = frame(pumpAt, northWest, southWest);
  const width = axis.length, depth = frame(pumpAt, northWest, northEast).length;
  const w = width / 2, d = depth / 2, eave = 3.73, ridge = 6.168;
  const mesh = shape();
  const brick = "brick #9a503a", trim = "brick #ab6048", inset = "brick #884732";
  const stone = "ashlar #a89d8a", slate = "metal #3f4542", seam = "metal #555b56";
  const green = "paint #254840", glass = "glass #263736";
  const front = facade(mesh, (x, y, z = 0) => [x, y, d + z]);
  const back = facade(mesh, (x, y, z = 0) => [-x, y, -d - z]);
  const sides = [
    facade(mesh, (x, y, z = 0) => [w + z, y, -x]),
    facade(mesh, (x, y, z = 0) => [-w - z, y, x]),
  ];

  function window(wall, x, y, span, height, isDoor = false) {
    const left = x - span / 2, right = x + span / 2, top = y + height;
    wall.panel(green, left, y, right, top, 0.02);
    wall.panel(glass, left + 0.10, y + (isDoor ? 1.45 : 0.10), right - 0.10, top - 0.10, 0.035);
    wall.panel(green, x - 0.045, y, x + 0.045, top, 0.05);
    const bar = top - height * 0.31;
    wall.panel(green, left, bar - 0.035, right, bar + 0.035, 0.05);
    wall.arch(trim, x, top - 0.02, span / 2, 0.11, 0.15, 0.04);
    if (!isDoor) wall.panel(stone, left - 0.12, y - 0.10, right + 0.12, y, 0.08);
  }

  // The Trinity elevation has four projecting piers, three recessed panels,
  // and the entrance in the south bay. The masonry remains behind the glass.
  mesh.box(brick, 0, 0, width, depth, 0.48, eave);
  mesh.box(stone, 0, -0.09, width + 0.08, depth - 0.10, 0, 0.48);
  front.panel(stone, -w, 0, w * 0.41, 0.48, 0.02);
  front.panel(stone, w * 0.80, 0, w, 0.48, 0.02);
  for (const x of [-w + 0.32, -w / 3, w / 3, w - 0.32]) {
    mesh.box(stone, x, d + 0.055, 0.67, 0.30, 0, 0.51);
    mesh.box(brick, x, d + 0.065, 0.59, 0.27, 0.51, eave - 0.35);
    mesh.box(trim, x, d + 0.07, 0.69, 0.32, eave - 0.44, eave - 0.34);
  }
  for (const x of [-width / 3, 0, width / 3]) {
    front.arch(trim, x, eave - 0.73, width / 6 - 0.35, 0.30, 0.13, 0.072);
    window(front, x, x > 1 ? 0.045 : 0.95, x > 1 ? 1.65 : 1.22, x > 1 ? 2.66 : 1.74, x > 1);
  }

  for (const wall of [front, back]) {
    mesh.tri(brick, wall.at(-w, eave), wall.at(w, eave), wall.at(0, ridge - 0.08));
    const rake = (x) => eave + (ridge - eave) * (1 - Math.abs(x) / w) - 0.22;
    for (const side of [-1, 1]) {
      mesh.bar(green, wall.at(0, ridge - 0.10, 0.12), wall.at(side * (w + 0.13), eave - 0.14, 0.12), 0.16, 0.15);
      for (let i = 1; i < 17; i++) {
        const x = side * w * i / 17, y = rake(x);
        wall.panel(trim, x - 0.093, y - 0.16, x + 0.093, y, 0.048);
      }
    }
  }
  window(front, 0, 4.17, 1.02, 1.20);
  for (const x of [-width / 3, width / 3]) {
    back.panel(inset, x - 0.80, 0.9, x + 0.80, 2.48, 0.014);
    back.arch(trim, x, 2.47, 0.80, 0.20, 0.15, 0.025);
  }
  for (const [i, wall] of sides.entries()) {
    wall.panel(green, -d - 0.09, eave - 0.19, d + 0.09, eave - 0.04, 0.09);
    for (const [bay, x] of [-depth / 3, 0, depth / 3].entries()) {
      if (bay === 1 && i === 0) {
        window(wall, x, 0.96, 0.94, 1.52);
        continue;
      }
      wall.panel(inset, x - 0.67, 0.95, x + 0.67, 2.52, 0.013);
      wall.arch(trim, x, 2.51, 0.67, 0.19, 0.13, 0.027);
      wall.panel(stone, x - 0.77, 0.87, x + 0.77, 0.95, 0.045);
    }
  }

  const roofDepth = d + 0.22, roofWidth = w + 0.18;
  const peak = [0, ridge, roofDepth], tail = [0, ridge, -roofDepth];
  mesh.quad(slate, peak, [roofWidth, eave, roofDepth], [roofWidth, eave, -roofDepth], tail);
  mesh.quad(slate, tail, [-roofWidth, eave, -roofDepth], [-roofWidth, eave, roofDepth], peak);
  for (const z of [-roofDepth, roofDepth]) {
    const wall = z > 0 ? front : back;
    mesh.quad(slate, wall.at(-roofWidth, eave - 0.17, 0.22), wall.at(0, ridge - 0.17, 0.22), wall.at(0, ridge, 0.22), wall.at(-roofWidth, eave, 0.22));
    mesh.quad(slate, wall.at(0, ridge - 0.17, 0.22), wall.at(roofWidth, eave - 0.17, 0.22), wall.at(roofWidth, eave, 0.22), wall.at(0, ridge, 0.22));
  }
  for (let z = -roofDepth + 0.45; z < roofDepth; z += 0.67) {
    for (const side of [-1, 1]) mesh.bar(seam, [side * 0.18, ridge - 0.044, z], [side * roofWidth, eave - 0.014, z], 0.025, 0.032);
  }
  save(mesh, axis, "distillery-pump-house");
}

// The City's building group 2782 puts the square shaft at 7.6 to 41 m above
// grade. Architectural details of the 1886 stack are from the HCD and Gibson.
function eastBoilerChimney() {
  const axis = frame(stackAt, [43.6506572, -79.3592582], [43.6506701, -79.3592041]);
  const mesh = shape(), width = axis.length, a = width / 2;
  const brick = "brick #817365", trim = "brick #91816e", weathered = "brick #766b61";
  const recess = "brick #534941", lead = "lead #5e6261", frameMetal = "metal #575652";

  mesh.box(brick, 0, 0, width, width, 0, 40.38);
  const walls = [
    facade(mesh, (x, y, z = 0) => [x, y, a + z]),
    facade(mesh, (x, y, z = 0) => [a + z, y, -x]),
    facade(mesh, (x, y, z = 0) => [-x, y, -a - z]),
    facade(mesh, (x, y, z = 0) => [-a - z, y, x]),
  ];
  for (const [i, wall] of walls.entries()) {
    for (const edge of [-1, 1]) {
      const x = edge * (a - 0.20);
      wall.panel(trim, x - 0.18, 8, x + 0.18, 40.54, 0.014);
    }
    if (i === 3) continue;
    wall.panel(recess, -0.48, 8.28, 0.48, 9.95, 0.017);
    wall.arch(trim, 0, 9.93, 0.48, 0.47, 0.20, 0.037);
    wall.panel(frameMetal, -0.51, 8.31, 0.51, 8.44, 0.033);
  }
  // Keep the flue visibly open at the top without adding protruding geometry.
  const cap = a + 0.10, flue = a - 0.32;
  for (let i = 0; i < 4; i++) {
    const rotate = ([x, y, z]) => [[x, y, z], [z, y, -x], [-x, y, -z], [-z, y, x]][i];
    const ledge = (material, span, bottom, top) => {
      mesh.quad(material, ...[[-span, bottom, span], [span, bottom, span], [span, top, span], [-span, top, span]].map(rotate));
    };
    ledge(weathered, a + 0.03, 39.85, 40.39);
    ledge(trim, a + 0.055, 40.38, 40.70);
    ledge(lead, cap, 40.69, 41);
    mesh.quad(lead, ...[[-cap, 41, cap], [cap, 41, cap], [flue, 41, flue], [-flue, 41, flue]].map(rotate));
    mesh.quad(recess, ...[[-flue, 40.58, flue], [-flue, 41, flue], [flue, 41, flue], [flue, 40.58, flue]].map(rotate));
  }
  mesh.box(recess, 0, 0, flue * 2, flue * 2, 40.56, 40.58);
  save(mesh, axis, "distillery-east-boiler-chimney");
}

pumpHouse();
eastBoilerChimney();
