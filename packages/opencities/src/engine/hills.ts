import * as THREE from "three";
import { concrete as concreteFinish } from "./concrete.ts";
import { aside } from "./aside.ts";
import { type Pit, pitWalls, sunk } from "./pit.ts";
import { CLEARANCE, openings, WALL_HALF, type Tunnel } from "./tunnel.ts";
import { lampsOf } from "./tunnel-light.ts";
import { cornersOf } from "./corners.ts";
import { picture } from "./detail.ts";
import { type Fine, finerOf } from "./fine.ts";
import { grains } from "./grains.ts";
import { sheerPicture } from "./sheer.ts";
import { beyondFragment, fog, LIGHT, type Stone, STONES, terrainFragment, terrainVertex } from "./shaders.ts";
import { PATCH_CELLS, terrainGrid, terrainPatches } from "./terrain.ts";

/** Real ground heights on a square grid, in decimeters above the sea. Each number is the change from the one before it, row by row from the north, which keeps the file small. */
export type Hills = { /** The elevation that counts as 0, where it isn't the sea. */ low?: number; /** The lowest ground is one even level, so it is drawn as sharply as a flat map, and only what rises above it is painted on the slopes. */ level?: boolean; half: number; across: number; steps: number[]; /** Finer ground in some of the squares. */ fine?: Fine; /** Roads that run through a hill. */ tunnels?: Tunnel[]; /** Squares and stairs below the street. */ pits?: Pit[] };
/** Coarse heights around the hills, which leave a hole for them: `ring` is how many squares wide it is on each side. */
export type Beyond = Hills & { ring: number; /** It has no photo of its own. */ bare?: boolean };
/** A raised road, or a bridge cable when it is under 2 meters wide: width, then east, north and up for each point, in half meters. */
export type Deck = [width: number, ...line: number[]];
/** The ground's height in meters at a place in the scene. */
export type Ground = ((x: number, z: number) => number) & { folds?: Folds };
/** Where the flat triangles of the ground meet: along the sides of its squares, `cell` meters wide, and across each from northeast to southwest. In a square that `fine` names, the same `small` meters apart. */
export type Folds = { /** The ground without its pits, whose walls paving doesn't run down. */ plain: Ground; half: number; cell: number; small: number; fine?: (column: number, row: number) => boolean };

const FLAT: Ground = () => 0;

export function groundOf(hills?: Hills): Ground {
  if (!hills) return FLAT;
  const plain = plainGround(hills);
  const { half, across, fine } = hills, cell = (2 * half) / (across - 1), finer = fine && finerFor(hills);
  const folds: Folds = { plain, half, cell, small: cell / (fine?.across ?? 1), fine: finer && ((column, row) => finer.has(row * across + column)) };
  return Object.assign(hills.pits?.length ? sunk(plain, hills.pits) : (x: number, z: number) => plain(x, z), { folds });
}

/** Pit walls meet the uncut surface. Keep the original grid as the cache key for both surfaces. */
function plainGround(hills: Hills): Ground {
  const { half, across } = hills, up = heightsOf(hills), cell = (2 * half) / (across - 1), finer = hills.fine ? finerFor(hills) : null, n = hills.fine?.across ?? 1;
  /** Two flat triangles in a square, the same ones the ground is drawn with, so nothing floats or sinks. */
  const flat = (list: Float32Array, at: number, row: number, u: number, v: number) => {
    const a = list[at], b = list[at + 1], d = list[at + row], e = list[at + row + 1];
    return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
  };
  return (x, z) => {
    const c = Math.min(across - 1.001, Math.max(0, (x + half) / cell)), r = Math.min(across - 1.001, Math.max(0, (z + half) / cell));
    const i = Math.floor(c), j = Math.floor(r), u = c - i, v = r - j, at = j * across + i;
    const own = finer?.get(at);
    if (!own) return flat(up, at, across, u, v);
    const a = Math.min(n - 1, Math.floor(u * n)), b = Math.min(n - 1, Math.floor(v * n));
    return flat(own, b * (n + 1) + a, n + 1, u * n - a, v * n - b);
  };
}

/** The highest ground on the map, in meters. */
export const highestOf = (hills?: Hills) => hills ? heightsOf(hills).reduce((a, b) => Math.max(a, b), 0) : 0;

