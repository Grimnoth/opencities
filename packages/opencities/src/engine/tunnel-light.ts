// The light inside tunnels, the same for every place: daylight reaches in from the open ends, lamps hang overhead, and cars light the way ahead of them.
import * as THREE from "three";
import type { VehicleSpot } from "./lanes.ts";
import { type Lamps, openings, type Tunnel } from "./tunnel.ts";

/** How many tubes and headlights the graphics chip looks at, the nearest ones first. */
const TUBES = 4, BEAMS = 5;
/** How high above the road the light belongs to the tube, in meters, and how far lamplight falls out of its ends. */
const INSIDE = 7.6, OUT = 8;
/** Lamps that hang closer together than this shine as one, in meters, because the chip adds up only the three nearest of each row. */
const APART = 8;
/** Where a tunnel bends, its pieces leave a wedge open on the outer side. Up to this far beyond a piece, in meters, it is still inside. */
const JOINT = 2;
/** How far in daylight has dropped to half, in meters. */
const HALF = 7;
/** Plain warm white tubes along both lanes, where a place says nothing else. */
const LAMPS: Lamps = { every: 12, across: 0.25, up: 6.7, color: "#ffe9c0" };
export const lampsOf = (t: Pick<Tunnel, "width" | "lamps">) => { const l = { ...LAMPS, ...t.lamps }; return { ...l, across: l.across * t.width }; };

type Spot = readonly [x: number, z: number, y: number];
type Tube = { from: Spot; to: Spot; half: number; length: number; dx: number; dz: number; /** How far daylight has already come through other pieces of the same tunnel, at each end. */ before: number; after: number; lamps: ReturnType<typeof lampsOf>; tint: THREE.Color };

/** Every tube with its open ends. A tunnel that bends is made of pieces, and no daylight enters where two of them meet. */
export function tubesOf(tunnels: Tunnel[]): Tube[] {
  const tubes = tunnels.flatMap((t) => openings([t]).map(({ from, to, width }): Tube => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]), lamps = lampsOf(t);
    return { from, to, half: width / 2, length, dx: (to[0] - from[0]) / length, dz: (to[1] - from[1]) / length, before: 0, after: 0, lamps, tint: new THREE.Color(lamps.color) };
  })).filter((t) => t.length > 0);
  const meets = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 3;
  const beyond = (at: Spot, seen: Tube[]): number => {
    const next = tubes.find((t) => !seen.includes(t) && (meets(t.from, at) || meets(t.to, at)));
    return next ? next.length + beyond(meets(next.from, at) ? next.to : next.from, [...seen, next]) : 0;
  };
  for (const t of tubes) { t.before = beyond(t.from, [t]); t.after = beyond(t.to, [t]); }
  return tubes;
}

const from = (s: number) => (s <= 0 ? 1 : 1 / (1 + (s / HALF) ** 2));
/** The daylight that is left at a spot, from 0 to 1, and the tube around it. Outside every tube it is 1. */
export function daylightAt(tubes: Tube[], x: number, y: number, z: number): { day: number; tube: Tube | null; along: number; across: number; up: number } {
  for (const tube of tubes) {
    const along = (x - tube.from[0]) * tube.dx + (z - tube.from[1]) * tube.dz, across = (x - tube.from[0]) * tube.dz - (z - tube.from[1]) * tube.dx;
    if (along < (tube.before && -JOINT) || along > tube.length + (tube.after && JOINT) || Math.abs(across) > tube.half) continue;
    const up = y - tube.from[2] - ((tube.to[2] - tube.from[2]) * along) / tube.length;
    if (up < -1 || up > INSIDE) continue;
    return { day: Math.min(1, from(along + tube.before) + from(tube.length - along + tube.after)), tube, along, across, up };
  }
  return { day: 1, tube: null, along: 0, across: 0, up: 0 };
}

