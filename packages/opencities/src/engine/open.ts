import * as THREE from "three";
import { nowIn } from "./explore/hours.ts";
import type { Ground } from "./hills.ts";

/**
 * After dark, the shops, restaurants and bars that are open right now light the street, by the place's own clock. The hours come from the map.
 * `zone` is the place's time zone. Each week in `weeks` lists opening and closing minutes since Monday began.
 * `shops` has five numbers for each one: east and south in decimeters, the way its wall faces in degrees, what sort it is, and its week.
 */
export type Lights = { zone: string; weeks: number[][]; shops: number[] };
export const EACH = 5, WEEK = 7 * 1440;
/** Whether a week has an hour that covers this minute. Sunday's late hours reach into Monday. */
export const isOpen = (week: number[], minute: number) => { for (let i = 0; i < week.length; i += 2) if ((week[i] <= minute && minute < week[i + 1]) || minute + WEEK < week[i + 1]) return true; return false; };
/** Minutes since Monday began there. */
export const minuteIn = (zone: string, date?: Date) => { const [day, minute] = nowIn(zone, date); return day * 1440 + minute; };

/** 0 for a shop, 1 for somewhere to eat, 2 for a night out. */
export const sortOf = (kind: string) => (/^(bar|pub|nightclub|cinema|theatre)$/.test(kind) ? 2 : /^(restaurant|fast_food|food_court|cafe|coffee|tea|ice_cream|bakery|pastry|deli)$/.test(kind) ? 1 : 0);
/** White for a shop, amber for somewhere to eat, pink for a night out, so each stands out from the street lamps. */
export const COLORS = [[0.80, 0.92, 1.0], [1.0, 0.62, 0.20], [1.0, 0.26, 0.78]];
/** Half the width of the light on the pavement, and how far it reaches, in meters. */
export const LONG = 3.6, OUT = 5.5;

/** Drawn twice: the lamp itself, and with AIR the glow that it gives the air over its street. */
const pointVertex = /* glsl */ `
  attribute vec3 aColor; attribute float aOpen;
  uniform float uScale; uniform float uFar; varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = max(1.0, -mv.z);
    // Someone in the street sees the windows and signs themselves.
    vColor = aColor * (1.0 - smoothstep(uFar * 0.5, uFar * 1.6, d)) * smoothstep(20.0, 160.0, d) * smoothstep(8.0, 40.0, cameraPosition.y - position.y);
    gl_Position = projectionMatrix * mv;
    #ifdef AIR
    float size = 34.0 * uScale / d;
    // A glow can't get smaller than a few pixels, so far away it gets fainter instead. Otherwise thousands of them add up to a white band.
    vColor *= mix(0.25, 1.0, clamp(size / 16.0, 0.0, 1.0));
    gl_PointSize = clamp(size, 8.0, 160.0);
    // Narrow streets glow over the roofs beside them, so this is tested as if it hung nearer than its door.
    vec4 nearer = projectionMatrix * vec4(mv.xyz * (1.0 - min(60.0, d * 0.3) / d), 1.0); gl_Position.z = nearer.z / nearer.w * gl_Position.w;
    #else
    float size = 3.6 * uScale / d;
    vColor *= mix(0.2, 1.0, clamp(size / 4.0, 0.0, 1.0));
    // Closer, the window itself is large enough to see.
    vColor *= smoothstep(120.0, 420.0, d);
    gl_PointSize = clamp(size, 3.2, 9.0); gl_Position.z -= 0.0003 * gl_Position.w;
    #endif
    if (aOpen < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
const pointFragment = /* glsl */ `
  uniform float uNight; varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - d);
    #ifdef AIR
    gl_FragColor = vec4(vColor * a * a * 0.28 * uNight, 1.0);
    #else
    gl_FragColor = vec4((vColor + 0.35 * max(vColor.r, vColor.b)) * smoothstep(1.0, 0.35, d) * uNight, 1.0);
    #endif
  }
