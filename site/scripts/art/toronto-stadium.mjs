// Original SkyDome model. From the OpenStreetMap footprint and field alignment,
// the Blue Jays' current field dimensions, and IIBEC's open-roof section.
// Run: node site/scripts/art/toronto-stadium.mjs --install places/ca/toronto
// After remaking the map: node site/scripts/art/toronto-stadium.mjs --reseat places/ca/toronto
// Or export: node site/scripts/art/toronto-stadium.mjs OUT.glb GROUND_METERS [FAR.glb]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { ShapeUtils, Vector2 } from "three";
import { checkModel, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { addBaseballPlayers } from "./toronto-baseball.mjs";
import { along, cross, dot, glb, mix, rect, shape, sub } from "./tools.mjs";

export const CENTER = [43.641560, -79.389150];
// The pitch is below the coarse ground model. An estimated absolute height
// keeps both the pitch and the roof in place when the surrounding terrain changes.
export const FIELD = 77.5;
const HOME = 71.1;
const TURN = -15;
const FOUNDATION = -2;
const ID = "rogers-centre";
const BUILDING = "w7969701";
const SOURCE = "https://www.openstreetmap.org/way/7969701";
const { PI, cos, sin, sqrt, abs, hypot } = Math;
const rad = (d) => d * PI / 180;
const samples = (n, f) => Array.from({ length: n }, (_, i) => f(i, n));
const edges = (ring, f) => ring.forEach((a, i) => f(a, ring[(i + 1) % ring.length], i));

const CONCRETE = "paint #bcbcc0";
const LEDGE = "paint #d6d8dc";
const ROOF = "paint #eef0f3";
const ROOF_EDGE = "paint #b2bcc8";
const SEATS = ["paint #4468a0", "paint #4d73ad", "paint #395f98"];
const RETAINING = "paint #2a476c";
const GRASS = ["plain #507844", "plain #618748"];
const DIRT = "plain #a96342";
const TRACK = "plain #915c47";
const MARK = "paint #f3f0dc";
const YELLOW = "paint #e9bb42";

const trianglesOf = (s) => [...s.sets.values()].reduce((n, p) => n + p.length / 9, 0);

// Roof and field share the measured NNW axis. Coordinates here are across,
// height over the playing surface, and along the axis toward home plate.
function position([x, y, z], height = 0) {
  const c = cos(rad(TURN));
  const s = sin(rad(TURN));
  return [x * c - z * s, y + height, x * s + z * c];
}

// Angle from home down the center-field line, distance in feet, fence height in meters.
const WALL = [
  [-45, 328, 4.37], [-34, 368, 3.40], [-20, 381, 3.89], [0, 400, 2.44],
  [20, 372, 3.28], [34, 359, 4.37], [45, 328, 3.84],
];

function fenceAt(angle) {
  const distance = along(WALL.map(([a, d]) => [a, d]), angle) * 0.3048;
  return [sin(rad(angle)) * distance, HOME - cos(rad(angle)) * distance];
}

const fieldEdge = [
  ...samples(19, (i) => fenceAt(-45 + 5 * i)),
  [65, 15], [58, 29], [47, 45], [35, 61], [25, 72],
  [16, 80], [9, 84], [0, 86], [-9, 84], [-16, 80], [-25, 72],
  [-35, 61], [-47, 45], [-58, 29], [-65, 15],
];

const BOWL_CENTER = 9;
const ellipse = (a, x, z) => [sin(a) * x, BOWL_CENTER - cos(a) * z];

function rayHit(a) {
  const x = sin(a);
  const z = -cos(a);
  let nearest = Infinity;
  edges(fieldEdge, ([px, pz], [qx, qz]) => {
    const dx = qx - px;
    const dz = qz - pz;
    const det = x * dz - z * dx;
    if (abs(det) < 0.0001) return;
    const distance = (px * dz - (pz - BOWL_CENTER) * dx) / det;
    const across = (px * z - (pz - BOWL_CENTER) * x) / det;
    if (distance > 0 && across >= 0 && across <= 1) nearest = Math.min(nearest, distance);
  });
  return nearest;
}

function bowlAt(a, t, y) {
  const [x, z] = ellipse(a, 104, 96);
  const r = rayHit(a);
  return [mix(sin(a) * r, x, t), y, mix(BOWL_CENTER - cos(a) * r, z, t)];
}

export function stadiumPit() {
  const meters = 111_320;
  const east = meters * cos(rad(CENTER[0]));
  const edge = samples(48, (i) => {
    const a = i * 2 * PI / 48;
    const [x, , z] = position(bowlAt(a, 0.87, 0));
    return [CENTER[0] - z / meters, CENTER[1] + x / east].map((v) => Number(v.toFixed(7)));
  });
  return { name: "Rogers Centre playing field", edge, floor: [edge.map((p) => [...p, FIELD - 0.12])] };
}

function geometry(far = false) {
  const s = shape();
  const up = [0, 1, 0];
  // Keep each field color on its own height step in the phone and distant meshes.
  const dirtHeight = far ? 0.1 : 0.045;
  const diamondHeight = far ? 0.2 : 0.09;
  const markHeight = far ? 0.3 : 0.13;
  function face(material, points, normal) {
    const [a, b, c] = points;
    const ring = dot(cross(sub(b, a), sub(c, a)), normal) >= 0 ? points : [...points].reverse();
    for (let i = 1; i < ring.length - 1; i++) s.tri(material, ring[0], ring[i], ring[i + 1]);
  }
  const flat = (m, ring, y) => {
    const points = ring.map(([x, z]) => new Vector2(x, z));
    for (const t of ShapeUtils.triangulateShape(points, [])) face(m, t.map((i) => [points[i].x, y, points[i].y]), up);
  };
  const slab = (m, x0, x1, z0, z1, y) => face(m, rect((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y), up);
  const strip = (m, [ax, az], [bx, bz], y, width) => {
    const d = hypot(bx - ax, bz - az);
    const dx = (bz - az) * width / d / 2;
    const dz = (ax - bx) * width / d / 2;
    face(m, [[ax - dx, y, az - dz], [bx - dx, y, bz - dz], [bx + dx, y, bz + dz], [ax + dx, y, az + dz]], up);
  };
  const round = (r, x, z, n = 32) => samples(n, (i) => [x + r * cos(i * 2 * PI / n), z + r * sin(i * 2 * PI / n)]);
  function clipX(ring, x, sign) {
    const result = [];
    edges(ring, (a, b) => {
      const insideA = (a[0] - x) * sign >= 0;
      const insideB = (b[0] - x) * sign >= 0;
      if (insideA) result.push(a);
      if (insideA !== insideB) result.push([x, mix(a[1], b[1], (x - a[0]) / (b[0] - a[0]))]);
    });
    return result;
  }

  // Playing surface and warning track. The stripes are cut to the same boundary,
  // so the field closes cleanly under the padded fence and the new benches.
  flat(TRACK, fieldEdge, far ? -0.12 : -0.045);
  const turfEdge = fieldEdge.map(([x, z]) => [x * 0.945, mix(BOWL_CENTER, z, 0.935)]);
  for (let i = -9; i < 9; i++) {
    const stripEdge = clipX(clipX(turfEdge, i * 8.2, 1), (i + 1) * 8.2, -1);
    if (stripEdge.length >= 3) flat(GRASS[(i + 10) % 2], stripEdge, 0);
  }

  // Continuous dirt infield, with a grass diamond inside it. The outside arc
  // is measured from the pitcher's mound instead of the center of the field.
  const infield = [
    ...samples(23, (i) => {
      const a = rad(-66 + i * 6);
      return [sin(a) * 29, HOME - 18.44 - cos(a) * 29];
    }),
    [12, HOME - 5.4], [5.4, HOME + 3.7], [2.5, HOME + 5.5],
    [-2.5, HOME + 5.5], [-5.4, HOME + 3.7], [-12, HOME - 5.4],
  ];
  flat(DIRT, infield, dirtHeight);
  const diamond = 19.397;
  flat(GRASS[0], [[0, HOME - 4.4], [-15.1, HOME - diamond], [0, HOME - 34.25], [15.1, HOME - diamond]], diamondHeight);
  const mound = HOME - 18.75;
  const moundRings = [round(2.75, 0, mound), round(2.05, 0, mound), round(0.78, 0, mound)];
  const moundHeight = far ? [0.2, 0.3, 0.32] : [0.095, 0.16, 0.24];
  for (const [i, y] of moundHeight.slice(0, -1).entries()) {
    edges(moundRings[i], (a, b, k) => {
      const next = moundRings[i + 1];
      const c = next[(k + 1) % next.length];
      const d = next[k];
      const top = moundHeight[i + 1];
      face(DIRT, [[a[0], y, a[1]], [b[0], y, b[1]], [c[0], top, c[1]], [d[0], top, d[1]]], up);
    });
  }
  flat(DIRT, moundRings[2], moundHeight.at(-1));
  slab(MARK, -0.305, 0.305, HOME - 18.52, HOME - 18.37, far ? 0.4 : 0.27);
  flat(MARK, [[0, HOME + 0.26], [-0.216, HOME + 0.044], [-0.216, HOME - 0.172], [0.216, HOME - 0.172], [0.216, HOME + 0.044]], markHeight);
  for (const [x, z] of [[-diamond, HOME - diamond], [0, HOME - 2 * diamond], [diamond, HOME - diamond]]) {
    flat(MARK, [[x - 0.31, z], [x, z - 0.31], [x + 0.31, z], [x, z + 0.31]], markHeight);
  }
  for (const side of [-1, 1]) {
    const pole = fenceAt(45 * side);
    strip(MARK, [side * 0.22, HOME - 0.22], pole, markHeight, 0.15);
    const box = [[0.35, -1.06], [1.55, -1.06], [1.55, 0.78], [0.35, 0.78]].map(([x, z]) => [x * side, HOME + z]);
    edges(box, (a, b) => strip(MARK, a, b, markHeight, 0.055));
    for (const z of [HOME - 20, HOME - 24]) strip(MARK, [side * 33, z], [side * 34, z + 1], markHeight, 0.09);
    const [x, z] = pole;
    s.bar(YELLOW, [x, 0, z], [x, 21, z], 0.24);
    const net = [x + side * 1.25, 0, z + 1.18];
    for (const y of [5.5, 8.5, 11.5, 14.5, 17.5, 20.5]) {
      s.bar(YELLOW, [x, y, z], [net[0], y, net[2]], 0.12);
    }
    s.bar(YELLOW, [net[0], 5.5, net[2]], [net[0], 20.5, net[2]], 0.12);
  }

  const fieldTriangles = trianglesOf(s);
  // A plain padded perimeter follows the measured field dimensions.
  const wallHeight = WALL.map(([a, , height]) => [a, height]);
  edges(fieldEdge, ([x, z], [xx, zz], i) => {
    const h = i < 18 ? along(wallHeight, -45 + i * 5) : 1.8;
    const j = i < 18 ? along(wallHeight, -40 + i * 5) : 1.8;
    const normal = [-(x + xx), 0, 2 * BOWL_CENTER - z - zz];
    face(RETAINING, [[x, -0.03, z], [xx, -0.03, zz], [xx, j, zz], [x, h, z]], normal);
  });

  // The building is an abstract concrete shell with three wide, blue steps.
  // Keep the north end low underneath the roof storage area.
  const sections = 32;
  const bowl = samples(sections, (i) => i * 2 * PI / sections);
  const profile = [[0.015, 2.4], [0.33, 11.4], [0.66, 22.8], [1, 37.9]];
  const seatHeight = (a, h) => h * (1 - 0.26 * Math.max(0, cos(a)) ** 2);
  const at = (a, t, h) => bowlAt(a, t, seatHeight(a, h));
  const shell = (a, h) => {
    const [x, z] = ellipse(a, 108, 108);
    return [x, h, z - 5];
  };
  edges(bowl, (a, b, i) => {
    if (i === sections - 1) b += 2 * PI;
    const n = [sin((a + b) / 2), 0, -cos((a + b) / 2)];
    const inner = [-n[0], 0, -n[2]];
    for (const [tier, [t0, h0]] of profile.slice(0, -1).entries()) {
      const [t1, h1] = profile[tier + 1];
      face(SEATS[tier], [at(a, t0, h0), at(b, t0, h0), at(b, t1, h0), at(a, t1, h0)], up);
      face(RETAINING, [at(a, t1, h0), at(b, t1, h0), at(b, t1, h1), at(a, t1, h1)], inner);
    }
    const shellTop = 34;
    face(CONCRETE, [shell(a, FOUNDATION), shell(b, FOUNDATION), shell(b, shellTop), shell(a, shellTop)], n);
    face(LEDGE, [shell(a, shellTop), shell(b, shellTop), at(b, 1, 37.9), at(a, 1, 37.9)], up);
  });

  // Four broad surfaces form the parked roof: two curved end panels
  // and two vaults. All are north of the infield in the open position.
  const panels = [
    { half: 93, front: -51, back: -108, eave: 40, rise: 27, dome: true },
    { half: 98, front: -44, back: -103, eave: 42, rise: 33, dome: true },
    { half: 103, front: -36, back: -90, eave: 43, rise: 38, dome: false },
    { half: 108, front: -26, back: -91, eave: 44.95, rise: 41, dome: false },
  ];
  const roofAcross = samples(13, (i) => -1 + i / 6);
  for (const { half, front, back, eave, rise, dome } of panels) {
    const spot = (u, v, down = 0) => {
      const arch = sqrt(Math.max(0, 1 - u * u));
      const reach = dome ? mix(front - 2, back, arch) : back;
      const crown = dome ? 1 - 0.84 * v * v : 1 - 0.05 * v * v;
      return [u * half, eave + rise * arch * crown - down, mix(front, reach, v)];
    };
    for (let i = 0; i < roofAcross.length - 1; i++) {
      const u = roofAcross[i];
      const v = roofAcross[i + 1];
      const depth = dome ? [0, 0.5, 1] : [0, 1];
      for (let j = 0; j < depth.length - 1; j++) {
        const a = depth[j];
        const b = depth[j + 1];
        face(ROOF, [spot(u, a), spot(v, a), spot(v, b), spot(u, b)], up);
      }
      face(ROOF_EDGE, [spot(u, 0), spot(v, 0), spot(v, 0, 1.6), spot(u, 0, 1.6)], [0, 0, 1]);
    }
  }
  for (const side of [-1, 1]) s.box(CONCRETE, side * 100, -59, 12, 67, 6, 44);
  s.architectureTriangles = trianglesOf(s) - fieldTriangles;
  return s;
}

function place(s, ground) {
  for (const p of s.sets.values()) {
    for (let i = 0; i < p.length; i += 3) {
      [p[i], p[i + 1], p[i + 2]] = position(p.slice(i, i + 3), FIELD - ground);
    }
  }
  return s;
}

function withPlayers() {
  const s = geometry();
  const players = shape();
  addBaseballPlayers(players);
  for (const [material, vertices] of players.sets) {
    const group = s.sets.get(material) ?? [];
    for (let i = 0; i < vertices.length; i += 3) group.push(vertices[i], vertices[i + 1], vertices[i + 2] + HOME);
    s.sets.set(material, group);
  }
  return s;
}

const read = (file) => JSON.parse(readFileSync(file, "utf8"));

function anchorOf(folder) {
  const { center, id } = read(join(folder, "place.json"));
  const { hills } = read(join(folder, "scene.json"));
  if (id !== "ca/toronto" || !hills) throw new Error("Use a built Toronto folder with a ground grid.");
  const at = project(center).to({ lat: CENTER[0], lon: CENTER[1] });
  return Math.round(10 * groundFrom(hills)(at)) / 10 + (hills.low ?? 0);
}

function putModel(folder, model) {
  const config = join(folder, "place.json");
  const map = join(folder, "scene.json");
  const scene = read(map);
  const place = read(config);
  const outlines = outlinesOf(scene);
  if (!outlines.has(BUILDING)) outlines.set(BUILDING, []);
  const bad = checkModel(model, `${ID}.json`, { center: place.center, reach: scene.reach, outlines });
  if (bad.length) throw new Error(bad.join("\n"));
  mkdirSync(join(folder, "models"), { recursive: true });
  saveModel(folder, model);
  writeFileSync(map, JSON.stringify(addToScene(scene, model, place.center)));
  const pit = stadiumPit();
  place.pits = [...(place.pits ?? []).filter((p) => p.name !== pit.name), pit];
  if (!place.sources.some((s) => s.url === SOURCE)) {
    place.sources.push({ name: "OpenStreetMap contributors", license: "ODbL-1.0", url: SOURCE, used: "Outline of Rogers Centre" });
  }
  writeFileSync(config, `${JSON.stringify(place, null, 2)}\n`);
}

async function install(folder) {
  const ground = anchorOf(folder);
  const lite = await readGlb(glb(place(geometry(true), ground)));
  const far = await lightShape(lite.soup);
  const modelGeometry = withPlayers();
  const gltf = await readGlb(glb(place(modelGeometry, ground)));
  const near = await packNear(gltf.soup, gltf);
  const model = {
    id: ID, name: "Rogers Centre", building: BUILDING, by: "gdilla", at: CENTER,
    source: SOURCE, license: "ODbL-1.0", near: true, open: true, replaces: [],
    notes: "Original simplified massing of the stadium with its four roof panels parked at the north end. The field uses the Blue Jays' current dimensions and an estimated elevation. The posed players appear in the nearby models.",
    ...far,
  };
  const dir = join(folder, "near");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${ID}.bin`), near.full);
  writeFileSync(join(dir, `${ID}-small.bin`), near.small);
  putModel(folder, model);
  const farFaces = far.faces.reduce((n, group) => n + (group.length - 2) / 3, 0);
  console.log(`Rogers Centre: ${modelGeometry.architectureTriangles} source architecture triangles, ${farFaces} far triangles, ${near.faces} desktop (${Math.round(near.full.length / 1024)} KB) and ${near.smallFaces} mobile (${Math.round(near.small.length / 1024)} KB).`);
}

// A rebuild samples ground at a slightly different point in the grid. Move the
// model's vertical origins only. Triangles, colors and shading are still valid.
async function reseat(folder) {
  const ground = anchorOf(folder);
  const model = read(join(folder, "models", `${ID}.json`));
  const nextLow = Math.round((FIELD - ground + FOUNDATION) * 1000) / 1000;
  const files = ["", "-small"].map((suffix) => {
    const path = join(folder, "near", `${ID}${suffix}.bin`);
    const packed = gunzipSync(readFileSync(path));
    const end = 4 + packed.readUInt32LE(0);
    const header = JSON.parse(packed.subarray(4, end));
    return { path, payload: packed.subarray(end), header };
  });
  const previousLow = files[0].header.low[1];
  if (abs(previousLow - files[1].header.low[1]) > 0.001) {
    throw new Error("Desktop and mobile heights disagree. Rebuild the stadium with --install.");
  }
  if (nextLow !== previousLow) {
    for (const { path, payload, header } of files) {
      header.low[1] = nextLow;
      const data = Buffer.from(JSON.stringify(header));
      const length = Buffer.alloc(4);
      length.writeUInt32LE(data.length);
      writeFileSync(path, gzipSync(Buffer.concat([length, data, payload]), { level: 9 }));
    }
  }
  const lite = await readGlb(glb(place(geometry(true), ground)));
  putModel(folder, { ...model, ...await lightShape(lite.soup) });
  console.log(`Rogers Centre: ground ${ground.toFixed(1)} m, playing field ${FIELD.toFixed(1)} m.`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [out, ground, far] = process.argv.slice(2);
  if (out === "--install") {
    await install(ground);
  } else if (out === "--reseat") {
    await reseat(ground);
  } else {
    if (!out || !ground || !Number.isFinite(Number(ground))) {
      throw new Error("Usage: node site/scripts/art/toronto-stadium.mjs OUT.glb GROUND_METERS [FAR.glb]");
    }
    if (far) writeFileSync(far, glb(place(geometry(true), Number(ground))));
    const s = withPlayers();
    writeFileSync(out, glb(place(s, Number(ground))));
    console.log(`SkyDome: ${trianglesOf(s).toLocaleString("en")} triangles, ${s.architectureTriangles} in the stadium massing`);
  }
}
