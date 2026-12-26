import * as THREE from "three";
import { aside } from "./aside.ts";
import type { Ground } from "./hills.ts";
import { sceneryStream, type Scenery } from "./scenery.ts";
import { treeVariation } from "./scenery-format.mjs";
import { LAYERED, SLENDER, COLUMN, CONE, OPEN, OVAL, PALM, SPREADING, RED, ROUND, USUAL } from "./tree-shapes.mjs";
import { treeFragment, treeShadowVertex, treeVertex } from "./shaders.ts";
export type { Scenery } from "./scenery.ts";

/** Where a place's photos and trees are, and half the width of each photo in meters. Null means the place has no photos. */
export type Extras = { /** Pines and firs instead of trees with round crowns. */ conifers?: boolean; /** The place's center, when it has a `christmas.json`. */ christmas?: [lat: number, lon: number]; /** Traffic drives on the left. */ left?: boolean; /** Tiny photos to show first, which opencities.dev makes for each place. */ first?: boolean; base: string; photos: [near: number, mid: number, far: number] | null; /** The middle of the near and the mid photo, in meters east and north of the center. */ spots?: { near?: [east: number, north: number]; mid?: [east: number, north: number] }; /** Where people look from on a map too wide for a phone to plant all of, as east and south. Without any, that is the center. */ focus?: [east: number, south: number][]; scenery?: Scenery };
/** How far around the center shadows also fall on other buildings, in meters. */
const SHADED = 1750;
/** The same for the wider map that hilly cities use. */
const WIDE = 6300;
const CELL = 800;

type Uniforms = Record<string, THREE.IUniform>;
type Cell = { middle: THREE.Vector3; near: THREE.Mesh[]; far: THREE.Mesh[]; shadow: THREE.Mesh[] };

