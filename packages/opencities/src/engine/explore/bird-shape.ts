import * as THREE from "three";
import { type Look } from "./bird-looks.ts";
import { FAR, NEAR } from "./bird-mesh.ts";
import SIZES from "./bird-sizes.json" with { type: "json" };

// Every bird is one anatomical model of a cowbird, stretched part by part to the measurements of its own species.
// The model is in centimeters: x to its right, y forward and z up. In the scene a bird is in meters and faces -z.

type V = [number, number, number];
type Mesh = { rest: V[]; open: V[]; part: number[]; faces: number[] };
const BODY = 0, WING = 1, TAIL = 2, HEAD = 3, SHIN = 4, FOOT = 5;
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const read = ({ at, parts, index }: typeof NEAR): Mesh => {
  const a = new Int16Array(bytes(at).buffer), part = [...bytes(parts)], corner = (i: number, k: number): V => [a[i * 6 + k] / 1000, a[i * 6 + k + 1] / 1000, a[i * 6 + k + 2] / 1000];
  return { rest: part.map((_, i) => corner(i, 0)), open: part.map((_, i) => corner(i, 3)), part, faces: [...new Uint16Array(bytes(index).buffer)] };
};
let near: Mesh | undefined, far: Mesh | undefined;

const mix = (a: number, b: number, t: number) => a + (b - a) * t, smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const half = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
/** How far up its neck a corner is: 0 at the chest and 1 at the head. */
const neckAt = ([, y, z]: V) => smooth(0, 1, (y - 3 + (z - 2.4) * 1.1) / 3);

/** More rings of corners along a long neck, so it can bend. An edge is cut in both of its triangles, so no gap opens. */
function ringed(m: Mesh, times: number): Mesh {
  let out: Mesh = { rest: [...m.rest], open: [...m.open], part: [...m.part], faces: m.faces };
  for (let k = 0; k < times; k++) {
    const cuts = new Map<number, number>(), next: number[] = [], { rest, open, part, faces } = out, n = rest.length;
    const cut = (a: number, b: number) => {
      if ((part[a] !== HEAD && part[a] !== BODY) || (part[b] !== HEAD && part[b] !== BODY) || Math.abs(neckAt(rest[a]) - neckAt(rest[b])) < 0.13) return -1;
      const key = Math.min(a, b) * n + Math.max(a, b), had = cuts.get(key);
      if (had !== undefined) return had;
      rest.push(half(rest[a], rest[b])); open.push(half(open[a], open[b])); part.push(neckAt(rest[rest.length - 1]) > 0.5 ? HEAD : BODY);
      cuts.set(key, rest.length - 1);
      return rest.length - 1;
    };
    for (let i = 0; i < faces.length; i += 3) {
      const t = [faces[i], faces[i + 1], faces[i + 2]], c = [cut(t[0], t[1]), cut(t[1], t[2]), cut(t[2], t[0])], many = c.filter((x) => x >= 0).length;
      if (!many) next.push(...t);
      else if (many === 3) next.push(t[0], c[0], c[2], c[0], t[1], c[1], c[2], c[1], t[2], c[0], c[1], c[2]);
      else {
        // Turn it so the first edge is cut, and with two cuts the third edge is whole.
        const s = many === 1 ? c.findIndex((x) => x >= 0) : (c.findIndex((x) => x < 0) + 1) % 3, [a, b, d] = [t[s], t[(s + 1) % 3], t[(s + 2) % 3]], p = c[s], q = c[(s + 1) % 3];
        if (many === 1) next.push(a, p, d, p, b, d); else next.push(p, b, q, a, p, d, p, q, d);
      }
    }
    out = { rest, open, part, faces: next };
  }
  return out;
}

export type Measures = { /** Meters from the middle to the shoulder, the wrist and the tip of a wing, and how high the shoulder is in the air. */ shoulder: number; wrist: number; tip: number; high: number; /** Its height at rest, and how high its belly is over its feet. */ tall: number; belly: number; long: number; /** How high the base of its neck and its hips are at rest, and how far forward, below 0. */ neck: [number, number]; hip: [number, number]; /** How far its neck and its body turn down to eat, in radians. */ bend: [number, number] };

