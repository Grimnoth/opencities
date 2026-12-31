import * as THREE from "three";
import { golden, MEADOW, TALL, unpack, WILDS, wildColor } from "../garden-kinds.mjs";
import type { World } from "./collide.ts";
import { type GardenFile, lit, type Room, roomOf } from "./garden.ts";
import type { Roads } from "./roads.ts";
import { photo, strawy } from "../shaders.ts";

type Spot = [x: number, z: number];
/** Tall grass in one outline. `high` is its usual height in meters. */
export type Meadow = { prairie: boolean; /** Grass that nobody planted or cuts, in a color that comes from the rain. */ wild?: boolean; /** Broad and leafy, as in the tropics. */ tropic?: boolean; /** Its sides, each from one corner to the next. */ sides: [ax: number, az: number, bx: number, bz: number][]; high: number; box: [x0: number, z0: number, x1: number, z1: number] };
/** `density` is tufts per meter each way. Up to `close` meters all of them stand, and at `reach` none. */
export type Size = { density: number; close: number; reach: number; cards: number };
export const DESKTOP: Size = { density: 3.2, close: 7, reach: 38, cards: 2 };
export const PHONE: Size = { density: 2.5, close: 4.5, reach: 26, cards: 2 };
/** Tufts are chosen again after this many meters, from far enough that none is missing before the next time. */
const AGAIN = 3;
/** Nothing grows closer than this to a street, a path or a wall, and it is lower up to a meter from one. */
const CLEAR = 0.2;

