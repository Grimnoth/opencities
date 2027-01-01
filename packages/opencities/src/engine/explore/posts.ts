import * as THREE from "three";
import { insideOf, type Junctions } from "./boxes.ts";
import type { World } from "./collide.ts";
import { GREEN, ROUND, YELLOW } from "../traffic.ts";
import type { Piece, Roads } from "./roads.ts";
import type { Post } from "./things.ts";

export type LampSpot = readonly [x: number, y: number, z: number, wide: number];
const REACH = 280, AGAIN = 70, MOST = 700, NAMED = 140;

/** Joins colored pieces into one shape, so all posts of a kind are drawn at once. */
export function join(list: [g: THREE.BufferGeometry, color: string, lens?: number][]) {
  const position: number[] = [], normal: number[] = [], color: number[] = [], lens: number[] = [];
  for (const [g, c, l = -1] of list) {
    const f = g.index ? g.toNonIndexed() : g, rgb = new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace).toArray();
    position.push(...f.attributes.position.array); normal.push(...f.attributes.normal.array);
    for (let i = 0; i < f.attributes.position.count; i++) { color.push(...rgb); lens.push(l); }
    g.dispose(); f.dispose();
  }
  const g = new THREE.BufferGeometry();
  for (const [name, a, n] of [["position", position, 3], ["normal", normal, 3], ["aColor", color, 3], ["aLens", lens, 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
  return g;
}

const vertex = /* glsl */ `
  attribute vec3 aColor; attribute float aLens; attribute float aFirst;
  varying vec3 vColor; varying vec3 vOut; varying float vLens; varying float vFirst; varying float vDist;
  void main() {
    vColor = aColor; vLens = aLens; vFirst = aFirst; vOut = mat3(instanceMatrix) * normal;
    #ifdef USE_INSTANCING_COLOR
      if (aColor.r > 0.99) vColor = instanceColor;
    #endif
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
const fragment = /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHorizon; uniform float uNight, uStorm, uFar, uRound;
  varying vec3 vColor; varying vec3 vOut; varying float vLens; varying float vFirst; varying float vDist;
  void main() {
    vec3 c = vColor * (uShade * 0.8 + uBeam * 0.4 * max(dot(normalize(vOut), uSun), 0.0) * (1.0 - uStorm * 0.75));
    if (vLens > 2.5) c = mix(c, vec3(1.0, 0.90, 0.68), uNight);
    else if (vLens > -0.5) {
      // Red is 0, yellow is 1 and green is 2. One street waits while the other goes.
      float t = mod(uRound + (vFirst > 0.5 ? 0.0 : ${(ROUND / 2).toFixed(1)}), ${ROUND.toFixed(1)}), now = t < ${GREEN.toFixed(1)} ? 2.0 : t < ${YELLOW.toFixed(1)} ? 1.0 : 0.0;
      c = abs(vLens - now) < 0.5 ? (vLens < 0.5 ? vec3(1.0, 0.20, 0.14) : vLens < 1.5 ? vec3(1.0, 0.76, 0.18) : vec3(0.24, 0.98, 0.56)) : vColor * 0.35;
    }
    gl_FragColor = vec4(mix(c, uHorizon, smoothstep(uFar * 0.32, uFar * 1.25, vDist)), 1.0);
  }`;

/** How posts and postboxes are lit. `uRound` is the time that traffic lights follow. */
export const paintOf = (uniforms: Record<string, THREE.IUniform>, round: THREE.IUniform<number> = { value: 0 }) => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { ...uniforms, uRound: round } });

/** Where traffic lights stand: before each crossing of two main streets, on the side people drive on. `turn` faces the drivers. */
export function signalsNear(roads: Roads, x: number, z: number, far: number, left = false, inside: (x: number, z: number) => boolean = () => false) {
  const pieces = [...roads.near(x, z, far)], met = roads.crossings(pieces), out: { x: number; z: number; turn: number; first: boolean }[] = [];
  for (const p of pieces) for (const c of met.get(p.road) ?? []) for (const way of [-1, 1]) {
    const s = c.at - p.from + way * (c.half + 3);
    if (s < 0 || s > p.long) continue;
    const side = (left ? way : -way) * (p.width / 2 + 0.9), at = s - way * 0.6, px = p.ax + p.dx * at - p.dz * side, pz = p.az + p.dz * at + p.dx * side;
    // Never in the middle of a junction with a divided road.
    if (inside(p.ax + p.dx * s, p.az + p.dz * s)) continue;
    // Never in another street, and never two in one spot.
    if (Math.hypot(px - x, pz - z) > far || roads.edge(px, pz) < 0.4 || out.some((o) => Math.hypot(o.x - px, o.z - pz) < 2.5)) continue;
    out.push({ x: px, z: pz, turn: Math.atan2(p.dx * way, p.dz * way), first: c.first });
  }
  return out;
}
/** The street a lamp belongs to: the one whose edge it stands on. */
export function streetOf(roads: Roads, [x, , z, wide]: LampSpot) {
  let best: Piece | null = null, near = 0.6;
  for (const p of roads.near(x, z, wide / 2 + 1)) { const off = Math.abs(roads.away(p, x, z) - wide / 2); if (p.width === wide && off < near) { near = off; best = p; } }
  return best;
}