/** Small birds are drawn half again as large as they are, or an avatar's camera would hardly show them. By the length of a wing in millimeters: a myna's is 140, and from 235 on, as for egrets and gulls, birds keep their real size. So do hens and their chicks. */
export const larger = (look: Look, wing: number) => (look.way === "chicken" ? 1 : 1 + 0.5 * Math.min(1, Math.max(0, (235 - wing) / 75)));
/** A bird's shape, standing in `position` and with open wings in `aOpen`, with their normals, a color for each corner, its limb (0 body, 1 wings, 2 tail, 3 head, 4 legs) and where it is on the model in `aAt`, for its markings. */
export function birdShape(id: string, look: Look, plain: boolean): { geometry: THREE.BufferGeometry; measures: Measures } {
  const size = (SIZES as Record<string, number[]>)[look.like ?? id], base = SIZES.cowbird;
  if (!size) throw new Error(`No measurements for ${id}`);
  const grown = larger(look, size[4]);
  const [beak, beakWide, beakDeep, shin, wing, , arm, tails, mass] = size.map((n, i) => (n / base[i]) * ((look.scale ?? 1) * grown) ** (i === 8 ? 3 : 1));
  const tail = tails * (look.tail ?? 1);
  // Weight grows with the cube of length. Heads grow more slowly than bodies.
  const b = Math.cbrt(mass), h = (b / grown) ** 0.8 * grown * (look.head ?? 1), neck = (look.neck ?? 0) * b, pointed = (size[5] / size[4] - base[5] / base[4]) * 1.6;
  let mesh = plain ? (far ??= read(FAR)) : (near ??= read(NEAR));
  if (neck > 1.2 * b) mesh = ringed(mesh, plain ? 2 : 3);
  const { part, faces } = mesh, n = part.length, lean = ((look.lean ?? 0) * Math.PI) / 180, tilt = [Math.cos(lean), Math.sin(lean)];
  const wide = look.wide ?? 0.94, long = look.long ?? 1.1, deep = look.deep ?? 0.92, foot = b ** 0.9 * 0.85 * (look.foot ?? 1), thick = look.thick ?? 1, slim = 1 - (look.slender ?? 0.5), tibia = (look.tibia ?? 0) * b;

  const trunk = ([x, y, z]: V): V => [x * b * wide, y * b * long, z * b * deep + (look.arch ?? 0) * b * 0.9 * smooth(-3.5, -8.5, y)];
  const NECK: V = [0, 4.2, 3.2], BILL = 6.55, BILL_HIGH = 3.25;
  /** The head, moved to the end of its neck. */
  const skull = (p: V, air: boolean, billed = true): V => {
    const w = neckAt(p), t = trunk(p), o = trunk(NECK), up = air ? neck * (look.tucks ? 0.05 : 0.1) : neck * (look.tucks ? 0.45 : 0.92), on = air ? neck * (look.tucks ? 0.12 : 0.95) : neck * 0.32;
    let q: V = [o[0] + (p[0] - NECK[0]) * h * (look.broad ?? 1), o[1] + (p[1] - NECK[1]) * h * (look.flat ?? 1), o[2] + (p[2] - NECK[2]) * h];
    if (billed && p[1] > BILL - 0.3 && Math.abs(p[0]) < 0.8) {
      // The bill has its own length, width, depth and bend.
      const s = smooth(BILL - 0.3, BILL + 0.35, p[1]), d = Math.max(0, p[1] - BILL), root = o[1] + (BILL - NECK[1]) * h * (look.flat ?? 1), high = o[2] + (BILL_HIGH - NECK[2]) * h, l = beak * (look.bill ?? 1), e = d / 2;
      q = [mix(q[0], p[0] * beakWide * thick * (look.spoon ? 1 + 0.5 * e : 1), s), d > 0 ? root + d * l : q[1], mix(q[2], high + (p[2] - BILL_HIGH) * beakDeep * thick * (look.spoon ? 1 - 0.35 * e : 1), s) - (look.hook ?? 0) * e * e * l];
    }
    const end: V = [q[0], q[1] + on, q[2] + up];
    if ((neck <= 1.2 * b && !look.slender) || w <= 0 || w >= 1) return [mix(t[0], end[0], w), mix(t[1], end[1], w), mix(t[2], end[2], w)];
    // A long neck is a tube along a curve, which leaves the chest forward and meets the head from behind.
    const mid = (k: number): V => [0, mix(3.1, 5.1, k), mix(1.9, 4, k)], m = mid(w), from = trunk(mid(0)), far = mid(1), to: V = [0, o[1] + (far[1] - NECK[1]) * h * (look.flat ?? 1) + on, o[2] + (far[2] - NECK[2]) * h + up];
    const p2 = w * w, p3 = p2 * w, c0 = 2 * p3 - 3 * p2 + 1, c1 = p3 - 2 * p2 + w, c2 = 3 * p2 - 2 * p3, c3 = p3 - p2, pull = air ? 0.4 * neck + b : look.tucks ? 2.2 * neck + b : 1.1 * neck + b;
    const size = mix(mix(b, b * slim, smooth(0, 0.4, w)), h, smooth(0.6, 1, w));
    return [(p[0] - m[0]) * size, c0 * from[1] + c1 * pull + c2 * to[1] + c3 * pull + (p[1] - m[1]) * size, c0 * from[2] + c1 * (air ? 0 : b * 0.6) + c2 * to[2] + c3 * b * 0.4 + (p[2] - m[2]) * size];
  };
  const KNEE: V = [1.88, -1.9, -3.3];
  const leg = (p: V, air: boolean): V => {
    const e = Math.sign(p[0]), k = trunk([KNEE[0] * e, KNEE[1], KNEE[2]]), s = Math.min(1, Math.max(0, (KNEE[2] - p[2]) / 1.6)), stand = Math.min(1, shin / b / 1.8);
    // The shin goes down, more upright the longer it is, and the foot spreads at its end.
    const l = 3.08 * shin, away = part2 === FOOT ? foot : b, end: V = [k[0], k[1] + l * 0.75 * (1 - 0.8 * stand), k[2] - tibia - l * (0.62 + 0.36 * stand)];
    const stout = b * 0.75;
    let q: V = part2 === FOOT ? [end[0] + (p[0] - e * 1.87) * away, end[1] + (p[1] - 0.47) * away, end[2] + (p[2] + 4.92) * away] : [k[0] + (p[0] - e * KNEE[0]) * stout, mix(k[1], end[1], s) + (p[1] - mix(-1.9, 0.47, s)) * stout, mix(k[2], end[2], s)];
    if (air) { const y = q[1] - k[1], z = q[2] - k[2]; q = [mix(q[0], q[0] * 0.75, 1), k[1] + z * 0.95 - y * 0.2, k[2] + 0.9 * b + (y * 0.35 + z * 0.12) * 0.6]; }
    return q;
  };
  let part2 = 0;
  const SHOULDER: V = [2.7, 4, 2.7], WRIST = 7.8, reach = mix(b, wing, 0.5) * (look.arm ?? 1), REACH = 16.15;
  const spread = (p: V): V => {
    const e = Math.sign(p[0]) || 1, x = Math.abs(p[0]), o = trunk(SHOULDER), a = Math.min(x, WRIST) - SHOULDER[0], out = Math.max(0, x - WRIST), t = out / (REACH - WRIST);
    const chord = arm * (look.chord ?? 1) * (1 - Math.max(-0.35, Math.min(0.75, pointed)) * t ** 1.5), sweep = -Math.max(0, pointed) * 5 * b * t * t;
    return [e * (o[0] + a * (a < 0 ? b : reach) + out * wing), o[1] + (p[1] - SHOULDER[1]) * mix(b, chord, smooth(3, 5, x)) + sweep, o[2] + (p[2] - SHOULDER[2]) * b];
  };
  const folded = (p: V): V => {
    const front = 2.1, back = front - p[1], l = back < 0 ? b * 0.7 : Math.min(wing * (look.folds ?? 1), b * 1.75), in0 = back < 0 ? 1 + back * 0.1 : 1;
    // Behind the body the tips of long wings lie close together over the tail.
    const q = trunk(p), over = Math.max(0, back * l - 9.5 * b) / b;
    return [q[0] * (1.04 - Math.min(0.5, over * 0.12)) * in0, front * b * long - back * l, q[2] + 0.05 * b + over * 0.12 * b];
  };
  const plume = (p: V, air: boolean): V => {
    const START = -6.4, o = trunk([0, START, 1]), d = START - p[1], side = Math.min(1, Math.abs(p[0]) / (air ? 5 : 2.8)), l = tail * 1.22 * (1 + (look.fork ?? 0) * (side - 0.6)), grow = b ** 0.4 * tail ** 0.6, fan = (air ? 0.8 : 0.5) * grow * (look.fan ?? 1);
    if (d <= 0) return trunk(p);
    const t = d / 5.2;
    return [p[0] * mix(b * 0.9, fan, Math.min(1, t * 2)), o[1] - d * l, o[2] + (p[2] - 1) * b * (air ? 0.7 : 0.4) * (1 - 0.5 * Math.min(1, t)) + (look.arch && !air ? (1 - side) * b * t * 2.2 : 0) + (look.arch ?? 0) * b * (t * 5 - t * t * (look.droop ?? 0))];
  };
  const place = (p: V, k: number, air: boolean, billed = true): V => {
    part2 = k;
    if (k === WING) return air ? spread(p) : folded(p);
    if (k === TAIL) return plume(p, air);
    if (k === SHIN || k === FOOT) return leg(p, air);
    const q = skull(p, air, billed), thigh = smooth(-1.6, -3.4, p[2]) * (Math.abs(p[0]) > 0.6 ? 1 : 0);
    return [q[0], q[1], q[2] - (air ? 0 : tibia * thigh)];
  };
  const HIP = trunk([0, -1, -2.2]);
  /** Leans the standing bird back, but not its legs. */
  const upright = (q: V, p: V, k: number): V => {
    const w = k === SHIN || k === FOOT ? 0 : k === BODY ? 1 - smooth(-2.4, -3.6, p[2]) * smooth(0.4, 1, Math.abs(p[0])) : 1, y = q[1] - HIP[1], z = q[2] - HIP[2];
    // The head stays level, so it leans back only half as far.
    return [q[0], mix(q[1], HIP[1] + y * tilt[0] - z * tilt[1], w), mix(q[2], HIP[2] + y * tilt[1] + z * tilt[0], w)];
  };
  const level = (q: V, w: number): V => {
    if (!lean || w <= 0) return q;
    const o = upright(skull(NECK, false), NECK, HEAD), a = -lean * 0.85 * w, y = q[1] - o[1], z = q[2] - o[2];
    return [q[0], o[1] + y * Math.cos(a) - z * Math.sin(a), o[2] + y * Math.sin(a) + z * Math.cos(a)];
  };
  const stand = (p: V, k: number, billed = true) => { const q = upright(place(p, k, false, billed), p, k); return k === HEAD || k === BODY ? level(q, smooth(0.5, 1, neckAt(p))) : q; };

  const rest: V[] = [], open: V[] = [], colors: number[] = [], limbs: number[] = [], bends: number[] = [], at: number[] = [], index = [...faces];
  for (let i = 0; i < n; i++) {
    const k = part[i], p = mesh.rest[i];
    rest.push(stand(p, k)); open.push(place(k === WING || k === TAIL ? mesh.open[i] : p, k, true));
    colors.push(...paintOf(look, k, p, mesh.open[i])); limbs.push(k === SHIN || k === FOOT ? 4 : k); bends.push(k === HEAD || k === BODY ? neckAt(p) : 0); at.push(...p);
  }
  /** Small parts that the model lacks, each a rounded lump on the head. */
  const lump = (c: V, r: V, color: string, rows = 3, around = 6) => {
    const rgb = shades(color), first = rest.length;
    for (let j = 0; j <= rows; j++) for (let i = 0; i < around; i++) {
      const u = (j / rows - 0.5) * Math.PI, v = (i / around) * Math.PI * 2, d: V = [r[0] * Math.cos(u) * Math.cos(v) * h, r[1] * Math.cos(u) * Math.sin(v) * h, r[2] * Math.sin(u) * h];
      for (const [into, air] of [[rest, false], [open, true]] as const) { const q = air ? skull(c, true, false) : stand(c, HEAD, false); into.push([q[0] + d[0], q[1] + d[1], q[2] + d[2]]); }
      colors.push(...rgb); limbs.push(HEAD); bends.push(1); at.push(c[0] + d[0] / h, c[1] + d[1] / h, c[2] + d[2] / h);
      if (j < rows) { const a = first + j * around + i, e = first + j * around + ((i + 1) % around); index.push(a, e, a + around, e, e + around, a + around); }
    }
  };
  const eye = look.eye ?? 1;
  if (look.owl) {
    // An owl's face is two round dishes of feathers around its eyes.
    const c = look.paint, face = c.face ?? c.brow ?? c.throat ?? c.breast ?? c.body, rim = c.crown ?? c.head ?? c.body;
    const on = (y: number) => NECK[1] + y / (look.flat ?? 1);
    lump([0, on(0.5), 3.95], [1.7, 1.15, 1.6], rim, plain ? 3 : 6, plain ? 6 : 12);
    for (const e of [-1, 1]) { lump([e * 0.64, on(1.15), 3.8], [1.02, 0.62, 1.24], rim, plain ? 2 : 5, plain ? 5 : 10); lump([e * 0.62, on(1.2), 3.8], [0.86, 0.72, 1.06], face, plain ? 2 : 5, plain ? 5 : 10); }
    lump([0, on(1.72), 3.45], [0.17, 0.3, 0.42], c.beak, 3, 6);
  }
  if (!plain || look.owl) for (const e of [-1, 1]) {
    const c: V = look.owl ? [e * 0.62, NECK[1] + 1.88 / (look.flat ?? 1), 4] : [e * 1.12, 5.8, 4.05];
    if (look.ring) lump([c[0] * 0.98, c[1], c[2]], [0.16, 0.34 * eye, 0.34 * eye], look.ring, plain ? 2 : 3, plain ? 4 : 7);
    if (look.owl) { lump(c, [0.36 * eye, 0.16, 0.36 * eye], look.paint.iris ?? "#1a1512", 3, 7); lump([c[0], c[1] + 0.12 / (look.flat ?? 1), c[2]], [0.2 * eye, 0.1, 0.2 * eye], "#0b0a0a", 2, 6); }
    else { if (look.paint.iris) lump(c, [0.15, 0.27 * eye, 0.27 * eye], look.paint.iris); lump([c[0] * 1.05, c[1], c[2]], [0.13, 0.18 * eye, 0.18 * eye], "#0b0a0a"); }
  }
  if (look.comb) {
    for (let i = 0; i < 5; i++) lump([0, 6.5 - i * 0.42, 5 + 0.25 * Math.sin((i + 1) * 0.6)], [0.09, 0.32, 0.5 * look.comb * (1 - 0.1 * i)], "#b3261c", 3, 5);
    for (const e of [-1, 1]) lump([e * 0.3, 6.3, 2.5], [0.12, 0.25, 0.55 * look.comb], "#b3261c", 3, 5);
  }
  // A crest rises from the whole crown and points back.
  if (look.crest) for (let i = 0; i < 6; i++) { const t = i / 5; lump([0, 6 - t * 1.9, 4.6 + t * look.crest * 0.55], [0.7 * (1 - t * 0.6), 0.75 * (1 - t * 0.45), 0.55 + t * look.crest * 0.75], look.paint.crest ?? look.paint.crown ?? look.paint.head ?? look.paint.body, 3, plain ? 5 : 7); }
  if (look.ears) for (const e of [-1, 1]) lump([e * 1.05, 5.7, 5.2], [0.24, 0.24, look.ears], look.paint.crown ?? look.paint.head ?? look.paint.body, 3, 5);

  // Its feet stand on the ground at the middle of the picture. In the air its middle is its chest.
  const feet = rest.filter((_, i) => limbs[i] === 4), low = Math.min(...(feet.length ? feet : rest).map((q) => q[2])), back = feet.length ? feet.reduce((s, q) => s + q[1], 0) / feet.length : 0, chest = trunk([0, 0, 0.5]);
  const scene = (list: V[], y: number, z: number) => new THREE.Float32BufferAttribute(list.flatMap((q) => [q[0] / 100, (q[2] - z) / 100, -(q[1] - y) / 100]), 3);
  const geometry = new THREE.BufferGeometry().setIndex(index), normalsOf = (position: THREE.BufferAttribute) => { const g = new THREE.BufferGeometry().setIndex(index).setAttribute("position", position); g.computeVertexNormals(); return g.getAttribute("normal"); };
  const position = scene(rest, back, low), aOpen = scene(open, chest[1], chest[2]);
  geometry.setAttribute("position", position).setAttribute("normal", normalsOf(position)).setAttribute("aOpen", aOpen).setAttribute("aFan", normalsOf(aOpen));
  geometry.setAttribute("aColor", new THREE.Float32BufferAttribute(colors, 3)).setAttribute("aLimb", new THREE.Float32BufferAttribute(limbs, 1)).setAttribute("aBend", new THREE.Float32BufferAttribute(bends, 1)).setAttribute("aAt", new THREE.Float32BufferAttribute(at, 3));
  const wrist = spread([WRIST, 4, 2.7]), end = spread([REACH, 4, 2.7]), o = trunk(SHOULDER), ys = rest.map((q) => q[1]), at0 = (q: V): [number, number] => [(q[2] - low) / 100, -(q[1] - back) / 100];
  const root = at0(upright(trunk(NECK), NECK, HEAD)), hip = at0(HIP);
  // How far it bends until its bill touches the ground. bird-paint.ts turns the neck and then the body the same way.
  let bill = 0; for (let i = 0; i < n; i++) if (part[i] === HEAD && mesh.rest[i][1] > mesh.rest[bill][1]) bill = i;
  const swung = ([y, z]: number[], [oy, oz]: number[], a: number) => { const s = Math.sin(-a), c = Math.cos(-a); return [oy + (y - oy) * c - (z - oz) * s, oz + (y - oy) * s + (z - oz) * c]; };
  // A short neck can't turn as far, so its body tips more.
  const most = neck > 1.2 * b ? 1.7 : 0.75, bent = (k: number): [number, number] => [Math.min(most, k * 1.1), Math.min(1.05, k * 0.6)], high = ([a, c]: [number, number]) => swung(swung(at0(rest[bill]), root, a), hip, c)[0];
  let bend = bent(0.3); for (let k = 0.35; k < 1.9 && high(bend) > 0.004; k += 0.05) bend = bent(k);
  return { geometry, measures: { shoulder: o[0] / 100, wrist: wrist[0] / 100, tip: end[0] / 100, high: (o[2] - chest[2]) / 100, tall: (Math.max(...rest.map((q) => q[2])) - low) / 100, belly: (Math.min(...rest.filter((_, i) => limbs[i] === 0).map((q) => q[2])) - low) / 100, long: (Math.max(...ys) - Math.min(...ys)) / 100, neck: root, hip, bend } };
}

