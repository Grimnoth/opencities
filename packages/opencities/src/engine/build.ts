import * as THREE from "three";
import { flowers } from "./season.ts";
import { type Car, copyTraffic, fitBuses, joined, lanesOf, moveCars, type Road, type Rules } from "./traffic.ts";
import { kindOf, seedOf } from "./fleet-kinds.ts";
import { placement, spotOf } from "./lanes.ts";
import { buildLight, type Time } from "./light.ts";
import { skyPictures } from "./sky.ts";
import { BAY, bayOf, facadeOf, frontOf, pairs, rollOf } from "./facades.ts";
import { bounds, compact, cornersOf, letGo } from "./corners.ts";
import { CONTRIBUTED, flatten } from "./data.ts";
import { type Part, partGeometry } from "./parts.ts";
import { buildDetail, type Extras } from "./detail.ts";
import { buildingSurfaces } from "./surfaces.ts";
import type { Piece } from "./explore/roofs.ts";
import { numbersOf, type Rows, type Spot } from "./squares.ts";
import { type Model, modelGeometry } from "./models.ts";
import { type Beam3, landmarkGeometry, type Taper } from "./landmarks.ts";
import { buildFalls, type Fall } from "./falls.ts";
import type { buildRails, Rails } from "./rails.ts";
import type { Gate } from "./gates.ts";
import { type Beyond, buildBeyond, buildHills, type Deck, type DeckPaths, decksOf, footing, type Ground, groundOf, type Hills, liningOf } from "./hills.ts";
import { sandOnIslands } from "./islets.ts";
import { buildingFragment, buildingVertex, carFragment, carVertex, FACADE, fallFragment, fallVertex, flatFragment, flatVertex, LIGHT, lightFragment, lightVertex, type Look, shadowFragment, shadowVertex, skyFragment, skyVertex } from "./shaders.ts";

/** Bare soil, young crops and lush ones. */
const FIELDS = ["#8a7a5c", "#8b9a55", "#5d8a3a"];

/** Coordinates are half meters: east, then north, from the place's center. */
export type SceneData = {
  /** Meters from the center to the edge of the map. */
  reach: number;
  /** The id is the building's permanent OpenStreetMap id, such as w123, or 0 when it has none. */
  buildings: [id: string | 0, height: number, ...ring: number[]][];
  stadiums: [height: number, ...ring: number[]][];
  /** Real sections of some buildings, which take the place of their plain blocks. */
  parts?: Part[];
  roads: [width: number, ...line: number[]][];
  green: number[][];
  /** Plots of farmland, by how green they are: 0 is bare soil, 1 young crops, 2 lush ones. */
  fields?: [shade: number, ...ring: number[]][];
  water: number[][];
  /** Set only where the sea is in view: everything outside it is water. */
  land: number[][];
  piers: number[][];
  /** Sandy beaches. Left out where the map has none. */
  sand?: number[][];
  /** Land inside rivers and lakes. */
  islands: number[][];
  /** Set only where the ground isn't flat. Building heights then count from the ground under each one. */
  hills?: Hills;
  /** The mountains around a park, too far to visit. Heights count from the same zero as the hills. */
  beyond?: Beyond;
  falls?: Fall[];
  /** Named peaks: name, east, north, meters above the sea, and how many Wikipedias know it. */
  peaks?: [name: string, x: number, y: number, up: number, known?: number][];
  /** Bridges and raised freeways, for cities with hills. */
  decks?: Deck[];
  /** Paved ground that a landmark's own model draws, for people to walk on. Written like `decks`. */
  floors?: Deck[];
  /** What each raised path is for, by its place in `decks`. */
  deckPaths?: DeckPaths;
  /** One color for the sides of each deck, or "" for concrete. */
  deckColors?: string[];
  /** Which raised roads are ramps of earth, solid down to the ground. */
  banks?: number[];
  /** Which of the main roads, and of the raised ones, are one-way. Their lines run the way the traffic goes. Places built before this have none. */
  oneWay?: { roads: number[]; decks: number[] };
  /** What holds up the others, each as [east, north, height of the road, direction, width of the road]. */
  posts?: number[][];
  /** Landmarks redrawn from a laser scan. */
  tapers?: Taper[];
  beams?: Beam3[];
  /** Buildings with their true walls and roofs, which take the place of their blocks. */
  models?: Model[];
  /** Where the blocks they replaced stood in the list, so every other block keeps its facade. */
  gone?: number[];
  /** Buildings from this one on are small houses joined into blocks. */
  joinedFrom?: number;
  /** No sea nearby, so the country beyond the map's edge is drawn as land. */
  inland?: boolean;
};

const UP = [0, 1, 0];
const isBowl = ([height]: number[]) => height > 15;
const fieldOf = (ring: THREE.Vector2[]) => {
  const middle = ring.reduce((m, p) => m.add(p), new THREE.Vector2()).divideScalar(ring.length);
  return ring.map((p) => p.clone().lerp(middle, 0.4));
};

const holds = (ring: THREE.Vector2[], x: number, y: number) => {
  let inside = false;
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside; });
  return inside;
};
/** Small rooftop units are drawn only this close to the center, in meters. */
const UNITS_WITHIN = 1600;

export type Known = (id: string | 0) => number;