type Part = [g: THREE.BufferGeometry, color: string, lens?: number];
const IRON = "#93aca8", STONE = "#cfc0aa", STONE_DARK = "#b3a189", GLASS = "#e8e2d2";
const boxAt = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/** A straight iron bar between two points. Open-ended: its ends are buried in what it joins. */
const bar = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, seg = 5) => {
  const a = new THREE.Vector3(ax, ay, az), b = new THREE.Vector3(bx, by, bz), mid = a.clone().add(b).multiplyScalar(0.5);
  return new THREE.CylinderGeometry(r, r, a.distanceTo(b), seg, 1, true)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()))
    .translate(mid.x, mid.y, mid.z);
};
/** Pere Falqués' bench-lamp for Passeig de Lluís Companys (1906), low-poly, from photos of the
 * real lamps: a stone pedestal whose faces carry big scroll volutes with a seat under each, a
 * fluted stone column with a bulbous capital, and pale blue-grey painted iron above — two lattice
 * arms spanning across the promenade (+z is toward the street, so the arms run along z), each
 * ending in a scroll with a tiered lantern and opal globe hanging below it, and a central mast
 * ending in a pinecone finial. There are two lanterns, not three: the mast carries no lamp.
 * Not the Passeig de Gràcia design: no trencadís, the bench is plain stone. Sizes are estimates
 * from photos (no surveyed dimensions found). */
const falques = (): Part[] => {
  const parts: Part[] = [
    // Stone pedestal: plinth, body and cap slab, with a seat slab on every face so sitters can
    // face the promenade, the street or along it, as on the real lamps.
    [boxAt(3.0, 0.18, 2.4, 0, 0.09, 0), STONE_DARK],
    [boxAt(2.5, 0.78, 1.66, 0, 0.57, 0), STONE],
    [boxAt(2.56, 0.16, 1.86, 0, 1.02, 0), STONE_DARK],
    [boxAt(2.2, 0.12, 0.52, 0, 0.48, 1.06), STONE],
    [boxAt(2.2, 0.12, 0.52, 0, 0.48, -1.06), STONE],
    [boxAt(0.42, 0.12, 1.4, 1.3, 0.48, 0), STONE],
    [boxAt(0.42, 0.12, 1.4, -1.3, 0.48, 0), STONE],
    // The big stone scroll volutes on the promenade and street faces, above the seats.
    ...[-1, 1].flatMap((f): Part[] => [-1, 1].map((s): Part =>
      [new THREE.TorusGeometry(0.34, 0.14, 3, 7, 4.8).rotateZ(2.2).translate(s * 0.8, 0.66, f * 0.88), STONE])),
    ...[-1, 1].map((f): Part =>
      [new THREE.TorusGeometry(0.3, 0.13, 3, 7, 4.8).rotateY(Math.PI / 2).rotateX(2.2).translate(f * 1.28, 0.66, 0), STONE]),
    // Fluted stone column: base drum, shaft with ribs standing proud, leaf collar, bulb capital.
    [new THREE.CylinderGeometry(0.46, 0.56, 0.2, 8).translate(0, 1.2, 0), STONE_DARK],
    [new THREE.CylinderGeometry(0.3, 0.37, 1.5, 12, 1, true).translate(0, 2.02, 0), STONE],
    ...Array.from({ length: 6 }, (_, i): Part => {
      const a = (i / 6) * Math.PI * 2;
      return [boxAt(0.035, 1.42, 0.035, Math.cos(a) * 0.345, 2.02, Math.sin(a) * 0.345), STONE_DARK];
    }),
    [new THREE.CylinderGeometry(0.42, 0.34, 0.24, 10, 1, true).translate(0, 2.86, 0), IRON],
    [new THREE.SphereGeometry(0.43, 7, 4).scale(1, 0.78, 1).translate(0, 3.2, 0), STONE_DARK],
    ...Array.from({ length: 4 }, (_, i): Part => {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      return [new THREE.CylinderGeometry(0.01, 0.07, 0.3, 4, 1, true).rotateX(Math.sin(a) * 0.7).rotateZ(-Math.cos(a) * 0.7).translate(Math.cos(a) * 0.36, 3.42, Math.sin(a) * 0.36), IRON];
    }),
    // Central mast with collars, a leaf crown and the pinecone finial. It carries no lantern.
    [bar(0, 3.35, 0, 0, 6.55, 0, 0.045), IRON],
    [new THREE.CylinderGeometry(0.13, 0.09, 0.22, 8, 1, true).translate(0, 4.35, 0), IRON],
    [new THREE.CylinderGeometry(0.16, 0.07, 0.26, 8, 1, true).translate(0, 5.95, 0), IRON],
    [new THREE.SphereGeometry(0.17, 6, 4).scale(1, 1.55, 1).translate(0, 6.82, 0), IRON],
    [bar(0, 7.02, 0, 0, 7.18, 0, 0.018), IRON],
  ];
  // Two lattice arms across the promenade. Each is two chords with diagonal ties, ending in a
  // scroll; the lantern hangs from the scroll on a short rod: stacked tiers, a disc, opal globe.
  for (const s of [-1, 1]) {
    parts.push(
      [bar(0, 3.5, s * 0.2, 0, 5.95, s * 2.4, 0.04), IRON],
      [bar(0, 3.1, s * 0.5, 0, 5.6, s * 2.45, 0.032), IRON],
    );
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      parts.push([bar(0, 3.5 + 2.45 * t, s * (0.2 + 2.2 * t), 0, 3.1 + 2.5 * ((i - 1) / 5), s * (0.5 + 1.95 * ((i - 1) / 5)), 0.018), IRON]);
    }
    parts.push(
      [new THREE.TorusGeometry(0.36, 0.035, 3, 7, 4.4).rotateY(Math.PI / 2).rotateX(s > 0 ? 1.2 : 4.3).translate(0, 5.92, s * 2.62), IRON],
      [bar(0, 5.95, s * 2.78, 0, 5.5, s * 2.78, 0.02), IRON],
      [new THREE.CylinderGeometry(0.07, 0.1, 0.16, 7, 1, true).translate(0, 5.44, s * 2.78), IRON],
      [new THREE.CylinderGeometry(0.12, 0.14, 0.18, 7, 1, true).translate(0, 5.28, s * 2.78), IRON],
      [new THREE.CylinderGeometry(0.24, 0.24, 0.05, 9).translate(0, 5.12, s * 2.78), IRON],
      [new THREE.SphereGeometry(0.21, 7, 4).translate(0, 4.9, s * 2.78), GLASS, 3],
    );
  }
  return parts;
};