const cache = new Map<string, V>();
const shades = (color: string): V => { let c = cache.get(color); if (!c) { const k = new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace); cache.set(color, (c = [k.r, k.g, k.b])); } return c; };

/** The color of a corner, from where it is on the model. */
function paintOf(look: Look, part: number, p: V, o: V): V {
  const c = look.paint, body = c.body, wing = c.wing ?? body, head = c.head ?? body, breast = c.breast ?? body, back = c.back ?? wing, [px, y, z] = p, x = Math.abs(px);
  const pick = () => {
    if (part === SHIN || part === FOOT) return c.legs;
    if (part === TAIL) {
      const t = (-6.4 - y) / 5.2, side = Math.abs(o[0]) / 5;
      if (c.tailTip && t > 0.8) return c.tailTip;
      if (c.tailEdge && side > 0.72) return c.tailEdge;
      return c.tail ?? wing;
    }
    if (part === WING) {
      const out = (Math.abs(o[0]) - 2.7) / 13.45, behind = 5.2 - o[1];
      if (c.patch && out > 0.42 && out < 0.72 && behind > 0.6 && behind < 3.6) return c.patch;
      if (c.bar && out < 0.45 && ((behind > 2.7 && behind < 3.9) || behind > 6.2)) return c.bar;
      if (c.tipSpot && out > 0.93) return c.tipSpot;
      if (out > (look.tipsFrom ?? 0.62)) return c.tips ?? wing;
      if (behind < 2.6 && out < 0.55) return c.coverts ?? wing;
      return c.flight ?? wing;
    }
    const n = neckAt(p);
    if (part === HEAD || n > 0.55) {
      if (y > 6.5 && x < 0.75 && z < 4.15 && !look.owl) return c.bill && y > 7.6 ? c.bill : c.beak;
      if (c.brow && z > 4.25 && z < 4.75 && y > 4.6 && x > 0.5) return c.brow;
      if (c.mask && z > 3.5 && z < 4.45 && y > 4.7) return c.mask;
      if (z > 4.5 - Math.max(0, 5 - y) * 0.5 && !(z < 3.2)) return y < 4.9 && c.nape ? c.nape : (c.crown ?? head);
      if (c.cheek && z > 2.5 && z < 3.7 && y < 6 && x > 0.7) return c.cheek;
      // A long neck with a collar has only its throat in the throat's color.
      if (z < 2.9 && y > 4.2) return look.neck && look.neck > 1.5 && c.collar && y < 5.4 ? c.collar : (c.throat ?? head);
      return y < 4.9 && c.nape && z > 3 ? c.nape : head;
    }
    if (n > 0.12) return z > 2.6 ? (c.nape ?? (n > 0.3 ? head : back)) : n > 0.3 ? (c.collar ?? c.throat ?? breast) : (c.collar ?? breast);
    if (z > 1.5) return y < -4.5 ? (c.rump ?? back) : back;
    if (y < -5.2) return z > 0.6 ? (c.rump ?? back) : (c.vent ?? c.belly ?? breast);
    if (y > 1.2 && z > -2) return breast;
    return x > 2.2 && z > 0.4 ? (c.flank ?? c.belly ?? breast) : (c.belly ?? breast);
  };
  return shades(pick());
}
