import * as THREE from "three";
import { BOATS, seedOf } from "./boat-kinds.mjs";
import { sameShape } from "./corners.ts";
import type { Ground } from "./hills.ts";
import { boatShape } from "./boat-shapes.ts";
import { waterAt } from "./piers.ts";
import { fog, sunlight } from "./shaders.ts";

/** `boats.json`: [east, north, which way the bow points in degrees from the east, length, kind, color] for each boat, with lengths in decimeters. */
export type BoatFile = { boats: [number, number, number, number, number, number][] };
type Skin = { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> };
/** Boats are drawn in groups this many meters wide, so those out of view cost nothing. */
const SQUARE = 500;
/** Meters from which on boats are too small to see. */
const SEEN = 4500, RIGS = 1800;

/** Boats this near, in meters, are drawn with their rails, ropes and windows, and at most this many. */
const CLOSE = 75, MANY = 260;

const vertex = /* glsl */ `
  attribute float aPart; attribute vec2 aOwn; uniform float uTime; uniform float uClose;
  varying vec3 vPos; varying vec3 vN; varying vec3 vAt; varying float vPart; varying float vOwn; varying float vDist;
  void main() {
    // A boat in a harbor only just moves, and a long one less.
    float t = uTime * 0.9 + aOwn.x * 40.0, roll = sin(t) * 0.12 / aOwn.y;
    vec3 p = position; p.x += p.y * roll; p.y += (sin(t * 0.7) * 0.03) / aOwn.y - position.x * roll;
    vec4 at = instanceMatrix * vec4(p, 1.0);
    vPos = at.xyz; vN = mat3(instanceMatrix) * normal; vAt = position; vPart = aPart; vOwn = aOwn.x;
    vec4 mv = modelViewMatrix * at; vDist = -mv.z; gl_Position = projectionMatrix * mv;
    // A boat has two shapes, and which one shows depends on how near it is.
    float away = distance(instanceMatrix[3].xyz, cameraPosition);
    #ifdef FINE
    if (away >= uClose) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    #else
    if (away < uClose) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    #endif
  }
`;
const fragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm;
  varying vec3 vPos; varying vec3 vN; varying vec3 vAt; varying float vPart; varying float vOwn; varying float vDist;
  void main() {
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), c, way = normalize(cameraPosition - vPos);
    float own = fract(vOwn * 7.13), cloth = fract(vOwn * 3.71);
    // Most hulls are white, and some are navy, dark green or red.
    vec3 white = vec3(0.90, 0.90, 0.87), hull = own < 0.7 ? white : own < 0.86 ? vec3(0.10, 0.16, 0.29) : own < 0.93 ? vec3(0.13, 0.26, 0.22) : vec3(0.48, 0.13, 0.12);
    vec3 blue = cloth < 0.5 ? vec3(0.13, 0.22, 0.42) : cloth < 0.75 ? vec3(0.72, 0.68, 0.58) : cloth < 0.9 ? vec3(0.13, 0.33, 0.31) : vec3(0.45, 0.13, 0.15);
    float up = vPart / 0.4, soft = fwidth(up) * 0.7 + 0.004, shine = 0.0;
    if (vPart < 0.5) {
      // Paint at the water, and a stripe that follows the edge of the deck.
      vec3 low = own < 0.7 ? blue * 0.8 : vec3(0.62, 0.60, 0.56);
      c = mix(low, hull, smoothstep(0.13 - soft, 0.13 + soft, up));
      if (own < 0.7) c = mix(c, blue, smoothstep(0.80 - soft, 0.80 + soft, up) * (1.0 - smoothstep(0.88 - soft, 0.88 + soft, up)) * (1.0 - smoothstep(60.0, 200.0, vDist)));
      c *= mix(0.86, 1.0, smoothstep(0.0, 0.5, up)); shine = 1.0;
    }
    else if (vPart < 1.5) c = vec3(0.86, 0.85, 0.80);
    else if (vPart < 2.5) { c = vec3(0.93, 0.93, 0.91); shine = 0.5; }
    else if (vPart < 3.5) { c = vec3(0.10, 0.13, 0.16); shine = 1.6; }
    else if (vPart < 4.5) { c = vec3(0.80, 0.81, 0.82); shine = 0.4; }
    else if (vPart < 5.5) c = blue;
    else if (vPart < 6.5) {
      // Narrow planks with dark seams, until they are too fine to see.
      float line = abs(fract(vAt.x * 90.0) - 0.5), fine = fwidth(vAt.x * 90.0);
      c = vec3(0.62, 0.47, 0.32) * mix(1.0, 1.0 - 0.45 * smoothstep(0.44 - fine, 0.44 + fine, line), 1.0 - smoothstep(0.25, 0.6, fine));
    }
    else if (vPart < 7.5) { c = vec3(0.14, 0.15, 0.17); shine = 0.6; }
    else if (vPart < 8.5) { c = vec3(0.66, 0.68, 0.70); shine = 1.0; }
    else c = own < 0.5 ? vec3(0.88, 0.88, 0.85) : blue;
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.75 * max(n.y, 0.0));
    float sun = 1.0;
    #ifdef PHOTO
    sun = reached(vPos + vec3(0.0, 0.6, 0.0), n);
    #endif
    c *= mix(1.0, clamp(dot(n, uSun) / uSun.y, 0.42, 1.3), 0.7 * (1.0 - uStorm * 0.6));
    // Glass and smooth paint show the sky at a flat angle, and the sun as a bright spot.
    float flat1 = 1.0 - max(dot(n, way), 0.0), sky = max(reflect(-way, n).y, 0.0);
    c = mix(c, mix(uHorizon, uMid, sky), clamp(shine * (0.05 + 0.5 * flat1 * flat1 * flat1), 0.0, 0.75) * (1.0 - uNight) * step(0.01, shine));
    c += shine * 0.5 * pow(max(dot(reflect(-way, n), uSun), 0.0), 50.0) * sun * (1.0 - uNight) * (1.0 - uStorm);
    c = mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - uStorm * 0.8) * (1.0 - sun)) * uGround;
    // Someone is aboard a few of them after dark.
    if (vPart > 2.5 && vPart < 3.5 && fract(vOwn * 11.3) < 0.16) c += uNight * vec3(0.62, 0.47, 0.26);
    gl_FragColor = vec4(haze(c, vDist, vPos), 1.0);
  }
