// Traffic beside someone who roams. site/scripts/art/traffic.mjs makes the shapes, which are original designs.
import * as THREE from "three";
import { KINDS, type Kind } from "../fleet-kinds.ts";
import type { VehicleSpot } from "../lanes.ts";
import type { buildLight } from "../light.ts";
import { fog } from "../shaders.ts";
import { darkens, tunneled } from "../tunnel-light.ts";

type Light = ReturnType<typeof buildLight>["uniforms"];
type Piece = [start: number, count: number];
type Shape = { pos: Piece; nor: Piece; part: Piece; hub: Piece; index: Piece };
type Body = { id: Kind["body"]; long: number; lods: Shape[] };

const paints = ["#efefeb", "#f7f7f4", "#e2e4e6", "#28292d", "#323439", "#595b60", "#74787e", "#989ca1", "#b9bcc1", "#ced0cf", "#364e70", "#96332e", "#35584a"].map((c) => new THREE.Color(c));
/** The same seed also picks the kind, so use a different part of it. */
export function paintOf(kind: number, seed: number) {
  const pick = (seed * 613) % 1;
  return paints[KINDS[kind].body === "bus" && pick < 0.75 ? 0 : Math.floor(pick * paints.length)];
}

/** Give each change a little room before changing back. Level 3 is the plain car. */
export function levelOf(distance: number, last: number, small: boolean) {
  if (distance < (small ? 8 : 22) + (last === 0 ? 1 : 0)) return 0;
  if (distance < (last <= 1 ? 84 : 80)) return 1;
  return distance < (small ? 180 : 260) + (last <= 2 ? 6 : 0) ? 2 : 3;
}

