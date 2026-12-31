import * as THREE from "three";
import { buildingGeometry, flatGeometry, roadGeometry } from "../src/engine/build.ts";
import { applyEdits, flatten, howKnown } from "../src/engine/data.ts";
import { pairs } from "../src/engine/facades.ts";
import { deckGeometry, type Ground, groundOf, type Hills } from "../src/engine/hills.ts";
import { hutsIn, roofed } from "../src/engine/huts.ts";
import { sandOnIslands } from "../src/engine/islets.ts";
import { type Beam3, landmarkGeometry, type Taper } from "../src/engine/landmarks.ts";
import { modelGeometry } from "../src/engine/models.ts";
import { tilesOf } from "../src/engine/house-roofs.ts";
import { type Part, partGeometry } from "../src/engine/parts.ts";
import { zeroOf } from "../src/engine/sea.mjs";
import { FACADE, LIGHT, type Look } from "../src/engine/shaders.ts";
import { numbersOf } from "../src/engine/squares.ts";
import { lookOf, roofTones } from "../src/engine/styles.ts";
import { CONE, PALM } from "../src/engine/tree-shapes.mjs";
import { buildingsOf } from "./data.ts";
import { type Box, clipAll, clipLine, cornersIn, inside, read, treesIn } from "./source.ts";
import type { Layer, LoadCity } from "./three-types.ts";
import type { Building } from "./types.ts";

/** How much higher each flat layer is than the one below it, in meters, so they don't flicker. */
const STEP = 0.06;
/** The most corners the ground may have along one side. */
const FINEST = 320;
/** Meters from floor to floor. */
const FLOOR = 3.3;