/** Antoni Gaudí's six-armed candelabrum for Plaça Reial (1878/79), low-poly, from public-domain
 * photos (Mutari, Wikimedia Commons "Fanals - 001.jpg"): a tapered marble plinth with red
 * medallions, a black cast-iron shaft bearing Barcelona's shield as a painted lozenge (the
 * civic arms are part of the monument, drawn as plain colour shapes, no lettering), six red
 * bracket arms at alternating heights, each with a dark glass lantern, and a central mast
 * where two serpents coil up to Mercury's winged helmet. The shield faces +z. Height about
 * 4 m overall is estimated: sources say about 3 m of ironwork on a plinth about 1 m tall. */
const gaudi = (): Part[] => {
  const DARK = "#2b2b2e", RED = "#8e2f2a", GOLD = "#c9a227", MARBLE = "#b9b4a8",
    SERPENT = "#3d4c5c", GLASS_DARK = "#4c554e", WHITE = "#f2ede0", YELLOW = "#e3b505";
  const parts: Part[] = [
    [new THREE.CylinderGeometry(0.32, 0.48, 1.0, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), MARBLE],
    ...[0, 1, 2, 3].flatMap((i): Part[] => {
      const a = (i / 4) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
      return [
        [new THREE.SphereGeometry(0.19, 6, 4).scale(1, 1.25, 0.35).rotateY(a).translate(x * 0.36, 0.82, z * 0.36), RED],
        [new THREE.SphereGeometry(0.08, 5, 3).scale(1, 1.3, 0.35).rotateY(a).translate(x * 0.42, 0.82, z * 0.42), GOLD],
      ];
    }),
    [new THREE.CylinderGeometry(0.4, 0.3, 0.14, 10).translate(0, 1.05, 0), DARK],
    [new THREE.CylinderGeometry(0.075, 0.14, 1.6, 10, 1, true).translate(0, 1.9, 0), DARK],
    [new THREE.CylinderGeometry(0.16, 0.16, 0.07, 10, 1, true).translate(0, 1.28, 0), DARK],
    [new THREE.CylinderGeometry(0.13, 0.13, 0.07, 10, 1, true).translate(0, 2.52, 0), DARK],
    [new THREE.BoxGeometry(0.17, 0.17, 0.03).rotateZ(Math.PI / 4).translate(0, 1.82, 0.105), WHITE],
    [new THREE.BoxGeometry(0.17, 0.045, 0.035).rotateZ(Math.PI / 4).translate(0, 1.82, 0.105), RED],
    [new THREE.BoxGeometry(0.045, 0.17, 0.035).rotateZ(Math.PI / 4).translate(0, 1.82, 0.105), RED],
    [new THREE.BoxGeometry(0.04, 0.1, 0.035).rotateZ(Math.PI / 4).translate(0.055, 1.76, 0.11), YELLOW],
    ...[-1, 1].map((t): Part => [new THREE.CylinderGeometry(0.01, 0.055, 0.22, 4, 1, true)
      .rotateZ(t * 0.8).translate(t * 0.12, 2.44, 0), RED]),
    [new THREE.TorusGeometry(0.34, 0.045, 4, 10).rotateX(Math.PI / 2).translate(0, 2.68, 0), RED],
    [bar(0, 2.6, 0, 0, 3.9, 0, 0.032), DARK],
  ];
  for (let i = 0; i < 8; i++) {
    const a = i * 0.85, y = 3.3 + i * 0.055;
    parts.push([new THREE.BoxGeometry(0.17, 0.05, 0.05).rotateY(-a).translate(Math.cos(a) * 0.09, y, Math.sin(a) * 0.09), i % 2 ? GOLD : SERPENT]);
  }
  parts.push(
    [new THREE.SphereGeometry(0.14, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 3.88, 0), DARK],
    ...[-1, 1].map((t): Part => [new THREE.BoxGeometry(0.36, 0.025, 0.15).rotateZ(t * -0.18).translate(t * 0.27, 3.99, 0), DARK]),
  );
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, x = Math.cos(a) * 0.8, z = Math.sin(a) * 0.8,
      y = 2.66 + (i % 2) * 0.14;
    parts.push(
      [bar(0, y - 0.1, 0, x, y, z, 0.04), RED],
      [bar(0, y - 0.36, 0, x * 0.72, y - 0.05, z * 0.72, 0.025), RED],
      [new THREE.CylinderGeometry(0.05, 0.09, 0.12, 7, 1, true).translate(x, y + 0.06, z), DARK],
      [new THREE.CylinderGeometry(0.145, 0.105, 0.44, 6, 1, true).translate(x, y + 0.34, z), GLASS_DARK, 3],
      [new THREE.CylinderGeometry(0.05, 0.17, 0.14, 6, 1, true).translate(x, y + 0.62, z), DARK],
      [bar(x, y + 0.68, z, x, y + 0.8, z, 0.016), GOLD],
    );
  }
  return parts;
};