const vertex = /* glsl */ `
  attribute float part; attribute vec2 hub; attribute vec3 drive; attribute vec4 bend;
  uniform vec3 uSize;
  varying vec3 vColor, vOut, vRay, vAt; varying float vPart, vBrake, vDist, vOpen;
  void main() {
    vec3 p = position / 4000.0, n = bend.xyz;
    if (hub.x > 0.0) {
      vec2 center = hub / 4000.0;
      mat2 turn = mat2(drive.x, drive.y, -drive.y, drive.x);
      p.yz = center + turn * (p.yz - center);
      n.yz = turn * n.yz;
    }
    vAt = p; vPart = part; vOpen = bend.w / 2047.0; vColor = instanceColor; vBrake = drive.z;
    vOut = normalize(mat3(instanceMatrix) * (n / uSize));
    vec4 world = modelMatrix * instanceMatrix * vec4(p * uSize, 1.0);
    vRay = world.xyz - cameraPosition;
    vec4 mv = viewMatrix * world;
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;

const colors = /* glsl */ `
  const vec3 HEADLIGHT = vec3(1.0, 0.94, 0.80), TAILLIGHT = vec3(1.0, 0.036, 0.012);`;

const fragment = /* glsl */ `
  #define OWN_LIGHT
  ${fog} ${colors}
  uniform vec3 uSky; uniform float uHalf, uStorm; uniform vec4 uLamps;
  varying vec3 vColor, vOut, vRay, vAt; varying float vPart, vBrake, vDist, vOpen;
  void main() {
    vec3 n = normalize(vOut), at = cameraPosition + vRay;
    // In a tunnel the lamps are on at any hour, and what is around is dark.
    float night = uNight, within = 1.0;
    #ifdef TUNNELED
    vec4 inside = tunnelAt(at, n);
    within = inside.a; night = max(night, 1.0 - within);
    #endif
    float sun = max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75), part = floor(vPart + 0.5);
    // Creases and wheel arches are darker, as measured when the shapes were made.
    vec3 light = (uShade * (0.68 + 0.12 * n.y) + uBeam * 0.45 * sun) * vOpen;
    vec3 c = vec3(0.022), lit = vec3(0.0);
    float gloss = 0.02, rise = 0.1, spark = 0.0;
    float away = length(vRay), front = step(0.0, vAt.z), facing = max(dot(n, -vRay / max(away, 0.001)), 0.0);
    if (part == 0.0) { c = vColor; gloss = 0.075; rise = 0.5; spark = 1.0; }
    else if (part == 1.0) { c = vec3(0.016, 0.024, 0.036); gloss = 0.14; rise = 0.62; spark = 1.0; }
    else if (part == 2.0) { gloss = 0.0; rise = 0.03; }
    else if (part == 3.0) { c = vec3(0.52, 0.53, 0.55); gloss = 0.16; rise = 0.35; spark = 0.4; }
    else if (part == 4.0) { c = vec3(0.80, 0.81, 0.77); gloss = 0.0; }
    else if (part == 6.0) { c = vec3(0.34, 0.35, 0.37); gloss = 0.45; rise = 0.4; spark = 0.6; }
    else if (part == 7.0) { c = vec3(0.78, 0.80, 0.83); gloss = 0.10; rise = 0.5; spark = 1.0; lit = HEADLIGHT * front * (0.08 + night * (0.75 + 0.75 * facing)); }
    else if (part == 8.0) { c = vec3(0.30, 0.007, 0.009); gloss = 0.06; rise = 0.5; spark = 1.0; lit = TAILLIGHT * (0.03 + (0.43 * night + 0.85 * vBrake) * (0.65 + 0.35 * facing)); }
    else if (part == 9.0) { c = vec3(0.62, 0.19, 0.02); gloss = 0.06; rise = 0.5; spark = 1.0; }
    else if (part == 10.0) { c = vec3(0.045, 0.048, 0.054); gloss = 0.08; rise = 0.5; spark = 1.0; }
    // Door lines fade into the paint before they are too thin to draw.
    else if (part == 11.0) { float thin = smoothstep(5.0, 17.0, away); c = mix(vec3(0.006), vColor, thin); gloss = 0.075 * thin; rise = 0.5 * thin; spark = thin; }
    #ifdef TUNNELED
    vec3 lamps = inside.rgb;
    light = light * within + lamps;
    #else
    vec3 lamps = vec3(0.0);
    #endif
    c *= light + spilledOn(at, n, vAt.y) * within;
    vec3 ray = vRay / max(away, 0.001), r = reflect(ray, n);
    // The same gray as the sky itself in rain.
    vec3 sky = mix(uHorizon, mix(uMid, uHorizon * 0.88, uStorm), smoothstep(0.0, 0.34, r.y));
    sky = mix(sky, mix(uSky, uHorizon * 0.68, uStorm), smoothstep(0.34, 0.94, r.y));
    vec3 street = vec3(0.20, 0.19, 0.18) * uGround;
    vec3 reflection = (mix(street, sky, smoothstep(-0.12, 0.16, r.y)) * within + lamps * 0.35) * mix(0.35, 1.0, vOpen);
    c = mix(c, reflection, gloss + rise * pow(1.0 - clamp(-dot(ray, n), 0.0, 1.0), 4.0));
    c += uBeam * spark * vOpen * 0.55 * pow(max(dot(r, uSun), 0.0), 250.0) * (1.0 - uStorm) * within;
    // From far away a lamp is smaller than a pixel, so let it spread.
    vec2 aside = vec2(abs(vAt.x), vAt.y) - mix(uLamps.zw, uLamps.xy, front), offset = aside / vec2(0.20, 0.13);
    float end = step(uHalf - 0.85, abs(vAt.z)), spot = (1.0 - smoothstep(0.18, 1.0, dot(offset, offset))) * end;
    vec3 glow = front > 0.5 ? HEADLIGHT * (0.08 + 1.3 * night) : TAILLIGHT * (0.05 + 0.43 * night + 0.85 * vBrake);
    // After dark a lamp also lights the glass and the paint around it.
    c += (front > 0.5 ? HEADLIGHT * 0.20 : TAILLIGHT * (0.10 + 0.14 * vBrake)) * night * exp(-dot(aside, aside) / 0.035) * end;
    c += mix(lit, glow * spot, smoothstep(42.0, 78.0, away));
    gl_FragColor = vec4(haze(c, vDist, at), 1.0);
  }`;

function shadowOf(light: Light, far: THREE.IUniform<number>, count: number) {
  const plane = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    defines: darkens(light), uniforms: { ...light, uFar: far }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -20,
    vertexShader: /* glsl */ `
      varying vec2 vAt; varying float vDist;
      void main() {
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vAt = position.xz; vDist = -mv.z; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      ${fog}
      varying vec2 vAt; varying float vDist;
      void main() {
        vec2 edge = smoothstep(vec2(0.45, 0.64), vec2(1.0), abs(vAt));
        float dark = (1.0 - edge.x) * (1.0 - edge.y) * (0.56 - 0.34 * uNight);
        dark *= 1.0 - smoothstep(uFar * 0.32, uFar * 1.25, vDist);
        gl_FragColor = vec4(0.0, 0.0, 0.0, dark * (1.0 - smoothstep(76.0, 90.0, vDist)));
      }`,
  });
  return batch(plane, material, count, 6);
}

/** The glow around the lamps after dark: a soft disc for each of the four, which grows when the lamp points at whoever looks. */
function glowOf(light: Light, far: THREE.IUniform<number>, storm: THREE.IUniform<number>, count: number, end: number) {
  // Each corner knows its place on the disc, its side of the car, and front or back.
  const corners: number[] = [], index: number[] = [];
  for (const back of [0, 1]) for (const side of [-1, 1]) {
    const n = corners.length / 4;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) corners.push(x, y, side, back);
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new THREE.BufferGeometry().setIndex(index);
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(48), 3));
  g.setAttribute("corner", new THREE.Float32BufferAttribute(corners, 4));
  for (const name of ["head", "tail"]) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.ShaderMaterial({
    defines: darkens(light), uniforms: { ...light, uFar: far, uStorm: storm, uEnd: { value: end } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      ${colors} ${tunneled}
      attribute vec4 corner, head, tail;
      uniform float uNight, uEnd, uFar, uStorm;
      varying vec2 vAt; varying vec3 vGlow; varying float vMist;
      void main() {
        vec4 lamp = mix(head, tail, corner.w);
        vec4 world = modelMatrix * instanceMatrix * vec4(lamp.x * corner.z, lamp.yz, 1.0);
        float night = uNight;
        #ifdef TUNNELED
        night = max(night, 1.0 - daylight(world.xyz));
        #endif
        vec3 ahead = normalize((modelMatrix * instanceMatrix * vec4(0.0, 0.0, 1.0 - 2.0 * corner.w, 0.0)).xyz), ray = cameraPosition - world.xyz;
        float away = max(length(ray), 0.001), facing = dot(ahead, ray / away), beam = pow(max(facing, 0.0), 6.0);
        float size = corner.w < 0.5 ? 0.34 + 0.56 * beam : 0.34 + 0.14 * lamp.w;
        // Never so small that it flickers.
        size = max(size, away * 0.0035);
        // Scatter only headlights, more through longer and less clear air.
        vMist = corner.w < 0.5 ? clamp(uStorm, 0.0, 1.0) * smoothstep(0.0, 120.0, away) * (0.4 + 0.6 * clamp(1200.0 / max(uFar, 1.0), 0.0, 1.0)) : 0.0;
        size *= 1.0 + 0.8 * vMist;
        float much = smoothstep(-0.05, 0.45, facing) * night * (1.0 - smoothstep(uEnd * 0.8, uEnd, away)) * (1.0 - smoothstep(uFar * 0.32, uFar * 1.25, away));
        vGlow = much * (corner.w < 0.5 ? HEADLIGHT * (0.42 + 0.58 * beam) : TAILLIGHT * (0.34 + 0.4 * lamp.w));
        // In front of the bodywork that the lamp sits in.
        world.xyz += ray / away * min(0.35, away * 0.3);
        vec4 mv = viewMatrix * world;
        mv.xy += corner.xy * size;
        vAt = corner.xy; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vAt; varying vec3 vGlow; varying float vMist;
      void main() {
        float d = length(vAt);
        float core = pow(max(0.0, 1.0 - d * (1.0 + 0.8 * vMist)), 2.6);
        float halo = max(0.0, 1.0 - d);
        gl_FragColor = vec4(vGlow, core + 0.12 * vMist * halo * halo);
      }`,
  });
  return batch(g, material, count, 21);
}

