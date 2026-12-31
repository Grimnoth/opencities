/*! sheetmetalsigns, MIT, (c) 2026 andyszy: https://github.com/william-wei-zhu/opencities/blob/main/packages/opencities/src/engine/explore/signs/LICENSE */
import * as THREE from "three";
import { cutPits } from "../hills.ts";
import { EDGES, nearPit, type Pit, pitWalls } from "../pit.ts";
import { type Solid } from "../pick.ts";
import type { World } from "./collide.ts";
import { lettering, nycRatio, pylon, type Station, surround, tubeRatio } from "./entrances.ts";
import { transitFont } from "./signs/transit.js";
import { free as disposeShape } from "./shapes.ts";
import { onMedian, type Roads } from "./roads.ts";
import { signFragment, signVertex } from "./shops.ts";
import { draw, fontsFor, measure, type Sign, type StyleId } from "./signs/index.js";
import { districtSign } from "./signs/districts.js";
import type { Post, thingsOf } from "./things.ts";

type Corner = [lat: number, lon: number, a: number, bearingA: number, b: number, bearingB: number, generic?: 1];
type Site = Corner | Station;
const isStation = (c: Site): c is Station => typeof c[2] === "string";
export type SignFile = { id?: string; style: StyleId; green?: true; names: [name: string, latin?: string, companion?: string][]; corners: Corner[]; stations?: Station[] };
type Plate = { x: number; y: number; z: number; nx: number; nz: number; wide: number; tall: number; index: number; style: StyleId; name2?: string; station?: Station };
type Mount = { plates: Plate[]; post?: Post & { y: number; side: number }; legs?: (Post & { y: number })[]; stairs?: boolean };
type Paths = { net: Roads; walks: number };
type Street = { index: number; style: StyleId; name2?: string; dx: number; dz: number; wide: number; tall: number };
type Things = ReturnType<typeof thingsOf>;
const SEEN = 110, CELL = 60, W = 384, H = 96, COLS = 4, RADIUS = 0.036;
const sided = (style: StyleId) => style === "korea" || style === "seoul" || style === "tokyo" || style === "hong-kong" || style === "los-angeles" || style === "mumbai" || style === "gdansk";
const nameOf = ({ names, green, id }: SignFile, i: number): Sign => {
  const [name, second, companion] = names[i];
  return { name, name2: companion ?? second, name3: companion ? second : undefined, green: green ?? id?.startsWith("us/") };
};
export function street(file: SignFile, corner: Corner, index: number, bearing: number): Street {
  const sign = nameOf(file, index), [lat, lon] = corner;
  const ordinary = corner[6] ? file.style === "waikiki" ? "honolulu" : "generic" : file.style;
  const local = file.id && (ordinary !== "generic" || file.id === "ae/dubai" || file.id === "cl/santiago") ? districtSign(file.id, lat, lon, sign.name) : undefined;
  let style = local?.style ?? ordinary;
  let size = measure(style, local?.name2 ? { ...sign, name2: local.name2 } : sign);
  // Fit long names proportionally, but don't shrink lettering below 75% of its usual height.
  if (size.width * 0.75 > 2.5) {
    style = "generic";
    size = measure(style, sign);
  }
  const angle = bearing * Math.PI / 180;
  const wide = Math.min(size.width, 2.5);
  return { index, style, name2: local && style === local.style ? local.name2 : undefined, dx: Math.sin(angle), dz: -Math.cos(angle), wide, tall: size.height * (wide / size.width) };
}

/** The two outside curbs, including both halves of a divided street. */
function curbs(roads: Roads, x: number, z: number, { dx, dz }: Street, paths?: Paths) {
  let low = Infinity, high = -Infinity;
  const include = (net: Roads, end = Infinity) => {
    for (const p of net.near(x, z, 14)) {
      if (p.road >= end || Math.abs(p.dx * dz - p.dz * dx) > 0.35 || net.away(p, x, z) > 14) continue;
      const along = Math.max(0, Math.min(p.long, (x - p.ax) * p.dx + (z - p.az) * p.dz));
      const side = (p.az + along * p.dz - z) * dx - (p.ax + along * p.dx - x) * dz;
      low = Math.min(low, side - p.width / 2);
      high = Math.max(high, side + p.width / 2);
    }
  };
  include(roads);
  // Walking streets have curbs too. A cycle lane is not another street.
  if (paths) include(paths.net, paths.walks);
  return [low, high];
}