export function buildingGeometry(data: Pick<SceneData, "buildings" | "stadiums" | "gone" | "joinedFrom">, ground: Ground, known: Known, look?: Look, numbers = numbersOf(data.buildings.length, data.gone), localRoofs = false, packed = false) {
  let foot = 0;
  const all = cornersOf({ position: 3, normal: 3, aWall: 2, aBuild: 4 });
  type About = readonly [seed: number, kind: number, facade: number, height: number];
  const put = (x: number, y: number, z: number, n: readonly number[], u: number, v: number, about: About, back?: number) => all.put(x, y + foot, z, n[0], n[1], n[2], u, v, about, undefined, back);
  /** An upright wall between two corners, as two triangles. */
  const wall = (ax: number, az: number, bx: number, bz: number, low: number, high: number, nx: number, nz: number, from: number, to: number, down: number, up: number, about: About) => {
    low += foot;
    high += foot;
    const first = all.put(ax, low, az, nx, 0, nz, from, down, about);
    all.put(bx, low, bz, nx, 0, nz, to, down, about);
    const across = all.put(bx, high, bz, nx, 0, nz, to, up, about);
    all.again(first);
    all.again(across);
    all.put(ax, high, az, nx, 0, nz, from, up, about);
  };
  /** A box on a roof, turned to line up with the building. */
  const box = (cx: number, cy: number, along: THREE.Vector2, long: number, deep: number, from: number, high: number, about: About) => {
    const corner = (i: number, j: number) => [cx + (along.x * i * long - along.y * j * deep) / 2, cy + (along.y * i * long + along.x * j * deep) / 2];
    const c = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    c.forEach((a, i) => {
      const b = c[(i + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      wall(a[0], -a[1], b[0], -b[1], from, from + high, (b[1] - a[1]) / len, (b[0] - a[0]) / len, 0, len, 0, high, about);
    });
    for (const i of [0, 1, 2, 0, 2, 3]) put(c[i][0], from + high, -c[i][1], [0, 1, 0], 0, -1, about);
  };
  data.buildings.forEach(([id, height, ...flat], nth) => {
    const index = numbers[nth];
    const ring = pairs(flat);
    const under = footing(ground, ring), h = height / 2 + under.rise;
    foot = under.foot;
    const k = known(id);
    const s = (index * 7.31) % 97;
    const facade = facadeOf(height / 2, rollOf(index, 1), look?.glass), about = [s, k, facade, h] as const;
    const bay = bayOf(facade, k, height / 2, s, look?.front);
    // Each long wall holds a whole number of windows. Short pieces of a curve share them.
    let bays = 0;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      const len = a.distanceTo(b);
      const whole = len > bay * 1.5, from = whole ? Math.ceil(bays) : bays;
      const to = from + (whole ? Math.round(len / bay) : len / bay);
      wall(a.x, -a.y, b.x, -b.y, 0, h, (b.y - a.y) / len, (b.x - a.x) / len, from, to, 0, h, about);
      bays = to;
    });
    // Most flat roofs sit a little below the top of the wall.
    const deck = h > 7 ? h - 1 : h;
    all.cover(THREE.ShapeUtils.triangulateShape(ring, []), (i) => put(ring[i].x, deck, -ring[i].y, UP, 0, -1, about, ring.length));

    // Lift housings and air handlers, sized to the roof and kept inside its edge.
    const area = Math.abs(THREE.ShapeUtils.area(ring));
    if (h <= 7 || area < 260 || index >= (data.joinedFrom ?? Infinity)) return;
    let along = new THREE.Vector2(1, 0), longest = 0;
    ring.forEach((a, i) => { const d = ring[(i + 1) % ring.length].clone().sub(a); if (d.length() > longest) { longest = d.length(); along = d.normalize(); } });
    const xs = ring.map((p) => p.x), ys = ring.map((p) => p.y), left = Math.min(...xs), low = Math.min(...ys), wide = Math.max(...xs) - left, deep = Math.max(...ys) - low;
    const fits = (x: number, y: number, a: number, b: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]].every(([i, j]) => holds(ring, x + (along.x * i * a - along.y * j * b) / 2, y + (along.y * i * a + along.x * j * b) / 2));
    const plant = [s, k, FACADE.plant, h] as const;
    const size = Math.sqrt(area), cx = ring.reduce((n, p) => n + p.x, 0) / ring.length, cy = ring.reduce((n, p) => n + p.y, 0) / ring.length;
    const main = [Math.min(34, size * (0.34 + 0.2 * rollOf(index, 2))), Math.min(20, size * (0.2 + 0.14 * rollOf(index, 3)))];
    const housed = fits(cx, cy, main[0] + 3, main[1] + 3);
    if (housed) box(cx, cy, along, main[0], main[1], deck, h > 60 ? 5.5 : 3.6, plant);
    if (!localRoofs && Math.hypot(cx, cy) > UNITS_WITHIN) return;
    const units = Math.min(9, Math.round(area / 260));
    for (let i = 0; i < units; i++) {
      const x = left + wide * rollOf(index, 10 + i), y = low + deep * rollOf(index, 30 + i), a = 2.4 + 3 * rollOf(index, 50 + i), b = 2 + 1.6 * rollOf(index, 70 + i);
      if (fits(x, y, a + 2.4, b + 2.4) && !(housed && Math.hypot(x - cx, y - cy) < (main[0] + a) / 2 + 1)) box(x, y, along, a, b, deck, 1.3 + rollOf(index, 90 + i), plant);
    }
  });
  // Stands: an outside wall, then seating that slopes down to the field.
  for (const [tall, ...flat] of data.stadiums.filter(isBowl)) {
    const ring = pairs(flat), under = footing(ground, ring), height = tall + under.rise;
    foot = under.foot;
    const inner = fieldOf(ring);
    ring.forEach((a, i) => {
      const j = (i + 1) % ring.length;
      const b = ring[j], len = a.distanceTo(b);
      if (len < 0.01) return;
      const out = [(b.y - a.y) / len, 0, (b.x - a.x) / len];
      const slope = [-out[0] * 0.4, 0.9, -out[2] * 0.4];
      for (const [p, y, u] of [[a, 0, 0], [b, 0, len], [b, height, len], [a, 0, 0], [b, height, len], [a, height, 0]] as const) put(p.x, y, -p.y, out, u / BAY[FACADE.piers], y, [11, 0, FACADE.piers, height]);
      for (const [p, y] of [[a, height], [b, height], [inner[j], 2 + under.rise], [a, height], [inner[j], 2 + under.rise], [inner[i], 2 + under.rise]] as const) put(p.x, y, -p.y, slope, 0, -1, [11, 0, FACADE.piers, height]);
    });
  }
  return all.done(packed);
}

export function flatGeometry(rings: THREE.Vector2[][]) {
  const position: number[] = [];
  for (const ring of rings) lay(ring, position);
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
}
const lay = (ring: THREE.Vector2[], position: number[]) => { for (const tri of THREE.ShapeUtils.triangulateShape(ring, [])) for (const i of tri) position.push(ring[i].x, 0, -ring[i].y); };
/** The same shape as `flatGeometry`, in short steps. A park as wide as Exmoor has 12,000 fields and woods, which froze the page for a third of a second. */
async function flatInSteps(rings: number[][], pause: () => Promise<void> | undefined) {
  const position: number[] = [];
  for (const ring of rings) { const wait = pause(); if (wait) await wait; lay(pairs(ring), position); }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
}

export function roadGeometry(roads: SceneData["roads"], sidewalks = false) {
  let count = 0;
  for (const road of roads) count += Math.max(0, (road.length - 3) >> 1);
  const position = new Float32Array(count * 18);
  let at = 0;
  for (const road of roads) {
    const width = sidewalks ? road[0] + (road[0] >= 9 ? 7 : 5) : road[0];
    for (let i = 1; i + 3 < road.length; i += 2) {
      const x = road[i] / 2, y = road[i + 1] / 2, u = road[i + 2] / 2, v = road[i + 3] / 2;
      const east = u - x, north = v - y, square = east * east + north * north;
      if (square < 0.01) continue;
      // Run each piece slightly long so bends have no gaps.
      const one = 1 / Math.sqrt(square), ex = east * one, ey = north * one;
      const alongX = ex * (width * 0.3), alongY = ey * (width * 0.3), sideX = -ey * (width / 2), sideY = ex * (width / 2);
      const px = x - alongX, py = y - alongY, qx = u + alongX, qy = v + alongY;
      position[at] = position[at + 9] = px - sideX;
      position[at + 2] = position[at + 11] = -(py - sideY);
      position[at + 3] = qx - sideX;
      position[at + 5] = -(qy - sideY);
      position[at + 6] = position[at + 12] = qx + sideX;
      position[at + 8] = position[at + 14] = -(qy + sideY);
      position[at + 15] = px + sideX;
      position[at + 17] = -(py + sideY);
      at += 18;
    }
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(position.subarray(0, at), 3));
}