/** The light of the two head lamps on the road, like that of the car people drive. */
function beamOf(light: Light, far: THREE.IUniform<number>, count: number) {
  const plane = new THREE.PlaneGeometry(9, 17).rotateX(-Math.PI / 2).translate(0, 0, 8.7);
  const material = new THREE.ShaderMaterial({
    defines: darkens(light), uniforms: { ...light, uFar: far }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -40, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vAt; varying float vDist, vNight;
      uniform float uNight;
      ${tunneled}
      void main() {
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vNight = uNight;
        #ifdef TUNNELED
        vNight = max(uNight, 1.0 - daylight((modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz));
        #endif
        vAt = position.xz; vDist = -mv.z; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      ${fog} ${colors}
      varying vec2 vAt; varying float vDist, vNight;
      float beam(float x) { float w = 0.4 + vAt.y * 0.16, dx = (vAt.x - x) / w; return exp(-dx * dx) / (0.7 + w); }
      void main() {
        float much = smoothstep(0.1, 2.2, vAt.y) * exp(-vAt.y / 6.5) * (1.0 - smoothstep(11.0, 17.0, vAt.y)) * (1.0 - smoothstep(3.4, 4.5, abs(vAt.x)));
        much *= (1.0 - smoothstep(95.0, 120.0, vDist)) * (1.0 - smoothstep(uFar * 0.32, uFar * 1.25, vDist));
        gl_FragColor = vec4(HEADLIGHT, vNight * 0.35 * much * (beam(-0.62) + beam(0.62)));
      }`,
  });
  return batch(plane, material, count, 7);
}

function batch(g: THREE.BufferGeometry, material: THREE.ShaderMaterial, count: number, order: number) {
  const m = new THREE.InstancedMesh(g, material, count);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.count = 0; m.visible = m.frustumCulled = false; m.renderOrder = order;
  m.boundingSphere = new THREE.Sphere();
  return m;
}

async function fetchFile(url: string) {
  const r = await fetch(url);
  if (!r.ok || !r.body) throw new Error(`${url}: ${r.status}`);
  return r;
}

/** The arrays are ready for the graphics chip, still in the units of the file. */
async function shapesOf(url: string) {
  const r = await fetchFile(`${url}.bin`);
  const file = await new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const at = 4 + new DataView(file).getUint32(0, true);
  const { cars }: { cars: Body[] } = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, at - 4)));
  const wanted = new Set(KINDS.map((kind) => kind.body));
  if (cars.length !== wanted.size || cars.some((c) => !wanted.delete(c.id) || c.lods.length !== 3)) throw new Error(`Bad traffic models: ${url}.bin`);
  function view<T extends THREE.TypedArray>(Type: new (b: ArrayBuffer, at: number, n: number) => T, [start, n]: Piece) {
    return new Type(file, at + start, n);
  }
  /** The file holds the steps from one corner to the next. */
  function sum<T extends THREE.TypedArray>(a: T, width: number) {
    for (let i = width; i < a.length; i++) a[i] += a[i - width];
    return a;
  }
  /** The file holds the half with x > 0. Add the other one. */
  function geometry(l: Shape) {
    const pos = sum(view(Int16Array, l.pos), 3), nor = sum(view(Int16Array, l.nor), 4), index = sum(view(Uint16Array, l.index), 1);
    const n = pos.length / 3, both = <T extends Int16Array | Uint8Array>(a: T, width: number, flip: boolean) => {
      const out = new (a.constructor as new (n: number) => T)(a.length * 2);
      out.set(a); out.set(a, a.length);
      if (flip) for (let i = a.length; i < out.length; i += width) out[i] = -out[i];
      return new THREE.BufferAttribute(out, width);
    };
    const faces = new Uint16Array(index.length * 2);
    faces.set(index);
    for (let i = 0; i < index.length; i += 3) faces.set([index[i] + n, index[i + 2] + n, index[i + 1] + n], index.length + i);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", both(pos, 3, true));
    g.setAttribute("bend", both(nor, 4, true));
    g.setAttribute("part", both(view(Uint8Array, l.part), 1, false));
    g.setAttribute("hub", both(view(Int16Array, l.hub), 2, false));
    return g.setIndex(new THREE.BufferAttribute(faces, 1));
  }
  /** The middle of the head lamps, then of the tail lamps. */
  function lampsOf({ attributes: { position, part } }: THREE.BufferGeometry) {
    const sums = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < part.count / 2; i++) {
      const head = position.getZ(i) > 0;
      if (part.getX(i) !== (head ? 7 : 8)) continue;
      const k = head ? 0 : 3;
      sums[k] += position.getX(i) / 4000; sums[k + 1] += position.getY(i) / 4000; sums[k + 2]++;
    }
    const [x, y, n, u, v, m] = sums;
    return new THREE.Vector4(x / n, y / n, u / m, v / m);
  }
  const models = new Map<Kind["body"], { half: number; lamps: THREE.Vector4; shapes: THREE.BufferGeometry[] }>();
  for (const body of cars) {
    const shapes = body.lods.map(geometry);
    models.set(body.id, { half: body.long / 2, lamps: lampsOf(shapes[0]), shapes });
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return { models, dispose() { for (const { shapes } of models.values()) for (const g of shapes) g.dispose(); } };
}

/** Neighboring maps draw with the same renderer. Count them even while the file is coming. */
const shared = new Map<string, { users: number; file: ReturnType<typeof shapesOf> }>();
async function borrow(url: string) {
  const entry = shared.get(url) ?? { users: 0, file: shapesOf(url).catch((error) => { shared.delete(url); throw error; }) };
  shared.set(url, entry);
  entry.users++;
  const file = await entry.file;
  return {
    models: file.models,
    release() { if (--entry.users === 0) { shared.delete(url); file.dispose(); } },
  };
}

const FINE = 8;

/** Trade the plain cars for models only while someone roams. */
export async function vehiclesOf(scene: THREE.Scene, traffic: THREE.InstancedMesh, cars: readonly VehicleSpot[], light: Light, far: THREE.IUniform<number>, storm: THREE.IUniform<number>, small: boolean, url: string, /** How much daylight reaches a spot. */ covered: (x: number, y: number, z: number) => number = () => 1) {
  const count = cars.length;
  if (!count) return { show() {}, dispose() {} };
  const file = await borrow(url);
  const capacity = new Uint32Array(KINDS.length);
  for (const car of cars) capacity[car.kind]++;
  const meshes: ReturnType<typeof batch>[] = [], materials: THREE.ShaderMaterial[] = [];
  const bases: THREE.BufferGeometry[] = [], own: THREE.BufferGeometry[] = [];
  const plain = traffic.instanceMatrix, visible = new Uint32Array(count), heights = new Float32Array(count);
  let shown = 0, closed = false;
  function dispose() {
    if (closed) return;
    closed = true;
    for (let j = 0; j < shown; j++) {
      const i = visible[j], y = 16 * i + 13;
      if (plain.array[y] === -10000) plain.array[y] = heights[i];
    }
    if (shown) plain.needsUpdate = true;
    shown = 0;
    for (const m of meshes) { m.removeFromParent(); m.dispose(); }
    for (const g of own) {
      // Three frees every attached buffer on dispose. Only drive belongs to this map.
      if (g.attributes.drive) {
        g.setIndex(null);
        for (const name in g.attributes) if (name !== "drive") g.deleteAttribute(name);
      }
      g.dispose();
    }
    for (const m of materials) m.dispose();
    file.release();
  }

  let ready = 0;
  try {
    for (const [kind, { body, across, along }] of KINDS.entries()) {
      const { half, lamps, shapes } = file.models.get(body)!;
      const uniforms = { ...light, uFar: far, uStorm: storm, uLamps: { value: lamps }, uHalf: { value: half }, uSize: { value: new THREE.Vector3(across, along, along) } };
      // The mark keeps the shadows of trees and buildings off the cars. On hills those shadows hang half a meter above the road.
      const material = new THREE.ShaderMaterial({ defines: darkens(light), uniforms, vertexShader: vertex, fragmentShader: fragment, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp });
      materials.push(material);
      for (let level = 0; level < 3; level++) {
        const base = shapes[level], g = new THREE.BufferGeometry().setIndex(base.index);
        Object.assign(g.attributes, base.attributes);
        const n = Math.max(1, level ? capacity[kind] : Math.min(capacity[kind], FINE)), m = batch(g, material, n, 10);
        const attribute = () => new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
        m.instanceColor = attribute(); m.geometry.setAttribute("drive", attribute());
        meshes.push(m); bases.push(base); own.push(g);
      }
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  } catch (error) { dispose(); throw error; }
  const shadow = shadowOf(light, far, count);
  const end = small ? 186 : 266, glow = glowOf(light, far, storm, count, end), beam = beamOf(light, far, count), flat = [shadow, glow, beam];
  for (const m of flat) { meshes.push(m); own.push(m.geometry); materials.push(m.material); }
  // Where the lamps are on each kind, in meters: head, then tail.
  const lamps = KINDS.map(({ body, across, along, long }) => { const { x, y, z, w } = file.models.get(body)!.lamps; return [x * across, y * along, long - 0.14, z * across, w * along, 0.06 - long]; });
  for (const [i, m] of meshes.entries()) m.onAfterRender = () => { ready++; m.geometry = own[i]; m.onAfterRender = THREE.Object3D.prototype.onAfterRender; };
  scene.add(...meshes);

  const levels = new Uint8Array(count).fill(3), nearest = new Uint32Array(FINE), distance = new Float64Array(count);
  const frustum = new THREE.Frustum(), sphere = new THREE.Sphere(), matrix = new THREE.Matrix4(), size = new THREE.Vector3();
  function show(camera: THREE.Camera, around?: number) {
    // Warm the bases themselves, so Three can free their buffers even if the last map never drew.
    if (ready < meshes.length) {
      // One kind per frame, alongside the last kind's own drive buffers. All still have count zero.
      for (let i = 0; i < meshes.length; i++) {
        const m = meshes[i];
        m.visible = i >= ready - 3 && i < ready + 3;
        if (m.visible && i >= ready && i < bases.length) m.geometry = bases[i];
      }
      return;
    }
    for (let i = 0; i < meshes.length; i++) meshes[i].count = 0;
    if (around === undefined) frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const eye = camera.position, night = light.uNight.value > 0.01, tunneled = light.uTubes.value > 0;
    let fine = 0;
    shown = 0;
    for (let i = 0; i < traffic.count; i++) {
      const y = 16 * i + 13;
      if (plain.array[y] < -5000) continue;
      const car = cars[i], dx = car.x - eye.x, dy = car.y - eye.y, dz = car.z - eye.z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= end * end) { levels[i] = 3; continue; }
      if (around === undefined) {
        sphere.center.set(car.x, car.y + car.tall / 2, car.z); sphere.radius = car.long + 1;
        if (!frustum.intersectsSphere(sphere)) continue;
      }
      const d = Math.sqrt(d2), last = levels[i], level = levelOf(d, last, small);
      levels[i] = level;
      if (level === 3) continue;
      visible[shown++] = i; heights[i] = plain.array[y]; plain.array[y] = -10000;
      distance[i] = d;
      if (level !== 0) continue;
      // Keep the nearest eight. A car already in the set gets a meter's head start.
      distance[i] -= last === 0 ? 1 : 0;
      let j = fine;
      while (j && distance[nearest[j - 1]] > distance[i]) j--;
      if (j === FINE) { levels[i] = 1; continue; }
      if (fine === FINE) levels[nearest[FINE - 1]] = 1;
      else fine++;
      for (let k = fine - 1; k > j; k--) nearest[k] = nearest[k - 1];
      nearest[j] = i;
    }
    if (shown) plain.needsUpdate = true;
    for (let j = 0; j < shown; j++) {
      const i = visible[j], car = cars[i], { x, y, z, cos, sin, kind } = car;
      const c = Math.cos(car.pitch), s = Math.sin(car.pitch), spin = car.rolled / KINDS[kind].wheel;
      matrix.set(cos, -sin * s, sin * c, x, 0, c, s, y, -sin, -cos * s, cos * c, z, 0, 0, 0, 1);
      const m = meshes[kind * 3 + levels[i]], slot = m.count++;
      m.setMatrixAt(slot, matrix); m.setColorAt(slot, paintOf(kind, car.seed));
      m.geometry.attributes.drive.setXYZ(slot, Math.cos(spin), Math.sin(spin), car.brake);
      if (night || (tunneled && covered(x, y, z) < 0.98)) {
        const [hx, hy, hz, tx, ty, tz] = lamps[kind], k = glow.count++;
        glow.setMatrixAt(k, matrix);
        glow.geometry.attributes.head.setXYZW(k, hx, hy, hz, 0); glow.geometry.attributes.tail.setXYZW(k, tx, ty, tz, car.brake);
        if (distance[i] < 120) {
          // Wider lamps light a wider road.
          matrix.scale(size.set(hx / 0.62, 1, 1)).setPosition(x + sin * c * car.long, y + s * car.long + 0.05, z + cos * c * car.long);
          beam.setMatrixAt(beam.count++, matrix);
          matrix.scale(size.set(0.62 / hx, 1, 1));
        }
      }
      if (distance[i] < 90) {
        matrix.scale(size.set(car.wide * 1.38, 1, car.long * 1.16)).setPosition(x, y + 0.045, z);
        shadow.setMatrixAt(shadow.count++, matrix);
      }
    }
    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      m.visible = m.count > 0;
      if (!m.visible) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m === glow) m.geometry.attributes.head.needsUpdate = m.geometry.attributes.tail.needsUpdate = true;
      if (m.instanceColor) { m.instanceColor.needsUpdate = true; m.geometry.attributes.drive.needsUpdate = true; }
    }
  }
  return { show, dispose };
}