export const loadCity: LoadCity = async (id, { windows = true, trees = true, ...area } = {}) => {
  const all = await read(id, area), { place, box, zero, reach, middle } = all, look = lookOf(place);
  const scene = applyEdits(all.scene, all.edits, place.center), group = new THREE.Group(), layers: Partial<Record<Layer, THREE.Mesh>> = {};
  group.name = `OpenCities ${place.id}`;
  const add = (name: Layer, geometry: THREE.BufferGeometry, material: THREE.Material, shadow = false) => {
    if (!geometry.getAttribute("position")?.count) { geometry.dispose(); material.dispose(); return; }
    geometry.translate(-zero[0], 0, zero[1]);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    layers[name] = mesh;
    group.add(mesh);
  };

  // The ground first, because everything stands on it.
  const coastal = !scene.inland && scene.land.length > 0;
  const land = scene.hills ? hillsIn({ ...scene.hills, pits: undefined }, box, coastal ? scene.land : null) : null, ground: Ground = land?.at ?? (() => 0);
  let order = 0;
  /** From far away the graphics chip can't tell layers this close apart, so each one also asks to win over those before it. */
  const paint = (color: string, rough = 1) => { const k = order++; return new THREE.MeshStandardMaterial({ color, roughness: rough, polygonOffset: k > 0, polygonOffsetFactor: -k, polygonOffsetUnits: -4 * k }); };
  const [west, north, east, south] = [box[0] / 2, -box[3] / 2, box[2] / 2, -box[1] / 2];
  const plain = () => new THREE.PlaneGeometry(east - west, south - north).rotateX(-Math.PI / 2).translate((west + east) / 2, 0, (north + south) / 2);
  const floor = paint(coastal ? LIGHT.water : look.ground, coastal ? 0.35 : 1);
  if (land?.dry) {
    // The ground below the land has its color too, so the sea can't show through a hillside.
    const sea = floor.color.clone(), soil = new THREE.Color(look.ground), tones = new Float32Array(land.dry.length * 3);
    land.dry.forEach((dry, i) => (dry ? soil : sea).toArray(tones, i * 3));
    land.geometry.setAttribute("color", new THREE.BufferAttribute(tones, 3));
    floor.color.set("#ffffff");
    floor.vertexColors = true;
  }
  add("ground", land?.geometry ?? plain(), floor);
  let above = 0;
  const lay = (name: Layer, flat: THREE.BufferGeometry, color: string, rough = 1) => { above += STEP; add(name, land ? land.drape(flat, above) : level(flat, above), paint(color, rough)); };
  const rings = (list?: number[][]) => flatGeometry(clipAll(list, box).map(pairs));
  if (coastal) lay("land", rings(scene.land), look.ground);
  lay("parks", rings(scene.green), look.green);
  // Beaches go below the water, because one around a lagoon is often drawn right across it. Those on islands come once more on top.
  const beaches = [scene.sand, sandOnIslands(scene.sand, scene.islands)].map(rings), high = [above + STEP, above + STEP * 4];
  above += STEP;
  lay("water", rings(scene.water), LIGHT.water, 0.35);
  lay("islands", rings(scene.islands), look.green);
  add("sand", joined(beaches.map((g, i) => (land ? land.drape(g, high[i]) : level(g, high[i])))), paint(LIGHT.sand));
  above += STEP;
  lay("piers", rings(scene.piers), look.ground);
  lay("roads", roadGeometry(scene.roads.flatMap(([width, ...line]) => clipLine(line, box, 2).map((own): [number, ...number[]] => [width, ...own]))), look.road);

  const which = (scene.decks ?? []).flatMap((_, i) => (inside(scene.decks![i].slice(1), box, 3) ? [i] : [])), place2 = new Map(which.map((i, k) => [i, k]));
  if (which.length) add("bridges", colored(deckGeometry(which.map((i) => scene.decks![i]), look.road, (scene.deckColors ?? scene.decks!.map(() => "")).length ? which.map((i) => scene.deckColors?.[i] ?? "") : undefined, {
    ground, banks: scene.banks?.flatMap((i) => place2.get(i) ?? []), posts: scene.posts?.filter((p) => inside(p.slice(0, 2), box)),
    paths: scene.deckPaths && Object.fromEntries(which.flatMap((i, k) => (scene.deckPaths![i] ? [[k, scene.deckPaths![i]]] : []))),
  }), look, true), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), true);

  // Buildings keep the number they have in the whole map, so one looks the same however large the square is.
  const numbers = numbersOf(scene.buildings.length, scene.gone), here = scene.buildings.flatMap((b, i) => (inside(b.slice(2) as number[], box) ? [i] : []));
  const mine = here.map((i) => scene.buildings[i]), own = here.map((i) => numbers[i]), lone = hutsIn(scene, (id) => howKnown(id, all.facts, all.edits)), { flat, tiled, numbers: kept } = roofed(mine, tilesOf(look), own, new Set(here.flatMap((i, k) => (lone.has(i) ? [k] : []))));
  const groups = new Map<number, Part[]>();
  for (const p of scene.parts ?? []) { const g = groups.get(p[8]); if (g) g.push(p); else groups.set(p[8], [p]); }
  const parts = [...groups.values()].filter((g) => inside(g.flatMap((p) => p.slice(10) as number[]), box)).flat();
  /** What contributors shaped keeps its own windows, as on the site. */
  const known = (id: string | 0) => (id && all.edits.buildings[id] ? 3 : 0);
  const models = (scene.models ?? []).flatMap((m, i) => (inside(cornersIn(m.corners).map((v) => v * 2), box, 3) ? [i] : []));
  const tapers = (scene.tapers ?? []).filter((t: Taper) => inside(t.levels[0].slice(1), box)), beams = (scene.beams ?? []).filter((b: Beam3) => inside([b[2], b[3], b[5], b[6]], box));
  add("buildings", merge([
    buildingGeometry({ buildings: flat, stadiums: scene.stadiums.filter(([, ...r]) => inside(r, box)), joinedFrom: scene.joinedFrom }, ground, known, look, kept, true),
    partGeometry([...parts, ...tiled], known, ground, look),
    modelGeometry(models.map((i) => scene.models![i]), known, models),
    landmarkGeometry(tapers, beams, ground),
  ].map((g) => colored(g, look))), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, map: windows ? windowsOn() : null }), true);

  if (trees) add("trees", forest(treesIn(all.trees, box), ground, Boolean(look.conifers)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), true);

  const buildings = buildingsOf(all), to = flatten(place.center);
  const at = (x: number, z: number) => ground(x + zero[0], z - zero[1]);
  return {
    id: place.id, name: place.name, group, layers, buildings, at: middle, radius: reach, elevation: zeroOf(scene.hills, place), credit: all.credit,
    ground: at,
    toScene(spot, high = 0) { const [e, n] = to(spot), x = e / 2 - zero[0], z = -n / 2 + zero[1]; return new THREE.Vector3(x, at(x, z) + high, z); },
    toLatLon: (spot) => all.toLatLon([spot.x, -spot.z]),
    buildingAt(point) { group.updateWorldMatrix(true, false); const p = group.worldToLocal(point.clone()); return nearest(buildings, p.x, -p.z); },
    dispose() {
      group.removeFromParent();
      for (const mesh of Object.values(layers)) { const m = mesh.material as THREE.MeshStandardMaterial; mesh.geometry.dispose(); m.map?.dispose(); m.dispose(); }
    },
  };
};