/** A ball pushed in and out, so a crown isn't round. */
function lump(detail: number, seed: number) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1 + 0.16 * Math.sin(v.x * 5 + seed) * Math.sin(v.y * 4 + seed * 2) + 0.1 * Math.sin(v.z * 7 + seed * 3));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** A tree one meter tall. `aLeaf` is 1 on leaves and 0 on the trunk. Normals point out of the whole crown, which lights it softly. A simple tree ends with a plain trunk, which only a headset draws, because there it stands close by. */
export function treeGeometry(fine: boolean, shape: number = ROUND) {
  const position: number[] = [], normal: number[] = [], leaf: number[] = [], n = new THREE.Vector3();
  /** The middle of the crown, and how much its light changes from top to bottom. A narrow crown is lit from the side. */
  const [mid, tall] = shape === COLUMN ? [0.5, 0.2] : shape === PALM ? [0.7, 1.1] : [0.55, 1.1];
  const trunk = (foot: number, top: number, high: number) => add(new THREE.CylinderGeometry(top, foot, high, 5, 1, true).translate(0, high / 2, 0), 0);
  /** Branches that leave the trunk at `from`, each with the way it goes and how far it leans. */
  const branches = (from: number, long: number, ways: number[][]) => { for (const [turn, lean] of ways) add(new THREE.CylinderGeometry(0.006, 0.013, long, 4, 1, true).translate(0, long / 2, 0).rotateZ(-lean).rotateY(turn).translate(0, from, 0), 0); };
  const crown = (lumps: number[][]) => { for (const [x, y, z, wide, high, seed, detail = 1] of lumps) add(lump(detail, seed).scale(wide, high, wide).translate(x, y, z), 1); };
  const add = (g: THREE.BufferGeometry, isLeaf: number) => {
    const flat = g.index ? g.toNonIndexed() : g, p = flat.attributes.position, own = flat.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      position.push(p.getX(i), p.getY(i), p.getZ(i));
      n.set(p.getX(i), (p.getY(i) - mid) * tall, p.getZ(i)).normalize();
      if (isLeaf) n.multiplyScalar(0.65).add(new THREE.Vector3(own.getX(i), own.getY(i), own.getZ(i)).multiplyScalar(0.35)).normalize();
      // Pale trunks would turn black if their light came from below, as it does for the usual ones.
      else if (shape > CONE) n.set(own.getX(i), own.getY(i), own.getZ(i));
      normal.push(n.x, n.y, n.z);
      leaf.push(isLeaf);
    }
  };
  if (shape === CONE) {
    // Tiers of branches that narrow to a point, each a little out of round.
    if (fine) add(new THREE.CylinderGeometry(0.008, 0.02, 0.4, 5, 1, true).translate(0, 0.2, 0), 0);
    const tiers = fine ? 6 : 2;
    for (let i = 0; i < tiers; i++) {
      const low = 0.14 + (0.66 * i) / tiers, high = Math.min(1, low + (fine ? 0.32 : 0.62)), g = new THREE.ConeGeometry(0.17 * (1 - (0.78 * i) / tiers), high - low, fine ? 9 : 6, 1, true).rotateY(i * 1.3).translate(0, (low + high) / 2, 0), p = g.attributes.position;
      if (fine) for (let k = 0; k < p.count; k++) if (p.getY(k) < low + 0.01) { const w = 0.82 + 0.3 * Math.abs(Math.sin(Math.atan2(p.getZ(k), p.getX(k)) * 2.5 + i)); p.setXYZ(k, p.getX(k) * w, low - 0.03 * w, p.getZ(k) * w); }
      add(g, 1);
    }
  } else if (fine && shape === PALM) {
    trunk(0.019, 0.012, 0.87);
    // Each leaf arches out and hangs, folded along its middle. It is seen from both sides.
    const LEAVES = 18, OUT = [0, 0.1, 0.2, 0.27], WIDE = [0.014, 0.048, 0.042, 0.004];
    for (let i = 0; i < LEAVES; i++) {
      const turn = i * 2.4, rise = [0.13, 0.05, -0.04][i % 3], [c, s] = [Math.cos(turn), Math.sin(turn)], corners: number[] = [];
      const at = (k: number, side: number) => { const y = 0.87 + rise * (k / 1.5) - 0.024 * k * k - Math.abs(side) * 0.35; return [OUT[k] * c - side * s, Math.min(1, y), OUT[k] * s + side * c]; };
      for (let k = 0; k < 3; k++) for (const side of [-1, 1]) {
        const a = at(k, 0), b = at(k, side * WIDE[k]), d = at(k + 1, 0), e = at(k + 1, side * WIDE[k + 1]);
        for (const q of [a, b, d, b, e, d, a, d, b, b, d, e]) corners.push(...q);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(corners, 3));
      g.computeVertexNormals();
      add(g, 1);
    }
  } else if (fine && shape === COLUMN) {
    trunk(0.016, 0.014, 0.14);
    crown([[0, 0.3, 0, 0.088, 0.23, 1], [0.012, 0.52, -0.01, 0.094, 0.26, 2], [-0.008, 0.76, 0.008, 0.066, 0.24, 3]]);
  } else if (fine && shape === SLENDER) {
    trunk(0.015, 0.006, 0.8);
    crown([[0, 0.83, 0, 0.11, 0.17, 1], [0.06, 0.68, 0.05, 0.14, 0.17, 2], [-0.08, 0.63, 0.04, 0.14, 0.17, 3], [0.01, 0.6, -0.09, 0.14, 0.17, 4], [0.09, 0.47, -0.02, 0.13, 0.14, 5], [-0.05, 0.45, 0.07, 0.14, 0.14, 6]]);
  } else if (fine && shape === SPREADING) {
    trunk(0.03, 0.02, 0.56);
    branches(0.36, 0.34, [[0.4, 0.55], [2.5, 0.6], [4.5, 0.5]]);
    crown([[0, 0.8, 0, 0.25, 0.2, 1], [0.21, 0.66, 0.06, 0.19, 0.17, 2], [-0.17, 0.69, 0.14, 0.2, 0.17, 3], [0.03, 0.64, -0.22, 0.2, 0.17, 4], [-0.17, 0.57, -0.08, 0.17, 0.14, 5], [0.09, 0.56, 0.2, 0.17, 0.14, 6, 0]]);
  } else if (fine && shape === OVAL) {
    trunk(0.026, 0.02, 0.3);
    crown([[0, 0.75, 0, 0.19, 0.25, 1], [0.04, 0.6, 0.05, 0.22, 0.27, 2], [-0.05, 0.54, -0.03, 0.23, 0.26, 3], [0.03, 0.38, -0.06, 0.22, 0.18, 4], [-0.02, 0.35, 0.07, 0.21, 0.17, 5]]);
  } else if (fine && shape === LAYERED) {
    trunk(0.024, 0.008, 0.86);
    branches(0.34, 0.48, [[-0.15, 0.57], [-2.75, 0.52], [1.43, 0.64], [-1.72, 0.69]]);
    crown([[0.02, 0.9, 0, 0.24, 0.09, 1], [0.25, 0.77, 0.04, 0.23, 0.085, 2], [-0.23, 0.79, 0.09, 0.24, 0.085, 3], [0.04, 0.73, -0.26, 0.23, 0.08, 4], [-0.04, 0.67, 0.24, 0.22, 0.08, 5]]);
  } else if (fine && shape === OPEN) {
    trunk(0.024, 0.01, 0.84);
    branches(0.4, 0.4, [[0.26, 0.5], [2.21, 0.5], [-2.1, 0.55], [-0.96, 0.71]]);
    crown([[0.01, 0.91, 0, 0.13, 0.09, 1], [0.19, 0.76, -0.05, 0.14, 0.09, 2], [-0.12, 0.77, -0.16, 0.13, 0.08, 3], [-0.1, 0.72, 0.17, 0.14, 0.09, 4], [0.13, 0.64, 0.18, 0.11, 0.07, 5]]);
  } else if (fine && shape === RED) {
    trunk(0.026, 0.018, 0.34);
    crown([[0, 0.75, 0, 0.23, 0.24, 1], [0.16, 0.58, 0.07, 0.2, 0.2, 2], [-0.15, 0.6, 0.1, 0.21, 0.2, 3], [0.01, 0.56, -0.17, 0.21, 0.2, 4], [0, 0.42, 0.04, 0.21, 0.17, 5]]);
  } else if (fine) {
    add(new THREE.CylinderGeometry(0.014, 0.028, 0.45, 5, 1, true).translate(0, 0.22, 0), 0);
    for (const [x, y, z, r, k] of [[0, 0.74, 0, 0.25, 1], [0.17, 0.58, 0.06, 0.21, 2], [-0.15, 0.6, 0.11, 0.21, 3], [0.02, 0.56, -0.18, 0.2, 4], [-0.08, 0.46, -0.04, 0.2, 5], [0.08, 0.47, 0.17, 0.17, 6]]) add(lump(1, k).scale(r, r * 0.92, r).translate(x, y, z), 1);
  } else add(lump(1, 2).scale(0.33, 0.37, 0.33).translate(0, 0.62, 0), 1);
  if (!fine) add(new THREE.CylinderGeometry(0.014, 0.028, 0.45, 3, 1, true).translate(0, 0.22, 0), 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute("aLeaf", new THREE.Float32BufferAttribute(leaf, 1));
  return g;
}