/** Pere Falqués' bench-lamp for Passeig de Gràcia (1906), low-poly, from photos of the real
 * lamps: a curved bench clad in white trencadís whose seat faces away from the central roadway
 * (-z, toward the lateral road and the buildings), with dark wrought iron rising from its back —
 * a post braced by a great whip-curved arc whose foot stands toward the street, straps curving
 * up from the bench ends, and an inverted-L arm over the roadway carrying a tiered lantern with
 * an opal globe. A second, lower lantern hangs from a spiral scroll arm over the sidewalk. At
 * the top corner are the city shield, crown and bat, drawn plain. Often misattributed to Gaudí;
 * it is Falqués, and a different design from his Passeig de Lluís Companys bench-lamps: here the
 * bench is trencadís and the iron is near-black. Sizes are estimates from photos. The origin is
 * the lamp spot at the edge of the central roadway, so the bench sits on the sidewalk strip and
 * only the upper lantern and arm reach over the road. */
const gracia = (): Part[] => {
  const IRON_DARK = "#2b2320", TILE = "#f0e9da", TILE_DARK = "#d9cdb4";
  const parts: Part[] = [
    // Trencadís bench: plinth, body, seat with a rolled front, backrest with a rolled top,
    // and rounded cheeks at the ends. The seat faces -z, away from the central roadway.
    [boxAt(2.6, 0.12, 1.2, 0, 0.06, -0.9), TILE_DARK],
    [boxAt(2.35, 0.36, 0.95, 0, 0.3, -0.9), TILE],
    [boxAt(2.5, 0.17, 0.7, 0, 0.52, -1.12), TILE],
    [new THREE.CylinderGeometry(0.11, 0.11, 2.5, 7, 1, true).rotateZ(Math.PI / 2).translate(0, 0.5, -1.47), TILE],
    [new THREE.BoxGeometry(2.5, 0.78, 0.2).rotateX(0.16).translate(0, 0.88, -0.66), TILE],
    [new THREE.CylinderGeometry(0.13, 0.13, 2.5, 7, 1, true).rotateZ(Math.PI / 2).translate(0, 1.26, -0.58), TILE],
    ...[-1, 1].map((s): Part => [new THREE.SphereGeometry(0.34, 6, 3).scale(0.7, 1, 1.35).translate(s * 1.22, 0.42, -0.92), TILE]),
    // The iron access doors on the back of the bench, facing the roadway.
    ...[-1, 1].map((s): Part => [boxAt(0.88, 0.58, 0.04, s * 0.56, 0.52, -0.4), IRON_DARK]),
  ];
  // Broken-tile shards on the seat and backrest, in the cream and grey tones of the real
  // trencadís. Flat pieces, so the bench reads as mosaic without costing triangles.
  const tones = ["#efe9db", "#d8cfba", "#c9bda6", "#e2dac6"];
  for (let i = 0; i < 22; i++) {
    const x = -1.15 + (i % 9) * 0.29 + ((i * 37) % 10) / 90, z = -1.32 + Math.floor(i / 9) * 0.24;
    parts.push([new THREE.PlaneGeometry(0.2, 0.16).rotateX(-Math.PI / 2).rotateY((i * 53) % 60 / 60).translate(x, 0.595, z), tones[i % 4]]);
  }
  for (let i = 0; i < 18; i++) {
    const x = -1.12 + (i % 9) * 0.28 + ((i * 41) % 10) / 90, y = 0.68 + Math.floor(i / 9) * 0.3;
    parts.push([new THREE.PlaneGeometry(0.19, 0.2).rotateY(Math.PI).rotateX(-0.16).translate(x, y, -0.78 - (y - 0.84) * 0.16), tones[(i + 2) % 4]]);
  }
  // The iron post behind the backrest, twisted at its foot, with leaf ornaments.
  parts.push([boxAt(0.15, 5.7, 0.11, 0, 2.85, -0.45), IRON_DARK]);
  for (let i = 0; i < 4; i++) parts.push([boxAt(0.2, 0.32, 0.16, 0, 0.2 + i * 0.31, -0.45).rotateY(i * 0.5), IRON_DARK]);
  for (const [y, s] of [[2.1, -1], [2.9, 1]] as const)
    parts.push([new THREE.CylinderGeometry(0.01, 0.09, 0.42, 4, 1, true).rotateZ(s * 0.9).translate(s * 0.24, y, -0.45), IRON_DARK]);
  // Straps curving up from the bench ends to the top of the post, framing the bench.
  for (const s of [-1, 1]) {
    let px = s * 1.3, py = 0.05;
    for (let i = 1; i <= 5; i++) {
      const t = i / 5, x = s * 1.3 * (1 - t ** 1.7), y = 0.05 + 5.45 * t ** 0.78;
      parts.push([bar(px, py, -0.62, x, y, -0.5, 0.046, 4), IRON_DARK]);
      px = x; py = y;
    }
    parts.push([new THREE.SphereGeometry(0.1, 6, 3).scale(1, 1.5, 0.6).translate(s * 1.3, 0.85, -0.62), IRON_DARK]);
  }
  // The great whip-curved arc bracing the arm, its foot toward the street, with a second
  // band inside it and flower rosettes along the panel between arc and post.
  for (const [off, r] of [[0, 0.045], [-0.22, 0.03]] as const) {
    let pz = 1.15 + off, py = 0;
    for (let i = 1; i <= 7; i++) {
      const t = i / 7, z = 1.15 + off - (1.6 + off) * Math.sin(t * Math.PI * 0.5) ** 1.6, y = 5.55 * t ** 0.82;
      parts.push([bar(0, py, pz, 0, y, z, r, 4), IRON_DARK]);
      pz = z; py = y;
    }
  }
  for (const [y, z] of [[4.7, 0.28], [3.9, 0.68], [5.25, -0.02]] as const)
    parts.push([new THREE.CylinderGeometry(0.1, 0.1, 0.04, 7, 1, true).rotateZ(Math.PI / 2).translate(0, y, z), IRON_DARK]);
  for (const [y, z, a] of [[4.45, 0.05, 0.6], [3.75, 0.35, 2.4], [2.9, 0.62, 4.2]] as const)
    parts.push([new THREE.TorusGeometry(0.17, 0.028, 2, 6, 4.4).rotateY(Math.PI / 2).rotateX(a).translate(0, y, z), IRON_DARK]);
  // The arm over the roadway, with scroll curls along its top and a flower finial at its end.
  parts.push([bar(0, 5.62, -0.5, 0, 5.62, 1.88, 0.04), IRON_DARK]);
  for (let i = 0; i < 4; i++)
    parts.push([new THREE.TorusGeometry(0.09, 0.022, 2, 6, 4.6).rotateY(Math.PI / 2).rotateX(i % 2 ? 2.6 : 0.4).translate(0, 5.74, 0.1 + i * 0.42), IRON_DARK]);
  parts.push([new THREE.SphereGeometry(0.13, 6, 3).scale(0.8, 1, 1.3).translate(0, 5.62, 1.95), IRON_DARK]);
  parts.push([new THREE.TorusGeometry(0.16, 0.03, 2, 6, 4.4).rotateY(Math.PI / 2).rotateX(1.1).translate(0, 5.82, 1.5), IRON_DARK]);
  // Shield, crown and bat at the top corner, drawn plain without the arms themselves.
  parts.push([new THREE.CylinderGeometry(0.34, 0.34, 0.05, 8).rotateX(Math.PI / 2).translate(0, 5.02, -0.18), "#4a3d36"]);
  parts.push([new THREE.TorusGeometry(0.34, 0.035, 2, 8).translate(0, 5.02, -0.18), IRON_DARK]);
  parts.push([new THREE.CylinderGeometry(0.2, 0.24, 0.14, 8, 1, true).translate(0, 5.72, -0.18), IRON_DARK]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 3 - 0.5) * 1.7;
    parts.push([new THREE.CylinderGeometry(0.012, 0.035, 0.3, 4, 1, true).rotateX(Math.sin(a) * 0.55).rotateZ(-Math.cos(a) * 0.35).translate(Math.sin(a) * 0.2, 5.92, -0.18 + Math.cos(a) * 0.05), IRON_DARK]);
  }
  parts.push([new THREE.SphereGeometry(0.07, 6, 3).scale(0.8, 1.2, 0.7).translate(0, 6.18, -0.18), IRON_DARK]);
  for (const s of [-1, 1])
    parts.push([new THREE.BoxGeometry(0.34, 0.05, 0.16).rotateZ(s * 0.38).translate(s * 0.2, 6.24, -0.18), IRON_DARK]);
  // The lower lantern's spiral scroll arm over the sidewalk.
  parts.push([bar(0, 4.2, -0.45, 0, 4.28, -1.7, 0.035), IRON_DARK]);
  parts.push([new THREE.TorusGeometry(0.4, 0.035, 2, 7, 5.2).rotateY(Math.PI / 2).rotateX(2.2).translate(0, 3.95, -1.72), IRON_DARK]);
  parts.push([new THREE.TorusGeometry(0.2, 0.028, 2, 6, 4.6).rotateY(Math.PI / 2).rotateX(0.8).translate(0, 4.42, -1.25), IRON_DARK]);
  // Two tiered lanterns with opal globes: the upper over the roadway, the lower over the bench.
  const lantern = (y: number, z: number): Part[] => [
    [bar(0, y + 1.05, z, 0, y + 0.62, z, 0.02), IRON_DARK],
    [new THREE.CylinderGeometry(0.08, 0.11, 0.2, 7, 1, true).translate(0, y + 0.55, z), IRON_DARK],
    [new THREE.CylinderGeometry(0.13, 0.15, 0.2, 7, 1, true).translate(0, y + 0.38, z), IRON_DARK],
    [new THREE.CylinderGeometry(0.1, 0.28, 0.08, 7, 1, true).translate(0, y + 0.24, z), IRON_DARK],
    [new THREE.SphereGeometry(0.21, 6, 3).translate(0, y, z), GLASS, 3],
  ];
  parts.push(...lantern(4.35, 1.5), ...lantern(3.0, -2.02));
  return parts;
};