const kept = new WeakMap<Hills, Float32Array>();
function heightsOf(hills: Hills) {
  let up = kept.get(hills);
  if (!up) {
    up = new Float32Array(hills.steps.length);
    let sum = 0;
    hills.steps.forEach((s, i) => (up![i] = (sum += s) / 10));
    kept.set(hills, up);
  }
  return up;
}

const keptFiner = new WeakMap<Hills, Map<number, Float32Array>>();
function finerFor(hills: Hills) {
  let finer = keptFiner.get(hills);
  if (!finer) keptFiner.set(hills, (finer = finerOf(hills, heightsOf(hills))));
  return finer;
}

/** Where a building stands on a slope: the lowest ground under it, and how far its middle is above that. */
export function footing(ground: Ground, ring: THREE.Vector2[]) {
  if (ground === FLAT) return { foot: 0, rise: 0 };
  const under = ring.map((p) => ground(p.x, -p.y)), foot = Math.min(...under);
  return { foot, rise: under.reduce((a, b) => a + b, 0) / under.length - foot };
}

/** Flat layers in the order they are painted. One that is `over` keeps to the land. */
export type Paint = { geometry: THREE.BufferGeometry; color: string; over?: boolean; /** Wild grass, whose color stays when the photo arrives. */ wild?: boolean }[];
/** Whether any of it is a beach. Only such a map asks the ground to look for sand, so every other one is drawn as before. */
export const hasSand = (paint: Paint) => paint.some((p) => p.color === LIGHT.sand);
/** Paints flat layers into one picture of a box: west, north, east and south in the scene. Where nothing is painted, it stays clear. */
export function paintFlat(renderer: THREE.WebGLRenderer, paint: Paint, [west, north, east, south]: [number, number, number, number], size: number) {
  const only = new THREE.Scene(), x = (west + east) / 2, z = (north + south) / 2;
  const target = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  target.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const eye = new THREE.OrthographicCamera(west - x, east - x, z - north, z - south, 1, 100);
  eye.position.set(x, 50, z);
  eye.up.set(0, 0, -1);
  eye.lookAt(x, 0, z);
  // With a beach, a layer that is `over` leaves no color past the shore, so the ground can take the empty sea back out of a mixed pixel.
  const sandy = hasSand(paint);
  const used = paint.map(({ geometry, color, over }, i) => {
    // Streets and parks keep to the land, so one that crosses water doesn't paint a causeway.
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), side: THREE.DoubleSide, depthTest: false, depthWrite: false, ...(over && { transparent: true, blending: THREE.CustomBlending, blendSrc: sandy ? THREE.DstAlphaFactor : THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }) });
    const o = new THREE.Mesh(geometry, m);
    o.renderOrder = i;
    // Three draws see-through things last, so everything counts as see-through to keep the order.
    m.transparent = true;
    o.frustumCulled = false;
    only.add(o);
    return m;
  });
  const before = renderer.getRenderTarget(), color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
  renderer.setRenderTarget(target);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  // This private scene contains uncullable layers in exact paint order.
  // Sorting them only computes unused bounding spheres for disposable buffers.
  const sorting = renderer.sortObjects;
  try {
    renderer.sortObjects = false;
    aside(renderer, () => renderer.render(only, eye));
  } finally {
    renderer.sortObjects = sorting;
  }
  renderer.setRenderTarget(before);
  renderer.setClearColor(color, alpha);
  used.forEach((m) => m.dispose());
  paint.forEach((p) => p.geometry.dispose());
  return target;
}

/** What the ground's shader has to know about the rock. Phones leave out the treetops, which cost the most. */
const stoneDefines = (stone?: Stone, small = false) => (stone ? { STONE: STONES[stone].kind, SHOWS: `vec2(${STONES[stone].shows.map((v) => v.toFixed(3)).join(", ")})`, ...(!small && { CANOPY: 1 }) } : {});

/** How many pixels show where wild grass grows: 8 to 16 meters each, so its edge is about as wide. */
export const softSize = (half: number) => Math.min(2048, 2 ** Math.ceil(Math.log2((2 * half) / 16)));