`;

/** How high someone stands on a boat, or -Infinity beside every boat: on its deck, or on the roof of its cabin. */
export function aboard({ boats }: BoatFile, ground: Ground) {
  const CELL = 32, cells = new Map<string, BoatFile["boats"]>();
  for (const b of boats) { const r = b[3] / 20, x = b[0] / 10, z = -b[1] / 10; for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) { const k = `${i},${j}`, l = cells.get(k); if (l) l.push(b); else cells.set(k, [b]); } }
  return (x: number, z: number) => {
    let up = -Infinity;
    for (const [e, n, turn, l, kind] of cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []) {
      const long = l / 10, a = (turn * Math.PI) / 180, dx = x - e / 10, dz = z + n / 10, along = (dx * Math.cos(a) - dz * Math.sin(a)) / long, across = Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) / long, { name, wide } = BOATS[kind];
      if (Math.abs(along) > 0.5 || across > (wide / 2) * Math.min(1, (0.52 - along) * 2.6)) continue;
      const roof = name === "motor" ? (along > -0.3 && along < 0.1 ? 0.268 : along > 0 && along < 0.27 ? 0.185 : 0) : name === "sail" && along > -0.18 && along < 0.26 && across < wide * 0.31 ? 0.172 : 0;
      up = Math.max(up, ground(e / 10, -n / 10) + long * (roof || 0.12));
    }
    return up;
  };
}

/** Draws the boats of a place. All of one kind in a square are drawn together. */
export function buildBoats(all: BoatFile, ground: Ground, skin: Skin, small = false) {
  // Where the map's water climbs a steep hill, no boat could lie.
  const file = { boats: all.boats.filter(([x, y]) => { const e = x / 10, z = -y / 10; return ground(e, z) < waterAt(ground, e, z) + 2; }) };
  const group = new THREE.Group(), paint = new THREE.ShaderMaterial({ defines: skin.defines, uniforms: skin.uniforms, vertexShader: vertex, fragmentShader: fragment, side: THREE.DoubleSide }), disposable: { dispose(): void }[] = [paint], rigs: THREE.Object3D[] = [];
  const lots = new Map<string, BoatFile["boats"]>();
  for (const b of file.boats) { const k = `${Math.floor(b[0] / 10 / SQUARE)},${Math.floor(b[1] / 10 / SQUARE)},${b[4]}`, l = lots.get(k); if (l) l.push(b); else lots.set(k, [b]); }
  const near = { value: 0 }, uniforms = { ...skin.uniforms, uClose: near };
  paint.uniforms = uniforms;
  const fine = new THREE.ShaderMaterial({ defines: { ...skin.defines, FINE: 1 }, uniforms, vertexShader: vertex, fragmentShader: fragment, side: THREE.DoubleSide });
  disposable.push(fine);
  const seat = new THREE.Object3D(), place = ([x, y, turn, l]: BoatFile["boats"][number]) => {
    seat.position.set(x / 10, ground(x / 10, -y / 10), -y / 10);
    seat.rotation.set(0, (turn * Math.PI) / 180 + Math.PI / 2, 0);
    seat.scale.setScalar(l / 10); seat.updateMatrix(); return seat.matrix;
  }, ownOf = ([x, y, , l, , c]: BoatFile["boats"][number]) => [seedOf(x, y, c), l / 10];
  const shapes = BOATS.map(({ name }) => ({ hull: boatShape(name), rig: name === "sail" ? boatShape(name, true) : null }));
  for (const s of shapes) disposable.push(s.hull, ...(s.rig ? [s.rig] : []));
  for (const list of lots.values()) {
    const own = new Float32Array(list.flatMap(ownOf)), { hull, rig } = shapes[list[0][4]];
    for (const shape of rig ? [hull, rig] : [hull]) {
      const g = sameShape(shape).setAttribute("aOwn", new THREE.InstancedBufferAttribute(own, 2)), mesh = new THREE.InstancedMesh(g, paint, list.length);
      list.forEach((b, i) => mesh.setMatrixAt(i, place(b)));
      mesh.computeBoundingSphere(); mesh.renderOrder = 11;
      if (shape === rig) rigs.push(mesh);
      disposable.push(g, mesh); group.add(mesh);
    }
  }
  // The detailed boats are made when someone first comes near, and filled again with the nearest ones as they move.
  let details: { kind: number; mesh: THREE.InstancedMesh; own: THREE.InstancedBufferAttribute }[] | null = null;
  const filled = new THREE.Vector3(Infinity, 0, 0), most = small ? 60 : MANY, reach = small ? CLOSE / 2 : CLOSE, SPARE = 8;
  const fill = (eye: THREE.Vector3) => {
    const lists: BoatFile["boats"][] = BOATS.map(() => []), all = file.boats.map((b) => ({ b, d: Math.hypot(b[0] / 10 - eye.x, -b[1] / 10 - eye.z, ground(b[0] / 10, -b[1] / 10) - eye.y) })).filter(({ d }) => d < reach + SPARE).sort((a, b) => a.d - b.d);
    // With too many boats around, only the nearest get their detail. Until the next filling, all of those are in the list.
    near.value = all.length > most ? Math.max(all[most].d - SPARE, 0) : reach;
    for (const { b } of all.slice(0, most)) lists[b[4]].push(b);
    details ??= BOATS.flatMap(({ name }, kind) => [false, ...(name === "sail" ? [true] : [])].map((rig) => {
      const g = boatShape(name, rig, true), own = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2), mesh = new THREE.InstancedMesh(g.setAttribute("aOwn", own), fine, most);
      mesh.frustumCulled = false; mesh.renderOrder = 11; disposable.push(g, mesh); group.add(mesh);
      return { kind, mesh, own };
    }));
    for (const { kind, mesh, own } of details) {
      lists[kind].forEach((b, i) => { mesh.setMatrixAt(i, place(b)); own.set(ownOf(b), i * 2); });
      mesh.count = lists[kind].length; mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = own.needsUpdate = true;
    }
  };
  return {
    group, top: aboard(file, ground),
    /** Leaves out what is too small to see from far away. */
    follow(distance: number, eye?: THREE.Vector3) {
      group.visible = distance < SEEN; for (const r of rigs) r.visible = distance < RIGS;
      if (eye && file.boats.length && group.visible && filled.distanceTo(eye) >= SPARE) {
        filled.copy(eye);
        if (details || file.boats.some(([x, y]) => Math.hypot(x / 10 - eye.x, y / 10 + eye.z, eye.y - ground(x / 10, -y / 10)) < reach)) fill(eye);
      }
    },
    dispose() { group.removeFromParent(); for (const d of disposable) d.dispose(); },
  };
}