/** How many corners of a tree are leaves. */
export const leavesOf = (g: THREE.BufferGeometry) => (g.attributes.aLeaf.array as Float32Array).reduce((n, leaf) => n + leaf, 0);

/** The shapes trees are drawn with, each made when a tree first needs it. */
export function treeShapes(conifers = false) {
  const made = new Map<string, THREE.BufferGeometry>(), usual = conifers ? CONE : ROUND;
  const model = (fine: boolean, shape: number) => {
    const key = `${fine},${shape}`, known = made.get(key);
    if (known) return known;
    const g = treeGeometry(fine, shape);
    g.userData.leaves = leavesOf(g);
    made.set(key, g);
    return g;
  };
  return {
    /** Sorts trees by the shape they need. `spots` holds four numbers for each tree and `feet` three, as the shader reads them. From far away one shape does for nearly all, because the shader pulls it into the outline of each shape. */
    sort(spots: Float32Array, feet: Float32Array) {
      const near = new Map<THREE.BufferGeometry, number[]>(), far = new Map<THREE.BufferGeometry, number[]>();
      const put = (into: typeof near, g: THREE.BufferGeometry, i: number) => { const l = into.get(g); if (l) l.push(i); else into.set(g, [i]); };
      for (let i = 0; i < spots.length / 4; i++) {
        let shape = Math.floor(spots[i * 4 + 2] / 100);
        // A tree of the place's usual shape looks the same whether or not the file names it.
        if (shape === usual) { shape = USUAL; spots[i * 4 + 2] -= 100 * usual; }
        put(near, model(true, shape || usual), i);
        put(far, model(false, shape ? ROUND : usual), i);
      }
      const all = spots.length / 4, whole = [new THREE.InstancedBufferAttribute(spots, 4), new THREE.InstancedBufferAttribute(feet, 3)];
      return [near, far].map((groups) => Array.from(groups, ([model, list]) => {
        if (list.length === all) return { model, count: all, spots: whole[0], feet: whole[1] };
        const own = [new Float32Array(list.length * 4), new Float32Array(list.length * 3)];
        list.forEach((i, k) => { own[0].set(spots.subarray(i * 4, i * 4 + 4), k * 4); own[1].set(feet.subarray(i * 3, i * 3 + 3), k * 3); });
        return { model, count: list.length, spots: new THREE.InstancedBufferAttribute(own[0], 4), feet: new THREE.InstancedBufferAttribute(own[1], 3) };
      }));
    },
    dispose() { for (const g of made.values()) g.dispose(); },
  };
}