/** The hills, wearing the map's own colors until the photos arrive. `paint` holds the flat layers in the order they are painted. */
export function buildHills(hills: Hills, paint: Paint, uniforms: Record<string, THREE.IUniform>, cliffs = false, country = false, stream = false, rock?: string, close?: { /** Meters from the center. */ half: number; paint: Paint; walk: string }, small = false, stone?: Stone, bare = false) {
  const { half, across } = hills, grid = terrainGrid(hills, heightsOf(hills), hills.fine && finerFor(hills));
  const straw = paint.find((p) => p.wild), grown = { value: null as THREE.Texture | null }, map = { value: null as THREE.Texture | null }, middle = { value: null as THREE.Texture | null };
  const cliff = stone ? sheerPicture(heightsOf(hills), across, half) : null;
  // Only from above, so whoever is in a cutting sees the sky.
  const material = new THREE.ShaderMaterial({ defines: { PHOTO: 1, HILLS: 1, ...(uniforms.uPhotoAtlas && { STREAMED_SCENERY: 1 }), ...(cliffs && { CLIFFS: 1, ...grains().defines }), ...(country && { COUNTRY: 1 }), ...(rock && { ROCK: 1, ...(!stone && { SNOWY: 1 }) }), ...stoneDefines(stone, small), ...(bare && { BARE: 1 }), ...(hasSand(paint) && { SAND: 1 }), ...(straw && { STRAW: 1 }), ...(uniforms.uFestive && { FESTIVE: 1 }), ...(hills.level && { LEVEL: 1 }), ...(close && { CLOSE: close.half.toFixed(1) }), ...(small && { FEW_WAVES: 1 }), ...(uniforms.uWaterColor && { RIVER: 1 }) }, vertexShader: terrainVertex, fragmentShader: terrainFragment, uniforms: { ...uniforms, ...(cliffs && grains().uniforms), uPaint: map, uPaintClose: middle, ...(cliff && { uSheer: { value: cliff } }), uWalkColor: { value: new THREE.Color(close?.walk) }, uWaterColor: uniforms.uWaterColor ?? { value: new THREE.Color(LIGHT.water) }, uSandColor: { value: new THREE.Color(LIGHT.sand) }, uHalf: { value: half }, ...(straw && { uWildColor: { value: new THREE.Color(straw.color) }, uStraw: grown }), ...(bare && { uBeyond: { value: null }, uSeen: { value: 0 }, uBeyondHalf: { value: 1 } }), ...((rock || stone) && { uRock: { value: new THREE.Color(rock ?? STONES[stone!].color) } }) } });
  if (hills.tunnels) portals(material, hills.tunnels);
  const below = hills.pits?.length ? pitsOf(hills, hills.pits, material) : null;
  const patches = stream && across > PATCH_CELLS + 1 ? terrainPatches(hills, grid, groundOf(hills), material) : null;
  const mesh = patches?.mesh ?? new THREE.Mesh(grid.exact({ x0: 0, z0: 0, x1: across - 1, z1: across - 1 }), material);
  if (!patches) {
    mesh.renderOrder = 5;
    mesh.frustumCulled = false;
  }
  if (below) mesh.add(below);
  let target: THREE.WebGLRenderTarget | null = null, sharper: THREE.WebGLRenderTarget | null = null, meadows: THREE.WebGLRenderTarget | null = null;
  let closed = false;
  return {
    mesh,
    material,
    /** What the flat land under the shore needs to know where the beaches are, if there are any. */
    beaches: hasSand(paint) ? { uPaint: map, uHalf: material.uniforms.uHalf, uSandColor: material.uniforms.uSandColor } : null,
    /** The picture of the land, parks and streets, for what lies on the ground beside them. */
    paint: { uPaint: map, uHalf: material.uniforms.uHalf },
    follow: patches?.follow,
    status: () => patches?.status() ?? null,
    /** Paints the land, parks and streets into one picture, once. Where nothing is painted, the sea shows. */
    draw(renderer: THREE.WebGLRenderer, small: boolean) {
      if (closed) return;
      const size = Math.min(small ? 2048 : 4096, renderer.capabilities.maxTextureSize);
      if (straw) {
        meadows?.dispose();
        meadows = paintFlat(renderer, [{ geometry: straw.geometry.clone(), color: "#ffffff" }], [-half, -half, half, half], softSize(half));
        grown.value = meadows.texture;
      }
      target?.dispose();
      target = paintFlat(renderer, paint, [-half, -half, half, half], size);
      map.value = target.texture;
      if (!close) return;
      sharper?.dispose();
      sharper = paintFlat(renderer, close.paint, [-close.half, -close.half, close.half, close.half], size / 2);
      middle.value = sharper.texture;
    },
    dispose() {
      if (closed) return;
      closed = true;
      patches?.dispose();
      cliff?.dispose();
      below?.geometry.dispose();
      below?.material.dispose();
      target?.dispose();
      sharper?.dispose();
      meadows?.dispose();
      target = sharper = meadows = null;
      map.value = middle.value = grown.value = null;
    },
  };
}