`;
/** Light on the pavement, and with STAND the window it comes from. */
const poolVertex = /* glsl */ `
  attribute vec4 aSpot; attribute vec3 aColor; attribute vec2 aHow; // where the wall meets the ground and which way it faces, then whether it is open and how much the ground rises
  uniform float uFar; varying vec2 vAt; varying vec3 vColor;
  void main() {
    vec2 out2 = vec2(sin(aSpot.w), cos(aSpot.w)), along = vec2(out2.y, -out2.x);
    #ifdef STAND
    vec3 p = vec3(aSpot.x, aSpot.y + 0.4 + 3.1 * position.y, aSpot.z);
    p.xz += along * position.x * 2.4 + out2 * 0.12;
    #else
    vec3 p = vec3(aSpot.x, aSpot.y + aHow.y * position.y + 0.12, aSpot.z);
    p.xz += along * position.x * ${LONG.toFixed(1)} + out2 * position.y * ${OUT.toFixed(1)};
    #endif
    vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = max(1.0, -mv.z);
    vAt = position.xy; vColor = aColor * (1.0 - smoothstep(uFar * 0.4, uFar * 1.3, d));
    #ifdef STAND
    // Someone in the street sees the window that belongs to each sign, in explore/shops.ts.
    vColor *= smoothstep(8.0, 40.0, cameraPosition.y - aSpot.y);
    #else
    // The nearest signs also bring their own light on the pavement, exactly under them.
    vColor *= mix(smoothstep(66.0, 92.0, d), 1.0, smoothstep(8.0, 40.0, cameraPosition.y - aSpot.y));
    #endif
    gl_Position = projectionMatrix * mv; gl_Position.z -= 0.0002 * gl_Position.w;
    if (aHow.x < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;
const poolFragment = /* glsl */ `
  uniform float uNight; varying vec2 vAt; varying vec3 vColor;
  void main() {
    #ifdef STAND
    gl_FragColor = vec4((vColor * 0.7 + 0.25 * max(vColor.r, vColor.b)) * (0.75 + 0.25 * vAt.y) * uNight, 1.0);
    #else
    float side = 1.0 - vAt.x * vAt.x, far = 1.0 - vAt.y; gl_FragColor = vec4(vColor * side * side * far * far * 0.6 * uNight, 1.0);
    #endif
  }
`;

/** The lights of one city, drawn in four steps: a lamp at each open door for far away, its window for closer by, its light on the pavement, and the glow in the air. */
export function openLights(file: Lights, ground: Ground, uniforms: Record<"uNight" | "uFar" | "uScale", THREE.IUniform<number>>) {
  const n = file.shops.length / EACH, group = new THREE.Group(), at = new Float32Array(n * 3), spot = new Float32Array(n * 4), color = new Float32Array(n * 3), lit = new Float32Array(n), how = new Float32Array(n * 2), which = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const [e, s, turn, sort, week] = file.shops.slice(i * EACH, i * EACH + EACH), x = e / 10, z = s / 10, a = (turn * Math.PI) / 180, nx = Math.sin(a), nz = Math.cos(a), foot = ground(x + nx, z + nz);
    at.set([x + nx * 0.8, foot + 2.6, z + nz * 0.8], i * 3); spot.set([x, foot, z, a], i * 4); color.set(COLORS[sort] ?? COLORS[0], i * 3);
    how[i * 2 + 1] = ground(x + nx * OUT, z + nz * OUT) - foot; which[i] = week;
  }
  const ink = { uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const points = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(at, 3)).setAttribute("aColor", new THREE.BufferAttribute(color, 3)).setAttribute("aOpen", new THREE.BufferAttribute(lit, 1));
  const pools = new THREE.InstancedBufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)).setAttribute("aSpot", new THREE.InstancedBufferAttribute(spot, 4)).setAttribute("aColor", new THREE.InstancedBufferAttribute(color, 3)).setAttribute("aHow", new THREE.InstancedBufferAttribute(how, 2)) as THREE.InstancedBufferGeometry;
  pools.setIndex([0, 1, 2, 0, 2, 3]); pools.instanceCount = n;
  const glow = new THREE.Points(points, new THREE.ShaderMaterial({ ...ink, vertexShader: pointVertex, fragmentShader: pointFragment })), air = new THREE.Points(points, new THREE.ShaderMaterial({ ...ink, defines: { AIR: 1 }, vertexShader: pointVertex, fragmentShader: pointFragment })), floor = new THREE.Mesh(pools, new THREE.ShaderMaterial({ ...ink, side: THREE.DoubleSide, vertexShader: poolVertex, fragmentShader: poolFragment })), panes = new THREE.Mesh(pools, new THREE.ShaderMaterial({ ...ink, defines: { STAND: 1 }, side: THREE.DoubleSide, vertexShader: poolVertex, fragmentShader: poolFragment }));
  floor.renderOrder = 19; panes.renderOrder = 19; air.renderOrder = 20; glow.renderOrder = 21;
  for (const o of [glow, air, floor, panes]) { o.frustumCulled = false; group.add(o); }
  let minute = -1, looked = -Infinity, many = 0;
  return {
    group,
    /** Turns lights on and off as the minutes pass there. */
    follow(date?: Date) {
      // Asking for the time in another zone is slow, so once every few seconds is enough.
      if (!date && performance.now() - looked < 5000) return;
      looked = performance.now();
      const now = minuteIn(file.zone, date);
      if (now === minute) return;
      minute = now; many = 0;
      const open = file.weeks.map((w) => isOpen(w, now));
      for (let i = 0; i < n; i++) { const on = Number(open[which[i]]); lit[i] = how[i * 2] = on; many += on; }
      points.attributes.aOpen.needsUpdate = true; pools.attributes.aHow.needsUpdate = true;
    },
    /** How many are open, for tests. */
    count: () => many,
    dispose() { for (const o of [glow, air, floor, panes]) { o.geometry.dispose(); o.material.dispose(); } group.removeFromParent(); },
  };
}