/** Two bits choose the curb of each street. Flipping both gives the opposite corner. */
function* sidewalks(roads: Roads, px: number, pz: number, a: Street, b: Street, paths?: Paths) {
  const det = a.dx * b.dz - a.dz * b.dx;
  if (Math.abs(det) < 0.2) return;
  const first = curbs(roads, px, pz, a, paths), second = curbs(roads, px, pz, b, paths);
  if (!Number.isFinite(first[0]) || !Number.isFinite(second[0])) return;
  for (const gap of paths ? [0.95, 1.65, 2.4, 3.4] : [0.95, 1.65, 2.4]) for (const side of [0, 3, 1, 2]) {
    const u = side & 1 ? first[1] + gap : first[0] - gap, v = side & 2 ? second[1] + gap : second[0] - gap;
    const x = px + (b.dx * u - a.dx * v) / det, z = pz + (b.dz * u - a.dz * v) / det;
    if (Math.hypot(x - px, z - pz) <= 30) yield { x, z, side };
  }
}

function standing(world: World, roads: Roads, px: number, pz: number, a: Street, b: Street, clear: Things["clear"], paths?: Paths, keep?: Mount): Mount[] {
  const found: Mount[] = [], tall = 2.9 + a.tall + b.tall + 0.1;
  if (keep?.post) found[keep.post.side] = keep;
  for (const { x, z, side } of sidewalks(roads, px, pz, a, b, paths)) {
    if (found[side] || (keep?.post && side !== 3 - keep.post.side) || !clear(x, z)) continue;
    const edge = roads.edge(x, z), path = paths?.net.edge(x, z) ?? Infinity, y = world.ground(x, z);
    if (edge < 0.5 || path < 0.3 || Math.min(edge, path) > 3.5 || onMedian(roads, x, z) || world.bridge(x, Infinity, z) > y || world.push({ x, y, z }, 0.15, tall)) continue;
    const plates: Plate[] = [];
    let bottom = y + 2.9;
    for (const { index, style, name2, dx, dz, wide, tall } of [a, b]) {
      // Leave the letters clear of the pole. Prefer the end away from the crossing.
      const away = (x - px) * dx + (z - pz) * dz < 0 ? -1 : 1;
      for (const way of [away, -away]) {
        const along = way * (wide / 2 + 0.03), cx = x + dx * along, cz = z + dz * along;
        if (world.push({ x: cx, y: bottom, z: cz }, wide / 2 + 0.04, tall) || world.bridge(cx, Infinity, cz) > y) continue;
        plates.push({ index, style, name2, x: cx, y: bottom + tall / 2, z: cz, nx: -dz * way, nz: dx * way, wide, tall });
        break;
      }
      bottom += tall + 0.055;
    }
    if (plates.length !== 2) continue;
    const mount = { plates, post: { x, y, z, r: RADIUS, tall, side } };
    if (found[3 - side]) return [found[3 - side], mount];
    found[side] = mount;
  }
  const single = found.find(Boolean);
  return single ? [single] : [];
}

export function mountSigns(file: SignFile, corner: Corner, [x, z]: readonly [number, number], world: World, roads: Roads, clear: Things["clear"], paths?: Paths, keep?: Mount): Mount[] {
  const a = street(file, corner, corner[2], corner[3]), b = street(file, corner, corner[4], corner[5]);
  return standing(world, roads, x, z, a, b, clear, paths, keep);
}