/** Lower than this, in meters, coarse ground by the coast is taken for the sea. */
const SHORE = 1;

/** The mountains past the map's edge. By the sea, only what stands above the water is drawn. A strip closes the gap where the coarse ground meets the fine. */
export function buildBeyond(beyond: Beyond, hills: Hills, ground: Ground, wild: string, uniforms: Record<string, THREE.IUniform>, coastal = false, edge?: string, look: { rock?: string; stone?: Stone; small?: boolean } = {}) {
  const { half, across, ring } = beyond, up = heightsOf(beyond), cell = (2 * half) / (across - 1), last = across - 1 - ring;
  const position: number[] = [], normal: number[] = [], index: number[] = [], n = new THREE.Vector3();
  const at = (i: number, j: number) => up[Math.min(across - 1, Math.max(0, j)) * across + Math.min(across - 1, Math.max(0, i))];
  for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) {
    position.push(i * cell - half, at(i, j), j * cell - half);
    normal.push(...n.set(at(i - 1, j) - at(i + 1, j), 2 * cell, at(i, j - 1) - at(i, j + 1)).normalize().toArray());
    if (i + 1 < across && j + 1 < across && !(i >= ring && i < last && j >= ring && j < last) && !(coastal && Math.max(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)) < SHORE)) { const a = j * across + i, d = a + across; index.push(a, d, a + 1, a + 1, d, d + 1); }
  }
  const coarse = groundOf(beyond), fine = hills.across - 1;
  for (const [x0, z0, x1, z1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) for (let k = 0; k <= fine; k++) {
    const x = hills.half * (x0 + ((x1 - x0) * k) / fine), z = hills.half * (z0 + ((z1 - z0) * k) / fine), a = position.length / 3;
    position.push(x, ground(x, z), z, x, coarse(x, z), z);
    normal.push(0, 1, 0, 0, 1, 0);
    // Over the sea there is no gap to close.
    if (k < fine && !(coastal && coarse(x, z) < SHORE)) index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  const g = new THREE.BufferGeometry(), photo = { value: null as THREE.Texture | null }, seen = { value: 0 };
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ defines: { ...(coastal && { SHORE: SHORE.toFixed(1) }), ...(edge && { EDGE: edge }), ...stoneDefines(look.stone, look.small), ...(look.stone && grains().defines) }, vertexShader: terrainVertex, fragmentShader: beyondFragment, uniforms: { ...uniforms, ...(look.stone && grains().uniforms), ...(look.stone && { uRock: { value: new THREE.Color(look.rock ?? STONES[look.stone].color) } }), uBeyond: photo, uSeen: seen, uWild: { value: new THREE.Color(wild) }, uHalf: { value: half } }, side: THREE.DoubleSide }));
  mesh.renderOrder = 5;
  mesh.frustumCulled = false;
  let gone = false;
  return {
    mesh,
    /** Lets hills without a photo of their own take their color from this one. */
    lend(hills: THREE.Object3D) { const colors = { uBeyond: photo, uSeen: seen, uBeyondHalf: { value: half } }; hills.traverse((o) => { if (o instanceof THREE.Mesh) Object.assign(o.material.uniforms, colors); }); },
    load(url: string, done: () => void) { picture(url).then((t) => { if (gone) return t.dispose(); photo.value?.dispose(); photo.value = t; done(); }, () => {}); },
    settle(step: number) { if (photo.value) seen.value += (1 - seen.value) * step; },
    dispose() { gone = true; photo.value?.dispose(); },
  };
}

/** By deck index. Only the striped road also carries cars. */
export type DeckPaths = Partial<Record<number, "walk" | "cycle" | "orange" | "shared" | "circle" | "model" | "lanes">>;
type Raised = { paths?: DeckPaths; ground?: (x: number, z: number) => number; /** Which decks are earth ramps. */ banks?: number[]; /** Supports, each as [east, north, height of the road, direction, width of the road]. */ posts?: number[][]; /** Paved ground that a landmark's own model draws. A road beside it has no wall there. */ floors?: Deck[] };