/** What each kind of street lamp looks like. It stands on 0, 0 and faces +z, toward its street.
 * `wide` runs along the street, `deep` across it. A kind that isn't here looks generic. */
export const LAMP_LOOKS: Record<string, { wide: number; deep: number; tall: number; make: () => Part[] }> = {
  // The ordinary lamp: a pole with an arm over the road. The shape is by zhou-boxuan.
  generic: { wide: 0.4, deep: 2.1, tall: 8.2, make: () => {
    const pole = (h: number, r: number) => new THREE.CylinderGeometry(r * 0.7, r, h + 0.5, 7).translate(0, h / 2 - 0.25, 0);
    return [[pole(8.1, 0.09), "#3d4346"], [new THREE.CylinderGeometry(0.17, 0.2, 1.2, 8).translate(0, 0.1, 0), "#33383b"], [boxAt(0.08, 0.08, 1.5, 0, 8.08, 0.7), "#3d4346"], [boxAt(0.28, 0.12, 0.7, 0, 8.06, 1.5), "#4b5256"], [boxAt(0.2, 0.03, 0.55, 0, 7.98, 1.5), GLASS, 3]];
  } },
  "gaudi-placa-reial": { wide: 1.95, deep: 1.95, tall: 4.05, make: gaudi },
  "falques-passeig-de-gracia": { wide: 2.95, deep: 4.4, tall: 6.4, make: gracia },
  "falques-lluis-companys": { wide: 3.05, deep: 6.0, tall: 7.2, make: falques },
};
/** One lamp of a kind as a single shape, ready to instance. An unknown kind is generic. */
export const lampGeometry = (kind: string) => join((LAMP_LOOKS[kind] ?? LAMP_LOOKS.generic).make());
/** What people bump into: a bench-lamp is three low posts along its bench and one at its column. */
export function lampBody(kind: string, x: number, z: number, turn: number): Post[] {
  if (kind === "gaudi-placa-reial") return [{ x, z, r: 0.42, tall: 4.05 }];
  const at = (lx: number, lz: number) => ({ x: x + Math.cos(turn) * lx + Math.sin(turn) * lz, z: z - Math.sin(turn) * lx + Math.cos(turn) * lz });
  if (kind === "falques-lluis-companys")
    // The pedestal corners and the column: seats on every face are solid, arms overhead are not.
    return [...[-1.05, 1.05].flatMap((lx) => [-0.8, 0.8].map((lz) => ({ ...at(lx, lz), r: 0.42, tall: 1.05 }))), { x, z, r: 0.3, tall: 7.2 }];
  if (kind === "falques-passeig-de-gracia")
    // The bench, the post behind it and the foot of the arc toward the street. The arm and
    // lanterns overhead are not solid.
    return [...[-1.05, 1.05].flatMap((lx) => [-1.35, -0.5].map((lz) => ({ ...at(lx, lz), r: 0.42, tall: 1.1 }))),
      { ...at(0, -0.45), r: 0.25, tall: 6.55 }, { ...at(0, 1.15), r: 0.18, tall: 2.2 }];
  return [{ x, z, r: 0.18, tall: 8 }];
}