function level(flat: THREE.BufferGeometry, up: number) {
  const at = flat.getAttribute("position");
  return flat.setAttribute("normal", new THREE.Float32BufferAttribute(Array.from({ length: at.count * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3)).translate(0, up, 0);
}

type Corner = [x: number, z: number];
/** The ground of the square as triangles. `at` reads those same triangles, and `drape` cuts flat shapes along them, so nothing floats or sinks. */
function hillsIn(hills: Hills, [west, south, east, north]: Box, shores: number[][] | null) {
  const real = groundOf(hills), cell = (2 * hills.half) / (hills.across - 1), x0 = west / 2, z0 = -north / 2, wide = (east - west) / 2;
  const n = Math.max(8, Math.min(FINEST, Math.ceil(wide / (hills.fine ? cell / hills.fine.across : cell)))), size = wide / n, row = n + 1, up = new Float32Array(row * row);
  for (let j = 0; j < row; j++) for (let i = 0; i < row; i++) up[j * row + i] = real(x0 + i * size, z0 + j * size);
  // Height data has bumps out at sea, so everything outside the coastline is level water.
  const dry = shores && new Uint8Array(row * row);
  if (dry) {
    for (const ring of shores) {
      const cuts = new Map<number, number[]>();
      for (let a = 0; a < ring.length; a += 2) {
        const b = (a + 2) % ring.length, [ax, az, bx, bz] = [ring[a] / 2, -ring[a + 1] / 2, ring[b] / 2, -ring[b + 1] / 2];
        for (let j = Math.max(0, Math.ceil((Math.min(az, bz) - z0) / size)); j < row && z0 + j * size < Math.max(az, bz); j++) { const x = ax + ((bx - ax) * (z0 + j * size - az)) / (bz - az), own = cuts.get(j); if (own) own.push(x); else cuts.set(j, [x]); }
      }
      for (const [j, xs] of cuts) { xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil((xs[k] - x0) / size)); i < row && x0 + i * size <= xs[k + 1]; i++) dry[j * row + i] = 1; }
    }
    for (let k = 0; k < up.length; k++) if (!dry[k]) up[k] = 0;
  }
  const at: Ground = (x, z) => {
    const c = Math.min(n - 1e-6, Math.max(0, (x - x0) / size)), r = Math.min(n - 1e-6, Math.max(0, (z - z0) / size)), i = Math.floor(c), j = Math.floor(r), u = c - i, v = r - j, k = j * row + i;
    return u + v <= 1 ? up[k] + (up[k + 1] - up[k]) * u + (up[k + row] - up[k]) * v : up[k + row + 1] + (up[k + row] - up[k + row + 1]) * (1 - u) + (up[k + 1] - up[k + row + 1]) * (1 - v);
  };
  const position = new Float32Array(row * row * 3), order = new Uint32Array(n * n * 6);
  for (let j = 0; j < row; j++) for (let i = 0; i < row; i++) position.set([x0 + i * size, up[j * row + i], z0 + j * size], (j * row + i) * 3);
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * row + i; for (const v of [k, k + row, k + 1, k + 1, k + row, k + row + 1]) order[o++] = v; }
  const geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(position, 3)).setIndex(new THREE.BufferAttribute(order, 1));
  geometry.computeVertexNormals();
  const soft = geometry.getAttribute("normal"), normal = new THREE.Vector3(), one = new THREE.Vector3();
  const normalAt = (x: number, z: number) => {
    const c = Math.min(n - 1e-6, Math.max(0, (x - x0) / size)), r = Math.min(n - 1e-6, Math.max(0, (z - z0) / size)), i = Math.floor(c), j = Math.floor(r), u = c - i, v = r - j, k = j * row + i;
    normal.set(0, 0, 0);
    for (const [a, w] of u + v <= 1 ? [[k, 1 - u - v], [k + 1, u], [k + row, v]] : [[k + row + 1, u + v - 1], [k + row, 1 - u], [k + 1, 1 - v]]) normal.addScaledVector(one.fromBufferAttribute(soft, a), w);
    return normal.normalize();
  };
  /** Keeps the side of a line where `f` is 0 or more. */
  const keep = (shape: Corner[], f: (p: Corner) => number) => {
    const out: Corner[] = [];
    shape.forEach((a, i) => { const b = shape[(i + 1) % shape.length], p = f(a), q = f(b); if (p >= 0) out.push(a); if (p >= 0 !== q >= 0) { const t = p / (p - q); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } });
    return out;
  };
  const drape = (flat: THREE.BufferGeometry, lift: number) => {
    const from = flat.getAttribute("position").array, spots: number[] = [], normals: number[] = [];
    const put = (shape: Corner[]) => {
      for (let k = 1; k + 1 < shape.length; k++) for (const [x, z] of [shape[0], shape[k], shape[k + 1]]) { const m = normalAt(x, z); spots.push(x, at(x, z) + lift, z); normals.push(m.x, m.y, m.z); }
    };
    for (let t = 0; t < from.length; t += 9) {
      const tri: Corner[] = [[from[t], from[t + 2]], [from[t + 3], from[t + 5]], [from[t + 6], from[t + 8]]], cs = tri.map((p) => (p[0] - x0) / size), rs = tri.map((p) => (p[1] - z0) / size);
      const [i0, i1, j0, j1] = [Math.min(...cs), Math.max(...cs), Math.min(...rs), Math.max(...rs)].map((v) => Math.min(n - 1, Math.max(0, Math.floor(v))));
      for (let j = j0; j <= j1; j++) {
        const z = z0 + j * size, band = j0 === j1 ? tri : keep(keep(tri, (p) => p[1] - z), (p) => z + size - p[1]);
        if (band.length < 3) continue;
        for (let i = i0; i <= i1; i++) {
          const x = x0 + i * size, part = i0 === i1 ? band : keep(keep(band, (p) => p[0] - x), (p) => x + size - p[0]);
          if (part.length < 3) continue;
          const side = (p: Corner) => size - (p[0] - x) - (p[1] - z);
          for (const half of [keep(part, side), keep(part, (p) => -side(p))]) if (half.length > 2) put(half);
        }
      }
    }
    flat.dispose();
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(spots, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  };
  return { geometry, at, drape, dry };
}