/** Bridges and raised roads: a road on top, a side you can see, and a soffit. Ramps reach the ground, and edges have a low wall except where another road or a paved floor joins. */
export const deckGeometry = (decks: Deck[], road: string, colors?: string[], raised?: Raised) => decksOf(decks, road, colors, raised)();

/** The same, for making only some of the roads at a time. They still join the others. */
export function decksOf(decks: Deck[], road: string, colors?: string[], { ground = () => 0, banks, posts = [], paths, floors = [] }: Raised = {}) {
  let all: ReturnType<typeof cornersOf>;
  const top = new THREE.Color(road).toArray(), solid = new Set(banks), concrete = new THREE.Color("#a3a29d").toArray();
  // Building uses occupy 0 through 4. Pack deck uses above them, with knowledge 0.
  const plain = [5, 0, 5, 20], hanging = [5, 4 * 5, 5, 20], grounded = [5, 4 * 6, 5, 20];
  // Plain faces have no windows. Reuse their bay and height for the distances
  // below the lip and above grade. Keep wall heights positive even underground.
  const face = (p: THREE.Vector3[], n: THREE.Vector3, color: number[], isTop = false, cast = false, buried?: number) => {
    const about = !cast ? plain : buried === undefined ? hanging : grounded, vertical = cast && !n.y;
    const corner = (i: number) => {
      const a = p[i], rise = vertical ? a.y - p[3 - i].y : 0;
      const foot = buried === undefined ? 0 : Math.max(0, rise) - buried;
      return all.put(a.x, a.y, a.z, n.x, n.y, n.z, rise < 0 ? -rise : 0, isTop ? -1 : 20 + foot, about, color);
    };
    const first = corner(0);
    corner(1);
    const third = corner(2);
    all.again(first); all.again(third); corner(3);
  };
  const CELL = 30, squares = new Map<string, { index: number; a: THREE.Vector3; b: THREE.Vector3; half: number }[]>();
  /** Whether another raised road carries on past this edge. */
  const joined = (index: number, x: number, y: number, z: number) => (squares.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []).some((s) => {
    if (s.index === index) return false;
    const dx = s.b.x - s.a.x, dz = s.b.z - s.a.z, t = Math.max(0, Math.min(1, ((x - s.a.x) * dx + (z - s.a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(s.a.x + dx * t - x, s.a.z + dz * t - z) < s.half && Math.abs(s.a.y + (s.b.y - s.a.y) * t - y) < 1.3;
  });
  const read = ([width, ...flat]: Deck, index: number) => {
    const line: THREE.Vector3[] = [];
    for (let i = 0; i < flat.length; i += 3) line.push(new THREE.Vector3(flat[i] / 2, flat[i + 2] / 2, -flat[i + 1] / 2));
    if (banks && width >= 2) for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], half = width / 2 + (paths?.[index] ? 0.1 : 0.9); for (let x = Math.floor((Math.min(a.x, b.x) - half) / CELL); x <= Math.floor((Math.max(a.x, b.x) + half) / CELL); x++) for (let z = Math.floor((Math.min(a.z, b.z) - half) / CELL); z <= Math.floor((Math.max(a.z, b.z) + half) / CELL); z++) { const k = `${x},${z}`, l = squares.get(k), s = { index, a, b, half }; if (l) l.push(s); else squares.set(k, [s]); } }
    return line;
  }, lines = decks.map(read);
  floors.forEach((f) => read(f, -1));
  return (which = lines.map((_, i) => i), held = posts.map((_, i) => i)) => {
  all = cornersOf({ position: 3, normal: 3, aWall: 2, aBuild: 4, aPaint: 3 });
  for (const index of which) {
    const line = lines[index];
    const width = decks[index][0], kind = paths?.[index], half = width / 2 + (kind ? 0 : 0.8);
    // The five round platforms of the Circle Bridge supply their own visible deck and railings, and so do the models of small bridges.
    if (kind === "circle" || kind === "model") continue;
    // The Golden Gate Bridge is orange. Everything else here is concrete or steel.
    const side = colors ? (colors[index] ? new THREE.Color(colors[index]).toArray() : concrete) : line.some((p) => p.x < -4400 && p.z < -1300 && p.z > -2700) ? new THREE.Color("#b5452f").toArray() : concrete;
    const cable = width < 2;
    const across = line.map((_, i) => {
      const d = line[Math.min(line.length - 1, i + 1)].clone().sub(line[Math.max(0, i - 1)]);
      return new THREE.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(cable ? 1.1 : half);
    });
    const thick = kind && kind !== "lanes" ? 0.45 : cable ? 2.2 : banks ? 1.4 : width > 10 ? 2.6 : 1.8;
    const down = (p: THREE.Vector3) => {
      const q = p.clone();
      // Flat streets don't write depth, so the buried part of a bank would show through them.
      if (!solid.has(index)) q.y -= thick;
      else if (ground === FLAT && p.y >= 0) q.y = 0;
      else q.y = Math.min(p.y - 0.4, ground(p.x, p.z) - 1.5);
      return q;
    };
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b, s, t] = [line[i], line[i + 1], across[i], across[i + 1]], [al, ar, bl, br] = [a.clone().sub(s), a.clone().add(s), b.clone().sub(t), b.clone().add(t)];
      // It leans with the road. Standing straight up, it would point away from whoever looks uphill, and the road would be drawn as its own underside.
      const up = s.clone().cross(b.clone().sub(a)).normalize();
      if (up.y < 0) up.negate();
      if (kind) {
        // Adjacent bands share vertices so the paint follows even a steep bend.
        const band = (left: number, right: number, paint: string | number[]) => {
          const at = (p: THREE.Vector3, offset: THREE.Vector3, m: number) => p.clone().addScaledVector(offset, m / half);
          face([at(a, s, left), at(a, s, right), at(b, t, right), at(b, t, left)], up, typeof paint === "string" ? new THREE.Color(paint).toArray() : paint, true);
        };
        const stone = "#d2c8b7", cycle = "#697679", paint = "#f4f0db";
        if (kind === "lanes") {
          band(-half + 5, half - 5, top);
          for (const edge of [-1, 1]) {
            const stripe = (l: number, r: number, tint: string) => band(edge * (half - l), edge * (half - r), tint);
            stripe(0, 2.2, stone);
            stripe(2.2, 2.35, paint);
            stripe(2.35, 4.85, cycle);
            stripe(4.85, 5, paint);
          }
        } else if (kind === "shared") {
          band(-half, -0.55, stone);
          band(-0.55, -0.4, paint);
          band(-0.4, half, cycle);
        } else band(-half, half, kind === "orange" ? "#d96431" : kind === "walk" ? stone : cycle);
      } else face([al, ar, br, bl], up, cable ? side : top, true);
      const cast = !cable && side === concrete, buried = cast && solid.has(index) ? (ground === FLAT ? 0 : 1.5) : undefined;
      if (!solid.has(index)) face([down(al), down(ar), down(br), down(bl)], new THREE.Vector3(0, -1, 0), side, false, cast);
      face([al, bl, down(bl), down(al)], s.clone().negate().normalize(), side, false, cast, buried);
      face([ar, br, down(br), down(ar)], s.clone().normalize(), side, false, cast, buried);
      if (!banks || cable) continue;
      const n = Math.max(1, Math.ceil(a.distanceTo(b) / (kind ? 3.5 : 12)));
      for (const way of [-1, 1]) for (let k = 0; k < n; k++) {
        const at = (u: number, m: number, up: number) => { const p = a.clone().lerp(b, u).addScaledVector(s.clone().lerp(t, u), (way * (half + m)) / half); p.y += up; return p; }, [u, v] = [k / n, (k + 1) / n], mid = at((u + v) / 2, 0, 0), past = at((u + v) / 2, 1.4, 0);
        if (mid.y - ground(mid.x, mid.z) < (kind ? 0.07 : 1) || joined(index, mid.x, mid.y, mid.z) || joined(index, past.x, past.y, past.z)) continue;
        const out = s.clone().multiplyScalar(way).normalize();
        if (kind) {
          const steel = new THREE.Color(kind === "lanes" ? "#41766e" : "#899797").toArray();
          for (const h of [0.55, 1.14]) face([at(u, 0, h - 0.08), at(v, 0, h - 0.08), at(v, 0, h), at(u, 0, h)], out, steel);
          face([at(u, 0, 1.14), at(v, 0, 1.14), at(v, -0.12, 1.14), at(u, -0.12, 1.14)], up, steel);
          const end = Math.min(v, u + 0.1 / a.distanceTo(b));
          face([at(u, 0, 0), at(end, 0, 0), at(end, 0, 1.1), at(u, 0, 1.1)], out, steel);
          continue;
        }
        face([at(u, -0.3, 0), at(v, -0.3, 0), at(v, -0.3, 0.85), at(u, -0.3, 0.85)], out.clone().negate(), side, false, cast);
        face([at(u, -0.3, 0.85), at(v, -0.3, 0.85), at(v, 0, 0.85), at(u, 0, 0.85)], new THREE.Vector3(0, 1, 0), side);
        face([at(u, 0, 0), at(v, 0, 0), at(v, 0, 0.85), at(u, 0, 0.85)], out, side, false, cast);
      }
    }
  }
  for (const [x, y, up, turn, width] of held.map((i) => posts[i])) {
    // A beam across the road, on one post or two.
    const c = Math.cos(turn), s = Math.sin(turn), box = (side: number, along: number, over: number, low: number, high: number) => {
      const p = [[-along, -over], [along, -over], [along, over], [-along, over]].map(([u, v]) => new THREE.Vector3(x / 2 + c * u - s * (v + side), 0, -y / 2 - s * u - c * (v + side)));
      p.forEach((a, i) => { const b = p[(i + 1) % 4], out = new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize().negate(); face([a.clone().setY(low), b.clone().setY(low), b.clone().setY(high), a.clone().setY(high)], out, concrete, false, true, low === foot ? 1.5 : undefined); });
    };
    const high = up / 2 - 1.3, foot = ground(x / 2, -y / 2) - 1.5;
    box(0, 0.7, width / 2 - 0.4, high - 1.1, high);
    for (const side of width > 9 ? [-width / 4, width / 4] : [0]) box(side, 0.55, 0.55, foot, high - 1);
  }
  return all.done();
  };
}

