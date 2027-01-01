import { darkens } from "./tunnel-light.ts";
import * as THREE from "three";
import { inSeason } from "./season.ts";
import { type Drive, driveOf, type Car, copyTraffic, fitBuses, busy, carLane, mapCarScale, laneShift, motorLanes, type OneWay, joined, laneCenter, lanesOf, moveCars, type Road, type Rules } from "./traffic.ts";
import { kindOf, MAP_CAR_HALF, seedOf } from "./fleet-kinds.ts";
import { placement, spotOf } from "./lanes.ts";
import { buildLight, type Hour, HOURS } from "./light.ts";
import { type Lamp, besideRoads, buildMasts } from "./masts.ts";
import { LAMP, buildSpill } from "./spill.ts";
import { overcast } from "./sun.ts";
import { skyPictures } from "./sky.ts";
import { BAY, bayOf, facadeOf, frontOf, pairs, rollOf } from "./facades.ts";
import { bounds, compact, cornersOf, letGo } from "./corners.ts";
import { CONTRIBUTED, flatten } from "./data.ts";
import { type Part, partSteps, partGeometry, setBack, trimsAttic } from "./parts.ts";
import { buildDetail, type Extras } from "./detail.ts";
import { buildingSurfaces } from "./surfaces.ts";
import type { Piece } from "./explore/roofs.ts";
import type { ShopSpace } from "./explore/shops.ts";
import { numbersOf, type Rows, type Spot } from "./squares.ts";
import type { buildSolar } from "./solar.ts";
import type { SolarFile } from "./solar-sheets.ts";
import { furnishRoofs, holds, plantOf, type Stood } from "./rooftops.ts";
import { roofTones } from "./styles.ts";
import { Stage } from "./stage.ts";
import { lampOf } from "./explore/lamp.ts";
import { type Model, modelGeometry } from "./models.ts";
import type { Box } from "./own-lines.ts";
import { type Beam3, landmarkGeometry, type Taper } from "./landmarks.ts";
import { buildFalls, type Fall } from "./falls.ts";
import { airfield, type Airfield } from "./airfield.ts";
import type { BoatFile, buildBoats } from "./boats.ts";
import type { buildFootpaths, FootpathFile } from "./footpaths.ts";
import type { buildPiers, PierFile } from "./piers.ts";
import type { buildPorts, YardFile } from "./ports.ts";
import type { buildRails, Rails } from "./rails.ts";
import type { PoolFile, Pools } from "./pools.ts";
import { FREEWAY, type Walks } from "./freeways.ts";
import type { Lifts } from "./gondolas.ts";
import type { Gate } from "./gates.ts";
import { type Beyond, buildBeyond, buildHills, type Deck, type DeckPaths, decksOf, footing, type Ground, groundOf, type Hills, liningOf } from "./hills.ts";
import { MEADOW, wildColor } from "./garden-kinds.mjs";
import { sandOnIslands } from "./islets.ts";
import { BOX, fallBox, floorOf, MELT, snowLine } from "./weather.ts";
import { buildingFragment, buildingVertex, carFragment, carVertex, FACADE, fallFragment, fallVertex, flatFragment, flatVertex, LIGHT, lightFragment, lightVertex, type Look, shadowFragment, shadowVertex, skyFragment, skyVertex } from "./shaders.ts";

/** Bare soil, young crops, lush ones, and tall grass, whose stems `explore/meadow.ts` draws close by. */
const FIELDS = ["#8a7a5c", "#8b9a55", "#5d8a3a", MEADOW];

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
  /** Plots of farmland, by how green they are: 0 is bare soil, 1 young crops, 2 lush ones. 3 is tall grass. */
  fields?: [shade: number, ...ring: number[]][];
  /** The rain of an average year in millimeters, where wild grass grows. It gives that grass its color. */
  rain?: number;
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
  oneWay?: OneWay;
  /** Roads too narrow for cars that have them anyway, such as a freeway with two lanes each way. Each is one drive of one-way pieces of `roads` and `decks`, in the order of the traffic. */
  drives?: Drive[];
  /** Freeways with a sidewalk. */
  walks?: Walks;
  /** What holds up the others, each as [east, north, height of the road, direction, width of the road]. */
  posts?: number[][];
  /** Landmarks redrawn from a laser scan. */
  tapers?: Taper[];
  beams?: Beam3[];
  /** Runways, taxiways and aprons drawn on the ground. */
  airfield?: Airfield;
  /** Buildings with their true walls and roofs, which take the place of their blocks. */
  models?: Model[];
  /** Bridges among them that paint their own lane lines, in a map that is cut into squares. See own-lines.ts. */
  ownLines?: Box[];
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

/** Small rooftop units are drawn only this close to the center, in meters. */
const UNITS_WITHIN = 1600;

export type Known = (id: string | 0) => number;