/** The part of a city's shared light that belongs to its tunnels. `uTubes` stays 0 in a place without any. */
export function tunnelLight() {
  const four = () => Array.from({ length: TUBES }, () => new THREE.Vector4()), beams = Array.from({ length: BEAMS }, () => new THREE.Vector4()), ways = Array.from({ length: BEAMS }, () => new THREE.Vector3());
  const uniforms = { uTubes: { value: 0 }, uTubeFrom: { value: four() }, uTubeWay: { value: four() }, /** The least and most x and z of all tubes and the lamplight before them. */ uTubeBox: { value: new THREE.Vector4() }, uTubeLamps: { value: four() }, uTubeTint: { value: four() }, uBeams: { value: beams }, uBeamWays: { value: ways }, uBeamCount: { value: 0 } };
  let all: Tube[] = [], shown: Tube[] = [];
  const away = (t: Tube, x: number, z: number) => { const s = Math.max(0, Math.min(t.length, (x - t.from[0]) * t.dx + (z - t.from[1]) * t.dz)); return Math.hypot(t.from[0] + t.dx * s - x, t.from[1] + t.dz * s - z); };
  const lay = (tubes: Tube[]) => {
    shown = tubes; uniforms.uTubes.value = tubes.length;
    tubes.forEach((t, i) => {
      uniforms.uTubeFrom.value[i].set(t.from[0], t.from[2], t.from[1], t.half); uniforms.uTubeWay.value[i].set(t.dx, (t.to[2] - t.from[2]) / t.length, t.dz, t.length);
      uniforms.uTubeLamps.value[i].set(t.lamps.every * Math.ceil(APART / t.lamps.every), t.lamps.across, t.lamps.up, t.after); uniforms.uTubeTint.value[i].set(t.tint.r, t.tint.g, t.tint.b, t.before);
    });
    // Unused places hold a tube that nothing is ever in.
    for (let i = tubes.length; i < TUBES; i++) { uniforms.uTubeFrom.value[i].set(0, 1e7, 0, 0); uniforms.uTubeWay.value[i].set(1, 0, 0, 1); }
    const ends = (at: 0 | 1, side: 1 | -1) => side * Math.max(...tubes.flatMap((t) => [side * t.from[at] + t.half + OUT, side * t.to[at] + t.half + OUT]));
    uniforms.uTubeBox.value.set(ends(0, -1), ends(1, -1), ends(0, 1), ends(1, 1));
  };
  return {
    uniforms,
    /** The car someone drives, whose headlights come first. */
    own: null as Beam | null,
    /** Set once, before the first material is made, so that a place without tunnels never compiles any of this. */
    dig(tunnels: Tunnel[]) { all = tubesOf(tunnels); lay(all.slice(0, TUBES)); },
    at: (x: number, y: number, z: number) => daylightAt(all, x, y, z),
    /** Whether any part of a shape may lie in a tunnel. */
    reach: (box: THREE.Box3) => all.some(({ from: a, to: b, half }) => { const r = half + OUT; return Math.min(a[0], b[0]) - r < box.max.x && Math.max(a[0], b[0]) + r > box.min.x && Math.min(a[1], b[1]) - r < box.max.z && Math.max(a[1], b[1]) + r > box.min.z && Math.min(a[2], b[2]) - 1 < box.max.y && Math.max(a[2], b[2]) + INSIDE > box.min.y; }),
    /** Before each picture: the tubes nearest to the camera, and the headlights nearest to it that are inside one. */
    follow(eye: THREE.Vector3, cars: readonly VehicleSpot[]) {
      if (!all.length) return;
      const own = this.own;
      if (all.length > TUBES) {
        const near = all.map((t) => ({ t, d: away(t, eye.x, eye.z) })).sort((a, b) => a.d - b.d).slice(0, TUBES).map(({ t }) => t);
        if (near.some((t) => !shown.includes(t))) lay(near);
      }
      const near: { beam: Beam; d: number }[] = [];
      if (own && inside(own)) near.push({ beam: own, d: 0 });
      // Cars far from every tube are most of them, and one comparison rules them out.
      if (shown.some((t) => away(t, eye.x, eye.z) < 300)) for (const c of cars) {
        const d = Math.hypot(c.x - eye.x, c.z - eye.z);
        if (d < 300 && c.y > -5000 && inside(c)) near.push({ beam: c, d: Math.max(d, 0.01) });
      }
      near.sort((a, b) => a.d - b.d);
      const end = near[BEAMS]?.d ?? 300;
      uniforms.uBeamCount.value = Math.min(BEAMS, near.length);
      for (let i = 0; i < uniforms.uBeamCount.value; i++) {
        const { beam: { x, y, z, sin, cos, pitch, long }, d } = near[i], flat = Math.cos(pitch), rise = Math.sin(pitch);
        // Fades out before another one takes its place, so none appears or goes all at once.
        beams[i].set(x + sin * flat * long, y + 0.7 + rise * long, z + cos * flat * long, Math.min(1, (end - d) / Math.max(1, end * 0.2)));
        ways[i].set(sin * flat, rise, cos * flat);
      }
      for (let i = near.length; i < BEAMS; i++) beams[i].w = 0;
    },
  };
  /** Lights just outside the mouth already shine in. */
  function inside({ x, y, z }: Beam) { return shown.some((t) => { const s = (x - t.from[0]) * t.dx + (z - t.from[1]) * t.dz; return s > -40 && s < t.length + 40 && Math.abs((x - t.from[0]) * t.dz - (z - t.from[1]) * t.dx) < t.half && Math.abs(y - t.from[2] - ((t.to[2] - t.from[2]) * s) / t.length) < INSIDE; }); }
}
export type Beam = Pick<VehicleSpot, "x" | "y" | "z" | "sin" | "cos" | "pitch" | "long">;