function entrance(station: Station, [x, z]: readonly [number, number], world: World, roads: Roads, clear: Things["clear"]): Mount[] {
  const angle = station[4] * Math.PI / 180, nx = -Math.sin(angle), nz = Math.cos(angle);
  // A mapped point can be anywhere across the stair mouth. Keep it inside
  // the opening while fitting both rails on the sidewalk.
  if (station[5] && roads.edge(x, z) >= 0) {
    const offset = [0, -0.5, 0.5, -0.9, 0.9].find((d) =>
      [-1, 1].every((s) => roads.edge(x + (d + s) * nz, z - (d + s) * nx) >= 0));
    if (offset !== undefined) { x += offset * nz; z -= offset * nx; }
  }
  const y = world.ground(x, z);
  const wide = station[2] === "nyc" ? 2 : Math.min(3.6, Math.max(2, station[3].length * 0.16));
  const ratio = station[2] === "nyc" ? nycRatio : station[2] === "tube" ? tubeRatio :
    station[6] === "market" ? 2.1 / 0.48 : station[2] === "skyline" ? wide / 0.45 : 1.98 / 0.47;
  const tall = wide / ratio;
  const plate = { x, z, y: y + 2.55, nx, nz, wide, tall, station, style: "generic" as const, index: 0 };
  const open = (x: number, z: number) => roads.edge(x, z) >= 0 && clear(x, z) && !world.push({ x, y, z }, 0.12, 2.8);
  const legs = [-1, 1].map((side) => ({ x: x + side * nz, y, z: z - side * nx, tall: plate.y - plate.tall / 2 - y, r: RADIUS }));
  if (!legs.every((p) => open(p.x, p.z))) return [];
  const stairs = !!station[5] && [plate, ...legs].every((p) => [0, 1, 2, 3].every((d) => {
    const a = p.x - d * nx, b = p.z - d * nz;
    return open(a, b) && Math.abs(world.ground(a, b) - y) < 0.12 + d * 0.12;
  }));
  return [{ plates: [plate], legs, stairs }];
}

/** Left to right as seen from this side. Turn the sheet over, not the lettering. */
export function faceOf(s: Plate, side: number) {
  const nx = s.nx * side, nz = s.nz * side, x = s.x + nx * 0.008, z = s.z + nz * 0.008;
  return { ax: x - nz * s.wide / 2, az: z + nx * s.wide / 2, bx: x + nz * s.wide / 2, bz: z - nx * s.wide / 2, nx, nz };
}

type Surface = { terrain: THREE.ShaderMaterial; paving: THREE.ShaderMaterial[]; pits: Pit[] };

function flight({ x, z, nx, nz }: Plate, world: World): Pit {
  const at = (i: number, side: number): [number, number] => [x - nx * (i * 0.3) + nz * side, z - nz * (i * 0.3) - nx * side];
  const edge = [at(0, -1), at(0, 1), at(10, 1), at(10, -1)];
  const top = Math.min(...edge.slice(0, 2).map(([a, b]) => world.ground(a, b)));
  const floor: Pit["floor"] = [];
  for (let i = 0; i < 10; i++) {
    const tread = [at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1)];
    floor.push(tread.map(([a, b]) => [a, b, top - (i + 1) * 0.15]));
  }
  return { edge, floor };
}