/** The sides of an outline. One with holes is a single line that runs into each hole and back, and what it passes twice is no side. */
export function sidesOf(ring: Spot[]) {
  const sides = new Map<string, Meadow["sides"][number]>();
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length], back = `${bx},${bz},${ax},${az}`;
    if (!sides.delete(back)) sides.set(`${ax},${az},${bx},${bz}`, [ax, az, bx, bz]);
  });
  return [...sides.values()];
}
/** Reads the tall grass from `gardens.json` into meters. */
export function meadowsOf(file: GardenFile, spot: (at: [number, number]) => readonly [x: number, z: number]): Meadow[] {
  return file.plants.filter(([, kind]) => TALL.includes(kind)).map(([, kind, steps, high]) => {
    const ring = unpack(steps).map((p) => [...spot(p)] as Spot), xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
    return { prairie: kind === "prairie", wild: WILDS.includes(kind), tropic: kind === "tropic", sides: sidesOf(ring), high: high || 0.6, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
  });
}
/** Whether a spot is inside an outline. */
export function within({ sides, box: [a, b, c, d] }: Meadow, x: number, z: number) {
  if (x < a || x > c || z < b || z > d) return false;
  let inside = false;
  for (const [ax, az, bx, bz] of sides) {
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}

/** How far a spot is from the edge of an outline, up to `EDGE` meters. Wide tufts far off end there. */
const EDGE = 3;
export function fromEdge({ sides }: Meadow, x: number, z: number) {
  let least = EDGE * EDGE;
  for (const [ax, az, bx, bz] of sides) {
    const reach = Math.sqrt(least);
    if ((ax < x - reach && bx < x - reach) || (ax > x + reach && bx > x + reach) || (az < z - reach && bz < z - reach) || (az > z + reach && bz > z + reach)) continue;
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    least = Math.min(least, (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2);
  }
  return Math.sqrt(least);
}

/** How many of the tufts are left at a distance. The vertex shader has the same rule. */
export function share(distance: number, { close, reach }: Size) {
  const edge = Math.min(1, Math.max(0, (distance / reach - 0.7) / 0.3));
  return 1.25 * Math.min(1, (close / Math.max(distance, 0.001)) ** 2) * (1 - edge * edge * (3 - 2 * edge));
}
/** When a tuft goes, from 0 for the last ones to 1. Neighbors get values far apart, so what is left is spread evenly. */
const turn = (k: number, j: number) => { const x = k * 0.754878 + j * 0.56984; return x - Math.floor(x); };
const mix = (k: number, j: number, salt: number) => { let s = Math.imul(k, 73856093) ^ Math.imul(j, 19349663) ^ salt; s = Math.imul(s ^ (s >>> 16), 0x45d9f3b); return ((s ^ (s >>> 16)) >>> 0) / 4294967296; };
/** Smooth waves from 0 to 1, about `wide` meters long. */
function waves(x: number, z: number, wide: number, salt: number) {
  const a = Math.floor(x / wide), b = Math.floor(z / wide), u = x / wide - a, v = z / wide - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  const row = (j: number) => mix(a, j, salt) * (1 - s) + mix(a + 1, j, salt) * s;
  return row(b) * (1 - t) + row(b + 1) * t;
}

/** The most tufts that are ever drawn at once. */
export const roomFor = (size: Size) => { let n = 0; const pad = Math.ceil((size.reach + AGAIN) * size.density); for (let j = -pad; j < pad; j++) for (let k = -pad; k < pad; k++) if (share(Math.max(0, Math.hypot(k, j) / size.density - AGAIN - 0.5), size) > turn(k, j)) n++; return Math.ceil(n * 1.03); };

/** How the shader knows wild grass, and the kind in the tropics. A meadow is 0 there, and a prairie 255. */
const WILD = 128, TROPIC = 170;

/** Chooses the tufts around a spot, a few at a time. `known` remembers what the ground allows, so a step only looks at new ones: a height above the zero of the map, or NaN where nothing grows, then how tall. */
export function* choosing(meadows: Meadow[], x: number, z: number, size: Size, out: { root: Float32Array; look: Uint8Array; slope: Int8Array; count: number }, known: Map<string, [y: number, tall: number, tone: number, kind: number, east: number, south: number, free: number] | null>, ground: (x: number, z: number) => number, room: Room): Generator<void, void> {
  const { density, reach } = size, far = reach + AGAIN, near = meadows.filter(({ box: [a, b, c, d] }) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d)) < far);
  out.count = 0;
  if (!near.length) return;
  const most = out.root.length / 4, ck = Math.floor(x * density), cj = Math.floor(z * density), rings = Math.ceil(far * density) + 1;
  // From the feet outward, one square around the other. The nearest tufts are then drawn first, and what they hide costs nothing.
  let since = 0;
  for (let r = 0; r <= rings; r++) {
    for (let n = 0; n < Math.max(1, 8 * r); n++) {
      const side = r ? Math.floor(n / (2 * r)) : 0, along = r ? (n % (2 * r)) - r : 0, k = ck + [along, r, -along, -r][side], j = cj + [-r, along, r, -along][side];
      if (++since > 200) { since = 0; yield; }
      const gone = turn(k, j), px = (k + mix(k, j, 1)) / density, pz = (j + mix(k, j, 2)) / density;
      if (share(Math.max(0, Math.hypot(px - x, pz - z) - AGAIN), size) <= gone) continue;
      const key = `${k},${j}`;
      let is = known.get(key);
      if (is === undefined) {
        const all = near.filter((m) => within(m, px, pz)), [m] = all;
        // Large hills are cut into parts that overlap a little. Only their common edge counts, or a line of low grass would show where they meet.
        const free = m ? Math.min(Math.max(...all.map((one) => fromEdge(one, px, pz))) + CLEAR, room(px, pz)) : 0;
        if (!m || free < CLEAR) is = null;
        else {
          // Taller and shorter patches, as wind, soil and feet leave them. A prairie grows in clumps, with little between them.
          const patch = 0.6 * waves(px, pz, 7, 3) + 0.4 * waves(px, pz, 1.9, 4), thin = m.wild ? 0.6 + 0.8 * waves(px, pz, 3.1, 9) : 1, clump = m.prairie ? waves(px, pz, 0.9, 5) : 1;
          const tall = m.high * (0.62 + 0.5 * patch) * (m.prairie ? 0.55 + 0.6 * clump : 1) * Math.min(1, 0.45 + 0.55 * free) * Math.min(1.1, thin);
          const y = ground(px, pz), steep = (v: number) => Math.max(-1, Math.min(1, (v - y) / 0.4)) * 127;
          is = [y, tall, 0.65 * waves(px, pz, 11, 6) + 0.35 * mix(k, j, 7), m.tropic ? TROPIC : m.wild ? WILD : m.prairie ? 255 : 0, steep(ground(px + 0.4, pz)), steep(ground(px, pz + 0.4)), (Math.min(free, EDGE) / EDGE) * 127];
        }
        known.set(key, is);
      }
      if (!is || out.count >= most) continue;
      const i = out.count++ * 4;
      out.root[i] = px; out.root[i + 1] = is[0]; out.root[i + 2] = pz; out.root[i + 3] = is[1];
      out.look[i] = mix(k, j, 8) * 255; out.look[i + 1] = is[2] * 255; out.look[i + 2] = gone * 255; out.look[i + 3] = is[3];
      out.slope[i] = is[4]; out.slope[i + 1] = is[5]; out.slope[i + 2] = is[6];
    }
  }
}

/** A tuft stands on two crossed cards, and the fragment shader cuts each into stems with a head of seeds on top. A flat one below them is the dry grass between the stems. */
const vertex = /* glsl */ `
  attribute vec4 aRoot; attribute vec4 aLook; attribute vec4 aSlope;
  uniform vec3 uFeet, uTrail; uniform float uTime, uClose, uReach, uWide, uSnow; uniform vec3 uGround, uMeadow, uWildColor;
  #ifndef PHOTO
  uniform float uPhoto;
  #endif
  ${photo}
  ${strawy}
  varying vec3 vBeyond; varying vec4 vStem; varying vec3 vOut; varying float vTone, vPrairie, vWild, vOpen, vDist, vFull, vRatio;
  void main() {
    float wild = step(0.25, aLook.w) * step(aLook.w, 0.75), prairie = aLook.w * (1.0 - wild);
    vec3 delta = aRoot.xyz - uFeet, path = uTrail - uFeet;
    float behind = clamp(dot(delta, path) / max(dot(path, path), 0.0001), 0.0, 1.0), away = length(delta.xz), ratio = away / uReach, grown = max(1.0, away / uClose);
    vec3 off = delta - path * behind;
    // Legs push it aside, and it stands up again behind them.
    float press = (1.0 - smoothstep(0.15, 0.6, length(off.xz))) * (1.0 - 0.7 * behind) * (1.0 - smoothstep(0.8, 1.4, abs(off.y)));
    float left = 1.25 / (grown * grown) * (1.0 - smoothstep(0.7, 1.0, ratio));
    float full = clamp((left - aLook.z) / (0.25 * aLook.z + 0.001), 0.0, 1.0);
    float seed = fract(aLook.x + position.z * 0.38197), angle = aLook.x * 6.283185 + position.z * 1.9, t = position.y;
    vec2 side = vec2(cos(angle), sin(angle)), lean = vec2(-side.y, side.x) * (seed - 0.5) * 0.5;
    float high = aRoot.w * (0.85 + 0.3 * seed) * (1.0 - 0.55 * uSnow);
    // Long waves of wind run over a meadow, and each tuft shivers on its own.
    float gust = sin(dot(aRoot.xz, vec2(0.52, 0.3)) - uTime * 1.5) * 0.6 + sin(dot(aRoot.xz, vec2(-0.23, 0.71)) - uTime * 1.1) * 0.4;
    vec2 wind = vec2(0.86, 0.35) * (0.16 + 0.15 * gust + 0.035 * sin(uTime * 6.0 + angle * 3.0));
    vec2 bend = lean * (1.0 + 1.2 * wild * step(0.6, aLook.w)) + wind * (1.0 - 0.4 * prairie) + press * 1.1 * off.xz / max(length(off.xz), 0.08);
    float free = aSlope.z * ${EDGE.toFixed(1)}, wide = pow(grown, 0.6), across = position.x * min(uWide * wide, uWide + 1.6 * free) * step(0.001, full), arch = t * t;
    // Only tufts right before the eye need a second card. Farther off a look passes through many of them.
    if (position.z > 0.5) across *= 1.0 - smoothstep(4.5, 7.0, distance(aRoot.xyz, cameraPosition));
    vec3 p = aRoot.xyz + vec3(side.x * across + bend.x * arch * high, high * t * (1.0 - 0.22 * dot(bend, bend) * t) * (1.0 - 0.45 * press) - 0.02, side.y * across + bend.y * arch * high);
    bool flat2 = position.z < 0.0;
    vec2 q = position.xy * min(uWide * 1.7 * grown, 0.4 + 1.8 * free) * step(0.001, full);
    if (flat2) p = aRoot.xyz + vec3(q.x, dot(q, aSlope.xy) + 0.03 + 0.02 * aLook.x, q.y);
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vStem = vec4(across / wide, t, seed * 61.0 + aLook.x * 113.0, grown); vFull = full; vTone = aLook.y; vPrairie = prairie; vWild = wild * (1.0 + step(0.6, aLook.w)); vDist = -mv.z; vRatio = ratio;
    if (flat2) vStem = vec4(position.xy, -1.0, aLook.x);
    // The light comes from the open sky, so a meadow has no dark sides. Low down, its own stems keep the light out.
    vOut = normalize(vec3(bend.x * 0.5, 1.0, bend.y * 0.5)); vOpen = mix(0.24 + 0.76 * smoothstep(0.0, 0.85, t), 0.62 + 0.3 * t, smoothstep(0.5, 1.0, ratio));
    if (flat2) { vOpen = mix(0.42, 0.78, smoothstep(0.2, 0.9, ratio)); vOut = vec3(0.0, 1.0, 0.0); }
    // The ground beyond the last tufts, as the map shows it there.
    vec3 ground = mix(uMeadow, uWildColor, wild);
    #ifdef PHOTO
    vec3 real = fromAbove(aRoot.xz);
    ground = mix(ground, mix(real, strawy(uWildColor, real), wild), uPhoto);
    #endif
    vBeyond = mix(ground, vec3(0.90, 0.92, 0.95), uSnow * 0.9) * uGround;
    gl_Position = projectionMatrix * mv;
  }`;
const fragment = /* glsl */ `
  varying vec4 vStem; varying vec3 vOut; varying float vTone, vPrairie, vWild, vOpen, vDist, vFull, vRatio;
  varying vec3 vBeyond; uniform float uGold; uniform vec3 uGround;
  ${lit}
  /** Three dice at once, without a sine, because this runs for every stem in every pixel. */
  vec3 dice(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
  vec3 paint(float y, float seeds, float shade) {
    // Green at the foot, and drier toward the top. A prairie is bluer below and warmer above.
    vec3 green = mix(vec3(0.33, 0.42, 0.17), vec3(0.32, 0.43, 0.25), vPrairie), dry = mix(vec3(0.62, 0.58, 0.32), vec3(0.62, 0.52, 0.31), vPrairie), ripe = mix(vec3(0.70, 0.62, 0.42), vec3(0.72, 0.56, 0.42), vPrairie);
    return mix(mix(green, dry, clamp(y * 0.75 + (vTone - 0.5) * 0.9, 0.0, 1.0)), ripe, seeds * 0.8) * shade * (0.93 + 0.14 * vTone);
  }
  /** Wild grass is golden where little rain falls, and greener where there is more. Some patches stay green longer than others. */
  vec3 straws(float y, float seeds, float shade) {
    vec3 c = mix(vWild > 1.5 ? vec3(0.34, 0.46, 0.17) : vec3(0.38, 0.46, 0.20), vec3(0.66, 0.55, 0.32), clamp(uGold + (vTone - 0.5) * 0.5, 0.0, 1.0));
    return mix(c * (0.86 + 0.32 * y), c * vec3(1.32, 1.22, 1.08) + vec3(0.03, 0.025, 0.01), seeds * 0.7) * shade * (0.9 + 0.2 * vTone);
  }
  void show(vec3 c, float cover, float snow) {
    // Snow has the light of the ground it lies on. The shade between the stems would turn it gray.
    c = mix(lit(c, normalize(vOut), vOpen), vec3(0.90, 0.92, 0.95) * uGround * (0.92 + 0.08 * vOpen), uSnow * snow);
    // Where the last tufts stand, they take the color of the ground beyond them.
    c = mix(c, vBeyond, smoothstep(0.35, 0.95, vRatio) * 0.9);
    gl_FragColor = vec4(far(c, vDist), cover);
  }
  void main() {
    if (vStem.z < 0.0) {
      vec2 p = vStem.xy * 2.0;
      // Straws that lie every way, each as long as it likes, so the edge is ragged but has no outline of its own.
      float turned = vStem.w * 6.3, r = length(p);
      vec2 g = p * mat2(cos(turned), sin(turned), -sin(turned), cos(turned));
      float row = floor(g.x * 45.0);
      vec3 straw = dice(vec2(row + 50.0, floor(g.y * 5.0 + 3.0 * dice(vec2(row + 50.0, 1.0)).x) + 50.0 * vStem.w));
      if (r > 0.45 + 0.5 * straw.y || vFull < 0.02) discard;
      float dark = 0.8 + 0.4 * mix(straw.x, 0.5, smoothstep(4.0, 14.0, vDist));
      show(vWild > 0.5 ? straws(0.35, 0.0, dark) : paint(0.35, 0.0, dark), 1.0, 0.95);
      return;
    }
    float x = vStem.x * 46.0, y = vStem.y, fine = max(fwidth(x), 0.001), cover = 0.0, seeds = 0.0, shade = 1.0;
    for (int i = -1; i <= 1; i++) {
      // Far off a stem is thinner than a pixel, and one of them says enough.
      if (i != 0 && fine > 1.1) continue;
      float one = floor(x) + float(i);
      vec3 d = dice(vec2(one + 200.0, vStem.z));
      float a = d.x, b = d.y, c = d.z;
      // Two in five are leaves that end halfway up. The others are thin stems with seeds. In the tropics four in five are leaves, long and broad.
      bool tropic = vWild > 1.5, leaf = c < (tropic ? 0.8 : 0.42);
      float up = y / (leaf ? (tropic ? 0.45 + 0.5 * a : 0.35 + 0.35 * a) : 0.7 + 0.3 * a), from = leaf ? 1.0 : vWild > 0.5 ? 0.62 : 0.76;
      float thick = leaf ? (tropic ? 0.46 : 0.34) * (1.0 - up * up) : 0.12 * (1.0 - 0.4 * up), head = 0.0;
      if (up > from) { head = sin(3.14159 * clamp((up - from) / (1.0 - from), 0.0, 1.0));
        // The seeds of wild grass hang long, thin and uneven, so a hill doesn't look sown with wheat.
        thick = max(thick * 0.6, vWild > 0.5 ? 0.17 * head * (0.45 + 0.55 * b) * (0.75 + 0.25 * sin(up * 95.0 + a * 40.0 + sign(x - one - 0.5) * 1.5)) : 0.34 * head * (0.62 + 0.38 * sin(up * 150.0 + a * 40.0)));
      }
      float gap = abs(x - one - 0.5 - (b - 0.5) * (0.4 + 1.9 * y * y));
      float much = clamp((thick - gap) / fine + 0.5, 0.0, 1.0) * step(up, 1.0) * step(a * 0.999, vFull);
      // Too thin to see one by one, so let part of what is behind through.
      much = min(much, mix(1.0, min(1.0, 2.4 * thick), smoothstep(0.7, 2.0, fine)));
      if (much > cover) { cover = much; seeds = up > from ? 1.0 : 0.0; shade = 0.82 + 0.36 * b; }
    }
    // Low down, two rows of short leaves close the gaps, so what is behind hardly ever has to be drawn.
    if (cover < 0.9 && y < 0.6 && vFull > 0.98 && vStem.w < 1.6) for (float row = 0.0; row < 2.0; row++) {
      float u = x * (1.7 + 0.6 * row) + (1.1 - 2.0 * row) * y + 0.37 * row, one = floor(u), off = abs(u - one - 0.5);
      vec3 d = dice(vec2(one + 200.0, vStem.z + 5.0 + 9.0 * row));
      float up = y / ((0.2 + 0.4 * d.x) * (1.0 - 0.99 * smoothstep(1.0, 1.6, vStem.w)));
      if (up < 1.0 && off < 0.56 * (1.0 - up * up)) { cover = 1.0; seeds = 0.0; shade = (0.5 + 0.35 * d.y + 0.25 * up) * (1.0 - 0.5 * off); break; }
    }
    if (cover < 0.08) discard;
    show(vWild > 0.5 ? straws(y, seeds, shade) : paint(y, seeds, shade), cover, 0.95 - 0.35 * smoothstep(0.15, 0.6, y) + 0.2 * seeds);
  }`;

/** The tall grass around a person. It is only drawn, so people walk through it. */
export function meadowOf(scene: THREE.Scene, roads: Roads, world: World, { defines, uniforms }: { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> }, file: GardenFile, spot: (at: [number, number]) => readonly [x: number, z: number], small: boolean, paved?: (x: number, z: number) => boolean) {
  const meadows = meadowsOf(file, spot), tropic = meadows.some((m) => m.tropic), size = small ? PHONE : DESKTOP, most = roomFor(size), still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const uFeet = { value: new THREE.Vector3() }, uTrail = { value: new THREE.Vector3() }, uTime = { value: 0 };
  const material = new THREE.ShaderMaterial({ defines: { ...(defines.PHOTO && { PHOTO: 1 }), ...(defines.STREAMED_SCENERY && { STREAMED_SCENERY: 1 }) }, vertexShader: vertex, fragmentShader: fragment, side: THREE.DoubleSide,
    // Soft edges without sorting, as for the grass on a lawn.
    alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { ...uniforms, uGold: { value: golden(file.rain, tropic) }, uFeet, uTrail, uTime, uClose: { value: size.close }, uReach: { value: size.reach }, uWide: { value: 1.55 / size.density }, uWildColor: { value: new THREE.Color().setStyle(wildColor(file.rain, tropic), THREE.LinearSRGBColorSpace) }, uMeadow: { value: new THREE.Color().setStyle(MEADOW, THREE.LinearSRGBColorSpace) } } });
  const points: number[] = [], faces: number[] = [];
  for (let i = 0; i < size.cards; i++) for (const t of [0, 1, 2]) {
    const n = points.length / 3;
    points.push(-0.5, t / 2, i, 0.5, t / 2, i);
    if (t < 2) faces.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }
  const flat = points.length / 3;
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) points.push(x, z, -1);
  faces.push(flat, flat + 1, flat + 2, flat + 2, flat + 1, flat + 3);
  /** One is filled while the other shows. */
  const make = () => {
    const geometry = new THREE.InstancedBufferGeometry(), out = { root: new Float32Array(most * 4), look: new Uint8Array(most * 4), slope: new Int8Array(most * 4), count: 0 };
    const root = new THREE.InstancedBufferAttribute(out.root, 4), look = new THREE.InstancedBufferAttribute(out.look, 4, true), slope = new THREE.InstancedBufferAttribute(out.slope, 4, true);
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3)); geometry.setIndex(faces);
    geometry.setAttribute("aRoot", root); geometry.setAttribute("aLook", look); geometry.setAttribute("aSlope", slope);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 11;
    scene.add(mesh);
    return { out, mesh, show() {
      geometry.instanceCount = out.count;
      for (const a of [root, look, slope]) { a.clearUpdateRanges(); a.addUpdateRange(0, out.count * a.itemSize); a.needsUpdate = true; }
      mesh.visible = out.count > 0;
    } };
  };
  let pages: ReturnType<typeof make>[] | null = null, shown = 0, cx = Infinity, cz = Infinity, walls: unknown, steps: ReturnType<typeof choosing> | null = null;
  const known: Parameters<typeof choosing>[5] = new Map();
  return {
    /** `contact` changes when walls around the person arrive or change. */
    follow(at: THREE.Vector3, dt: number, contact?: unknown) {
      if (!still) uTime.value += dt;
      if (!dt || at.distanceToSquared(uFeet.value) > 4) uTrail.value.copy(at); else uTrail.value.lerp(at, 1 - Math.exp(-dt * 3));
      uFeet.value.copy(at);
      if (!steps && (contact !== walls || Math.hypot(at.x - cx, at.z - cz) >= AGAIN * 0.6)) {
        if (contact !== walls || known.size > most * 8) known.clear();
        cx = at.x; cz = at.z; walls = contact;
        const close = meadows.some(({ box: [a, b, c, d] }) => Math.hypot(Math.max(a - cx, 0, cx - c), Math.max(b - cz, 0, cz - d)) < size.reach + AGAIN);
        if (!close) { if (pages) for (const { mesh } of pages) mesh.visible = false; return; }
        pages ??= [make(), make()];
        // A patch on the map can reach the street, and the sidewalk beside it is only drawn up close.
        const room = roomOf(roads, world);
        steps = choosing(meadows, cx, cz, size, pages[1 - shown].out, known, world.ground, paved ? (x, z) => paved(x, z) ? 0 : room(x, z) : room);
      }
      if (!steps || !pages) return;
      const end = performance.now() + 1;
      let step;
      do { step = steps.next(); } while (!step.done && performance.now() < end);
      if (!step.done) return;
      steps = null;
      pages[shown].mesh.visible = false; shown = 1 - shown; pages[shown].show();
    },
    /** How high the grass stands over a spot, in meters. */
    tall(x: number, z: number) { const m = meadows.find((m) => within(m, x, z)); return m ? m.high * Math.min(1, 0.45 + 0.55 * fromEdge(m, x, z)) : 0; },
    /** The top of the nearest tuft that is drawn, no more than `far` meters away, for a small bird to sit on. */
    stem(x: number, z: number, far: number) {
      const out = pages?.[shown].mesh.visible ? pages[shown].out : null;
      let best = -1, least = far * far;
      // Only tufts that stay when someone walks away.
      if (out) for (let i = 0; i < out.count * 4; i += 4) { const d = (out.root[i] - x) ** 2 + (out.root[i + 2] - z) ** 2; if (d < least && out.root[i + 3] > 0.3 && out.look[i + 2] < 40) { least = d; best = i; } }
      if (!out || best < 0) return null;
      // The wind bends it over.
      const [px, y, pz, high] = out.root.subarray(best, best + 4), up = high * 0.9 * (1 - 0.55 * uniforms.uSnow.value);
      return { x: px + up * 0.13, y: y + up, z: pz + up * 0.05 };
    },
    dispose() { steps = null; for (const { mesh } of pages ?? []) { mesh.removeFromParent(); mesh.geometry.dispose(); } material.dispose(); },
  };
}
