import * as THREE from "three";
import type { VehicleSpot } from "../lanes.ts";
import { MELT, WIND } from "../weather.ts";
import type { LampSpot } from "./posts.ts";
import { headlightOf, nearest, type NightSource } from "./puddles.ts";

/** A light that rain and snow fall past. `ahead` is where it shines, and `edge` the cosine of the angle where its beam ends. Without them it shines all around. */
export type Beam = { x: number; y: number; z: number; r: number; g: number; b: number; kind: Kind; ahead?: [x: number, y: number, z: number] };
type Kind = keyof typeof KINDS;
/** What a car's headlights need to know about it. */
export type Headlights = Pick<VehicleSpot, "x" | "y" | "z" | "sin" | "cos" | "pitch" | "long">;

/** The box of air that each kind lights, half its width and height, how far along the beam its middle lies, how fast the light fades, and where the beam ends. All in meters but the last. */
const KINDS = {
  lamp: { wide: 3.4, high: 4.2, along: 4.1, fade: 4.5, edge: 0.45 },
  sign: { wide: 2.8, high: 2.4, along: 0, fade: 1.5, edge: -2 },
  car: { wide: 5, high: 1.7, along: 4.8, fade: 5, edge: 0.88 },
} as const;

/** How fast rain and snow fall here, in meters a second. Close to a light people see single drops, so these are the real speeds. */
const RAIN = 9, SNOW = 1.3;
/** Street lamps, signs and cars, nearest first. */
const MANY = { lamp: 5, sign: 5, car: 4 }, FEW = { lamp: 2, sign: 2, car: 2 };

/** Chooses the lights around a spot that rain and snow show up in. */
export function beamsNear(lamps: readonly LampSpot[], signs: readonly NightSource[], cars: readonly Headlights[], own: Headlights | null, x: number, z: number, many: Record<Kind, number> = MANY): Beam[] {
  const away = (o: { x: number; z: number }) => Math.hypot(o.x - x, o.z - z), out: Beam[] = [];
  for (const [[lx, y, lz], s] of nearest(lamps, many.lamp, ([lx, , lz]) => Math.hypot(lx - x, lz - z))) out.push({ x: lx, y: y - 0.05, z: lz, r: s, g: 0.72 * s, b: 0.4 * s, kind: "lamp", ahead: [0, -1, 0] });
  for (const [{ x, y, z, color }, s] of nearest(signs, many.sign, (o) => away(o) * (o.counts ?? 1))) out.push({ x, y, z, r: color.r * s, g: color.g * s, b: color.b * s, kind: "sign" });
  // Unlike in a puddle, a beam also shows from the side and from behind.
  const near = nearest(cars, many.car, (c) => c.y > -500 ? away(c) : Infinity);
  if (own) near.unshift([own, 1]);
  for (const [c, s] of near.slice(0, many.car)) out.push({ ...headlightOf(c), r: s, g: 0.94 * s, b: 0.8 * s, kind: "car", ahead: [c.sin * Math.cos(c.pitch), Math.sin(c.pitch) - 0.04, c.cos * Math.cos(c.pitch)] });
  return out;
}

const vertex = /* glsl */ `
  attribute float aEnd; attribute vec4 aMiddle; attribute vec4 aLamp; attribute vec4 aAhead; attribute vec4 aGlow;
  uniform float uFell, uLevel, uNight, uScale, uRound;
  varying vec3 vGlow;
  void main() {
    // Every drop keeps falling where it is in the city while the box moves along with a car.
    vec3 size = 2.0 * vec3(aMiddle.w, aGlow.w, aMiddle.w), fell = uFell * vec3(-${WIND}, 1.0, 0.0);
    vec3 at = fract(position - (aMiddle.xyz + fell) / size) - 0.5, p = aMiddle.xyz + at * size;
    if (uRound > 0.5) p.xz += 0.25 * sin(uFell * 0.9 + position.zx * 40.0);
    vec3 off = p - aLamp.xyz, eye = cameraPosition - p;
    float d = max(length(off), 0.05), away = max(length(eye), 0.05);
    float beam = aAhead.w < -1.0 ? 1.0 : smoothstep(aAhead.w, mix(aAhead.w, 1.0, 0.7), dot(off / d, aAhead.xyz));
    // Water bends most of the light onward, so a drop is brightest with the light behind it. Snow scatters it all around.
    float onward = pow(max(dot(off / d, eye / away), 0.0), 3.0), shown = uRound > 0.5 ? 1.5 + 0.5 * onward : 0.9 + 1.3 * onward;
    vec3 side = smoothstep(0.5, 0.36, abs(at));
    float much = beam * shown * exp(-d / aLamp.w) * side.x * side.y * side.z * uLevel * uNight;
    // A drop too small to fill a pixel is dimmer instead. One right at the eye would be a bar across the picture.
    float across = uScale * (uRound > 0.5 ? 0.05 : 0.022) / away;
    much *= min(1.0, across / 1.2) * smoothstep(0.6, 2.0, away);
    gl_PointSize = clamp(across * 0.7, 1.4, 6.0);
    p += aEnd * vec3(-${WIND}, 1.0, 0.0) * 0.4;
    vGlow = aGlow.rgb * much;
    gl_Position = much < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
  }`;