/** A small car, in the same double size as the plain one: a body, a cabin that narrows toward the roof, and wheels. */
function carGeometry() {
  const position: number[] = [], quad = (a: number[], b: number[], c: number[], d: number[]) => position.push(...a, ...b, ...c, ...a, ...c, ...d);
  const block = (x0: number, z0: number, z1: number, y0: number, x2: number, z2: number, z3: number, y1: number) => {
    const low = [[-x0, y0, z0], [x0, y0, z0], [x0, y0, z1], [-x0, y0, z1]], top = [[-x2, y1, z2], [x2, y1, z2], [x2, y1, z3], [-x2, y1, z3]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(low[j], low[i], top[i], top[j]); }
    quad(top[3], top[2], top[1], top[0]);
  };
  block(1.82, -4.4, 4.4, 0.62, 1.82, -4.4, 4.4, 1.2);
  block(1.82, -4.4, 4.4, 1.2, 1.7, -4.2, 4.1, 1.72);
  block(1.62, -3.3, 2.3, 1.72, 1.3, -2.4, 0.9, 2.86);
  const solid = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  for (const x of [-1.62, 1.62]) for (const z of [-2.8, 2.8]) { const w = new THREE.CylinderGeometry(0.66, 0.66, 0.5, 14).rotateZ(Math.PI / 2).translate(x, 0.66, z).toNonIndexed(); position.push(...w.attributes.position.array); }
  solid.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  solid.computeVertexNormals();
  return solid;
}