/** One sheet of enamel and one mesh, including the galvanized posts. */
export function streetSigns(scene: THREE.Scene, world: World, roads: Roads, things: Things, file: SignFile, spot: (at: [number, number]) => readonly [number, number], uniforms: Record<string, THREE.IUniform>, small: boolean, base: string, paths?: Paths, surface?: Surface) {
  const slots = small ? 32 : 64, rows = slots / COLS, quads = slots * 24;
  const sheet = new THREE.DataTexture(new Uint8Array(COLS * W * rows * H * 4), COLS * W, rows * H);
  Object.assign(sheet, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  const strip = Object.assign(document.createElement("canvas"), { width: W, height: H }), pen = strip.getContext("2d")!, page = new THREE.CanvasTexture(strip);
  page.flipY = false;
  const at = new Float32Array(quads * 12), uv = new Float32Array(quads * 8), out = new Float32Array(quads * 12), g = new THREE.BufferGeometry(), indices = [];
  for (let i = 0; i < quads * 4; i += 4) indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  g.setIndex(indices); g.setDrawRange(0, 0);
  for (const [name, a, n] of [["position", at, 3], ["aAt", uv, 2], ["aOut", out, 3]] as const) g.setAttribute(name, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ defines: { STREET_NAMES: 1 }, vertexShader: signVertex, fragmentShader: signFragment(SEEN, 0.35), uniforms: { ...uniforms, uSheet: { value: sheet } } }));
  mesh.frustumCulled = false; mesh.renderOrder = 12;
  scene.add(mesh);

  type Picture = { sign: Sign; plate: Plate; slot: number; loading: boolean; ready: boolean; painted: boolean };
  type Key = number | string;
  const fonts = new Map<string, FontFace>(), pictures = new Map<Key, Picture>();
  const key = (p: Plate, side: number) => {
    if (p.station) return `station:${p.station[2]}:${p.station[6] ?? ""}:${p.station[3]}`;
    if (p.style !== file.style) return `${p.style}:${p.index}:${p.name2 ?? ""}`;
    return 2 * p.index + Number(sided(p.style) && side < 0);
  };
  const prepare = (picture: Picture) => {
    const station = picture.plate.station;
    const faces = station ? transitFont(station[2], station[3]).fonts : fontsFor(picture.plate.style, picture.sign);
    const waiting = faces.map(({ family, weight, file }) => {
      let font = fonts.get(file);
      if (!font) {
        font = new FontFace(family, `url("${new URL(file, new URL(base, location.href))}")`, { weight: String(weight) });
        fonts.set(file, font);
        document.fonts.add(font);
      }
      return font;
    }).filter((font) => font.status !== "loaded");
    if (!waiting.length) picture.ready = true;
    else void Promise.all(waiting.map((font) => font.load())).then(() => { picture.ready = true; }).catch((e) => {
      console.warn("Street sign font:", e);
      if (station) picture.ready = true;
    });
  };
  const paint = (renderer: THREE.WebGLRenderer, { sign, slot, plate }: Picture) => {
    const width = H * plate.wide / plate.tall;
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, W, H);
    if (plate.station) {
      pen.save();
      pen.scale(W / width, 1);
      lettering(pen, plate.station, width, H);
      pen.restore();
    } else {
      pen.scale(W / width, 1);
      draw(pen, plate.style, sign, { width, height: H });
    }
    page.needsUpdate = true;
    renderer.initTexture(sheet);
    renderer.copyTextureToTexture(page, sheet, null, new THREE.Vector2((slot % COLS) * W, Math.floor(slot / COLS) * H));
  };
  let count = 0;
  const quad = (ax: number, az: number, bx: number, bz: number, low: number, high: number, nx: number, nz: number, slot = -1) => {
    const k = count++, u = (slot % COLS) / COLS, v = Math.floor(slot / COLS) / rows, right = slot < 0 ? u : u + 1 / COLS, bottom = v + 1 / rows;
    at.set([ax, low, az, bx, low, bz, bx, high, bz, ax, high, az], 12 * k);
    uv.set([u, bottom, right, bottom, right, v, u, v], 8 * k);
    for (let i = 12 * k; i < 12 * k + 12; i += 3) { out[i] = nx; out[i + 1] = 0; out[i + 2] = nz; }
  };
  const faces = [1, -1];
  let mounted = new Map<Site, Mount[]>();
  const pole = ({ x, y, z, r, tall }: Post & { y: number }) => {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4, mid = (a + b) / 2;
      quad(x + r * Math.sin(a), z + r * Math.cos(a), x + r * Math.sin(b), z + r * Math.cos(b), y - 0.15, y + tall, Math.sin(mid), Math.cos(mid));
    }
  };
  const fixed = surface?.pits ?? [], limit = surface ? Math.min(8, Math.floor((EDGES - fixed.reduce((n, p) => n + p.edge.length, 0)) / 4)) : 0;
  let active: Plate[] = [], steps: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | undefined;
  const frames = new Map<string, THREE.Group>(), entrances = new THREE.Group();
  const updateSteps = (plates: Plate[]) => {
    if (!surface || (plates.length === active.length && plates.every((p, i) => p === active[i]))) return;
    active = plates;
    entrances.clear();
    for (const p of plates) {
      const station = p.station!, kind = station[6] ?? (station[3] === "Wall Street" ? "wall" : station[2]);
      if (!frames.has(kind)) frames.set(kind, surround(station));
      const frame = frames.get(kind)!.clone();
      frame.position.set(p.x, p.y - 2.55, p.z);
      frame.rotation.y = Math.atan2(p.nx, p.nz);
      entrances.add(frame);
    }
    const stairs = plates.map((p) => flight(p, world)), spare = limit - stairs.length;
    cutPits(surface.terrain, [...fixed, ...stairs], spare);
    for (const material of surface.paving) cutPits(material, stairs, spare);
    world.setStairs(stairs);
    if (!steps) {
      steps = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      scene.add(steps, entrances);
    }
    const { position, normal } = pitWalls(stairs, world.ground, () => [[0, 1, 2], [0, 2, 3]]);
    const color = normal.map((_, i) => {
      const vertex = i - i % 3;
      if (normal[vertex + 1] <= 0) return 0.19;
      const depth = world.ground(position[vertex], position[vertex + 2]) - position[vertex + 1];
      return Math.max(0.12, 0.52 - depth * 0.25);
    });
    steps.geometry.dispose();
    steps.geometry = new THREE.BufferGeometry();
    steps.geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    steps.geometry.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  };
  const nearFixed = nearPit(fixed, 3.3);
  const stairwell = (p: Plate, posts: Post[]) => {
    const { x, z, nx, nz, y } = p, station = p.station!, slot = pictures.get(key(p, 1))!.slot;
    const market = station[6] === "market";
    const panel = (side: number, depth: number, height: number, width: number, tall: number, a: number, b: number) => {
      const cx = x + side * nz - depth * nx, cz = z - side * nx - depth * nz, cy = y - 2.55 + height;
      quad(cx - b * width / 2, cz + a * width / 2, cx + b * width / 2, cz - a * width / 2, cy - tall / 2, cy + tall / 2, a, b, slot);
    };
    if (market || pylon(station[2])) {
      if (market) panel(-1.06, -0.32, 1.2, 0.48, 2.1, nx, nz);
      else panel(-1, -0.26, 1.71, 0.47, 1.98, nx, nz);
      const u = (slot % COLS) / COLS, v = Math.floor(slot / COLS) / rows;
      uv.set([u + 1 / COLS, v + 1 / rows, u + 1 / COLS, v, u, v, u, v + 1 / rows], (count - 1) * 8);
    } else if (station[2] === "metro" && station[6]) {
      const u = (slot % COLS) / COLS, v = Math.floor(slot / COLS) / rows, split = v + 0.75 / rows;
      for (const s of [-1, 1]) {
        panel(0, -0.035 * s, 2.61, 2.06, 0.65, s * nx, s * nz);
        uv.set([u, split, u + 1 / COLS, split], (count - 1) * 8);
      }
      panel(0, 2.93, 0.71, 1.84, 0.24, nx, nz);
      uv.set([u + 1 / COLS, split, u, split], (count - 1) * 8 + 4);
    } else if (station[2] === "nyc") {
      panel(0, 2.92, 0.7, 1.77, 1.77 / nycRatio, nx, nz);
      for (const s of [-1, 1]) panel(s * 1.08, 1.5, 0.7, 2, 2 / nycRatio, s * nz, -s * nx);
    } else {
      const tube = station[2] === "tube";
      for (const s of [-1, 1]) panel(0, -0.07 * s, 2.55, 1.98, tube ? 1.98 / tubeRatio : 0.47, s * nx, s * nz);
    }
    for (const s of [-1, 1]) posts.push({ x: x - 3 * nx, z: z - 3 * nz, r: RADIUS, tall: 1, to: { x: x - 3 * nx + s * nz, z: z - 3 * nz - s * nx } });
    for (const side of [-1, 1]) {
      const ax = x + side * nz, az = z - side * nx;
      posts.push({ x: ax, z: az, r: market && side < 0 ? 0.32 : 0.08, tall: 2.9 });
      // Keep each segment within the collision grid's search radius.
      for (let d = 0; d < 3; d++) posts.push({ x: ax - d * nx, z: az - d * nz, r: 0.065, tall: market ? 2.3 : 1.15, to: { x: ax - (d + 1) * nx, z: az - (d + 1) * nz } });
    }
  };
  const build = () => {
    count = 0;
    const posts: Post[] = [];
    const stairs: Plate[] = [];
    for (const group of mounted.values()) for (const m of group) {
      if (m.plates.some((p) => faces.some((s) => !pictures.get(key(p, s))?.painted))) continue;
      const first = m.plates[0];
      if (m.stairs && stairs.length < limit && !nearFixed(first.x, first.z) && stairs.every((q) => Math.hypot(q.x - 1.5 * q.nx - first.x + 1.5 * first.nx, q.z - 1.5 * q.nz - first.z + 1.5 * first.nz) > 3.61)) {
        stairs.push(first);
        stairwell(first, posts);
        continue;
      }
      for (const p of m.plates) for (const side of faces) {
        const { ax, az, bx, bz, nx, nz } = faceOf(p, side);
        quad(ax, az, bx, bz, p.y - p.tall / 2, p.y + p.tall / 2, nx, nz, pictures.get(key(p, side))!.slot);
      }
      if (m.post) { posts.push(m.post); pole(m.post); }
      if (m.legs) {
        for (const leg of m.legs) pole(leg);
        posts.push(...m.legs);
      }
    }
    updateSteps(stairs);
    things.stand(posts, true);
    g.setDrawRange(0, count * 6);
    for (const a of Object.values(g.attributes)) a.needsUpdate = true;
  };

  const cells = new Map<string, Site[]>(), cell = (x: number) => Math.floor(x / CELL);
  const point = (c: Site) => spot([c[0], c[1]]);
  const stations = file.stations ?? [];
  let indexed = 0, lastX = Infinity, lastZ = 0, revision = -1, lastWalls: Solid[] | undefined;
  let todo: Site[] = [], next = new Map<Site, Mount[]>(), usedQuads = 0;
  const wanted = new Map<Key, Plate>();
  const clear = (x: number, z: number, half = 0) => {
    if (!things.clear(x, z, half)) return false;
    for (const group of next.values()) for (const { post, legs, plates: [p] } of group) {
      if (post && Math.hypot(x - post.x, z - post.z) < 1.2 + half) return false;
      if (legs && Math.hypot(x - p.x, z - p.z) < 1.2 + half + p.wide / 2) return false;
    }
    return true;
  };
  return {
    follow(renderer: THREE.WebGLRenderer, x: number, z: number, walls: Solid[]) {
      // Leave time in the two milliseconds to finish the last corner and update the mesh.
      const until = performance.now() + 2, startBy = until - 0.75;
      while (indexed < file.corners.length + stations.length) {
        const c = indexed < file.corners.length ? file.corners[indexed] : stations[indexed - file.corners.length];
        indexed++;
        const [a, b] = point(c), k = `${cell(a)},${cell(b)}`, list = cells.get(k);
        if (list) list.push(c); else cells.set(k, [c]);
        if (indexed % 64 === 0 && performance.now() >= startBy) return;
      }
      if (performance.now() >= startBy) return;
      const wallsChanged = walls !== lastWalls;
      const changed = wallsChanged || things.revision !== revision;
      const moved = Math.hypot(x - lastX, z - lastZ);
      if (moved > SEEN || (mounted === next && (changed || moved > 12))) {
        lastX = x; lastZ = z; lastWalls = walls; revision = things.revision;
        const near: [number, Site][] = [];
        const reach = Math.ceil((SEEN + 40) / CELL);
        for (let i = cell(x) - reach; i <= cell(x) + reach; i++) for (let j = cell(z) - reach; j <= cell(z) + reach; j++) for (const c of cells.get(`${i},${j}`) ?? []) {
          const [a, b] = point(c), d = Math.hypot(a - x, b - z);
          if (d < SEEN + 40) near.push([d, c]);
        }
        todo = near.sort(([a], [b]) => b - a).map(([, c]) => c);
        next = new Map(); wanted.clear(); usedQuads = 0;
        if (changed) for (const [c, group] of mounted) {
          // Lamps are listed anew every 70 m. Keep each post unless its own spot is taken.
          const still = group.filter(({ post, plates }) => post && things.clear(post.x, post.z) && (!wallsChanged ||
            (!world.push({ ...post }, 0.15, post.tall) && plates.every((p) => !world.push({ x: p.x, y: p.y - p.tall / 2, z: p.z }, p.wide / 2 + 0.04, p.tall)))));
          if (still.length) mounted.set(c, still); else mounted.delete(c);
        }
      }
      // Keep the old sheet visible while finding room for the nearest crossings.
      while (todo.length && usedQuads < quads) {
        if (performance.now() >= startBy) return;
        const c = todo.pop()!;
        let group = mounted.get(c);
        if (group?.some(({ post, legs, plates: [p] }) => post ? !clear(post.x, post.z) : legs ? !clear(p.x, p.z, p.wide / 2) : false)) group = undefined;
        if (!group || (group.length === 1 && group[0].post)) {
          group = isStation(c) ? entrance(c, point(c), world, roads, clear) : mountSigns(file, c, point(c), world, roads, clear, paths, group?.[0]);
        }
        if (!group.length) continue;
        const extra = new Map<Key, Plate>();
        let cost = 0;
        for (const m of group) {
          cost += m.plates.length * faces.length + (m.post ? 8 : 16);
          for (const p of m.plates) for (const side of faces) {
            const k = key(p, side);
            if (!wanted.has(k)) extra.set(k, p);
          }
        }
        if (wanted.size + extra.size > slots || usedQuads + cost > quads) continue;
        for (const [k, p] of extra) wanted.set(k, p);
        usedQuads += cost;
        next.set(c, group);
      }
      let dirty = mounted !== next;
      if (dirty) {
        if (performance.now() >= startBy) return;
        mounted = next;
        const used = new Set<number>();
        for (const [k, picture] of pictures) if (wanted.has(k)) used.add(picture.slot); else pictures.delete(k);
        let slot = 0;
        for (const [k, plate] of wanted) if (!pictures.has(k)) {
          while (used.has(slot)) slot++;
          const sign: Sign = plate.station ? { name: plate.station[3] } : nameOf(file, plate.index);
          if (plate.name2) sign.name2 = plate.name2;
          if (typeof k === "number" && sided(plate.style)) sign.outer = k % 2 ? "left" : "right";
          if (plate.style === "mumbai") sign.arrow = sign.outer;
          const picture = { sign, plate, slot: slot++, loading: false, ready: false, painted: false };
          pictures.set(k, picture);
        }
      }
      let left = 2;
      for (const k of wanted.keys()) {
        const picture = pictures.get(k)!;
        if (picture.painted || (picture.loading && !picture.ready)) continue;
        if (performance.now() >= startBy) break;
        if (!picture.loading) {
          picture.loading = true;
          prepare(picture);
          if (!picture.ready) continue;
        }
        paint(renderer, picture); picture.painted = dirty = true;
        if (!--left) break;
      }
      if (dirty) build();
    },
    dispose() {
      if (steps && surface) {
        entrances.removeFromParent();
        for (const frame of frames.values()) disposeShape(frame);
        cutPits(surface.terrain, fixed);
        for (const material of surface.paving) cutPits(material, []);
        world.setStairs([]);
        steps.removeFromParent(); steps.geometry.dispose(); steps.material.dispose();
      }
      things.stand([], true);
      for (const font of fonts.values()) document.fonts.delete(font);
      mesh.removeFromParent(); g.dispose(); mesh.material.dispose(); sheet.dispose(); page.dispose();
    },
  };
}