const hash = (a: number, b: number, c: number) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };
/** Turns what the engine's own shader reads into colors and window positions that any standard material understands. */
function colored(g: THREE.BufferGeometry, look: Look, bare = false) {
  const position = g.getAttribute("position"), wall = g.getAttribute("aWall"), about = g.getAttribute("aBuild"), paint = g.getAttribute("aPaint"), count = position.count;
  const color = new Float32Array(count * 3), uv = new Float32Array(count * 2), made = new Map<string, number[]>(), c = new THREE.Color(), rgb = { r: 0, g: 0, b: 0 };
  const hex = (own: string) => { c.set(own).getRGB(rgb, THREE.SRGBColorSpace); return [rgb.r, rgb.g, rgb.b]; }, walls = look.walls.map(hex), roofs = roofTones(look.roofs).map(hex);
  for (let i = 0; i < count; i++) {
    const roof = wall.getY(i) < 0, seed = about.getX(i), facade = about.getZ(i), tall = about.getW(i), own = paint && paint.getX(i) >= 0;
    const key = `${roof ? 1 : 0} ${seed} ${facade} ${tall > 80 ? 80 : tall < 40 ? 0 : tall} ${own ? `${paint.getX(i)} ${paint.getY(i)} ${paint.getZ(i)}` : ""}`;
    let done = made.get(key);
    if (!done) {
      const pick = hash(seed, 1.7, 4.2), shade = 0.93 + 0.14 * hash(seed, 8.1, 2.6), list = roof ? roofs : walls;
      let tone: number[];
      if (own) { c.setRGB(paint.getX(i), paint.getY(i), paint.getZ(i)).getRGB(rgb, THREE.SRGBColorSpace); const gray = rgb.r * 0.3 + rgb.g * 0.59 + rgb.b * 0.11; tone = [rgb.r, rgb.g, rgb.b].map((v) => (bare ? v : v * 0.75 + gray * 0.25)); }
      else if (facade === FACADE.plant) tone = [0.6, 0.61, 0.62].map((v) => v * (0.85 + 0.3 * pick));
      else {
        tone = list[Math.floor(pick * list.length)].map((v) => v * shade);
        // The same fade to gray as on the roofs of the viewer's own towers.
        if (roof) { const t = Math.min(1, Math.max(0, (tall - 45) / 35)), k = (facade === FACADE.glass ? 1 : t * t * (3 - 2 * t)) * 0.8, gray = tone[0] * 0.3 + tone[1] * 0.59 + tone[2] * 0.11; tone = tone.map((v) => v + (gray - v) * k); }
        // Towers are mostly stone, concrete and metal, rarely brick.
        if (!roof) { const t = Math.min(1, Math.max(0, (tall - 40) / 35)), k = t * t * (3 - 2 * t) * 0.8, gray = (tone[0] * 0.3 + tone[1] * 0.59 + tone[2] * 0.11) * 0.7 + 0.2; tone = tone.map((v, j) => v + ([1.03, 1, 0.95][j] * gray - v) * k); }
        if (!roof && facade === FACADE.glass) tone = tone.map((v, j) => v * 0.45 + [0.45, 0.55, 0.63][j] * 0.55);
      }
      c.setRGB(...(tone.map((v) => Math.min(1, v)) as [number, number, number]), THREE.SRGBColorSpace);
      made.set(key, (done = [c.r, c.g, c.b]));
    }
    color.set(done, i * 3);
    // The corner of the picture is plain wall.
    if (!roof && facade !== FACADE.plain && facade !== FACADE.plant) uv.set([wall.getX(i), wall.getY(i) / FLOOR], i * 2);
  }
  for (const name of ["aWall", "aBuild", "aPaint"]) if (g.getAttribute(name)) g.deleteAttribute(name);
  return g.setAttribute("color", new THREE.BufferAttribute(color, 3)).setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/** One window and the wall around it, repeated along every wall. */
function windowsOn() {
  const wide = 32, high = 32, data = new Uint8Array(wide * high * 4);
  for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) { const pane = x > 7 && x < 25 && y > 8 && y < 26, tone = pane ? [96, 112, 128] : [255, 255, 255]; data.set([...tone, 255], (y * wide + x) * 4); }
  const map = new THREE.DataTexture(data, wide, high);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}