/** Street lamps, each of the kind its street is known for (see lamp-kinds.mjs), and traffic lights
 * that change. Lights that would hang over a crossing go out through `dim`.
 * `namedRoads` is the same streets as `roads` but in the order street names are listed in, which
 * `roads` is not: it is main streets first. Kinds are looked up by that order, so a lamp is never
 * given the design of a different street that happens to share its place in the other list. */
export type PlacedLamp = { kind: string; x: number; z: number; turn: number };
export function postsOf(scene: THREE.Scene, roads: Roads, world: World, uniforms: Record<string, THREE.IUniform>, spots: LampSpot[], dim: (which: Set<number>) => void, left: boolean, stand: (list: Post[]) => void, country = false, junctions?: (x: number, z: number) => Junctions, twins = false, namedRoads?: Roads, placed: PlacedLamp[] = []) {
  const box = boxAt, pole = (h: number, r: number) => new THREE.CylinderGeometry(r * 0.7, r, h + 0.5, 7).translate(0, h / 2 - 0.25, 0);
  const lens = (y: number, c: string, n: number): [THREE.BufferGeometry, string, number] => [new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12).rotateX(Math.PI / 2).translate(0, y, 0.19), c, n];
  const signal = join([[pole(4.4, 0.08), "#3a3f42"], [box(0.36, 1.08, 0.28, 0, 3.8, 0.02), "#24282a"], lens(4.14, "#8a2d26", 0), lens(3.8, "#8a6c24", 1), lens(3.46, "#1f7a4c", 2)]);
  const name = join([[pole(3.2, 0.045), "#7d8486"]]);
  const round = { value: 0 }, material = paintOf(uniforms, round);
  // On a median, one steel post lights both roadways (a place's street style can ask for these).
  const twinGeometry = twins ? join([[pole(9, 0.1), "#8d9496"], [new THREE.CylinderGeometry(0.2, 0.24, 0.5, 8).translate(0, 0.2, 0), "#a9a79f"], ...[-1, 1].flatMap((k): [THREE.BufferGeometry, string, number?][] => [[new THREE.BoxGeometry(0.07, 0.07, 1.9).rotateX(-0.32 * k).translate(0, 9.2, 0.9 * k), "#8d9496"], [box(0.26, 0.13, 0.72, 0, 9.52, 2.05 * k), "#7b8285"], [box(0.19, 0.03, 0.56, 0, 9.44, 2.05 * k), GLASS, 3]])]) : null;
  type Mesh = { m: THREE.InstancedMesh; first: THREE.InstancedBufferAttribute };
  const mesh = (g: THREE.BufferGeometry): Mesh => {
    const first = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1), m = new THREE.InstancedMesh(g.setAttribute("aFirst", first), material, MOST);
    m.frustumCulled = false; m.renderOrder = 10; m.count = 0;
    scene.add(m);
    return { m, first };
  };
  // One instanced mesh per lamp kind. The generic one is made first, as the single lamp mesh
  // was before kinds, so the scene keeps its order (lamp, signal, name, twin); a kind of a
  // place's own is made when its first lamp comes near, so other places never pay for it.
  const lamps = new Map<string, Mesh & { kind: string }>();
  const lampMesh = (kind: string) => {
    const own = LAMP_LOOKS[kind] ? kind : "generic";
    let found = lamps.get(own);
    if (!found) { found = { ...mesh(lampGeometry(own)), kind: own }; lamps.set(own, found); }
    return found;
  };
  lampMesh("generic");
  const fixed = [signal, name].map(mesh), twinMesh = twinGeometry ? mesh(twinGeometry) : null;
  const all = () => [...lamps.values(), ...(twinMesh ? [twinMesh] : []), ...fixed];
  const seat = new THREE.Object3D(), indoors = (x: number, z: number) => world.floor(x, world.ground(x, z) + 0.5, z) > world.ground(x, z) + 0.45 || world.push({ x, y: world.ground(x, z), z }, 0.1, 2);
  let paths: Roads | undefined, names: ((x: number, z: number, far: number) => { x: number; z: number }[]) | undefined;
  let kindOfRoad: (road: number) => string = () => "generic";
  let cx = Infinity, cz = Infinity;
  let nearPole: ((x: number, z: number) => boolean) | undefined;
  const lit: LampSpot[] = [];
  const put = ({ m, first }: Mesh, x: number, z: number, turn: number, one: boolean) => {
    if (m.count >= MOST) return;
    seat.position.set(x, world.ground(x, z), z); seat.rotation.y = turn; seat.updateMatrix();
    first.setX(m.count, Number(one)); m.setMatrixAt(m.count++, seat.matrix);
  };
  /** How wide the strip behind a lamp is, when the other roadway of a divided street lies beyond it, and whether that roadway puts up its lamps itself. */
  const strip = (p: Piece, x: number, z: number, ox: number, oz: number) => {
    if (p.width < 9) return null;
    let gap = 24, other = -1;
    for (const q of (namedRoads ?? roads).near(x, z, 24, true)) {
      if (q.road === p.road || Math.abs(p.dx * q.dx + p.dz * q.dz) < 0.97) continue;
      const along = (x - q.ax) * q.dx + (z - q.az) * q.dz, off = (q.ax + q.dx * along - x) * ox + (q.az + q.dz * along - z) * oz - q.width / 2;
      if (along >= 0 && along <= q.long && off > 0.7 && off < gap) { gap = off; other = q.road; }
    }
    return other < 0 ? null : { gap, theirs: other < p.road };
  };
  return {
    round,
    /** The lamps that stand nearby and are lit after dark. */
    lit: lit as readonly LampSpot[],
    keepClear(net: Roads) { paths = net; cx = Infinity; },
    /** Posts with the names of streets, where a city has them. */
    named(near: NonNullable<typeof names>) { names = near; cx = Infinity; },
    /** Which kind of lamp stands on each road, by its place in `namedRoads`. Until this is called,
     * and wherever it says nothing, lamps are generic. */
    lampKinds(kind: (road: number) => string) { kindOfRoad = kind; cx = Infinity; },
    avoidPoles(near: (x: number, z: number) => boolean) { if (nearPole !== near) { nearPole = near; cx = Infinity; } },
    follow(x: number, z: number, dt: number) {
      round.value = (round.value + dt) % ROUND;
      if (Math.hypot(x - cx, z - cz) < AGAIN) return;
      cx = x; cz = z;
      const out = new Set<number>(), solid: Post[] = [], own = namedRoads ?? roads;
      for (const k of all()) k.m.count = 0;
      lit.length = 0;
      spots.forEach((s, i) => {
        if (Math.hypot(s[0] - x, s[2] - z) > REACH) return;
        const p = streetOf(own, s);
        // From the lamp toward the middle of its street.
        const t = p ? (s[0] - p.ax) * p.dx + (s[2] - p.az) * p.dz : 0, ix = p ? p.ax + p.dx * t - s[0] : 0, iz = p ? p.az + p.dz * t - s[2] : 0, d = Math.hypot(ix, iz) || 1, kind = p ? kindOfRoad(p.road) : "generic", middle = twinMesh && p && kind === "generic" ? strip(p, s[0], s[2], -ix / d, -iz / d) : null, back = middle ? Math.min(middle.gap / 2, 4) : 1.5, px = s[0] - (ix / d) * back, pz = s[2] - (iz / d) * back;
        if (!p || middle?.theirs || (kind === "generic" && nearPole?.(px, pz)) || (paths && paths.edge(px, pz) < 0.3) || own.edge(px, pz, p.road) < 0.3 || indoors(px, pz)) out.add(i);
        else {
          const turn = Math.atan2(ix, iz);
          if (middle && twinMesh) { put(twinMesh, px, pz, turn, false); solid.push({ x: px, z: pz, r: 0.18, tall: 8 }); }
          else { const lamp = lampMesh(kind); put(lamp, px, pz, turn, false); solid.push(...lampBody(lamp.kind, px, pz, turn)); }
          lit.push(s);
        }
      });
      // Placed monument lamps stand exactly where the map has them, never moved or filled in.
      for (const p of placed) if (Math.hypot(p.x - x, p.z - z) <= REACH) {
        const lamp = lampMesh(p.kind);
        put(lamp, p.x, p.z, p.turn, false); solid.push(...lampBody(lamp.kind, p.x, p.z, p.turn));
        lit.push([p.x, world.ground(p.x, p.z) + (LAMP_LOOKS[lamp.kind]?.tall ?? 8) - 0.7, p.z, 0]);
      }
      for (const s of country ? [] : signalsNear(roads, x, z, REACH, left, junctions && insideOf(junctions(x, z).boxes))) if ((!paths || paths.edge(s.x, s.z) >= 0.3) && !indoors(s.x, s.z)) { put(fixed[0], s.x, s.z, s.turn, s.first); solid.push({ x: s.x, z: s.z, r: 0.1, tall: 4.4 }); }
      for (const p of names?.(x, z, NAMED) ?? []) { put(fixed[1], p.x, p.z, 0, false); solid.push({ x: p.x, z: p.z, r: 0.06, tall: 3.2 }); }
      for (const { m, first } of all()) { m.instanceMatrix.needsUpdate = true; first.needsUpdate = true; }
      dim(out);
      stand(solid);
    },
    dispose() { for (const { m } of all()) { m.removeFromParent(); m.dispose(); m.geometry.dispose(); } lamps.clear(); material.dispose(); dim(new Set()); },
  };
}