function lights(count: number, scale: THREE.IUniform<number>, level: THREE.IUniform<number>, fade: THREE.IUniform<number> = { value: 1e9 }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(count), 1));
  const m = new THREE.ShaderMaterial({ vertexShader: lightVertex, fragmentShader: lightFragment, uniforms: { uScale: scale, uLevel: level, uFade: fade }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.renderOrder = 20;
  return p;
}

/** The ground, the sky, the streets and the traffic. Buildings, landmarks and raised roads come after, a square at a time. `rest` lets the page answer between the longer steps. */
export async function buildCity(data: SceneData, look: Look, extras: Extras & { stream?: boolean; country?: string }, rest: () => Promise<void>) {
  const scene = new THREE.Scene();
  const time = { value: 0 }, scale = { value: 1 }, ballpark = { value: 0.04 };
  const light = buildLight();
  const storm = { value: 0 }, snow = { value: 0 }, bloom = { value: Number(flowers(extras.blossoms, null)) }, merry = { value: 0 };
  /** What stands on each square, kept so that Christmas lights can be hung on it. */
  const homes: Rows[] = [];
  const tones = { value: ["#ff7a3d", "#ffc93c", "#5aa9ff", "#2fbf71"].map((c) => new THREE.Color(c)) }, helping = { value: 0 };
  let help = 0;
  const uFar = { value: 6000 };

  const pictures = skyPictures();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(40_000, 32, 16),
    new THREE.ShaderMaterial({ vertexShader: skyVertex, fragmentShader: skyFragment, uniforms: { ...light.uniforms, ...pictures.uniforms, uStorm: storm }, side: THREE.BackSide, depthWrite: false }),
  );
  sky.renderOrder = -10;
  scene.add(sky);

  const sun = { ...light.uniforms, uFar, uSnow: snow, uStorm: storm, uBloom: bloom, ...(extras.christmas && { uFestive: merry, uTime: time, uMiddle: { value: new THREE.Vector3(0, 0, 0) } }) };
  // The stencil lets each patch of ground darken only once, however many shadows cross it.
  const makeShadow = (vertexShader: string, geometry: THREE.BufferGeometry, uGrown = { value: 1 }) => {
    const shadow = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader: shadowFragment, uniforms: { ...light.uniforms, uStorm: storm, uFar, uGrown }, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp }));
    shadow.renderOrder = 6;
    return shadow;
  };
  const shadowOf = (vertexShader: string, geometry: THREE.BufferGeometry, uGrown: { value: number }) => {
    const shadow = makeShadow(vertexShader, geometry, uGrown);
    scene.add(shadow);
    return shadow;
  };
  /** Everything built: its shape, how to make it again, and what shows it. */
  type Standing = {
    make: () => THREE.BufferGeometry;
    solid: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    shadow?: ReturnType<typeof makeShadow>;
    box: THREE.Box3;
    model?: number;
    arrival?: { show: { value: number }; settled: THREE.ShaderMaterial };
    bytes: number;
  };
  const standing = new Set<Standing>(), mounted = new Set<() => void>();
  /** The landmarks whose light shape stands on the map, by their place in the list. */
  const landmarks = new Map<number, Standing["solid"]>(), hidden = new Set<number>();
  let closed = false, rails: Awaited<ReturnType<typeof buildRails>> | null = null;
  const ground = groundOf(data.hills), decks = data.decks ?? [];
  const detail = buildDetail({ ...extras, town: look.photo, open: look.open, conifers: look.conifers }, scene, () => Array.from(standing, (s) => s.solid.geometry), sun, ground, Boolean(data.hills), shadowOf);
  const extra = { defines: detail.defines, uniforms: detail.uniforms };

  // Flat layers are painted in order without depth, so they never flicker against each other.
  const flat = (geometry: THREE.BufferGeometry, color: string, order: number, water = 0, lamp = 0, edge?: string) => {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({ defines: { ...extra.defines, ...(edge && { EDGE: edge }), ...(color === LIGHT.sand && { SAND: 1 }), ...(data.hills?.level && { LEVEL: 1 }), ...(data.hills?.pits?.length && { SUNKEN: 1 }) }, vertexShader: flatVertex, fragmentShader: flatFragment, uniforms: { ...(data.hills?.level && sun), ...extra.uniforms, ...light.uniforms, uFar, uSnow: snow, uStorm: storm, uLamp: { value: lamp }, uColor: { value: new THREE.Color(color) }, uWater: { value: water }, uTime: time }, depthWrite: false, side: THREE.DoubleSide }),
    );
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh.material;
  };
  const coastal = !data.inland && data.land.length > 0, faded = look.fades && data.beyond ? data.beyond.half.toFixed(1) : undefined;
  flat(new THREE.PlaneGeometry(120_000, 120_000).rotateX(-Math.PI / 2), coastal ? LIGHT.water : (data.inland && look.wild) || look.ground, 0, coastal ? 1 : 0, 0, faded);
  const shore = coastal ? flat(flatGeometry(data.land.map(pairs)), look.ground, 1) : null;
  await rest();
  let hills: ReturnType<typeof buildHills> | null = null;
  const farms = FIELDS.map((color, k) => ({ color, rings: (data.fields ?? []).filter(([shade]) => shade === k).map(([, ...r]) => r) })).filter(({ rings }) => rings.length);
  if (data.hills) {
    let since = performance.now();
    const pause = () => (performance.now() - since > 25 ? rest().then(() => { since = performance.now(); }) : undefined);
    const layer = async (rings: number[][], color: string, over = false) => ({ geometry: await flatInSteps(rings, pause), color, ...(over && { over }) });
    const shores = async (rings: number[][] = []) => (rings.length ? [await layer(rings, LIGHT.sand, true)] : []);
    const paint = [await layer(data.land, look.ground), await layer(data.green, look.green, true)];
    for (const { rings, color } of farms) paint.push(await layer(rings, color, true));
    paint.push(...await shores(data.sand), await layer(data.water, LIGHT.water), await layer(data.islands, look.green), ...await shores(sandOnIslands(data.sand, data.islands)), await layer(data.piers, look.ground), { geometry: roadGeometry(data.roads), color: look.road, over: true }, await layer(data.stadiums.map(([, ...r]) => r), "#5f8746", true));
    // The layers and the ground each take a while on a phone, so the page gets a moment between them.
    await rest();
    // The sharper picture of the middle also has sidewalks, as wide as those that someone sees on foot.
    const WALK = "#b9b1a2", close = look.close ? { half: look.close, walk: WALK, paint: [...paint.slice(0, -2), { geometry: roadGeometry(data.roads, true), color: WALK, over: true }, ...paint.slice(-2)] } : undefined;
    hills = buildHills(data.hills, paint, { ...sun, ...extra.uniforms, uRoadColor: { value: new THREE.Color(look.road) } }, Boolean(data.beyond), Boolean(look.country), extras.stream, look.rock, close);
    scene.add(hills.mesh);
    // From low down, a rim of the flat land shows between the hills and the water. On a beach it is sand too.
    if (shore && hills.beaches) { shore.defines.SHORE = 1; Object.assign(shore.uniforms, hills.beaches); }
    if (data.hills?.tunnels) scene.add(liningOf(data.hills.tunnels.filter((t) => !t.bare)));
  }
  if (!data.hills || data.hills.level) {
    flat(flatGeometry(data.green.map(pairs)), look.green, 2);
    for (const { rings, color } of farms) flat(flatGeometry(rings.map(pairs)), color, 2.5);
    if (data.sand?.length) flat(flatGeometry(data.sand.map(pairs)), LIGHT.sand, 2.6);
    await rest();
    if (data.water.length) flat(flatGeometry(data.water.map(pairs)), LIGHT.water, 3, 1);
    if (data.islands.length) flat(flatGeometry(data.islands.map(pairs)), look.green, 3.2);
    const islets = sandOnIslands(data.sand, data.islands);
    if (islets.length) flat(flatGeometry(islets.map(pairs)), LIGHT.sand, 3.3);
    if (data.piers.length) flat(flatGeometry(data.piers.map(pairs)), look.ground, 3.5);
    flat(roadGeometry(data.roads), look.road, 4, 0, 1);
  }
  await rest();

  const past = data.beyond && data.hills ? buildBeyond(data.beyond, data.hills, ground, look.wild ?? look.green, sun, coastal, faded) : null;
  if (past) scene.add(past.mesh);
  if (data.falls?.length) scene.add(buildFalls(data.falls, ground, sun, time, scale));

  const colors = (list: string[]) => ({ value: list.map((c) => new THREE.Color(c)) });
  const hoursHere = { value: 0 }, lit = { ...light.uniforms, uHours: hoursHere, uFar, uSnow: snow, uStorm: storm, uTone: tones, uHelp: helping, uFront: frontOf(look), uWalls: colors(look.walls), uRoofs: colors(look.roofs) };
  const surfaces = buildingSurfaces();
  type Defines = { PAINT?: number; MODEL?: number; SURFACES?: number };
  // Decks and landmarks share the building programs but not the surface texture.
  const plain = { uSurfaces: { value: null }, uSurfacesReady: { value: false } };
  // Buildings that stand and buildings that fade in share one program. three.js would make a second one for NormalBlending, and here NoBlending looks the same.
  const paintOf = ({ PAINT, MODEL, SURFACES }: Defines, show = { value: 1 }) => {
    const material = new THREE.ShaderMaterial({
      defines: { PAINT: 1, ...(MODEL ? { MODEL: 1 } : { SURFACES: 1 }), ...extra.defines },
      vertexShader: buildingVertex, fragmentShader: buildingFragment,
      uniforms: { ...lit, ...extra.uniforms, ...(SURFACES ? surfaces.uniforms : plain), uPainted: { value: Boolean(PAINT) }, uShow: show },
      side: THREE.DoubleSide, transparent: show.value < 1, blending: show.value < 1 ? THREE.NormalBlending : THREE.NoBlending,
    });
    // Plain blocks have no paint buffer. Zero alpha means no recorded color.
    if (!PAINT) Object.assign(material.defaultAttributeValues, { aPaint: [0, 0, 0, 0] });
    return material;
  };
  const skins = new Map<string, THREE.ShaderMaterial>(), paintFor = (defines: Defines) => { const key = Object.keys(defines).join(), p = skins.get(key) ?? paintOf(defines); skins.set(key, p); return p; };
  // What buildings are drawn with, on a shape that shows nothing. The graphics chip can prepare it before the first building stands.
  const nothing = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(3), 3)), kinds: Defines[] = [{}, { PAINT: 1, MODEL: 1 }];
  const early = new THREE.Group();
  for (const defines of kinds) early.add(new THREE.Mesh(nothing, paintFor(defines)));
  if (!hills) early.add(makeShadow(shadowVertex, nothing));
  // Trees have a normal at each corner, which makes a program of its own.
  const leaf = nothing.clone().setAttribute("normal", new THREE.BufferAttribute(new Float32Array(3), 3));
  early.add(...detail.sample(leaf));
  /** Squares that just arrived, on their way to fully visible. */
  const arriving = new Set<Standing>();
  const compactOf = (g: THREE.BufferGeometry) => compact(bounds(g));
  const makeStanding = (make: Standing["make"], defines: Defines, fresh: boolean, measure: boolean, model?: number): Standing => {
    const geometry = make();
    let fade: THREE.ShaderMaterial | undefined;
    try {
      compactOf(geometry);
      const bytes = measure ? (geometry.index?.array.byteLength ?? 0)
        + Object.values(geometry.attributes).reduce((total, a) => total + a.array.byteLength, 0) : 0;
      letGo(geometry);
      const show = { value: 0 }, settled = paintFor(defines);
      if (fresh) fade = paintOf(defines, show);
      const solid = new THREE.Mesh(geometry, fade ?? settled);
      solid.renderOrder = 10;
      if (model !== undefined) solid.visible = !hidden.has(model);
      const own: Standing = { make, solid, box: geometry.boundingBox!.clone(), model, bytes };
      if (fresh) own.arrival = { show, settled };
      if (!hills) { own.shadow = makeShadow(shadowVertex, geometry); own.shadow.frustumCulled = false; }
      return own;
    } catch (error) {
      fade?.dispose();
      geometry.dispose();
      throw error;
    }
  };
  const putUp = (pieces: Standing[]) => {
    for (const { solid, shadow } of pieces) {
      scene.add(solid);
      if (shadow) scene.add(shadow);
    }
    for (const own of pieces) {
      standing.add(own);
      if (own.arrival) arriving.add(own);
      if (own.model !== undefined) {
        landmarks.set(own.model, own.solid);
        own.solid.visible = !hidden.has(own.model);
      }
    }
  };
  const takeDown = (own: Standing) => {
    standing.delete(own);
    arriving.delete(own);
    if (own.model !== undefined && landmarks.get(own.model) === own.solid) landmarks.delete(own.model);
    own.solid.removeFromParent();
    own.shadow?.removeFromParent();
    own.solid.geometry.dispose();
    own.shadow?.material.dispose();
    if (own.arrival) own.solid.material.dispose();
  };
  const stand = (make: Standing["make"], defines: Defines, fresh = false, model?: number) => {
    const own = makeStanding(make, defines, fresh, false, model);
    try {
      putUp([own]);
      return own;
    } catch (error) {
      takeDown(own);
      throw error;
    }
  };
  /** Shadows reach past what casts them, so each is skipped only when all of its shadow is out of view. */
  const castTo = new THREE.Vector3();
  const reachShadows = () => {
    const sun = light.uniforms.uSun.value as THREE.Vector3;
    if (hills || castTo.equals(sun)) return;
    castTo.copy(sun);
    for (const s of standing) spread(s);
  };
  const spread = ({ shadow, box }: Standing) => {
    if (!shadow) return;
    const all = box.clone(), k = box.max.y / castTo.y;
    all.min.y = 0;
    for (const x of [box.min.x, box.max.x]) for (const z of [box.min.z, box.max.z]) all.expandByPoint(new THREE.Vector3(x - castTo.x * k, 0, z - castTo.z * k));
    (shadow as THREE.Mesh & { boundingSphere?: THREE.Sphere }).boundingSphere = all.getBoundingSphere(new THREE.Sphere());
    shadow.frustumCulled = castTo.y > 0.01;
  };
  const deckShapes = decks.length ? decksOf(decks, look.road, data.deckColors, { ground, banks: data.banks ?? (data.posts && []), posts: data.posts, paths: data.deckPaths, floors: data.floors }) : null;

  /** A square full of detailed houses is built a few houses at a time, so a slow phone doesn't freeze. A house stays whole, because its sections share its footing. */
  const inTurn = (parts: Part[]) => {
    const out: Part[][] = [];
    for (let from = 0, to = 0; from < parts.length; from = to) {
      to = Math.min(from + 1500, parts.length);
      while (to < parts.length && parts[to][8] === parts[to - 1][8]) to++;
      out.push(parts.slice(from, to));
    }
    return out;
  };
  const squareSteps = (spot: Spot, rows: Rows, put: (make: Standing["make"], defines: Defines, model?: number) => void) => {
    const { b, p, t, m = [], x = [], k = {} } = rows;
    if (extras.christmas && !homes.includes(rows)) homes.push(rows);
    const known = (id: string | 0) => k[id] ?? 0;
    const steps: (() => void)[] = [], step = (make: Standing["make"], defines: Defines, model?: number) => steps.push(() => put(make, defines, model));
    const own = { ...data, stadiums: [], buildings: b.map(([, ...rest]) => rest as SceneData["buildings"][number]) }, numbers = b.map(([n]) => n), heavy = new Set(x.map(([group]) => group)), sections = [...p.filter((r) => !heavy.has(r[8])), ...t];
    if (b.length) step(() => buildingGeometry(own, ground, known, look, numbers, extras.stream, true), { SURFACES: 1 });
    for (const some of inTurn(sections)) step(() => partGeometry(some, known, ground, look, [], true), { PAINT: 1, SURFACES: 1 });
    // These stand alone, so their detailed version can take their place.
    for (const group of heavy) { const simple = p.filter((r) => r[8] === group); step(() => partGeometry(simple, known, ground, look), { PAINT: 1 }, group); }
    if (deckShapes && (spot.d || spot.o)) step(() => deckShapes(spot.d ?? [], spot.o ?? []), { PAINT: 1 });
    for (const [index, model] of m) step(() => modelGeometry([model], known, [index], true), { PAINT: 1, MODEL: 1 }, index);
    return steps;
  };

  // Stadiums: an open bowl, a field and floodlights.
  if (data.stadiums.length) {
    if (!hills || data.hills?.level) flat(flatGeometry(data.stadiums.map(([h, ...r]) => (isBowl([h]) ? fieldOf(pairs(r)) : pairs(r)))), "#5f8746", 5);
    const lamps: [number, number, number][] = [];
    for (const [height, ...flatRing] of data.stadiums) {
      const ring = pairs(flatRing);
      const around = ring.reduce((n, a, i) => n + a.distanceTo(ring[(i + 1) % ring.length]), 0);
      let next = 0, walked = 0;
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length];
        const len = a.distanceTo(b);
        for (; next < walked + len; next += around / 9) {
          const p = a.clone().lerp(b, (next - walked) / len);
          lamps.push([p.x, height + 9 + ground(p.x, -p.y), -p.y]);
        }
        walked += len;
      });
    }
    const flood = lights(lamps.length, scale, ballpark);
    lamps.forEach((p, i) => {
      flood.geometry.attributes.position.setXYZ(i, ...p);
      flood.geometry.attributes.aColor.setXYZ(i, 0.92, 0.95, 1);
      flood.geometry.attributes.aSize.setX(i, 46);
    });
    scene.add(flood);
  }

  // Street lamps on both sides of every street, nearest the center first. They are only drawn after dark.
  const spots: [x: number, y: number, z: number, wide: number][] = [], glow = { value: 0 };
  const nearest = (look.country ? [] : data.roads).map((road) => ({ road, away: Math.hypot(road[1], road[2]) })).sort((a, b) => a.away - b.away);
  for (const { road: [wide, ...line] } of nearest) {
    if (spots.length > (detail.small ? 7000 : 20000)) break;
    let next = 20, side = 1;
    for (let i = 0; i + 3 < line.length; i += 2) {
      const [ax, ay, bx, by] = [line[i] / 2, line[i + 1] / 2, line[i + 2] / 2, line[i + 3] / 2], long = Math.hypot(bx - ax, by - ay);
      for (; next < long; next += wide >= 11 ? 26 : 38) {
        const t = next / long, x = ax + (bx - ax) * t - ((by - ay) / long) * side * wide * 0.5, y = ay + (by - ay) * t + ((bx - ax) / long) * side * wide * 0.5;
        spots.push([x, ground(x, -y) + 8, -y, wide]);
        side = -side;
      }
      next -= long;
    }
  }
  // From the street, a lamp is a lamp, not a glow the size of a house.
  const bulb = { value: 1 };
  const lamps = lights(spots.length, bulb, glow, uFar);
  spots.forEach(([x, y, z, wide], i) => {
    lamps.geometry.attributes.position.setXYZ(i, x, y, z);
    lamps.geometry.attributes.aColor.setXYZ(i, 1, 0.66, 0.32);
    lamps.geometry.attributes.aSize.setX(i, wide >= 11 ? 17 : 13);
  });
  scene.add(lamps);

  await rest();

  // Christmas lights. Nobody downloads them before the first night with snow.
  let garlands: ReturnType<typeof import("./festive.ts").festive> | null = null, wished = 0;
  const hangUp = async () => {
    const [{ festive }, r] = await Promise.all([import("./festive.ts"), fetch(`${extras.base}/christmas.json`)]);
    if (!r.ok) throw new Error(`Christmas: ${r.status}`);
    const plan = (await r.json()) as import("./festive.ts").Christmas;
    if (closed) return;
    garlands = festive(plan, extras.christmas!, ground, { uFestive: merry, uFar, uTime: time, uScale: scale }, { squares: () => homes, posts: spots, roads: data.roads, small: detail.small });
    if (plan.center) { const [e, n] = flatten(extras.christmas!)(plan.center.at); (sun as Record<string, THREE.IUniform>).uMiddle.value.set(e / 2, -n / 2, plan.center.within); }
    scene.add(garlands.group);
  };

  // The shops that are open now. Nobody downloads their hours before the first night.
  let openNow: ReturnType<typeof import("./open.ts").openLights> | null = null, asked = 0, nudge = () => {}, getReady: (what: THREE.Object3D) => Promise<void> = async () => {};
  const lightUp = async () => {
    const [{ openLights }, r] = await Promise.all([import("./open.ts"), fetch(extras.hours!)]);
    if (!r.ok) throw new Error(`Opening hours: ${r.status}`);
    const file = (await r.json()) as import("./open.ts").Lights;
    if (closed) return;
    const lights = openLights(file, ground, { uNight: light.uniforms.uNight, uFar, uScale: scale });
    lights.follow();
    await getReady(lights.group);
    if (closed) return lights.dispose();
    openNow = lights;
    scene.add(openNow.group);
    nudge();
  };

  // Traffic on the main roads.
  const busy = (r: Road) => r[0] >= 9 && Math.hypot(r[1], r[2]) < 5000, single = new Set(data.oneWay?.roads), both = joined(data.roads.filter((r, i) => busy(r) && !single.has(i))), streets = [...both, ...joined(data.roads.filter((r, i) => busy(r) && single.has(i)), true)], routes = streets.map(([, ...r]) => pairs(r));
  /** The routes where all traffic goes one way. */
  const oneWay = new Set(routes.slice(both.length)), singleDecks = new Set(data.oneWay?.decks);
  const raised = new Map<THREE.Vector2[], number[]>(), widths = streets.map((s) => s[0]), country = extras.country ?? "";
  for (const [i, [w, ...line]] of decks.entries()) {
    if (data.deckPaths?.[i] && data.deckPaths[i] !== "lanes") continue;
    if (w < 9 || Math.hypot(line[0], line[1]) > 12_000) continue;
    const route = pairs(line.filter((_, i) => i % 3 < 2));
    raised.set(route, line.filter((_, i) => i % 3 === 2).map((up) => up / 2));
    routes.push(route);
    widths.push(w);
    if (singleDecks.has(i)) oneWay.add(route);
  }
  const cars: Car[] = [];
  const weights = routes.map((points) => points.slice(1).map((p, i) => p.distanceTo(points[i])));
  const totals = weights.map((w) => w.reduce((a, b) => a + b, 0));
  // A car starts its route again at the end. On a one-way piece this short, that would look like jumping back and forth.
  const room = totals.map((t, r) => (t < 100 && oneWay.has(routes[r]) ? 0 : t));
  const all = room.reduce((a, b) => a + b, 0);
  const wanted = Math.min(900, Math.round(all / 38));
  let random = 7;
  const rand = () => (random = (random * 16807) % 2147483647) / 2147483647;
  while (cars.length < wanted) {
    let pick = rand() * all;
    let r = 0;
    while (r < room.length - 1 && (pick > room[r] || !room[r])) pick -= room[r++];
    const at = rand() * totals[r], way = rand() > 0.5 ? 1 : -1, speed = 9 + rand() * 7, one = oneWay.has(routes[r]);
    const seed = seedOf(cars.length, r, at), kind = kindOf(country, (seed * 997) % 1, widths[r] >= 13 && totals[r] >= 400);
    cars.push({ points: routes[r], heights: raised.get(routes[r]), lengths: weights[r], total: totals[r], at, speed: one ? speed : way * speed, now: 9, route: r, ...(one && { lane: way }), kind, seed, rolled: 0, brake: 0 });
  }
  fitBuses(cars, country);
  // Real car proportions, in the scene's half meters.
  const body: THREE.BufferGeometry = new THREE.BoxGeometry(3.8, 3, 9).translate(0, 1.6, 0);
  const traffic = new THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>(body, new THREE.ShaderMaterial({ vertexShader: carVertex, fragmentShader: carFragment, uniforms: { ...light.uniforms, uFar } }), cars.length);
  traffic.frustumCulled = false;
  const paints = ["#f1f1ef", "#34363c", "#b8bcc3", "#8f2f28", "#3a557f"].map((c) => new THREE.Color(c));
  cars.forEach((_, i) => traffic.setColorAt(i, paints[i % paints.length]));
  const seat = new THREE.Object3D();
  let real = false;
  const near = { body: carGeometry(), paint: new THREE.ShaderMaterial({ defines: { CLOSE: 1 }, vertexShader: carVertex, fragmentShader: carFragment, uniforms: { ...light.uniforms, uFar } }) }, far = { body, paint: traffic.material };
  // High in the mountains there may be no road at all, and an empty list of cars can't be drawn.
  if (cars.length) scene.add(traffic);

  // Weather: streaks for rain, flakes for snow.
  const fall = (count: number, streak: boolean) => {
    const per = streak ? 2 : 1;
    const xyz = new Float32Array(count * per * 3), end = new Float32Array(count * per);
    for (let i = 0; i < count; i++) {
      const p = [(rand() - 0.5) * 1000, rand() * 320, (rand() - 0.5) * 1000];
      for (let k = 0; k < per; k++) {
        xyz.set(p, (i * per + k) * 3);
        end[i * per + k] = k;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(xyz, 3));
    g.setAttribute("aEnd", new THREE.BufferAttribute(end, 1));
    const level = { value: 0 };
    const m = new THREE.ShaderMaterial({ vertexShader: fallVertex, fragmentShader: fallFragment, uniforms: { uTime: time, uSpeed: { value: streak ? 260 : 26 }, uLength: { value: streak ? 13 : 0 }, uDrift: { value: streak ? 0 : 9 }, uScale: scale, uLevel: level, uRound: { value: streak ? 0 : 1 } }, transparent: true, depthWrite: false });
    const o = streak ? new THREE.LineSegments(g, m) : new THREE.Points(g, m);
    o.frustumCulled = false;
    o.renderOrder = 30;
    scene.add(o);
    return { o, level };
  };
  const rain = fall(5000, true), flakes = fall(6000, false);
  let weather: "rain" | "snow" | null = null, flowering = bloom.value;

  let rules: Rules | null = null, lanes: Car[][] = [], gates: Gate[][] | null = null;
  /** Where each car is, for people who bump into it. */
  const solid = cars.map(spotOf);
  let place: ReturnType<typeof placement> | undefined;
  let fleet: Awaited<ReturnType<typeof import("./explore/vehicles.ts").vehiclesOf>> | undefined, wanting = false, visit = 0;
  const leave = () => { visit++; wanting = false; fleet?.dispose(); fleet = undefined; };
  const loadFleet = async (url: string, turn: number) => {
    const { vehiclesOf } = await import("./explore/vehicles.ts");
    if (turn !== visit) return;
    const made = await vehiclesOf(scene, traffic, solid, light.uniforms, uFar, storm, detail.small, url);
    if (turn !== visit) made.dispose(); else fleet = made;
  };
  const drive = (dt: number) => {
    moveCars(cars, dt, rules, lanes, gates);
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      if (real) {
        const p = solid[i];
        place!(i, p, dt, rules?.who);
        seat.position.set(p.x, p.y, p.z);
        seat.rotation.set(-p.pitch, Math.atan2(p.sin, p.cos), 0, "YXZ");
        seat.scale.set(p.wide / 1.82, p.tall / 2.86, p.long / 4.5);
        seat.updateMatrix();
        traffic.setMatrixAt(i, seat.matrix);
        continue;
      }
      let rest = c.at, s = 0;
      while (s < c.lengths.length - 1 && rest > c.lengths[s]) rest -= c.lengths[s++];
      const a = c.points[s], b = c.points[s + 1], t = c.lengths[s] ? rest / c.lengths[s] : 0;
      const side = (c.lane ?? Math.sign(c.speed)) * (extras.left ? -3.4 : 3.4), dx = (b.x - a.x) / (c.lengths[s] || 1), dy = (b.y - a.y) / (c.lengths[s] || 1);
      const x = a.x + (b.x - a.x) * t + dy * side, z = -(a.y + (b.y - a.y) * t - dx * side);
      const climb = c.heights ? (c.heights[s + 1] - c.heights[s]) / (c.lengths[s] || 1) : (ground(x + dx * 6, z - dy * 6) - ground(x - dx * 6, z + dy * 6)) / 12;
      seat.position.set(x, c.heights ? c.heights[s] + (c.heights[s + 1] - c.heights[s]) * t : ground(x, z), z);
      // The lights show which way a car is going.
      const way = Math.sign(c.speed);
      seat.rotation.set(-Math.atan(climb) * way, Math.atan2(dx * way, -dy * way), 0, "YXZ");
      // Twice their real size on the map, so they can be seen from far away.
      seat.scale.setScalar(1);
      seat.updateMatrix();
      traffic.setMatrixAt(i, seat.matrix);
    }
    traffic.instanceMatrix.needsUpdate = true;
  };

  return {
    scene,
    ground,
    scale,
    ballpark,
    far: uFar,
    light: light.uniforms,
    pictures, sky, surfaces,
    /** How buildings and trees are drawn, to prepare before the first ones stand. */
    early,
    breathe(from: typeof pictures.uniforms) { light.breathe(from, storm.value); },
    /** Brings in the photos and trees, where a city has them. */
    async load(renderer: THREE.WebGLRenderer, done: () => void, rest: () => Promise<void>, ready = getReady) {
      nudge = done; getReady = ready;
      hills?.draw(renderer, detail.small);
      await rest();
      detail.load(renderer, done, rest);
      if (!data.beyond?.bare) past?.load(`${extras.base}/beyond${detail.small ? "-small" : ""}.webp`, done);
    },
    /** Leaves out the buildings that the haze hides anyway, which a headset has no time for. Without an eye, all of them are drawn again. */
    clip(eye: THREE.Vector3 | null, far = Infinity) {
      for (const { solid, shadow, box } of standing) {
        const mask = eye && box.distanceToPoint(eye) > far * 1.25 ? 0 : 1;
        solid.layers.mask = mask;
        if (shadow) shadow.layers.mask = mask;
      }
    },
    /** Keeps the sky and weather around the view. */
    follow(eye: THREE.Vector3, target: THREE.Vector3, distance: number, /** With a headset on, how far the haze sits. */ worn = 0) {
      sky.position.copy(eye);
      detail.follow(eye, target, distance, worn);
      hills?.follow?.(eye, target, distance);
      garlands?.follow(eye, target);
      const size = Math.max(1, distance / 430);
      for (const w of [rain.o, flakes.o]) {
        w.position.set(target.x, ground(target.x, target.z), target.z);
        w.scale.setScalar(size);
      }
      traffic.visible = distance < 3500;
      rails?.follow(distance);
    },
    terrainStatus: () => hills?.status() ?? null,
    /** Adds the tracks and trains of a place that has them. They come after the first view, in a file of their own. */
    async addRails(data: Rails, rest: () => Promise<void>, ready: (what: THREE.Object3D) => Promise<void>) {
      const { buildRails } = await import("./rails.ts"), made = await buildRails(data, ground, this.skin, rest);
      if (!closed) await ready(made.group);
      if (closed || rails) return made.dispose();
      rails = made;
      scene.add(made.group);
      // Cars wait where a street crosses the tracks.
      const streets: { points: THREE.Vector2[]; heights?: number[] }[] = [];
      for (const c of cars) streets[c.route] ??= c;
      gates = made.cross(Array.from(streets, (s) => s ?? { points: [] }));
      if (gates) lanes = lanesOf(cars);
    },
    /** The trains that run right now, or null where there are none. */
    rails: () => rails,
    /** Draws things at their real size, for someone standing in the street. */
    close(on: boolean) {
      if (on === real) return;
      real = on; traffic.geometry = on ? near.body : far.body; traffic.material = on ? near.paint : far.paint;
      if (on) {
        place ??= placement(cars, ground, extras.left);
        // The map next door has traffic too, but no lights of its own.
        if (!rules) this.obey({ stops: [], round: { value: 0 } });
        drive(0);
      } else { this.obey(null); leave(); }
    },
    /** Show plain cars for the first street view, and wherever the models aren't available. */
    showTraffic(camera: THREE.Camera, url?: string, around?: number) {
      if (!real || closed || !url || !cars.length) return;
      if (fleet) fleet.show(camera, around);
      else if (!wanting) {
        wanting = true;
        const turn = visit;
        setTimeout(() => { if (turn === visit) void loadFleet(url, turn).catch(() => {}); }, 0);
      }
    },
    /** The sun as it stands now, for its flare in the lens. */
    sun: () => ({ disc: light.uniforms.uDisc.value as THREE.Vector3, tint: light.uniforms.uGlare.value as THREE.Vector3, much: (1 - light.uniforms.uNight.value) * (1 - storm.value) }),
    /** What a new surface needs to share the city's light, shadows and weather. */
    skin: { defines: extra.defines, uniforms: { uTime: time, ...extra.uniforms, ...sun } },
    terrain: data.hills?.level ? undefined : hills?.material,
    /** What a landmark's detailed version needs from the city. */
    closeUp: {
      scene, small: detail.small, skin: { defines: extra.defines, uniforms: { ...lit, ...extra.uniforms } },
      swap(index: number, detailed: boolean) { if (closed) return; if (detailed) hidden.add(index); else hidden.delete(index); const m = landmarks.get(index); if (m) m.visible = !detailed; },
      /** Puts up all sections of a building in place of its simple version. */
      sections(index: number, parts: Part[], known: number) {
        const own = stand(() => partGeometry(parts, () => known, ground, look), { PAINT: 1 }), plain = [...standing].filter((s) => s.model === index);
        if (castTo.y) spread(own);
        this.swap(index, true);
        for (const s of plain) if (s.shadow) s.shadow.visible = false;
        detail.shade();
        return () => { if (closed) return; takeDown(own); this.swap(index, false); for (const s of plain) if (s.shadow) s.shadow.visible = true; detail.shade(); };
      },
    },
    spots,
    look, country: Boolean(look.country),
    /** How far the air is clear, where the style says so. */
    clear: look.clear,
    /** The main streets in one piece each, as traffic follows them, and then all other streets. */
    streets: () => [...streets, ...data.roads.filter((r) => !busy(r))],
    /** Where each car is while someone roams, and which way it goes. */
    cars: solid,
    trafficState: cars,
    /** Match the last picture of this map, including which cars can be bumped into. */
    resumeTraffic(previous: Car[]) {
      if (!copyTraffic(cars, previous)) return;
      if (rules || gates) lanes = lanesOf(cars);
      drive(0);
    },
    /** The trees, once they have loaded. */
    trees: detail.trees,
    grove: detail.grove,
    streamTrees: Boolean(extras.scenery),
    treesReady: detail.treesReady,
    treesFailed: detail.treesFailed,
    cancelTreesPrep: detail.cancelTreesPrep,
    sceneryStatus: detail.sceneryStatus,
    retryScenery: detail.retryScenery,
    /** Makes traffic stop at red lights, behind other cars and for people, or not. */
    obey(next: Rules | null) { rules = next; if (!next) for (const c of cars) c.clear = undefined; lanes = next || gates ? lanesOf(cars) : []; },
    /** Hides the lights of the lamps in this list far below the ground, and shows all others. */
    dim(which: Set<number>) { const at = lamps.geometry.attributes.position as THREE.BufferAttribute; spots.forEach(([, y], i) => at.setY(i, which.has(i) ? -900 : y)); at.needsUpdate = true; },
    /** Everything built, in pieces that give their triangle corners when asked. */
    pieces: (): Piece[] => Array.from([...standing].filter((s) => s.model === undefined || s.model < CONTRIBUTED || !hidden.has(s.model)), ({ make, box }) => {
      const { min, max } = box;
      return { x0: min.x, z0: min.z, x1: max.x, z1: max.z, corners: () => {
        const g = make(), at = g.getAttribute("position").array, order = g.index!.array, all = new Float32Array(order.length * 3);
        for (let i = 0; i < order.length; i++) for (let k = 0; k < 3; k++) all[i * 3 + k] = at[order[i] * 3 + k];
        return all;
      } };
    }),
    /** Steps that build what doesn't belong to a square: open stadiums, and towers measured in a laser scan. */
    first(): (() => void)[] {
      return [
        ...(data.stadiums.some(isBowl) ? [() => void stand(() => buildingGeometry({ stadiums: data.stadiums, buildings: [] }, ground, () => 0, look), {})] : []),
        ...(data.tapers || data.beams ? [() => void stand(() => landmarkGeometry(data.tapers ?? [], data.beams ?? [], ground), { PAINT: 1 })] : []),
      ];
    },
    /** Steps that build one square. Each is short, so the page can answer in between. */
    square(spot: Spot, rows: Rows, fresh: boolean) {
      return squareSteps(spot, rows, (make, defines, model) => {
        const own = stand(make, defines, fresh, model);
        if (castTo.y) spread(own);
      });
    },
    /** Steps that add a square's small pieces to what `square` built. */
    small(rows: Rows, small: Rows, fresh: boolean) {
      return inTurn(small.p).map((some) => { const own = new Set(some.map((p) => p[8])), beside = rows.p.filter((p) => own.has(p[8])); return () => { const added = stand(() => partGeometry(some, (id) => rows.k?.[id] ?? 0, ground, look, beside), { PAINT: 1, SURFACES: 1 }, fresh); if (castTo.y) spread(added); }; });
    },
    /** Mounts all of one square together and lets the caller release it again. */
    mountSquare(spot: Spot, rows: Rows, fresh: boolean) {
      if (closed) throw new Error("The city is closed");
      const pieces: Standing[] = [];
      const dispose = () => {
        mounted.delete(dispose);
        for (const own of pieces.splice(0)) takeDown(own);
      };
      try {
        for (const step of squareSteps(spot, rows, (make, defines, model) => pieces.push(makeStanding(make, defines, fresh, true, model)))) step();
        if (castTo.y) for (const own of pieces) spread(own);
        putUp(pieces);
        mounted.add(dispose);
        return { bytes: pieces.reduce((total, own) => total + own.bytes, 0), dispose };
      } catch (error) {
        dispose();
        throw error;
      }
    },
    /** Draws the shadows that buildings cast on each other again, after more of them have arrived. */
    shade: detail.shade,
    /** Loads what was just built, so the next shadows don't have to load everything out of view at once. */
    send: detail.send,
    /** Makes everything again that the graphics chip lost, as when a phone took its memory back. */
    restore(renderer: THREE.WebGLRenderer, done: () => void) {
      for (const s of standing) {
        const geometry = letGo(compactOf(s.make()));
        s.solid.geometry.dispose();
        s.solid.geometry = geometry;
        if (s.shadow) s.shadow.geometry = geometry;
      }
      hills?.draw(renderer, detail.small);
      detail.shade();
      detail.again(renderer, done);
    },
    /** Tints every building by how much is known about it, for people looking for something to improve. */
    setHelp(on: boolean) {
      help = on ? 1 : 0;
    },
    setTime(t: Time) {
      light.set(t);
      pictures.set(t);
    },
    setWeather(w: "rain" | "snow" | null) {
      weather = w;
    },
    /** Brings out the cherry blossoms, or puts them away. Null follows the calendar. */
    setBloom(on: boolean | null) {
      flowering = Number(flowers(extras.blossoms, on));
    },
    /** Moves the light and weather a step toward what was chosen. */
    settle(step: number) {
      const toward = (u: { value: number }, goal: number) => (u.value += (goal - u.value) * step);
      detail.settle(step);
      past?.settle(step);
      toward(helping, help);
      toward(storm, weather ? 1 : 0);
      toward(snow, weather === "snow" ? 1 : 0);
      toward(bloom, flowering);
      toward(rain.level, weather === "rain" ? 0.4 : 0);
      toward(flakes.level, weather === "snow" ? 0.95 : 0);
      rain.o.visible = rain.level.value > 0.01;
      flakes.o.visible = flakes.level.value > 0.01;
      light.settle(step, storm.value, detail.shade);
      reachShadows();
      for (const own of arriving) {
        const a = own.arrival!;
        if ((a.show.value += 0.02 + step * 0.6) < 1) continue;
        const fade = own.solid.material;
        own.solid.material = a.settled;
        own.arrival = undefined;
        arriving.delete(own);
        fade.dispose();
      }
      const night = light.uniforms.uNight.value;
      ballpark.value = 0.04 + 0.5 * night;
      glow.value = night * 0.85;
      lamps.visible = night > 0.05;
      if (extras.christmas) {
        merry.value = Math.max(0, night * 1.6 - 0.6) * Math.max(0, snow.value * 1.6 - 0.6);
        if (garlands) garlands.glow(merry.value);
        else if (merry.value > 0.05 && !wished) { wished = 1; hangUp().catch(() => setTimeout(() => { wished = 0; }, 10_000)); }
      }
      if (extras.hours) {
        if (openNow) { openNow.group.visible = night > 0.05; if (openNow.group.visible) openNow.follow(); hoursHere.value += (1 - hoursHere.value) * step; }
        else if (night > 0.05 && !asked) { asked = 1; lightUp().catch(() => setTimeout(() => { asked = 0; }, 10_000)); }
      }
      bulb.value = scale.value * (real ? 0.16 : 1);
    },
    /** Before a picture is drawn: how large it is. */
    before(renderer: THREE.WebGLRenderer) { garlands?.before(renderer); },
    /** After a picture is drawn: the glow that a camera would add around the lights. */
    finish(renderer: THREE.WebGLRenderer) { if (merry.value > 0.02) garlands?.finish(renderer); },
    update(dt: number) {
      time.value += dt;
      drive(dt);
      rails?.update(dt);
    },
    dispose() {
      if (closed) return;
      closed = true;
      leave();
      surfaces.dispose();
      rails?.dispose();
      for (const unload of mounted) unload();
      for (const own of standing) takeDown(own);
      hidden.clear();
      for (const paint of skins.values()) paint.dispose();
      nothing.dispose(); leaf.dispose();
      for (const o of early.children) ((o as THREE.Mesh).material as THREE.Material).dispose();
      detail.dispose();
      hills?.dispose();
      past?.dispose();
      garlands?.dispose();
      openNow?.dispose();
      for (const c of [near, far]) { c.body.dispose(); c.paint.dispose(); }
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.LineSegments) {
          o.geometry.dispose();
          for (const m of [o.material].flat()) (m as THREE.Material).dispose();
        }
      });
    },
  };
}