export type Under = ReturnType<typeof daylightAt>;

/**
 * The define for a material that can be inside a tunnel: roads, the tunnel itself, cars and close-up models.
 * Ordinary buildings, trees and water never are, so leave them out. They fill most of the picture, and in Warsaw this light on them made a visit load three times as slowly.
 */
export const darkens = (light: Record<string, THREE.IUniform>) => (light.uTubes?.value ? { TUNNELED: 1 } : {}) as Record<string, number>;

const each = (many: number, line: (i: number) => string) => Array.from({ length: many }, (_, i) => line(i)).join("\n    ");
/**
 * For the shaders: `daylight(at)` is 1 outside, and `tunnelAt(at, n)` has the same in `a`, and in `rgb` the light of the lamps and headlights on a surface that faces `n`.
 * It is written out without loops, and reads the lists only at fixed places, because Apple's chips are slow at the rest. Nearly every spot lies outside the box around the tubes, and is done after one comparison.
 */
export const tunneled = /* glsl */ `
  #ifdef TUNNELED
  uniform vec4 uTubeBox;
  uniform vec4 uTubeFrom[${TUBES}], uTubeWay[${TUBES}], uTubeLamps[${TUBES}], uTubeTint[${TUBES}], uBeams[${BEAMS}];
  uniform vec3 uBeamWays[${BEAMS}];
  bool tubesFar(vec3 at) { return at.x < uTubeBox.x || at.z < uTubeBox.y || at.x > uTubeBox.z || at.z > uTubeBox.w; }
  /** How far along, across and up a spot lies in a tube, and how far beyond its ends. Far off beside, over or under it. */
  vec4 inTube(vec3 at, vec4 start, vec4 way) {
    vec3 to = at - start.xyz;
    float along = to.x * way.x + to.z * way.z, across = to.x * way.z - to.z * way.x, up = to.y - way.y * along;
    return vec4(along, across, up, abs(across) < start.w + 0.5 && up > -1.0 && up < ${INSIDE.toFixed(1)} ? max(max(-along, along - way.w), 0.0) : 1e6);
  }
  float reaching(float s) { s = max(s, 0.0) / ${HALF.toFixed(1)}; return 1.0 / (1.0 + s * s); }
  float dayIn(vec4 here, float size, float before, float after) { return here.w > ((here.x < 0.0 ? before : after) > 0.0 ? ${JOINT.toFixed(1)} : 0.0) ? 1.0 : min(1.0, reaching(here.x + before) + reaching(size - here.x + after)); }
  float daylight(vec3 at) {
    if (tubesFar(at)) return 1.0;
    float day = 1.0;
    ${each(TUBES, (i) => `day = min(day, dayIn(inTube(at, uTubeFrom[${i}], uTubeWay[${i}]), uTubeWay[${i}].w, uTubeTint[${i}].w, uTubeLamps[${i}].w));`)}
    return day;
  }
  /** Each lamp is wide, so its light falls off gently close by. */
  float lampAt(vec3 to, vec3 facing) {
    float d2 = dot(to, to), near = inversesqrt(d2);
    return max(dot(facing, to) * near, 0.0) * clamp(to.z * near + 0.35, 0.0, 1.0) / (d2 + 6.0);
  }
  float beamAt(vec3 at, vec3 n, vec4 beam, vec3 way) {
    vec3 to = at - beam.xyz; float d = max(length(to), 0.3); to /= d;
    float facing = -dot(to, n);
    return beam.w * smoothstep(0.72, 0.99, dot(to, way)) * (0.2 + 0.8 * max(facing, 0.0)) * step(-0.05, facing) * 2.2 * exp(-d / 28.0) / (1.0 + d * d / 90.0);
  }
  vec4 tunnelAt(vec3 at, vec3 n) {
    if (tubesFar(at)) return vec4(0.0, 0.0, 0.0, 1.0);
    // The nearest tube, because pieces of one tunnel overlap where they meet.
    vec4 here = inTube(at, uTubeFrom[0], uTubeWay[0]), way = uTubeWay[0], lamps = uTubeLamps[0], tint = uTubeTint[0], other;
    ${each(TUBES - 1, (k) => { const i = k + 1; return `other = inTube(at, uTubeFrom[${i}], uTubeWay[${i}]); if (other.w < here.w) { here = other; way = uTubeWay[${i}]; lamps = uTubeLamps[${i}]; tint = uTubeTint[${i}]; }`; })}
    if (here.w > ${OUT.toFixed(1)}) return vec4(0.0, 0.0, 0.0, 1.0);
    vec3 facing = vec3(dot(n, normalize(way.xyz)), n.x * way.z - n.z * way.x, n.y);
    // Rows of lamps add up, and the closer together they hang, the weaker each one is. None hangs outside.
    float mid = (floor(here.x / lamps.x) + 0.5) * lamps.x, sum = 0.0;
    vec3 left = vec3(mid - here.x, -lamps.y - here.y, lamps.z - here.z), right = vec3(left.x, lamps.y - here.y, left.z), on = vec3(lamps.x, 0.0, 0.0);
    vec3 there = step(vec3(0.0), vec3(mid - lamps.x, mid, mid + lamps.x)) * step(vec3(mid - lamps.x, mid, mid + lamps.x), vec3(way.w));
    sum += there.x * (lampAt(left - on, facing) + lampAt(right - on, facing));
    sum += there.y * (lampAt(left, facing) + lampAt(right, facing));
    sum += there.z * (lampAt(left + on, facing) + lampAt(right + on, facing));
    // Light thrown back by the road and walls, and headlights, begin behind the mouth. The wall around the arch would show them as a pale square, as wide as the road.
    float behind = smoothstep(0.8, ${HALF.toFixed(1)}, min(here.x + tint.w, way.w - here.x + lamps.w));
    // The first keeps the ceiling from going black.
    vec3 light = tint.rgb * (sum * 2.8 * lamps.x + 0.075 * (1.2 - 0.6 * n.y) * behind) * smoothstep(${OUT.toFixed(1)}, 0.0, here.w);
    float beams = 0.0;
    ${each(BEAMS, (i) => `beams += beamAt(at, n, uBeams[${i}], uBeamWays[${i}]);`)}
    return vec4(light + vec3(1.0, 0.94, 0.80) * beams * behind, dayIn(here, way.w, tint.w, lamps.w));
  }
  #endif
`;