/** Loads a photo, unpacked away from the page's own work where the browser can. */
export async function picture(url: string): Promise<THREE.Texture> {
  if (!UNPACKS()) return new THREE.TextureLoader().loadAsync(url);
  const t = new THREE.Texture<ImageBitmap>(await new THREE.ImageBitmapLoader().setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }).loadAsync(url));
  t.flipY = false;
  t.needsUpdate = true;
  return t;
}

/** Photos, trees and shadows between buildings. The plain city shows first, and this fades in when it arrives. */
/** Whether pictures can be unpacked away from the page's own work, right side up. Older versions of Safari and Firefox can't turn them. */
const UNPACKS = () => {
  const agent = navigator.userAgent, safari = /^((?!chrome|android).)*safari/i.test(agent) ? Number(/Version\/(\d+)/.exec(agent)?.[1] ?? 0) : Infinity, firefox = Number(/Firefox\/(\d+)/.exec(agent)?.[1] ?? Infinity);
  return typeof createImageBitmap === "function" && safari >= 17 && firefox >= 98;
};

export function buildDetail({ base, photos, spots, focus = [[0, 0]], conifers, christmas, first, scenery, town = 1, open = 1e5 }: Extras & { town?: number; open?: number }, scene: THREE.Scene, blocks: () => THREE.BufferGeometry[], light: Uniforms, ground: Ground, hilly: boolean, shadowOf: (vertexShader: string, geometry: THREE.BufferGeometry) => THREE.Mesh) {
  const blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
  blank.needsUpdate = true;
  const small = matchMedia("(pointer: coarse)").matches || innerWidth < 700;
  const ready = { value: 0 }, shaded = { value: 0 }, trees = { value: 0 };
  const uniforms: Uniforms = { uPhotoNear: { value: blank }, uPhotoMid: { value: blank }, uPhotoFar: { value: blank }, uPhoto: ready, uTown: { value: town }, uOpen: { value: open }, uWidth: { value: new THREE.Vector3(...(photos ?? [1, 2, 3])) }, uNearAt: { value: new THREE.Vector2(...(spots?.near ?? [0, 0])) }, uMidAt: { value: new THREE.Vector2(...(spots?.mid ?? [0, 0])) }, uSunMap: { value: blank }, uSunView: { value: new THREE.Matrix4() }, uShaded: shaded, ...(hilly && { uWideMap: { value: blank }, uWideView: { value: new THREE.Matrix4() } }) };
  const defines: Record<string, number> = { PHOTO: 1, ...(hilly && { HILLS: 1 }), ...(christmas && { FESTIVE: 1 }) };
  const owned: { dispose: () => void }[] = [blank], cells = new Set<Cell>();
  let loaded = false, grown = false, gone = false, planted: Int16Array | null = null;

  const maps = new Map<string, THREE.WebGLRenderTarget>();
  let drawer: THREE.WebGLRenderer | null = null;
  /** Draws every building from the sun's side. Nothing else moves, so this runs again only when the time of day changes. */
  const castShadows = (renderer: THREE.WebGLRenderer, reach: number, mapName: string, viewName: string) => {
    const size = Math.min(small ? 2048 : 4096, renderer.capabilities.maxTextureSize), back = reach * 2;
    const target = maps.get(mapName) ?? new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) });
    const camera = new THREE.OrthographicCamera(-reach, reach, reach, -reach, 10, back * 2), only = new THREE.Scene();
    camera.position.copy(light.uSun.value).multiplyScalar(back);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    for (const g of blocks()) { const m = new THREE.Mesh(g, plain); m.frustumCulled = false; only.add(m); }
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.clear();
    aside(renderer, () => renderer.render(only, camera));
    renderer.setRenderTarget(before);
    plain.dispose();
    uniforms[mapName].value = target.depthTexture;
    uniforms[viewName].value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    shaded.value = 1;
    if (!maps.has(mapName)) { maps.set(mapName, target); owned.push(target); }
  };

  /** Which photos are the sharp ones by now, so a small one that comes late never takes their place. */
  const sharp = new Set<string>();
  const photosFrom = (renderer: THREE.WebGLRenderer, tiny = false) => (photos ? (["far", "mid", "near"] as const) : []).map(async (name) => {
    const t = await picture(`${base}/${name}${tiny ? "-first" : small ? "-small" : ""}.webp`), own = `uPhoto${name[0].toUpperCase()}${name.slice(1)}`, before = uniforms[own].value;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (gone || (tiny && sharp.has(name))) return t.dispose();
    if (!tiny) sharp.add(name);
    renderer.initTexture(t);
    // The graphics chip has it now, and the unpacked picture is large.
    if (typeof ImageBitmap === "function" && t.image instanceof ImageBitmap) t.image.close();
    if (before !== blank) before.dispose();
    owned.push(t);
    uniforms[own].value = t;
  });

  const shade = () => {
    if (!drawer || gone) return;
    castShadows(drawer, hilly ? 1100 : SHADED, "uSunMap", "uSunView");
    if (hilly) castShadows(drawer, WIDE, "uWideMap", "uWideView");
  };

  let brush: { shapes: ReturnType<typeof treeShapes>; materials: THREE.ShaderMaterial[] } | undefined;
  const plant = (list: Int16Array) => {
    const groups = new Map<string, number[]>(), own: Cell[] = [];
    for (let i = 0; i < list.length; i += 3) {
      const x = list[i] / 2, z = -list[i + 1] / 2;
      if (!scenery && small && focus.every(([a, b]) => Math.hypot(x - a, z - b) > 4500)) continue;
      const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
      if (!groups.has(key)) groups.set(key, []);
      const variation = scenery ? treeVariation(list[i], list[i + 1]) : (i * 0.137) % 1;
      groups.get(key)!.push(x, z, list[i + 2] / 10, variation);
    }
    if (!brush) {
      brush = { shapes: treeShapes(conifers), materials: [0, 1].map((simple) => new THREE.ShaderMaterial({ defines, vertexShader: treeVertex, fragmentShader: treeFragment, uniforms: { ...light, ...uniforms, uGrown: trees, uSimple: { value: simple } } })) };
      owned.push(brush.shapes, ...brush.materials);
    }
    const { shapes, materials } = brush;
    for (const [key, numbers] of groups) {
      const [cx, cz] = key.split(",").map((n) => (Number(n) + 0.5) * CELL), spots = new Float32Array(numbers);
      const under = new Float32Array((numbers.length / 4) * 3), middle = ground(cx, cz);
      for (let i = 0; i < numbers.length / 4; i++) {
        const [x, z] = [numbers[i * 4], numbers[i * 4 + 1]];
        if (hilly) under.set([ground(x, z), (ground(x + 8, z) - ground(x - 8, z)) / 16, (ground(x, z + 8) - ground(x, z - 8)) / 16], i * 3);
      }
      const [near, far] = shapes.sort(spots, under).map((groups, simple) => groups.map(({ model, count, spots, feet }) => {
        const g = new THREE.InstancedBufferGeometry();
        for (const name of ["position", "normal", "aLeaf"]) g.setAttribute(name, scenery ? model.attributes[name].clone() : model.attributes[name]);
        g.setAttribute("aTree", spots);
        g.setAttribute("aGround", feet);
        g.instanceCount = count;
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, middle + 10, cz), CELL * (hilly ? 0.85 : 0.75));
        const m = new THREE.Mesh(g, materials[simple]);
        m.renderOrder = 11;
        m.userData.crown = model.userData.leaves;
        scene.add(m);
        return m;
      }));
      for (const m of far) m.geometry.setDrawRange(0, m.userData.crown);
      const shadow = far.map((m) => shadowOf(treeShadowVertex, m.geometry));
      const cell = { middle: new THREE.Vector3(cx, middle + 10, cz), near, far, shadow };
      own.push(cell);
      cells.add(cell);
    }
    return () => {
      for (const c of own) {
        cells.delete(c);
        scene.remove(...c.near, ...c.far, ...c.shadow);
        for (const m of [...c.near, ...c.far]) m.geometry.dispose();
        for (const m of c.shadow) for (const material of [m.material].flat()) material.dispose();
      }
    };
  };

  const photoNames = ["uPhotoNear", "uPhotoMid", "uPhotoFar"];
  const streaming = scenery ? sceneryStream(base, scenery, photos, small, (rows) => { grown = true; return plant(rows); }, (band, texture) => {
    uniforms[photoNames[band]].value = texture ?? blank;
    loaded = photoNames.every((name) => uniforms[name].value !== blank);
  }) : null;
  if (streaming?.tiled) {
    defines.STREAMED_SCENERY = 1;
    Object.assign(uniforms, streaming.uniforms);
  }

  return {
    uniforms,
    defines,
    small,
    trees: () => streaming ? streaming.trees() : planted,
    sceneryStatus: () => streaming?.status() ?? { active: [], pending: [], failed: [], bytes: 0 },
    retryScenery: () => streaming?.retry(),
    treesReady: (x: number, z: number) => streaming?.treesReady(x, z) ?? true,
    treesFailed: (x: number, z: number) => streaming?.treesFailed(x, z) ?? false,
    cancelTreesPrep: () => streaming?.cancelTreesPrep(),
    shade,
    load(renderer: THREE.WebGLRenderer, done: () => void) {
      drawer = renderer;
      shade();
      if (streaming) { streaming.start(done); return; }
      const forest = fetch(`${base}/trees.bin`).then((r) => { if (!r.ok) throw new Error(`Trees: ${r.status}`); return r.arrayBuffer(); });
      const grow = (list: ArrayBuffer) => { if (gone) return; plant((planted = new Int16Array(list))); grown = true; done(); };
      // Without these the plain city stays.
      forest.then(grow).catch(() => {});
      if (!photos) return;
      // Small photos show within moments, and turn sharp when the full ones arrive.
      const seen = () => { if (gone) return; loaded = true; done(); };
      if (first) Promise.all(photosFrom(renderer, true)).then(seen, () => {});
      Promise.all(photosFrom(renderer)).then(seen, () => {});
    },
    /** Gets the photos again after the graphics chip lost them. */
    again(renderer: THREE.WebGLRenderer, done: () => void) {
      if (streaming) { streaming.restore(); done(); }
      else if (loaded) void Promise.all(photosFrom(renderer)).then(done, () => {});
    },
    settle(step: number) {
      if (photos && loaded) ready.value += (1 - ready.value) * step;
      if (grown) trees.value += (1 - trees.value) * step;
    },
    /** `worn` is for a headset, which draws everything twice: trees turn simple closer by, because they are most of what a street draws. */
    follow(eye: THREE.Vector3, target = eye, distance = 0, worn = 0) {
      const [full, most, shade] = worn ? [180, worn * 0.6, 450] : small ? [700, 3000, 1500] : [1300, 5200, 3000];
      streaming?.follow(eye, target, distance);
      for (const c of cells) {
        const away = eye.distanceTo(c.middle), close = away < full;
        for (const m of c.near) m.visible = close;
        for (const m of c.far) { m.geometry.setDrawRange(0, worn ? Infinity : m.userData.crown); m.visible = !close && away < most; }
        for (const m of c.shadow) m.visible = away < shade;
      }
    },
    dispose() {
      gone = true;
      streaming?.dispose();
      for (const o of owned) o.dispose();
    },
  };
}