/** Reserve spare rectangles for nearby stairs so moving doesn't recompile the shader. */
export function cutPits(material: THREE.ShaderMaterial, pits: Pit[], spare = 0) {
  // Each side of an edge, from one corner to the next. Together they say whether a spot is inside.
  const sides = pits.flatMap(({ edge }) => edge.map(([x, z], i) => { const [a, b] = edge[(i + 1) % edge.length]; return new THREE.Vector4(x, z, a, b); }));
  // Each pit has a box of its own, so only the ground right around it looks at its sides.
  let last = 0;
  const boxes = pits.map(({ edge }) => { const box = new THREE.Box2().setFromPoints(edge.map(([x, z]) => new THREE.Vector2(x, z))); return new THREE.Vector4(box.min.x, box.min.y, box.max.x, box.max.y); });
  const ends = pits.map(({ edge }) => (last += edge.length));
  for (let i = 0; i < spare; i++) {
    boxes.push(new THREE.Vector4(1, 1, -1, -1));
    ends.push(last);
    for (let j = 0; j < 4; j++) sides.push(new THREE.Vector4());
  }
  if (material.defines.PITS !== (sides.length || undefined) || material.defines.PIT_BOXES !== (boxes.length || undefined)) {
    if (sides.length) {
      material.defines.PITS = sides.length;
      material.defines.PIT_BOXES = boxes.length;
    } else {
      delete material.defines.PITS;
      delete material.defines.PIT_BOXES;
    }
    material.needsUpdate = true;
  }
  material.uniforms.uPit = { value: sides };
  material.uniforms.uPitBox = { value: boxes };
  material.uniforms.uPitEnd = { value: ends };
}