/** Puts several shapes into one, so the whole city takes one draw. Each has the same attributes and an index. */
function merge(list: THREE.BufferGeometry[]) {
  const all = list.filter((g) => g.getAttribute("position").count), out = new THREE.BufferGeometry();
  if (!all.length) return out;
  for (const name of ["position", "normal", "color", "uv"]) {
    const size = name === "uv" ? 2 : 3, own = new Float32Array(all.reduce((n, g) => n + g.getAttribute(name).count * size, 0));
    let to = 0;
    for (const g of all) { own.set(g.getAttribute(name).array, to); to += g.getAttribute(name).count * size; }
    out.setAttribute(name, new THREE.BufferAttribute(own, size));
  }
  const order = new Uint32Array(all.reduce((n, g) => n + (g.index?.count ?? g.getAttribute("position").count), 0));
  let to = 0, from = 0;
  for (const g of all) { const count = g.getAttribute("position").count, n = g.index?.count ?? count; for (let i = 0; i < n; i++) order[to++] = (g.index ? g.index.getX(i) : i) + from; from += count; g.dispose(); }
  return out.setIndex(new THREE.BufferAttribute(order, 1));
}

/** Loose triangles of two flat layers in one shape. */
function joined(list: THREE.BufferGeometry[]) {
  const out = new THREE.BufferGeometry();
  for (const name of ["position", "normal"]) {
    const own = new Float32Array(list.reduce((n, g) => n + g.getAttribute(name).array.length, 0));
    let to = 0;
    for (const g of list) { own.set(g.getAttribute(name).array, to); to += g.getAttribute(name).array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(own, 3));
  }
  for (const g of list) g.dispose();
  return out;
}