const fragment = /* glsl */ `
  uniform float uRound; varying vec3 vGlow;
  void main() {
    if (uRound > 0.5 && length(gl_PointCoord - 0.5) > 0.5) discard;
    gl_FragColor = vec4(vGlow, 1.0);
  }`;

/** Rain and snow that light up where they fall past headlights, signs and street lamps. Only after dark, and only around someone who roams. */
export function glintsOf(scene: THREE.Scene, light: Record<string, THREE.IUniform>, snow: THREE.IUniform<number>, scale: THREE.IUniform<number>, small: boolean) {
  const many = small ? FEW : MANY, most = many.lamp + many.sign + many.car, drops = small ? 500 : 1500;
  const given = { aMiddle: 4, aLamp: 4, aAhead: 4, aGlow: 4 } as const;
  const held = Object.fromEntries(Object.keys(given).map((name) => [name, new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage)])) as Record<keyof typeof given, THREE.InstancedBufferAttribute>;
  // The same drops every time, so pictures of a place can be compared.
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const made = [true, false].map((rain) => {
    const at: number[] = [], end: number[] = [];
    for (let i = 0; i < drops; i++) { const p = [rand(), rand(), rand()]; at.push(...p); end.push(0); if (rain) { at.push(...p); end.push(1); } }
    const g = new THREE.InstancedBufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setAttribute("aEnd", new THREE.Float32BufferAttribute(end, 1)) as THREE.InstancedBufferGeometry;
    for (const [name, a] of Object.entries(held)) g.setAttribute(name, a);
    const own = { uFell: { value: 0 }, uLevel: { value: 0 } };
    const m = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { ...own, uNight: light.uNight, uScale: scale, uRound: { value: rain ? 0 : 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const o = rain ? new THREE.LineSegments(g, m) : new THREE.Points(g, m);
    o.frustumCulled = false; o.visible = false; o.renderOrder = 21;
    scene.add(o);
    return { o, g, m, ...own, speed: rain ? RAIN : SNOW };
  });
  const [rain, flakes] = made;
  return {
    /** Moves the drops, and says whether any light needs choosing now. `y` is where the person is. */
    falling(dt: number, y: number) {
      const frost = light.uFrost.value as THREE.Vector3, cold = THREE.MathUtils.smoothstep(y, frost.x - MELT, frost.x + MELT);
      rain.uLevel.value = frost.y * (1 - cold); flakes.uLevel.value = Math.max(snow.value, frost.y * cold);
      let any = false;
      for (const d of made) {
        d.o.visible = d.uLevel.value > 0.02 && light.uNight.value > 0.05;
        any ||= d.o.visible;
        d.uFell.value = d.o.visible ? d.uFell.value + d.speed * dt : 0;
      }
      return any;
    },
    show(beams: readonly Beam[]) {
      const count = Math.min(most, beams.length);
      for (let i = 0; i < count; i++) {
        const b = beams[i], k = KINDS[b.kind], [ax, ay, az] = b.ahead ?? [0, 0, 0];
        held.aMiddle.setXYZW(i, b.x + ax * k.along, b.y + ay * k.along, b.z + az * k.along, k.wide);
        held.aLamp.setXYZW(i, b.x, b.y, b.z, k.fade);
        held.aAhead.setXYZW(i, ax, ay, az, k.edge);
        held.aGlow.setXYZW(i, b.r, b.g, b.b, k.high);
      }
      for (const a of Object.values(held)) a.needsUpdate = true;
      for (const { g } of made) g.instanceCount = count;
    },
    choose: (lamps: readonly LampSpot[], signs: readonly NightSource[], cars: readonly Headlights[], own: Headlights | null, x: number, z: number) => beamsNear(lamps, signs, cars, own, x, z, many),
    dispose() { for (const { o, g, m } of made) { o.removeFromParent(); g.dispose(); m.dispose(); } },
  };
}