/** Cuts the ground open over the pits, and draws their floors and walls in the same colors and light. */
function pitsOf(hills: Hills, pits: Pit[], material: THREE.ShaderMaterial) {
  cutPits(material, pits);
  // Nothing is cut out of the floors and walls themselves. They say so with empty boxes, so the graphics chip draws them with the ground's own program and needn't prepare a second one.
  const none = { value: material.uniforms.uPitBox.value.map(() => new THREE.Vector4(1, 1, -1, -1)) };
  const under = new THREE.ShaderMaterial({ defines: { ...material.defines }, vertexShader: material.vertexShader, fragmentShader: material.fragmentShader, uniforms: { ...material.uniforms, uPitBox: none }, side: material.side });
  const { position, normal } = pitWalls(pits, plainGround(hills), (ring) => THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []));
  const mesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3)), under);
  return mesh;
}

/** Cut only the openings through the hill. Keep the ground above them for flight and landing. */
function portals(material: THREE.ShaderMaterial, tunnels: Tunnel[]) {
  const cuts = openings(tunnels);
  if (!cuts.length) return;
  material.defines.TUNNELS = cuts.length;
  material.defines.CLEARANCE = CLEARANCE.toFixed(1);
  material.uniforms.uEntry = { value: cuts.map(({ from, width }) => new THREE.Vector4(...from, width / 2)) };
  material.uniforms.uExit = { value: cuts.map(({ to, approach }) => new THREE.Vector4(...to, approach)) };
}