/** Every tree in one shape: a trunk, and a round, pointed or palm crown. */
function forest(list: ReturnType<typeof treesIn>, ground: Ground, conifers: boolean) {
  const stem = new THREE.CylinderGeometry(0.018, 0.028, 0.4, 4, 1, true).translate(0, 0.2, 0), round = new THREE.IcosahedronGeometry(0.3, 0).scale(1, 1.15, 1).translate(0, 0.66, 0), cone = new THREE.ConeGeometry(0.2, 0.85, 6).translate(0, 0.575, 0), fan = new THREE.ConeGeometry(0.26, 0.14, 7).translate(0, 0.93, 0), pole = new THREE.CylinderGeometry(0.014, 0.022, 0.9, 4, 1, true).translate(0, 0.45, 0);
  const loose = (g: THREE.BufferGeometry) => { const o = g.index ? g.toNonIndexed() : g; return { spots: o.getAttribute("position").array, turns: o.getAttribute("normal").array, n: o.getAttribute("position").count }; };
  const [bark, crown, needles, palm] = [["#6b5a48"], ["#5f7a45", "#56713f", "#6b8449"], ["#45603f", "#3e583b"], ["#6d8748"]].map((own) => own.map((h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }));
  const kinds = [[loose(stem), loose(round), crown], [loose(stem), loose(cone), needles], [loose(pole), loose(fan), palm]] as const;
  const kindOf = (shape: number) => (shape === PALM ? 2 : shape === CONE || (!shape && conifers) ? 1 : 0);
  const count = list.reduce((n, t) => { const k = kinds[kindOf(t.shape)]; return n + k[0].n + k[1].n; }, 0), position = new Float32Array(count * 3), normal = new Float32Array(count * 3), color = new Float32Array(count * 3);
  let o = 0;
  for (const { x, y, height, shape } of list) {
    const [low, top, tones] = kinds[kindOf(shape)], turn = hash(x, y, 1) * 6.28, cos = Math.cos(turn), sin = Math.sin(turn), wide = height * (0.85 + 0.3 * hash(x, y, 2)), foot = ground(x, -y), tone = tones[Math.floor(hash(x, y, 3) * tones.length)];
    for (const [part, tint] of [[low, bark[0]], [top, tone]] as const) for (let i = 0; i < part.n * 3; i += 3, o += 3) {
      const [a, b, c] = [part.spots[i], part.spots[i + 1], part.spots[i + 2]], [p, q, r] = [part.turns[i], part.turns[i + 1], part.turns[i + 2]];
      position[o] = x + (a * cos - c * sin) * wide; position[o + 1] = foot + b * height; position[o + 2] = -y + (a * sin + c * cos) * wide;
      normal[o] = p * cos - r * sin; normal[o + 1] = q; normal[o + 2] = p * sin + r * cos;
      color[o] = tint[0]; color[o + 1] = tint[1]; color[o + 2] = tint[2];
    }
  }
  for (const g of [stem, round, cone, fan, pole]) g.dispose();
  return new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(position, 3)).setAttribute("normal", new THREE.BufferAttribute(normal, 3)).setAttribute("color", new THREE.BufferAttribute(color, 3));
}

/** How far a spot is from an outline, or 0 inside it. */
function away(ring: ArrayLike<number>[], x: number, y: number) {
  let on = false, best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay, bx, by] = [ring[j][0], ring[j][1], ring[i][0], ring[i][1]], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) on = !on;
    best = Math.min(best, Math.hypot(ax + dx * t - x, ay + dy * t - y));
  }
  return on ? 0 : best;
}
/** A raycast ends right on a wall, and roofs reach a little past theirs. */
const REACH = 0.8;
function nearest(buildings: Building[], x: number, y: number) {
  let best: Building | null = null, least = REACH;
  for (const b of buildings) {
    const { mesh } = b, shapes = mesh ? Array.from({ length: mesh.indices.length / 3 }, (_, t) => [0, 1, 2].map((k) => { const v = mesh.indices[t * 3 + k] * 3; return [mesh.positions[v], mesh.positions[v + 1]]; })) : b.blocks.map((s) => s.outline);
    if (Math.hypot(b.center[0] - x, b.center[1] - y) > 1500) continue;
    for (const ring of shapes) { const d = away(ring, x, y); if (d < least) { least = d; best = b; } }
    if (best === b && !least) return b;
  }
  return best;
}