/** `use` is what each building is used for, as one of `USE` in data.ts. It shares a number with how much is known, four apart, so the shader can tell both. */
export function buildingGeometry(data: Pick<SceneData, "buildings" | "stadiums" | "gone" | "joinedFrom">, ground: Ground, known: Known, look?: Look, numbers = numbersOf(data.buildings.length, data.gone), localRoofs = false, packed = false, use: Known = () => 0) {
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
    const facade = facadeOf(height / 2, rollOf(index, 1), look?.glass), about = [s, k + 4 * use(id), facade, h] as const;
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
    const middle = ring.reduce((m, p) => m.add(p), new THREE.Vector2()).divideScalar(ring.length), plant = [s, k, FACADE.plant, h] as const;
    const { along, boxes } = plantOf(index, ring, area, h, localRoofs || middle.length() <= UNITS_WITHIN);
    for (const [x, y, long, wide, high] of boxes) box(x, y, along, long, wide, deck, high, plant);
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

/** With `sidewalks`, each street is as wide as with its sidewalks. A freeway has none, unless it is one of `walks`. */
export function roadGeometry(roads: SceneData["roads"], sidewalks = false, walks: Walks = []) {
  const beside = new Set(walks.map(([i]) => i));
  let count = 0;
  for (const road of roads) count += Math.max(0, (road.length - 3) >> 1);
  const position = new Float32Array(count * 18);
  let at = 0;
  for (const [n, road] of roads.entries()) {
    const width = sidewalks && (road[0] !== FREEWAY || beside.has(n)) ? road[0] + (road[0] >= 9 ? 7 : 5) : road[0];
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
export async function buildCity(data: SceneData, look: Look, extras: Extras & { /** Where the place is, and how high above the sea its zero is. They decide where rain turns to snow. */ latitude: number; zero: number; stream?: boolean; country?: string; style?: string; /** Asks for a new picture, for a map that stands still. */ again?: () => void }, rest: () => Promise<void>) {
  const scene = new THREE.Scene();
  const time = { value: 0 }, scale = { value: 1 }, ballpark = { value: 0.04 };
  const light = buildLight();
  if (data.hills?.tunnels) light.tunnels.dig(data.hills.tunnels);
  // The light on people and cars. It is there from the start, because the number of lights is part of every program: adding it later made the graphics chip prepare the whole city again.
  const lamp = lampOf(light.uniforms);
  lamp.off();
  scene.add(lamp.group);
  const storm = { value: 0 }, falling = { value: 0 }, snow = { value: 0 }, bloom = { value: Number(inSeason(extras.blossoms, extras.day ?? undefined)) }, merry = { value: 0 };
  /** What stands on each square, kept so that Christmas lights can be hung on it. */
  const homes: Rows[] = [];
  const tones = { value: ["#ff7a3d", "#ffc93c", "#5aa9ff", "#2fbf71"].map((c) => new THREE.Color(c)) }, helping = { value: 0 };
  let help = 0;
  const uFar = { value: 6000 };

  const pictures = skyPictures();
  pictures.set(HOURS.afternoon);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(40_000, 32, 16),
    new THREE.ShaderMaterial({ vertexShader: skyVertex, fragmentShader: skyFragment, uniforms: { ...light.uniforms, ...pictures.uniforms, uStorm: storm }, side: THREE.BackSide, depthWrite: false }),
  );
  sky.renderOrder = -10;
  scene.add(sky);

  const surfaces = buildingSurfaces();
  const sun = { ...light.uniforms, uFar, uSnow: snow, uStorm: storm, uRain: falling, uBloom: bloom, ...(extras.christmas && { uFestive: merry, uTime: time, uMiddle: { value: new THREE.Vector3(0, 0, 0) } }) };
  // The stencil lets each patch of ground darken only once, however many shadows cross it.
  const makeShadow = (vertexShader: string, geometry: THREE.BufferGeometry, uGrown = { value: 1 }) => {
    const shadow = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader: shadowFragment, uniforms: { ...light.uniforms, uStorm: storm, uFar, uGrown }, transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFuncMask: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp }));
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
  /** `held` is what was built but isn't drawn yet, because the graphics chip doesn't have it. */
  const standing = new Set<Standing>(), held = new Set<Standing>(), mounted = new Set<() => void>();
  /** The landmarks whose light shape stands on the map, by their place in the list. */
  const landmarks = new Map<number, Standing["solid"]>(), hidden = new Set<number>();
  /** The landmarks that people walk through. What is drawn of them is never the roof of a building whose outline they reach into, such as a lawn beside a house. */
  const walked = new Set<number>();
  let roofRevision=-2;
  let pendingRoof:ReturnType<typeof dressRoofs>|undefined;
  let fronts: ReturnType<typeof import("./house-fronts.ts").frontsOf> | undefined, dressmaker: Promise<void> | undefined;
  let dressing:THREE.Mesh|undefined, lastX=Infinity,lastZ=Infinity, lastWalking=false;
  let railClock = 0, trainRate = 1;
  /** Tells the light from windows that a building came or went. */
  let spilling = () => {};
  let paveWalks: (is: ((road: number[]) => boolean) | null) => void = () => {};
  /** Tells which streets are only for walking, once the footpaths are there. */
  const walkways = new Promise<((road: number[]) => boolean) | null>((done) => { paveWalks = done; });
  let closed = false, rails: Awaited<ReturnType<typeof buildRails>> | null = null, piers: Awaited<ReturnType<typeof buildPiers>> | null = null, boats: ReturnType<typeof buildBoats> | null = null, ports: ReturnType<typeof buildPorts> | null = null, footpaths: Awaited<ReturnType<typeof buildFootpaths>> | null = null, pools: Pools | null = null, solar: ReturnType<typeof buildSolar> | null = null;
  const ground = groundOf(data.hills), decks = data.decks ?? [];
  const detail = buildDetail({ ...extras, town: look.photo, open: look.open, conifers: look.conifers, scrub: look.scrub || look.stone === "tuff", cushions: look.scrub }, scene, () => Array.from(standing).filter((s) => !held.has(s)).map((s) => s.solid.geometry), sun, ground, Boolean(data.hills), shadowOf);
  const extra = { defines: detail.defines, uniforms: detail.uniforms }, dark = darkens(light.uniforms);

  // Flat layers are painted in order without depth, so they never flicker against each other.
  const flat = (geometry: THREE.BufferGeometry, color: string, order: number, water = 0, lamp = 0, edge?: string) => {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({ defines: { ...extra.defines, ...(edge && { EDGE: edge }), ...(color === LIGHT.sand && { SAND: 1 }), ...(data.hills?.level && { LEVEL: 1 }), ...(detail.small && { FEW_WAVES: 1 }), ...(look.water && { RIVER: 1 }) }, vertexShader: flatVertex, fragmentShader: flatFragment, uniforms: { ...(data.hills?.level && sun), ...extra.uniforms, ...light.uniforms, uFar, uSnow: snow, uStorm: storm, uLamp: { value: lamp }, uColor: { value: new THREE.Color(color) }, uWater: { value: water }, uTime: time }, depthWrite: false, side: THREE.DoubleSide }),
    );
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh.material;
  };
  const wet = look.water ?? LIGHT.water, coastal = !data.inland && data.land.length > 0, faded = look.fades && data.beyond ? data.beyond.half.toFixed(1) : undefined;
  // Only corners, like every other flat layer. three.js makes a second program for a shape that also has normals.
  const sheet = new THREE.PlaneGeometry(120_000, 120_000).rotateX(-Math.PI / 2).deleteAttribute("normal").deleteAttribute("uv");
  const sea = flat(sheet, coastal ? wet : (data.inland && look.wild) || look.ground, 1, coastal ? 1 : 0, 0, faded);
  const shore = coastal ? flat(flatGeometry(data.land.map(pairs)), look.ground, 0) : null;
  // The land comes first and marks its place, so the waves are never worked out under it. Shadows and cars count with 1.
  if (shore) {
    Object.assign(shore, { stencilWrite: true, stencilRef: 2, stencilZPass: THREE.ReplaceStencilOp });
    Object.assign(sea, { stencilWrite: true, stencilRef: 2, stencilFunc: THREE.NotEqualStencilFunc });
  }
  await rest();
  let hills: ReturnType<typeof buildHills> | null = null;
  const farms = [...FIELDS, wildColor(data.rain), wildColor(data.rain, true)].map((color, k) => ({ color, wild: k >= FIELDS.length, rings: (data.fields ?? []).filter(([shade]) => shade === k).map(([, ...r]) => r) })).filter(({ rings }) => rings.length);
  if (data.hills) {
    let since = performance.now();
    const pause = () => (performance.now() - since > 25 ? rest().then(() => { since = performance.now(); }) : undefined);
    const layer = async (rings: number[][], color: string, over = false) => ({ geometry: await flatInSteps(rings, pause), color, ...(over && { over }) });
    const shores = async (rings: number[][] = []) => (rings.length ? [await layer(rings, LIGHT.sand, true)] : []);
    const paint = [await layer(data.land, look.ground), await layer(data.green, look.green, true)];
    for (const { rings, color, wild } of farms) paint.push({ ...(await layer(rings, color, true)), ...(wild && { wild }) });
    paint.push(...await shores(data.sand), await layer(data.water, wet), await layer(data.islands, look.green), ...await shores(sandOnIslands(data.sand, data.islands)), await layer(data.piers, look.ground), { geometry: roadGeometry(data.roads), color: look.road, over: true }, await layer(data.stadiums.map(([, ...r]) => r), "#5f8746", true));
    // The layers and the ground each take a while on a phone, so the page gets a moment between them.
    await rest();
    // The sharper picture of the middle also has sidewalks, as wide as those that someone sees on foot.
    const WALK = "#b9b1a2", close = look.close ? { half: look.close, walk: WALK, paint: [...paint.slice(0, -2), { geometry: roadGeometry(data.roads, true, data.walks), color: WALK, over: true }, ...paint.slice(-2)] } : undefined;
    // Bare rock is drawn without a photo too, in the map's own colors.
    const bare = Boolean(look.stone) && !extras.photos;
    hills = buildHills(data.hills, paint, { ...sun, ...extra.uniforms, uTime: time, uRoadColor: { value: new THREE.Color(look.road) }, uGroundColor: { value: new THREE.Color(look.ground) }, ...(look.water && { uWaterColor: { value: new THREE.Color(wet) } }) }, Boolean(data.beyond || look.stone), Boolean(look.country), extras.stream, look.rock, close, detail.small, look.stone, bare);
    scene.add(hills.mesh);
    // From low down, a rim of the flat land shows between the hills and the water. On a beach it is sand too.
    // The sea never looks at it, but with the same settings the graphics chip needs only one program for both.
    if (shore && hills.beaches) for (const m of [shore, sea]) { m.defines.SHORE = 1; Object.assign(m.uniforms, hills.beaches); }
    if (data.hills?.tunnels) scene.add(liningOf(data.hills.tunnels.filter((t) => !t.bare), { ...light.uniforms, ...surfaces.uniforms, uFar, uSnow: snow }));
  }
  if (!data.hills || data.hills.level) {
    flat(flatGeometry(data.green.map(pairs)), look.green, 2);
    for (const { rings, color } of farms) flat(flatGeometry(rings.map(pairs)), color, 2.5);
    if (data.sand?.length) flat(flatGeometry(data.sand.map(pairs)), LIGHT.sand, 2.6);
    await rest();
    if (data.water.length) flat(flatGeometry(data.water.map(pairs)), wet, 3, 1);
    if (data.islands.length) flat(flatGeometry(data.islands.map(pairs)), look.green, 3.2);
    const islets = sandOnIslands(data.sand, data.islands);
    if (islets.length) flat(flatGeometry(islets.map(pairs)), LIGHT.sand, 3.3);
    if (data.piers.length) flat(flatGeometry(data.piers.map(pairs)), look.ground, 3.5);
    flat(roadGeometry(data.roads), look.road, 4, 0, 1);
  }
  await rest();

  const past = data.beyond && data.hills ? buildBeyond(data.beyond, data.hills, ground, look.wild ?? look.green, sun, coastal, faded, { rock: look.rock, stone: look.stone, small: detail.small }) : null;
  if (past) scene.add(past.mesh);
  if (past && hills && look.stone && !extras.photos) past.lend(hills.mesh);
  if (data.falls?.length) scene.add(buildFalls(data.falls, ground, sun, time, scale));

  const colors = (list: string[]) => ({ value: list.map((c) => new THREE.Color(c)) });
  // A place may supply its own palette without changing the architectural style.
  const district = ["new-york", "washington", "paris", "london"].indexOf(extras.style ?? "");
  const hoursHere = { value: 0 }, lit = { ...light.uniforms, uHours: hoursHere, uFaced: { value: new THREE.Vector3() }, uFar, uSnow: snow, uStorm: storm, uRain: falling, uTone: tones, uHelp: helping, uFront: frontOf(look), uBrick: { value: look.brickTo ?? 40 }, uDistrict: { value: district }, uWalls: colors(look.walls), uRoofs: colors(roofTones(look.roofs)) };
  type Defines = { PAINT?: number; MODEL?: number; SURFACES?: number; /** Reaches into a tunnel. */ INSIDE?: number };
  // Landmarks keep their own finishes.
  const plain = { uSurfaces: { value: null }, uSurfacesReady: { value: false } };
  // Buildings that stand and buildings that fade in share one program. three.js would make a second one for NormalBlending, and here NoBlending looks the same.
  const paintOf = ({ PAINT, MODEL, SURFACES, INSIDE }: Defines, show = { value: 1 }) => {
    const material = new THREE.ShaderMaterial({
      defines: { PAINT: 1, ...(MODEL ? { MODEL: 1 } : { SURFACES: 1, ...(detail.small ? { LIGHT_CAST: 1 } : { ROOMS: 1 }) }), ...((MODEL || INSIDE) && dark), ...extra.defines },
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
  const nothing = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(3), 3)), kinds: Defines[] = [{}, { PAINT: 1, MODEL: 1 }, ...(dark.TUNNELED ? [{ PAINT: 1, INSIDE: 1 }] : [])];
  const early = new THREE.Group();
  for (const defines of kinds) early.add(new THREE.Mesh(nothing, paintFor(defines)));
  if (!hills) early.add(makeShadow(shadowVertex, nothing));
  // Trees have a normal at each corner, which makes a program of its own.
  const leaf = nothing.clone().setAttribute("normal", new THREE.BufferAttribute(new Float32Array(3), 3));
  early.add(...detail.sample(leaf, nothing));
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
      const kind = light.tunnels.reach(geometry.boundingBox!) ? { ...defines, INSIDE: 1 } : defines;
      const show = { value: 0 }, settled = paintFor(kind);
      if (fresh) fade = paintOf(kind, show);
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
  const show = (pieces: Iterable<Standing>) => {
    for (const { solid, shadow } of pieces) {
      scene.add(solid);
      if (shadow) scene.add(shadow);
    }
    for (const own of pieces) if (own.arrival) arriving.add(own);
    spilling();
  };
  const putUp = (pieces: Standing[], hold = false) => {
    if (hold) for (const own of pieces) held.add(own);
    else show(pieces);
    for (const own of pieces) {
      standing.add(own);
      if (own.model !== undefined) {
        landmarks.set(own.model, own.solid);
        own.solid.visible = !hidden.has(own.model);
      }
    }
  };
  const takeDown = (own: Standing) => {
    spilling();
    standing.delete(own);
    held.delete(own);
    arriving.delete(own);
    if (own.model !== undefined && landmarks.get(own.model) === own.solid) landmarks.delete(own.model);
    own.solid.removeFromParent();
    own.shadow?.removeFromParent();
    own.solid.geometry.dispose();
    own.shadow?.material.dispose();
    if (own.arrival) own.solid.material.dispose();
  };
  const stand = (make: Standing["make"], defines: Defines, fresh = false, model?: number, hold = false) => {
    const own = makeStanding(make, defines, fresh, hold, model);
    try {
      putUp([own], hold);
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
    const { b, p, t, m = [], x = [], k = {}, u = {} } = rows;
    if (extras.christmas && !homes.includes(rows)) homes.push(rows);
    const known = (id: string | 0) => k[id] ?? 0;
    const steps: (() => void)[] = [], step = (make: Standing["make"], defines: Defines, model?: number) => steps.push(() => put(make, defines, model));
    const own = { ...data, stadiums: [], buildings: b.map(([, ...rest]) => rest as SceneData["buildings"][number]) }, numbers = b.map(([n]) => n), heavy = new Set(x.map(([group]) => group)), sections = [...p.filter((r) => !heavy.has(r[8])), ...t];
    if (b.length) step(() => buildingGeometry(own, ground, known, look, numbers, extras.stream, true, (id) => u[id] ?? 0), { SURFACES: 1 });
    for (const some of inTurn(sections)) {
      const { prepare, make } = partSteps(some, known, ground, look, true);
      steps.push(...prepare);
      step(make, { PAINT: 1, SURFACES: 1 });
    }
    // These stand alone, so their detailed version can take their place.
    for (const group of heavy) { const simple = p.filter((r) => r[8] === group); step(() => partGeometry(simple, known, ground, look), { PAINT: 1 }, group); }
    if (deckShapes && (spot.d || spot.o)) step(() => {
      const shape = deckShapes(spot.d ?? [], spot.o ?? []);
      shape.name = "deck";
      return shape;
    }, { PAINT: 1, SURFACES: 1 });
    for (const [index, model] of m) if (model.open && !model.site) walked.add(index);
    for (const [index, model] of m) step(() => modelGeometry([model], known, [index], true), { PAINT: 1, MODEL: 1 }, index);
    return steps;
  };

  if (data.airfield?.length) { scene.add(airfield(data.airfield, ground, sun)); await rest(); }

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
  const placed: Lamp[] = [], glow = { value: 0 };
  const nearest = (look.country ? [] : data.roads).map((road) => ({ road, away: Math.hypot(road[1], road[2]) })).sort((a, b) => a.away - b.away);
  for (const { road: [wide, ...line] } of nearest) {
    if (placed.length > (detail.small ? 7000 : 20000)) break;
    let next = 20, side = 1;
    for (let i = 0; i + 3 < line.length; i += 2) {
      const [ax, ay, bx, by] = [line[i] / 2, line[i + 1] / 2, line[i + 2] / 2, line[i + 3] / 2], long = Math.hypot(bx - ax, by - ay);
      for (; next < long; next += wide >= 11 ? 26 : 38) {
        const t = next / long, x = ax + (bx - ax) * t - ((by - ay) / long) * side * wide * 0.5, y = ay + (by - ay) * t + ((bx - ax) / long) * side * wide * 0.5;
        placed.push([x, ground(x, -y) + LAMP, -y, wide, ((by - ay) / long) * side, ((bx - ax) / long) * side]);
        side = -side;
      }
      next -= long;
    }
  }
  await rest();
  const standingLamps = besideRoads(placed, data.roads), spots = standingLamps.map(([x, y, z, wide]): [x: number, y: number, z: number, wide: number] => [x, y, z, wide]);
  // From the street, a lamp is a lamp, not a glow the size of a house.
  const bulb = { value: 1 };
  const lamps = lights(spots.length, bulb, glow, uFar);
  spots.forEach(([x, y, z, wide], i) => {
    lamps.geometry.attributes.position.setXYZ(i, x, y, z);
    lamps.geometry.attributes.aColor.setXYZ(i, 1, 0.66, 0.32);
    lamps.geometry.attributes.aSize.setX(i, wide >= 11 ? 17 : 13);
  });
  const masts = buildMasts(standingLamps, light.uniforms.uNight, scale, detail.small);
  scene.add(lamps, masts.mesh);

  await rest();

  // Famous lights, such as those of the Las Vegas Strip. They come once the city itself is up, because names and round screens show by day too.
  let famous: ReturnType<typeof import("./neon.ts").neon> | null = null, called = 0, since = 0, upstairs: ReadonlySet<string> | null = null;
  let nightLights: import("./neon.ts").Lights | null = null;
  const again = () => { if (!closed) extras.again?.(); };
  /** Lit windows light what is in front of them. */
  const spill = buildSpill(light.uniforms, hoursHere, detail.small, () => Array.from(standing).filter((s) => !held.has(s)), again, lamps.geometry), around = { x: 0, z: 0, distance: 0 };
  spilling = spill.changed;
  const lightStreet = async () => {
    const [{ neon }, r] = await Promise.all([import("./neon.ts"), fetch(`${extras.base}/lights.json`)]);
    if (!r.ok) throw new Error(`Lights: ${r.status}`);
    const lights = await r.json();
    const hung = lights.boards || lights.fronts ? (await import("./boards.ts")).hung : undefined;
    if (closed) return;
    nightLights = lights;
    famous = neon(lights, extras.lights!, ground, { uNight: light.uniforms.uNight, uFar, uTime: time, uScale: scale }, detail.small, extras.base, { roads: data.roads, hung, storm, sun: { uSun: light.uniforms.uSun, uBeam: light.uniforms.uBeam, uShade: light.uniforms.uShade } }, true, again);
    famous.close(real);
    scene.add(famous.group);
    upstairs = new Set((lights.boards ?? []).flatMap((b: { id?: string }) => b.id ?? []));
    again();
  };

  // Christmas lights. Nobody downloads them before the first night of their season.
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
  const single = new Set(data.oneWay?.roads), both = joined(data.roads.filter((r, i) => busy(r) && !single.has(i))), directed = joined(data.roads.filter((r, i) => busy(r) && single.has(i)), true), streets = [...both, ...directed], routes = streets.map(([, ...r]) => pairs(r));
  const marked = Array.isArray(data.oneWay?.lanes) ? motorLanes(data.roads, data.oneWay, directed).byRoute : undefined;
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
  for (const pieces of data.drives ?? []) {
    const { width, line } = driveOf(pieces, data.roads, decks, (x, y) => ground(x, -y)), route = pairs(line.filter((_, i) => i % 3 < 2).map((v) => v * 2));
    raised.set(route, line.filter((_, i) => i % 3 === 2));
    routes.push(route); widths.push(width); oneWay.add(route);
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
    const lanes = marked?.get(r - both.length);
    cars.push({ points: routes[r], heights: raised.get(routes[r]), lengths: weights[r], total: totals[r], at, speed: one ? speed : way * speed, now: 9, route: r, ...(lanes ? carLane(lanes, way, !!extras.left) : { offset: laneCenter(widths[r]), ...(one && { lane: way }) }), kind, seed, rolled: 0, brake: 0 });
  }
  fitBuses(cars, country);
  const body: THREE.BufferGeometry = new THREE.BoxGeometry(3.8, 3, 2 * MAP_CAR_HALF).translate(0, 1.6, 0);
  const traffic = new THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>(body, new THREE.ShaderMaterial({ defines: dark, vertexShader: carVertex, fragmentShader: carFragment, uniforms: { ...light.uniforms, uFar } }), cars.length);
  traffic.frustumCulled = false;
  const paints = ["#f1f1ef", "#34363c", "#b8bcc3", "#8f2f28", "#3a557f"].map((c) => new THREE.Color(c));
  cars.forEach((_, i) => traffic.setColorAt(i, paints[i % paints.length]));
  const seat = new THREE.Object3D();
  let real = false;
  const near = { body: carGeometry(), paint: new THREE.ShaderMaterial({ defines: { CLOSE: 1, ...dark }, vertexShader: carVertex, fragmentShader: carFragment, uniforms: { ...light.uniforms, uFar } }) }, far = { body, paint: traffic.material };
  // High in the mountains there may be no road at all, and an empty list of cars can't be drawn.
  if (cars.length) scene.add(traffic);

  // Weather: streaks for rain, flakes for snow.
  const frost = light.uniforms.uFrost.value.set(snowLine(extras.latitude, extras.zero), 0, 0), from = new THREE.Vector3(), size = { value: 1 };
  let fell = 0;
  const fall = (count: number, streak: boolean) => {
    const per = streak ? 2 : 1;
    const xyz = new Float32Array(count * per * 3), end = new Float32Array(count * per);
    for (let i = 0; i < count; i++) {
      const p = [rand(), rand(), rand()];
      for (let k = 0; k < per; k++) {
        xyz.set(p, (i * per + k) * 3);
        end[i * per + k] = k;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(xyz, 3));
    g.setAttribute("aEnd", new THREE.BufferAttribute(end, 1));
    const level = { value: 0 }, box = fallBox(streak ? 260 : 26);
    const m = new THREE.ShaderMaterial({ vertexShader: fallVertex, fragmentShader: fallFragment, uniforms: { ...light.uniforms, uSnow: snow, uTime: time, uLength: { value: streak ? 13 : 0 }, uDrift: { value: streak ? 0 : 9 }, uScale: scale, uLevel: level, uRound: { value: streak ? 0 : 1 }, uMoved: { value: box.moved }, uFrom: { value: from }, uSize: size }, transparent: true, depthWrite: false });
    const o = streak ? new THREE.LineSegments(g, m) : new THREE.Points(g, m);
    o.frustumCulled = false;
    o.renderOrder = 30;
    o.visible = false;
    scene.add(o);
    return { o, level, box };
  };
  const rain = fall(5000, true), flakes = fall(6000, false);
  let weather: "rain" | "snow" | null = null, gray = 0, flowering = bloom.value, festal = Number(inSeason(extras.merry, extras.day ?? undefined)), hung = festal, chosen = extras.day ?? null;

  let rules: Rules | null = null, lanes: Car[][] = [], gates: Gate[][] | null = null;
  /** Where each car is, for people who bump into it. */
  const solid = cars.map(spotOf);
  let place: ReturnType<typeof placement> | undefined;
  let fleet: Awaited<ReturnType<typeof import("./explore/vehicles.ts").vehiclesOf>> | undefined, wanting = false, visit = 0;
  /** The models of the cars, once the graphics chip is ready for them. */
  let garage: Stage | undefined;
  const leave = () => { visit++; wanting = false; fleet?.dispose(); fleet = undefined; garage?.removeFromParent(); garage = undefined; };
  const loadFleet = async (url: string, turn: number) => {
    const { vehiclesOf } = await import("./explore/vehicles.ts");
    if (turn !== visit) return;
    if (!garage) scene.add(garage = new Stage((what) => getReady(what)));
    const made = await vehiclesOf(garage, traffic, solid, light.uniforms, uFar, storm, detail.small, url, (x, y, z) => light.tunnels.at(x, y, z).day);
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
        seat.scale.set(p.wide / 1.82, p.tall / 2.86, p.long / MAP_CAR_HALF);
        seat.updateMatrix();
        traffic.setMatrixAt(i, seat.matrix);
        continue;
      }
      let rest = c.at, s = 0;
      while (s < c.lengths.length - 1 && rest > c.lengths[s]) rest -= c.lengths[s++];
      const a = c.points[s], b = c.points[s + 1], t = c.lengths[s] ? rest / c.lengths[s] : 0;
      const side = (c.lane ?? Math.sign(c.speed)) * (extras.left ? -c.offset : c.offset) + laneShift(c, s, t), dx = (b.x - a.x) / (c.lengths[s] || 1), dy = (b.y - a.y) / (c.lengths[s] || 1);
      const x = a.x + (b.x - a.x) * t + dy * side, z = -(a.y + (b.y - a.y) * t - dx * side);
      const climb = c.heights ? (c.heights[s + 1] - c.heights[s]) / (c.lengths[s] || 1) : (ground(x + dx * 6, z - dy * 6) - ground(x - dx * 6, z + dy * 6)) / 12;
      seat.position.set(x, c.heights ? c.heights[s] + (c.heights[s + 1] - c.heights[s]) * t : ground(x, z), z);
      // The lights show which way a car is going.
      const way = Math.sign(c.speed);
      seat.rotation.set(-Math.atan(climb) * way, Math.atan2(dx * way, -dy * way), 0, "YXZ");
      // Map boxes are already oversized. Narrow them only where 3.8 m would crowd the lane edges.
      seat.scale.set(mapCarScale(c), 1, 1);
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
    /** How stormy it is, from 0 to 1. */
    storm,
    light: light.uniforms,
    /** How dark it is inside its tunnels, and whose headlights are in there. */
    tunnels: light.tunnels,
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
      around.x = target.x; around.z = target.z; around.distance = distance;
      detail.follow(eye, target, distance, worn);
      hills?.follow?.(eye, target, distance);
      garlands?.follow(eye, target);
      if (rain.level.value > 0.01 || flakes.level.value > 0.01) {
        size.value = Math.max(1, distance / 430);
        from.set(target.x, floorOf(ground, target.x, target.z, eye.y, size.value), target.z);
        for (const w of [rain, flakes]) w.box.step(from, size.value, time.value - fell);
      }
      fell = time.value;
      const top = from.y + BOX.high * size.value;
      rain.o.visible = rain.level.value > 0.01 && from.y < frost.x + MELT;
      flakes.o.visible = flakes.level.value > 0.01 && (snow.value > 0.01 || top > frost.x - MELT);
      traffic.visible = distance < 3500;
      rails?.follow(distance);
      pools?.look(target.x, target.z, distance);
      piers?.follow(distance);
      if (footpaths?.follow(target.x, target.z, distance)) nudge();
      boats?.follow(distance, eye);
      ports?.follow(distance);
    },
    terrainStatus: () => hills?.status() ?? null,
    /** Keep the rate across a delayed load or graphics context restore. */
    trainSpeed(rate?: number) {
      if (rate !== undefined) {
        if (!Number.isFinite(rate) || rate < 0 || rate > 2) throw new RangeError("Train speed must be between 0 and 2");
        trainRate = rate;
      }
      return trainRate;
    },
    /** A tap on a train must clear the road, its walls and its supports. Rebuild only the squares on the ray, as letGo releases their corners. */
    behindDeck(ray: THREE.Ray, distance: number) {
      const caster = new THREE.Raycaster(ray.origin, ray.direction, 0, distance), hit = new THREE.Vector3();
      for (const piece of standing) {
        const { solid, box } = piece;
        if (solid.geometry.name !== "deck" || !solid.visible || held.has(piece)) continue;
        if (!box.containsPoint(ray.origin) && (!ray.intersectBox(box, hit) || hit.distanceTo(ray.origin) > distance)) continue;
        const shape = piece.make();
        const blocked = caster.intersectObject(new THREE.Mesh(shape, solid.material), false).length > 0;
        shape.dispose();
        if (blocked) return true;
      }
      return false;
    },
    /**
     * Adds the tracks, trains and aerial lifts of a place that has them. They come after the first view, in a file of their own.
     * The graphics chip finishes a program only when it first draws with it, up to 0.1 s each on a phone. So the beds come first, and each other part once the chip is `free`, not all in one picture.
     */
    async addRails(tracks: Rails | null, lifts: Lifts | null, center: [lat: number, lon: number], rest: () => Promise<void>, ready: (what: THREE.Object3D) => Promise<void>, id?: string, free: () => Promise<void> = rest) {
      const { buildRails, withLifts } = await import("./rails.ts"), made = await buildRails(withLifts(tracks, lifts, center), ground, this.skin, rest, extras.country, { color: look.ground, paint: hills?.paint, flat: !hills }, { id, center, roads: data.roads, decks: data.decks, closed: () => closed });
      if (!made) return;
      // Prepare the barriers and lights along with the rest of the railway.
      const streets: { points: THREE.Vector2[]; heights?: number[] }[] = [];
      for (const c of cars) streets[c.route] ??= c;
      const found = made.cross(Array.from(streets, (s) => s ?? { points: [] }));
      if (!closed) await ready(made.group);
      if (closed || rails) return made.dispose();
      rails = made;
      if (railClock) made.clock(railClock);
      const turns = made.inTurn;
      made.group.remove(...turns.flat());
      scene.add(made.group);
      gates = found;
      if (gates) lanes = lanesOf(cars);
      for (const parts of turns) {
        await free();
        if (closed || rails !== made) return;
        made.group.add(...parts);
      }
      await free();
    },
    /** Adds the solar panels of a place that has them. They come after the first view too. */
    async addSolar(data: SolarFile, bySquare: boolean, ready: (what: THREE.Object3D) => Promise<void>) {
      const { buildSolar } = await import("./solar.ts"), made = buildSolar(data, this.skin, bySquare);
      if (!closed) await ready(made.group);
      if (closed || solar) return made.dispose();
      solar = made;
      scene.add(made.group);
      // Roofs with panels get nothing else, so the small things near the camera are laid out again.
      roofRevision = -2;
    },
    /** Shows only the panels whose buildings are up, where the map comes in squares. */
    showSolar(has: (square: string) => boolean) { solar?.show(has); return !!solar; },
    /** Adds the piers and floating docks of a place that has them, after the first view, like the trains. */
    async addPiers(file: PierFile, center: [number, number], rest: () => Promise<void>, ready: (what: THREE.Object3D) => Promise<void>) {
      const { buildPiers } = await import("./piers.ts"), made = await buildPiers(file, center, ground, this.skin, rest);
      if (!closed) await ready(made.group);
      if (closed || piers) return made.dispose();
      piers = made;
      scene.add(made.group);
    },
    walkways,
    /** Adds the footpaths of a place that has them, after the first view. */
    async addFootpaths(file: FootpathFile, center: [number, number], rest: () => Promise<void>, ready: (what: THREE.Object3D) => Promise<void>) {
      const { buildFootpaths } = await import("./footpaths.ts"), made = await buildFootpaths(file, center, ground, this.skin, detail.small, data.hills?.pits ?? [], rest, async (what) => { if (!closed) await ready(what); });
      if (closed || footpaths) return made.dispose();
      footpaths = made;
      paveWalks(made.follows);
      scene.add(made.group);
      nudge();
    },
    /** Adds the boats in the marinas, after the piers. */
    async addBoats(file: BoatFile, ready: (what: THREE.Object3D) => Promise<void>) {
      const { buildBoats } = await import("./boats.ts"), made = buildBoats(file, ground, this.skin, detail.small);
      if (!closed) await ready(made.group);
      if (closed || boats) return made.dispose();
      boats = made;
      scene.add(made.group);
    },
    /** Adds the cranes, containers and ships of a container port, after the first view too. */
    async addPorts(file: YardFile, ready: (what: THREE.Object3D) => Promise<void>) {
      const { buildPorts } = await import("./ports.ts"), made = buildPorts(file, ground, this.skin);
      if (!closed) await ready(made.group);
      if (closed || ports) return made.dispose();
      ports = made;
      scene.add(made.group);
    },
    /** How high the deck of a pier or a boat is at a spot, or -Infinity. Null while there are none. */
    afloat: () => (piers || boats ? (x: number, z: number) => Math.max(piers?.top(x, z) ?? -Infinity, boats?.top(x, z) ?? -Infinity) : null),
    /** The containers, cranes and ships of a port, to land on and bump into, or null. */
    cargo: () => ports?.footing ?? null,
    /** The same for piers alone. */
    docks: () => piers?.top ?? null,
    /** The trains that run right now, or null where there are none. */
    rails: () => rails,
    /** Adds the splash pools of a place that has them. They come after the first view, in a file of their own. */
    async addPools(file: PoolFile, spot: (a: [number, number]) => [number, number], still: boolean, ready: (what: THREE.Object3D) => Promise<void>) {
      const { buildPools } = await import("./pools.ts");
      if (closed || pools) return;
      const made = buildPools(file, spot, ground, this.skin, detail.small, still);
      await ready(made.group);
      if (closed || pools) return made.dispose();
      pools = made;
      scene.add(made.group);
    },
    /** The splash pools, or null where there are none or before they are there. */
    pools: () => pools,
    /** The light on people and cars. */
    lamp,
    /** Gets the graphics chip ready for the cars that `close` shows. */
    async readyClose() {
      if (!cars.length || closed) return;
      const twin = new THREE.InstancedMesh(near.body, near.paint, 0);
      twin.instanceColor = traffic.instanceColor;
      await getReady(twin);
    },
    /** Draws things at their real size, for someone standing in the street. */
    close(on: boolean) {
      if (on === real) return;
      real = on; famous?.close(on); traffic.geometry = on ? near.body : far.body; traffic.material = on ? near.paint : far.paint;
      if (on) {
        place ??= placement(cars, ground, extras.left);
        // The map next door has traffic too, but no lights of its own.
        if (!rules) this.obey({ stops: [], round: { value: 0 } });
        drive(0);
      } else { this.obey(null); leave(); }
    },
    /** Show plain cars for the first street view, and wherever the models aren't available. */
    showTraffic(camera: THREE.Camera, url?: string, around?: number) {
      light.tunnels.follow(camera.position, solid);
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
    skin: { defines: extra.defines, uniforms: { uTime: time, ...extra.uniforms, ...sun, ...surfaces.uniforms }, small: detail.small, localPaving: extras.style === "islamabad" },
    terrain: data.hills?.level ? undefined : hills?.material,
    /** The businesses whose names hang on an upper floor. */
    upstairs: () => upstairs,
    nightLights: () => nightLights,
    /** What a landmark's detailed version needs from the city. */
    closeUp: {
      scene, small: detail.small, turf: new Set<(x: number, z: number) => number>(), skin: { defines: { ...extra.defines, ...dark }, uniforms: { ...lit, ...extra.uniforms } },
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
    look, country: Boolean(look.country || look.concrete),
    /** How far the air is clear, where the style says so. */
    clear: look.clear,
    /** The main streets in one piece each, as traffic follows them, and then all other streets. */
    district,

    /** Draws the fronts of the houses near the camera that have a local style, such as the steps of a brownstone. A map without them never loads the code. True while there is more to do. */
    face(squares: { box: Spot["box"]; rows: Rows }[], x: number, z: number, distance: number, made: number, walking: boolean, shops?: ShopSpace[]) {
      if (closed || !squares.length) return false;
      if (distance > 800) { fronts?.clear(); return false; }
      if (distance > 680) return false;
      if (!fronts && !dressmaker) dressmaker = import("./house-fronts.ts").then(({ frontsOf }) => { fronts = frontsOf(scene, ground, () => paintFor({ PAINT: 1 }), detail.small, lit.uFaced.value); nudge(); }, () => {});
      return fronts?.near(squares, x, z, made, walking, shops) ?? false;
    },

    dress(roofTiles:{box:Spot["box"],rows:Rows}[],x:number,z:number,distance:number,revision:number,walking:boolean,usual?:(id:string|0)=>boolean){
      if(closed)return
      if(distance>800){
        pendingRoof=undefined;
        lastX=lastZ=Infinity
        if(dressing){dressing.removeFromParent();dressing.geometry.dispose();dressing=undefined}
        return
      }
      if(distance>=680)return
      if(roofRevision!==revision || lastWalking!==walking || Math.hypot(x-lastX,z-lastZ)>=90){
        roofRevision=revision
        lastWalking=walking
        lastX=x;lastZ=z
        const rows:Rows[]=[]
        for(const {box:b,rows:r} of roofTiles){
          if(b[0]<=2*x+400 && b[2]>=2*x-400 && b[1]<=-2*z+400 && b[3]>=-2*z-400)rows.push(r)
        }
        pendingRoof=dressRoofs(rows,ground,x,z,district,look,walking,usual,solar?.on)
      }
      if(!pendingRoof)return
      const start=performance.now()
      let result=pendingRoof.next()
      while(!result.done && performance.now()-start<1.2)result=pendingRoof.next()
      if(!result.done)return true
      pendingRoof=undefined
      const g=result.value
      if(dressing){dressing.removeFromParent();dressing.geometry.dispose();dressing=undefined}
      if(!g)return
      compactOf(g)
      // Every roof detail has the same (0,-1) surface marker.
      g.setAttribute('aWall',new THREE.BufferAttribute(new Int8Array(g.attributes.aWall.array),2))
      dressing=new THREE.Mesh(g,paintFor({PAINT:1}))
      dressing.renderOrder=10
      scene.add(dressing)

    },
    streets: () => [...streets, ...data.roads.filter((r) => !busy(r))],
    /** Where each car is while someone roams, and which way it goes. */
    cars: solid,
    trafficState: cars,
    /** The seconds that its moving lights go by. */
    clock: time,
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
    /** Where the street lights glow, while they can be seen from above. */
    lamps: () => (lamps.visible ? spots : []),
    /** Hides the lights of the lamps in this list far below the ground, and shows all others. */
    dim(which: Set<number>) { const at = lamps.geometry.attributes.position as THREE.BufferAttribute; spots.forEach(([, y], i) => at.setY(i, which.has(i) ? -900 : y)); at.needsUpdate = true; spill.changed(); },
    /** Everything built, in pieces that give their triangle corners when asked. */
    pieces: (): Piece[] => Array.from([...standing].filter((s) => s.model === undefined || (s.model < CONTRIBUTED ? !walked.has(s.model) : !hidden.has(s.model))), ({ make, box }) => {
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
    /** Steps that build one square. Each is short, so the page can answer in between. With `hold`, it shows once `release` gives it to the graphics chip. What is built goes into `kept`, for `takeAway`. */
    square(spot: Spot, rows: Rows, fresh: boolean, hold = false, kept?: Standing[]) {
      return squareSteps(spot, rows, (make, defines, model) => {
        const own = stand(make, defines, fresh, model, hold);
        kept?.push(own);
        if (castTo.y) spread(own);
      });
    },
    /** Steps that add a square's small pieces to what `square` built. */
    small(rows: Rows, small: Rows, fresh: boolean, hold = false, kept?: Standing[]) {
      return inTurn(small.p).map((some) => { const own = new Set(some.map((p) => p[8])), beside = rows.p.filter((p) => own.has(p[8])); return () => { const added = stand(() => partGeometry(some, (id) => rows.k?.[id] ?? 0, ground, look, beside), { PAINT: 1, SURFACES: 1 }, fresh, undefined, hold); kept?.push(added); if (castTo.y) spread(added); }; });
    },
    /** Takes down what `square` and `small` kept, with the lights on the homes in `rows`, and frees its memory. */
    takeAway(kept: Standing[], rows: Rows[] = []) { for (const own of kept.splice(0)) takeDown(own); for (const r of rows) { const i = homes.indexOf(r); if (i >= 0) homes.splice(i, 1); } },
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
    /** Whether something that was built still waits for `release`. */
    holding: () => held.size > 0,
    /** Gives the graphics chip about this many bytes of what waits, at least one piece, and shows them. Everything goes over, also what is out of view, so the next shadows don't have to load it all at once. */
    release(most: number) {
      const some: Standing[] = [];
      let bytes = 0;
      for (const own of held) {
        if (some.length && bytes + own.bytes > most) break;
        bytes += own.bytes;
        some.push(own);
      }
      for (const own of some) held.delete(own);
      show(some);
      detail.send();
    },
    /** Makes everything again that the graphics chip lost, as when a phone took its memory back. */
    restore(renderer: THREE.WebGLRenderer, done: () => void) {
      // The page kept no copy of the tracks, so they are read and laid again.
      if (rails) { railClock = rails.clock(); rails.dispose(); rails = null; }
      for (const s of standing) {
        const geometry = letGo(compactOf(s.make()));
        s.solid.geometry.dispose();
        s.solid.geometry = geometry;
        if (s.shadow) s.shadow.geometry = geometry;
      }
      hills?.draw(renderer, detail.small);
      spill.changed();
      detail.shade();
      detail.again(renderer, done);
    },
    /** Tints every building by how much is known about it, for people looking for something to improve. */
    setHelp(on: boolean) {
      help = on ? 1 : 0;
    },
    setTime(h: Hour) {
      light.set(h);
      pictures.set(h);
    },
    raining: () => weather === "rain",
    /** `clouds` is how much of the sky they cover, from 0 to 1. Null is an ordinary fair day. */
    setWeather(w: "rain" | "snow" | null, clouds: number | null = null) {
      weather = w;
      gray = w ? 1 : overcast(clouds);
      pictures.cover(clouds);
    },
    /** The time of the year, as "03-22", which blossoms and Christmas lights follow. Null is today, and `NONE` is no season. */
    setDay(day: string | null) {
      chosen = day;
      flowering = Number(inSeason(extras.blossoms, day ?? undefined));
      festal = Number(inSeason(extras.merry, day ?? undefined));
    },
    /** The time of the year that was chosen last, as in `setDay`. */
    day: () => chosen,
    /** Moves the light and weather a step toward what was chosen. */
    settle(step: number) {
      const toward = (u: { value: number }, goal: number) => (u.value += (goal - u.value) * step);
      detail.settle(step);
      past?.settle(step);
      toward(helping, help);
      toward(storm, gray);
      toward(falling, weather ? 1 : 0);
      toward(snow, weather === "snow" ? 1 : 0);
      toward(bloom, flowering);
      toward(rain.level, weather === "rain" ? 0.4 : 0);
      // High in the cold, rain falls as snow, so the flakes are ready while it rains too.
      toward(flakes.level, weather ? 0.95 : 0);
      frost.y += ((weather === "rain" ? 1 : 0) - frost.y) * step;
      frost.z = storm.value;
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
      masts.follow(around.x, around.z, lamps.visible && !real && around.distance > 0 && around.distance < 1500);
      if (famous) famous.night(night > 0.02);
      // Names and round screens show by day too, once the city itself is up. This goes by the clock, because the map's own time stands still for people who prefer less motion.
      else if (extras.lights && !called) {
        if (!since) { since = performance.now(); setTimeout(again, 1550); }
        if (night > 0.02 || performance.now() - since >= 1500) { called = 1; lightStreet().catch(() => setTimeout(() => { called = 0; again(); }, 10_000)); }
      }
      if (extras.christmas) {
        hung += (festal - hung) * step;
        merry.value = Math.max(0, night * 1.6 - 0.6) * hung;
        if (garlands) garlands.glow(merry.value);
        else if (merry.value > 0.05 && !wished) { wished = 1; hangUp().catch(() => setTimeout(() => { wished = 0; }, 10_000)); }
      }
      if (extras.hours) {
        if (openNow) { openNow.group.visible = night > 0.05; if (openNow.group.visible) openNow.follow(); hoursHere.value += (1 - hoursHere.value) * step; }
        else if (night > 0.05 && !asked) { asked = 1; lightUp().catch(() => setTimeout(() => { asked = 0; }, 10_000)); }
      }
      // Close by, the light lies on the ground and the lamp itself is small. From high up only its glow is left.
      bulb.value = scale.value * (real ? 0.16 : 0.3 + 0.7 * THREE.MathUtils.smoothstep(around.distance, 400, 2000));
    },
    /** Before a picture is drawn: how large it is. */
    before(renderer: THREE.WebGLRenderer) { garlands?.before(renderer); spill.before(renderer, light.uniforms.uNight.value, around.x, around.z, around.distance); },
    /** After a picture is drawn: the glow that a camera would add around the lights. */
    finish(renderer: THREE.WebGLRenderer) { const festive = Boolean(garlands) && merry.value > 0.02; if (festive) garlands!.finish(renderer); famous?.finish(renderer, !festive); },
    /** The same for a map beside the open one, whose pictures play on. The glow is the open map's. */
    play(renderer: THREE.WebGLRenderer) { famous?.finish(renderer, false); },
    update(dt: number) {
      time.value += dt;
      drive(dt);
      rails?.update(dt, trainRate);
      pools?.update(dt);
    },
    dispose() {
      if (closed) return;
      closed = true;
      leave();
      surfaces.dispose();
      rails?.dispose();
      footpaths?.dispose();
      pools?.dispose();
      solar?.dispose();
      piers?.dispose();
      boats?.dispose();
      ports?.dispose();
      for (const unload of mounted) unload();
      for (const own of standing) takeDown(own);
      hidden.clear();
      for (const paint of skins.values()) paint.dispose();
      nothing.dispose(); leaf.dispose();
      for (const o of early.children) ((o as THREE.Mesh).material as THREE.Material).dispose();
      detail.dispose();
      spill.dispose();
      hills?.dispose();
      past?.dispose();
      famous?.dispose();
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
// Local camera study. Decorative pieces do not become walking surfaces.
function* dressRoofs(rows: Rows[], ground:Ground, x:number,z:number, district:number, look:Look, walking:boolean, usual?:(id:string|0)=>boolean, panels?:Set<number>) {
 const mesh=cornersOf({position:3,normal:3,aWall:2,aBuild:4,aPaint:3})
 const stood:Stood=new Map()
 const dressed=district>=0 && (yield* dressDistrict(mesh,rows,ground,x,z,district,look,walking,stood))
 return (yield* furnishRoofs(mesh,rows,ground,x,z,look,usual,stood,panels)) || dressed ? mesh.done() : null
}
function* dressDistrict(mesh:ReturnType<typeof cornersOf>, rows: Rows[], ground:Ground, x:number,z:number, district:number, look:Look, walking:boolean, stood:Stood) {
 const near:{p:Part,d:number,all:Part[]}[]=[]
 for(const row of rows){
   yield;
   const candidates:Part[]=[]
   for(const p of row.p){
     if(p[8]>=CONTRIBUTED || p[0]<20 || p[0]-p[1]<12 || p[10]<2*x-500 || p[10]>2*x+500 || Math.abs(p[11]+2*z)>500)continue
     if(district===2?p[2]!==5:p[2]!==0)continue
     candidates.push(p)
   }
   if(!candidates.length)continue
   const groups=new Map<number,Part[]>()
   for(const p of row.p){const a=groups.get(p[8]);if(a)a.push(p);else groups.set(p[8],[p])}
   for(const p of candidates){
     const all=groups.get(p[8])!
     if(all.some(q=>q!==p && q[0]>=p[0]))continue
     const d=Math.hypot(p[10]*.5-x,p[11]*.5+z)
     if(d<200)near.push({p,d,all})
   }
 }
 near.sort((a,b)=>a.d-b.d)
 if(!near.length)return false
 const lead=[.13,.17,.22], rim=[.56,.59,.60],glass=[.095,.19,.26],stone=[.54,.48,.39]
 let budget=1180
 for(const {p,all} of near.slice(0,65)){
   yield;
   const group=p[8]
   if(group >= CONTRIBUTED || budget<8)break
   const ring=pairs(p.slice(10) as number[]), n=ring.length
   if(n<3||n>48||THREE.ShapeUtils.area(ring)<75)continue
   const floor=footing(ground,all.flatMap(q=>pairs(q.slice(10) as number[])))
   const top=floor.foot+floor.rise+p[0]*.5, rise=p[3]*.5, eave=top-rise
   const free=ring.map((_,i)=>Math.floor(p[4]/2**i)%2===0)
   const dorm=p[2]===5
   const deck=setBack(ring,free,dorm?rise*.45:.46)
   if(!deck || (dorm && rise<2.1))continue
   let lantern=false
   const has={housed:false,taken:[]} as {housed:boolean,taken:[number,number,number][]}
   stood.set(p,has)
   const about=[(group*7.31)%97,0,5,top]
   for(let i=0;i<n&&budget>=8;i++){
     if(!free[i])continue
     const a=ring[i],j=(i+1)%n,b=ring[j],len=a.distanceTo(b)
     if(len<4)continue
     const dx=(b.x-a.x)/len,dy=(b.y-a.y)/len
     const lo=Math.max(0,(deck[i].x-a.x)*dx+(deck[i].y-a.y)*dy),hi=Math.min(len,(deck[j].x-a.x)*dx+(deck[j].y-a.y)*dy)
     const point=(u:number,v:number,h:number)=>[a.x+dx*u-dy*v,h,-a.y-dy*u-dx*v]
     const quad=(A:number[],B:number[],C:number[],D:number[],color:number[],nx=dy,ny=0,nz=dx)=>{
       budget--
       for(const q of [A,B,C,A,C,D])mesh.put(q[0],q[1],q[2],nx,ny,nz,0,-1,about,color)
     }
     if(!lantern && budget>=(district===0?88:56) && hi-lo>9){
       const pick=rollOf(group,91)
       const chimney=district>=2 && pick<(dorm?.84:.68)
       const flank=chimney && budget>=92 && hi-lo>17 && (dorm||pick>.14)
       const glassStart=flank?lo+6:lo
       for(const stack of (flank?[true,false]:[chimney])){
       const u=stack&&flank?lo+2.7:(glassStart+hi)*.5, half=stack?1.75:Math.min(5+rollOf(group,72)*6,(hi-glassStart)*.31), wide=stack?.56:(dorm?2.15:Math.min(half*.75, district===0?5.4:3.75))
       // Require a full perimeter inside the inset roof, including concave edges.
       const insideDeck=(depth:number)=>{
         const centre=point(u,depth,0),w=half+.45,h=wide+.45
         if(!holds(deck,centre[0],-centre[2]))return false
         let prev=deck[n-1]
         let X=(prev.x-centre[0])*dx+(prev.y+centre[2])*dy,Y=-(prev.x-centre[0])*dy+(prev.y+centre[2])*dx
         for(const r of deck){
           const U=(r.x-centre[0])*dx+(r.y+centre[2])*dy,V=-(r.x-centre[0])*dy+(r.y+centre[2])*dx
           // Separating axes of rectangle and segment.
           if(Math.min(X,U)<=w&&Math.max(X,U)>=-w&&Math.min(Y,V)<=h&&Math.max(Y,V)>=-h&&Math.abs(X*V-Y*U)<=w*Math.abs(V-Y)+h*Math.abs(U-X))return false
           X=U;Y=V
         }
         return true
       }
       for(const depth of stack?[3.5,5,8,12]:[6,10,15,21]){
         if(!insideDeck(depth))continue
         lantern=true
         const middle=point(u,depth,0)
         has.taken.push([middle[0],-middle[2],Math.hypot(half,wide)+.3])
         if(!stack && district<2 && pick<.81)has.housed=true
         if(stack){
           const potCount=dorm?4:3, height=top+1.6+rollOf(group,54)*1.2
           const brick=dorm?[.61,.51,.38]:[.39,.23,.15]
           const block=(w:number,d:number,y:number,h:number,c:number[])=>{
             const pt=(s:number,t:number,z:number)=>point(u+s*w,depth+t*d,z)
             for(const k of [-1,1]){
               quad(pt(-1,k,y),pt(1,k,y),pt(1,k,h),pt(-1,k,h),c,-dy*k,0,-dx*k)
               quad(pt(k,-1,y),pt(k,1,y),pt(k,1,h),pt(k,-1,h),c,k*dx,0,-k*dy)
             }
             quad(pt(-1,-1,h),pt(1,-1,h),pt(1,1,h),pt(-1,1,h),c,0,1,0)
           }
           block(half,wide,top-1,height,brick)
           block(half+.13,wide+.13,height,height+.2,stone)
           for(let k=0;k<potCount;k++){
             const s=u+(k-(potCount-1)*.5)*(dorm?.64:.79),h=height+.75+rollOf(group,40+k)*.58
             const p=(i:number,y:number)=>point(s+.245*Math.cos(i*Math.PI/3),depth+.245*Math.sin(i*Math.PI/3),y)
             for(let j=0;j<6;j++){
               const angle=(j+.5)*Math.PI/3
               quad(p(j,height+.2),p(j+1,height+.2),p(j+1,h),p(j,h),dorm?[.58,.21,.075]:[.72,.31,.11],dx*Math.cos(angle)-dy*Math.sin(angle),0,-dy*Math.cos(angle)-dx*Math.sin(angle))
             }
             for(const j of [0,3])quad(p(j,h),p(j+1,h),p(j+2,h),p(j+3,h),[.035,.028,.022],0,1,0)
           }
           break
         }

         if(district<2 && pick<.81){
           const brick=district===1 && p[0]<130
           const wall=brick?[.41,.18,.105]:district===1?[.45,.43,.38]:[.37,.42,.46]
           const cap=brick?stone:rim
           const tier=(w:number,d:number,y:number,h:number,c:number[])=>{
             const pt=(s:number,t:number,z:number)=>point(u+s*w,depth+t*d,z)
             for(const k of [-1,1]){
               quad(pt(-1,k,y),pt(1,k,y),pt(1,k,h),pt(-1,k,h),c,-dy*k,0,-dx*k)
               quad(pt(k,-1,y),pt(k,1,y),pt(k,1,h),pt(k,-1,h),c,k*dx,0,-k*dy)
             }
             quad(pt(-1,-1,h),pt(1,-1,h),pt(1,1,h),pt(-1,1,h),c,0,1,0)
           }
           const tall=p[0]>130, lift=tall?1.7+pick*2.8:0
           const h=top+(brick?2.15:2.9)+lift*.36
           tier(half,wide,top-1.05,h,wall)
           tier(half+.17,wide+.17,h,h+.28,cap)
           tier(half*.83,wide*.77,h+.28,h+.32,lead)
           if(district===0 && pick<.36 && wide>2.3 && half>3){
             const y=h+.32
             tier(1.42,1.42,y,y+1.25,lead)
             const plank=[.31,.18,.095],slate=[.08,.105,.135]
             for(let i=0;i<10;i++){
               const a=i*Math.PI/5,b=(i+1)*Math.PI/5
               const pt=(t:number,z:number,r=2.08)=>point(u+r*Math.cos(t),depth+r*Math.sin(t),y+z)
               const nx=dx*Math.cos((a+b)/2)-dy*Math.sin((a+b)/2),nz=-dy*Math.cos((a+b)/2)-dx*Math.sin((a+b)/2)
               quad(pt(a,1.25),pt(b,1.25),pt(b,5.6),pt(a,5.6),plank,nx,0,nz)
               quad(pt(a,5.6),pt(b,5.6),pt(a,6.7,0),pt(a,6.7,0),slate,nx*.47,.88,nz*.47)
               for(const z of [1.32,4.95])quad(pt(a,z,2.11),pt(b,z,2.11),pt(b,z+.16,2.11),pt(a,z+.16,2.11),slate,nx,0,nz)
             }
           }else if(!brick && p[0]>100){
             tier(half*.64,wide*.63,h+.32,h+1.8+lift,glass)
             tier(half*.68,wide*.68,h+1.8+lift,h+2.1+lift,cap)
           }
           for(const k of [-1,1]){
             const t=depth+k*(wide+.025)
             const panel=(a:number,b:number,y:number,z:number,c:number[])=>quad(point(u+a,t,y),point(u+b,t,y),point(u+b,t,z),point(u+a,t,z),c,-dy*k,0,-dx*k)
             for(let i=-2;i<=2;i++)panel(half*(i*.34-.135),half*(i*.34+.135),top+.52,h-.31,glass)
           }
           break
         }
         const l=u-half,r=u+half,base=top+.32,crest=base+wide*.53
         const q=(s:number,t:number,h:number)=>point(s,depth+t,h)
         const sky=dorm?[.38,.56,.68]:[.36,.5,.57],slate=dorm?[.13,.22,.31]:[.19,.30,.39]
         for(const k of [-1,1]){
           const t=k*wide
           quad(q(l,t,top-1),q(r,t,top-1),q(r,t,base),q(l,t,base),lead,-dy*k,0,-dx*k)
           const slope=(a:number,b:number,h:number,c:number[])=>quad(q(a,t,base+h),q(b,t,base+h),q(b,0,crest+h),q(a,0,crest+h),c,-dy*k*.47,.88,-dx*k*.47)
           slope(l,r,0,k===1?sky:slate)
           const panes=Math.ceil(half*.78)
           for(let i=0;i<=panes;i++){const a=l+2*half*i/panes;slope(a-.065,a+.065,.055,rim)}
           const a=k<0?l:r
           quad(q(a,-wide,top-1),q(a,wide,top-1),q(a,wide,base),q(a,-wide,base),lead,k*dx,0,-k*dy)
           quad(q(a,-wide,base),q(a,wide,base),q(a,0,crest),q(a,0,crest),rim,k*dx,0,-k*dy)
         }
         quad(q(l,-.15,crest+.06),q(r,-.15,crest+.06),q(r,.15,crest+.06),q(l,.15,crest+.06),rim,0,1,0)
         break
       }
     }
     }
     if(!dorm){
       if(hi-lo<2||!holds(ring,a.x+dx*(lo+hi)/2-dy*.5,a.y+dy*(lo+hi)/2+dx*.5))continue
       const h=top+(district===0?.88:district===1?.64:.52)
       for(const k of [-1,1]){
         const s=k<0?lo:hi
         quad(point(s,0,top),point(s,.44,top),point(s,.44,h),point(s,0,h),lead,k*dx,0,-k*dy)
       }
       const coping=district===1?stone:rim
       quad(point(lo,0,top),point(hi,0,top),point(hi,0,h-.18),point(lo,0,h-.18),lead)
       quad(point(lo,0,h-.18),point(hi,0,h-.18),point(hi,0,h),point(lo,0,h),coping)
       quad(point(lo,0,h),point(hi,0,h),point(hi,.44,h),point(lo,.44,h),district===3?stone:rim,0,1,0)
       quad(point(hi,.44,top-1),point(lo,.44,top-1),point(lo,.44,h),point(hi,.44,h),lead,-dy,0,-dx)
       continue
     }
     // On the street, trim.ts draws the cornice, the balcony and the attic windows of these houses.
     if(walking && trimsAttic(p,Math.max(...all.map(q=>q[0]))/2,top-floor.foot,look))continue
     if(hi-lo>2 && budget>=12){
       quad(point(lo,-.035,eave-.41),point(hi,-.035,eave-.41),point(hi,-.035,eave+.13),point(lo,-.035,eave+.13),stone)
       quad(point(lo,-.035,eave+.13),point(hi,-.035,eave+.13),point(hi,.18,eave+.16),point(lo,.18,eave+.16),rim,0,1,0)
     }

     const zinc=rollOf(group,27)<.55?[.37,.45,.52]:[.53,.58,.61]
     const iron=[.055,.073,.09]
     const count=Math.min(7,Math.floor((hi-lo)/3.8))
     const posts=Math.min(24,Math.ceil((hi-lo)/1.25))
     if(count && hi-lo>8 && budget>=posts+12+10*count){
       const line=(y:number,h:number,f:number,c:number[])=>quad(point(lo,f,y),point(hi,f,y),point(hi,f,h),point(lo,f,h),c)
       const y=eave-3.12
       quad(point(lo,0,y),point(hi,0,y),point(hi,-.78,y),point(lo,-.78,y),rim,0,1,0)
       line(y-.21,y,-.78,stone)
       for(const k of [0,1]){
         const u=k?hi:lo
         quad(point(u,0,y+.94),point(u,-.73,y+.94),point(u,-.73,y+1.023),point(u,0,y+1.023),iron,k?dx:-dx,0,k?-dy:dy)
         quad(point(u,0,y-.21),point(u,-.78,y-.21),point(u,-.78,y),point(u,0,y),stone,k?dx:-dx,0,k?-dy:dy)
       }
       for(const height of [.2,.94])line(y+height,y+height+.083,-.73,iron)
       quad(point(lo,0,y-.21),point(hi,0,y-.21),point(hi,-.78,y-.21),point(lo,-.78,y-.21),stone,0,-1,0)
       for(let j=0;j<=posts;j++){
         const u=lo+(hi-lo)*j/posts
         quad(point(u-.036,-.73,y),point(u+.036,-.73,y),point(u+.036,-.73,y+.94),point(u-.036,-.73,y+.94),iron)
       }
     }
     const hoodRise=.57+rollOf(group,72)*.26
     for(let t=0;t<count&&budget>=10;t++){
       const mid=lo+(hi-lo)*(t+.5)/count,l=mid-.94,r=mid+.94
       const low=eave+.35,h=eave+Math.min(2.78,rise*.86),v=.085,back=(h+hoodRise-eave)*.45
       const front=(u:number,w:number,y:number,H:number,f:number,c:number[])=>quad(point(u,f,y),point(w,f,y),point(w,f,H),point(u,f,H),c)
       front(l,r,low,h,v,zinc)
       front(l+.16,r-.16,low+.16,h-.16,v-.04,glass)
       front(mid-.044,mid+.044,low+.16,h-.16,v-.07,rim)
       front(l+.16,r-.16,h-.66,h-.58,v-.07,rim)
       front(l-.12,r+.12,low-.15,low+.16,v-.16,stone)
       const peak=point(mid,-.17,h+hoodRise)
       quad(point(l,-.17,h-.05),point(r,-.17,h-.05),peak,peak,zinc)
       for(const k of [-1,1]){
         const u=mid+k*.94
         quad(point(u,-.17,h-.05),point(u,back+.14,h-.05),point(mid,back+.14,h+hoodRise),peak,zinc,k*dx*.43,.9,-k*dy*.43)
         quad(point(u,v,low),point(u,(h-eave)*.45,h),point(u,-.17,h),point(u,v,h-.16),lead,k*dx,0,-k*dy)
       }
     }
   }
 }
 return budget<1180
}