const liningVertex = /* glsl */ `
  varying vec3 vPos, vN; varying float vDist, vUp;
  void main() {
    vec4 p = vec4(position, 1.0);
    #ifdef USE_INSTANCING
    p = instanceMatrix * p;
    #endif
    vec4 world = modelMatrix * p, mv = viewMatrix * world;
    vUp = position.y + ${CLEARANCE / 2};
    vPos = world.xyz; vN = normalize(mat3(modelMatrix) * normal); vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`, liningFragment = /* glsl */ `
  #define OWN_LIGHT
  ${fog}
  ${concreteFinish}
  uniform vec3 uColor; uniform float uGlow; uniform bool uCast;
  varying vec3 vPos, vN; varying float vDist, vUp;
  void main() {
    vec3 n = normalize(vN), c = uColor;
    vec3 w = fwidth(vPos);
    if (uCast && uSurfacesReady && vDist < CAST_END) {
      vec2 p = onFace(vPos, n);
      c = castFace(c, p, vec2(p.x, abs(n.y) > 0.5 ? p.y : vUp), max(w.x, max(w.y, w.z)), castWeight(vDist), vUp, 0.0, true);
    }
    if (uGlow < 0.5) { vec4 inside = tunnelAt(vPos, n); c *= (0.62 * uShade + 0.3 * uBeam * max(dot(n, uSun), 0.0)) * inside.a + inside.rgb; }
    gl_FragColor = vec4(haze(c, vDist, vPos), 1.0);
  }`;

/** The walls, ceiling and lamps of tunnels that no model of their own draws. */
export function liningOf(tunnels: Tunnel[], light: Record<string, THREE.IUniform>) {
  const lining = new THREE.Group();
  const paint = (color: string, glow = 0, cast = false) => new THREE.ShaderMaterial({ defines: { TUNNELED: 1 }, vertexShader: liningVertex, fragmentShader: liningFragment, uniforms: { ...light, uColor: { value: new THREE.Color(color) }, uGlow: { value: glow }, uCast: { value: cast } } });
  for (const own of tunnels) for (const { from: [x, z, y], to: [x1, z1, y1], width } of openings([own])) {
    const tunnel = new THREE.Group(), length = Math.hypot(x1 - x, z1 - z, y1 - y), lamps = lampsOf(own);
    tunnel.position.set((x + x1) / 2, (y + y1) / 2, (z + z1) / 2);
    tunnel.lookAt(x1, y1, z1);
    const panel = (across: number, up: number, w: number, h: number, color: string, cast = true) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, length), paint(color, 0, cast));
      wall.position.set(across, up, 0);
      tunnel.add(wall);
    };
    panel(0, CLEARANCE, width, 0.4, "#8a8983");
    for (const side of [-1, 1]) {
      panel(side * width / 2, CLEARANCE / 2, WALL_HALF * 2, CLEARANCE + 1, "#a5a297");
      panel(side * (width / 2 - 0.3), 1, 0.2, 0.2, "#f5bd53", false);
    }
    // One lamp over each lane every few meters, each with the light that tunnel-light.ts gives it.
    const many = Math.max(1, Math.floor(length / lamps.every)), put = new THREE.Matrix4();
    const bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.1, 2.2), paint(lamps.color, 1), many * 2);
    for (let i = 0; i < many * 2; i++) bulbs.setMatrixAt(i, put.makeTranslation((i % 2 ? 1 : -1) * lamps.across, lamps.up + 0.04, -length / 2 + ((i >> 1) + 0.5) * lamps.every));
    tunnel.add(bulbs);
    lining.add(tunnel);
  }
  return lining;
}
