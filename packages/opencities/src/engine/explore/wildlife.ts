import * as THREE from "three";
import { LOOKS } from "./bird-looks.ts";
import { birdPaint, LOW, squirrelPaint } from "./bird-paint.ts";
import { type Grass, type Land, type Place, seatsOf, type Spot, type Things, type Wires } from "./bird-seats.ts";
import { birdShape, type Measures } from "./bird-shape.ts";
import { away, birdDay, type Habit, habitOf, membersOf, pick, type Seat, staysOf, type Where } from "./bird-ways.ts";
import type { World } from "./collide.ts";
import type { Roads } from "./roads.ts";
import { SQUIRRELS, squirrelShape } from "./squirrel.ts";
import PLACES from "./wildlife-places.json" with { type: "json" };

/** Which animals live in a place: birds by how often people see them there, and its squirrel. */
export type Animals = { birds: [id: string, seen: number][]; squirrel?: keyof typeof SQUIRRELS };
export function animalsOf(place: string): Animals | null {
  const found = (PLACES as Record<string, { birds: string; squirrel?: string }>)[place];
  return found ? { birds: found.birds.split(" ").map((b) => { const [id, n] = b.split(":"); return [id, Number(n)] as [string, number]; }).filter(([id]) => id === "chicken" || id in LOOKS), squirrel: found.squirrel as Animals["squirrel"] } : null;
}
/** Someone or something that birds keep away from, in the scene's meters and meters per second. */
export type Scare = Spot & { r?: number; speed?: number };

/** Birds are given up beyond this many meters, and drawn in full up to `CLOSE`. Those in the sky are seen from farther. */
const GONE = 115, SKY = 260, CLOSE = 15;
/** A bird is a few pixels tall this many meters away, so nobody sees it appear there. */
const TINY = 65;
const LOW_SEATS = new Set(["ground", "lawn", "shore", "water"]);
/** Above this many meters over the ground, someone sees no animals, so nothing moves. */
const ALOFT = 120;

type Bird = Spot & {
  id: string; how: "stand" | "fly" | "wheel"; yaw: number; pitch: number; bank: number; fold: number; beat: number; look: number; down: number; hop: number; seed: number; /** How far it rests on its belly, from 0 to 1, and how high the grass under it lifts it. */ sits: number; lift: number;
  /** Where it came down and what that is. */ home: Place; seat: Seat;
  /** Where it is walking to, and the seconds until it does something else. */ aim: Spot | null; rest: number; eats: boolean;
  /** Its way through the air: from, to, the speeds at both ends, how long and how far along. */ from: Spot; to: Spot; out: Spot; in: Spot; secs: number; t: number; /** How far it has gone around somebody in its way, to the east and the south. */ dx: number; dz: number;
  /** Its speed while circling. */ vx: number; vy: number; vz: number;
};
type Flock = { id: string; habit: Habit; birds: Bird[]; on: boolean; wait: number; /** Seconds until it moves on by itself. */ stay: number; /** The circle it flies, while `left` seconds remain. */ ring: { x: number; y: number; z: number; r: number; way: number; at: number }; left: number; /** Flies off for good. */ gone: boolean; /** When it was last frightened, for birds that would rather run. */ fled: number; slot: "land" | "sky" | "night" };
type Squirrel = Spot & { on: boolean; yaw: number; hop: number; go: number; wait: number; up: number; flee: boolean; seed: number; tree: { x: number; z: number; r: number; tall: number } };

const TAU = Math.PI * 2, spot = (x = 0, y = 0, z = 0): Spot => ({ x, y, z }), between = (a: number, b: number) => a + Math.random() * (b - a), clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** The short way from one direction to another. */
const turned = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
/** Someone who faces `yaw` looks toward -sin, -cos. */
const toward = (dx: number, dz: number) => Math.atan2(-dx, -dz);

/** A smooth way from one spot to another, which leaves and arrives at the speeds it is given. */
export function along({ from: a, to: b, out: u, in: v, secs: s }: Pick<Bird, "from" | "to" | "out" | "in" | "secs">, t: number, into: Spot) {
  const t2 = t * t, t3 = t2 * t, p = 2 * t3 - 3 * t2 + 1, q = (t3 - 2 * t2 + t) * s, r = 3 * t2 - 2 * t3, w = (t3 - t2) * s;
  into.x = p * a.x + q * u.x + r * b.x + w * v.x; into.y = p * a.y + q * u.y + r * b.y + w * v.y; into.z = p * a.z + q * u.z + r * b.z + w * v.z;
  return into;
}

/** Lower than any animal, for one that isn't in the water. */
const DRY = -1e5;
/** Many of one animal, drawn at once. */
function many(scene: THREE.Scene, geometry: THREE.BufferGeometry, material: THREE.Material, most: number, order = 10) {
  const go = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4), water = new THREE.InstancedBufferAttribute(new Float32Array(most), 1), mesh = new THREE.InstancedMesh(geometry.setAttribute("aGo", go).setAttribute("aWater", water), material, most);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most * 3).fill(1), 3);
  mesh.frustumCulled = false; mesh.renderOrder = order; mesh.count = 0; mesh.visible = false;
  scene.add(mesh);
  return {
    /** False while the stage still gets it ready, out of sight. */
    get ready() { return mesh.parent?.visible !== false; },
    begin() { mesh.count = 0; },
    add(matrix: THREE.Matrix4, x: number, y: number, z: number, w: number, coat?: number[], /** The height of the water it swims in. */ swims = DRY) {
      if (mesh.count >= most) return;
      mesh.setMatrixAt(mesh.count, matrix); go.setXYZW(mesh.count, x, y, z, w); water.setX(mesh.count, swims);
      if (coat) mesh.instanceColor!.setXYZ(mesh.count, coat[0], coat[1], coat[2]);
      mesh.count++;
    },
    done() { mesh.visible = mesh.count > 0; if (mesh.visible) for (const a of [mesh.instanceMatrix, go, water, mesh.instanceColor!]) a.needsUpdate = true; },
    dispose() { mesh.removeFromParent(); geometry.dispose(); mesh.dispose(); },
  };
}

/** The soft dark patch under an animal, which also shows how high it flies. */
const patch = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
  vertexShader: "attribute vec4 aGo; varying vec2 vAt; varying float vDark; void main() { vAt = position.xz * 2.0; vDark = aGo.x; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
  fragmentShader: "varying vec2 vAt; varying float vDark; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, vDark * (1.0 - smoothstep(0.25, 1.0, length(vAt)))); }" });

/** Birds and squirrels around someone who roams. Each visitor sees their own, so nothing is sent to anybody. `small` is for phones. */
export function wildlifeOf(scene: THREE.Scene, world: Pick<World, "ground" | "floor" | "push" | "bridge" | "brim">, roads: Pick<Roads, "edge">, things: Things, uniforms: Record<string, THREE.IUniform>, land: Land, small: boolean, animals: Animals, grass?: Grass, /** How high the blades of a lawn stand over a spot. */ turf: (x: number, z: number) => number = () => 0, /** Where the place is, and the time of the year that the visitor chose, as "03-22". Null or "" is today. Birds that fly south are away in winter. */ calendar?: { where?: Where; day: () => string | null }, wires?: Wires) {
  const seats = seatsOf(world, roads, things, land, grass, wires), materials: THREE.Material[] = [], own = <T extends THREE.Material>(m: T) => { materials.push(m); return m; };
  let read = false, built = false;

  const birds = animals.birds.map(([id, n]) => { const way = id === "chicken" ? "chicken" : LOOKS[id].way; return { id, n, habit: habitOf(id, way), way }; });
  const stays = staysOf(calendar?.where), today = () => birdDay(calendar?.day());
  let day = stays.size ? today() : "";
  /** The birds that may turn up for one kind of flock, by day or by night, now or at any time of the year. */
  const may = (slot: Flock["slot"], night: boolean, always = false) => birds.filter(({ id, habit, way }) => (always || !away(stays, id, day)) && (slot === "sky" ? Boolean(habit.sky) && !night : slot === "night" ? way === "owl" && (night || habit.out === "both") : !habit.sky && way !== "owl" && (!night || habit.out === "both"))).map(({ id, n }) => [id, n] as const);
  const listed = (always = false) => [false, true].map((night) => ({ land: may("land", night, always), sky: may("sky", night, always), night: may("night", night, always) }));
  let lists = listed();
  /** Birds that gather where people see them, and birds of the water. Without these, small birds high in the trees would take most of the turns. */
  const some = (which: (h: Habit) => boolean) => lists.map(({ land }) => land.filter(([id]) => which(birds.find((b) => b.id === id)!.habit)));
  const sorted = () => [some(({ many: [least, most], seats: { ground = 0, lawn = 0, tree = 0 } }) => most > 2 && ground + lawn > tree && least > 0), some(({ seats: { water = 0, shore = 0 } }) => water + shore > 4)] as const;
  let [crowds, swimmers] = sorted();
  const wetNear = () => Array.from({ length: 10 }, (_, i) => seats.wet(me.x + Math.sin(i * 2.4) * (15 + i * 7), me.z + Math.cos(i * 2.4) * (15 + i * 7))).some(Boolean);

  type Row = { measures: Measures; paint: THREE.Material; far: ReturnType<typeof many>; near?: ReturnType<typeof many> };
  const rows = new Map<string, Row>();
  /** A kind's shapes are made when the first of them turns up, one in each frame. */
  const rowOf = (id: string): Row | null => {
    const had = rows.get(id);
    if (had || built) return had ?? null;
    built = true;
    const { geometry, measures } = birdShape(id, LOOKS[id], true), paint = own(birdPaint(LOOKS[id], measures, uniforms)), row = { measures, paint, far: many(scene, geometry, paint, small ? 24 : 48) };
    rows.set(id, row);
    return row;
  };
  const nearOf = (id: string, row: Row) => { if (!row.near && !built) { built = true; row.near = many(scene, birdShape(id, LOOKS[id], false).geometry, row.paint, small ? 8 : 20); } return row.near?.ready ? row.near : row.far; };

  /** Every bird of the year, so that a flock is ready for those who come back in spring. */
  const year = stays.size ? listed(true) : lists;
  const flock = (slot: Flock["slot"], i: number): Flock => ({ id: "", habit: null!, birds: [], on: false, wait: i * 0.05, stay: 0, ring: { x: 0, y: 0, z: 0, r: 20, way: 1, at: 0 }, left: 0, gone: false, fled: -99, slot });
  const flocks = [...Array.from({ length: small ? 8 : 17 }, (_, i) => flock("land", i)), ...Array.from({ length: small ? 1 : 3 }, (_, i) => flock("sky", i)), ...Array.from({ length: small ? 1 : 2 }, (_, i) => flock("night", i))].filter(({ slot }) => year[0][slot].length || year[1][slot].length);
  const squirrels: Squirrel[] = animals.squirrel ? Array.from({ length: small ? 3 : 7 }, () => ({ ...spot(), on: false, yaw: 0, hop: 0, go: 0, wait: 0, up: 0, flee: false, seed: Math.random(), tree: { x: 0, z: 0, r: 0.2, tall: 5 } })) : [];
  const nuts = animals.squirrel && many(scene, squirrelShape(SQUIRRELS[animals.squirrel]), own(squirrelPaint(uniforms)), squirrels.length);
  const shadows = many(scene, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), own(patch()), small ? 60 : 140, 12);

  const pose = new THREE.Object3D(), frustum = new THREE.Frustum(), view = new THREE.Matrix4(), ball = new THREE.Sphere(), test = spot();
  pose.rotation.order = "YXZ";
  let time = 0, tick = 0, seen = 0, scares: readonly Scare[] = [], me: Spot = spot();
  const inView = (x: number, y: number, z: number, r = 1) => { ball.center.set(x, y, z); ball.radius = r; return frustum.intersectsSphere(ball); };
  /** How far to a side the picture reaches: a phone held upright shows less. */
  const side = small ? 0.3 : 0.6;
  /** Which way someone looks, and how fast they go. */
  let ahead = 0, pace = 0, calls = false;
  /** The meters left to whoever is nearest. Someone who comes fast counts as nearer, by up to 12 times `early` meters. */
  let from: Scare | null = null;
  const room = (b: Spot, early = 0.45) => {
    let least = Infinity; from = null;
    for (const s of scares) { const d = Math.hypot(b.x - s.x, b.z - s.z, (b.y - s.y) * 0.8) - (s.r ?? 0.3) - Math.min(12, s.speed ?? 1.4) * early; if (d < least) { least = d; from = s; } }
    return least;
  };
  /** Birds that fly up let people come nearer than those that run, or nobody would see them up close: an avatar walks at 16 m/s. */
  const notice = (h: Habit) => (h.runs ? 0.45 : 0.2);
  const taken = (p: Spot) => flocks.some((l) => l.on && l.birds.some((b) => Math.abs(b.home.x - p.x) < 0.3 && Math.abs(b.home.z - p.z) < 0.3 && Math.abs(b.home.y - p.y) < 1));

  /** From someone toward a bird, and on. */
  const beyond = (b: Spot, away: Spot) => Math.atan2(b.x - away.x, b.z - away.z);
  /** Somewhere for a flock between two distances from someone. `hidden` asks for a spot out of sight, and `high` for one off the ground. */
  const landing = (id: string, habit: Habit, count: number, near: number, far: number, hidden: boolean, high = false, /** The way to look, such as away from somebody, and how far to both sides. */ off?: number, aside = 1.2, /** Only on the ground or on water. */ low = false): { places: Place[]; seat: Seat } | null => {
    const options = Object.entries(habit.seats).filter(([s]) => !low || LOW_SEATS.has(s)).map(([s, n]) => [s as Seat, high && (s === "roof" || s === "tree" || s === "lamp") ? n * 3 : n] as const);
    if (!low && habit.wire && wires?.(me.x, me.z, Math.max(45, far)).length) options.push(["wire", habit.wire * (uniforms.uNight.value > 0.28 ? 3 : 1)]);
    const seat = pick(options), wide = rows.get(id)?.measures.tip ?? 0.3;
    if (!seat) return null;
    // Water and its edges are rare, so it looks for them in more spots.
    for (let k = seat === "shore" || seat === "water" ? 10 : low ? 9 : seat === "lawn" ? 4 : 2; k > 0; k--) {
      // More of them close by than an even spread would give.
      // In front of someone, first to one side or the other: the camera is behind them, and they hide what is straight ahead. From a narrow sidewalk, that is across the street.
      const a = off === undefined ? Math.random() * TAU : off + (low && k > 1 ? (Math.random() < 0.5 ? -1 : 1) * between(0.2, aside) : between(-aside, aside)), d = low && k > 1 && k < 6 ? between(far, far * 2) : between(near, far), places = seats.find(seat, me.x + Math.sin(a) * d, me.z + Math.cos(a) * d, count, wide, taken);
      if (!places || places.some((p) => room(p) < habit.shy + 2) || (hidden && d < TINY && places.some((p) => inView(p.x, p.y, p.z, 1.5)))) continue;
      return { places, seat: places[0].stem ? "stem" : seat };
    }
    return null;
  };
  const sit = (b: Bird, p: Place, seat: Seat) => { b.home = p; b.seat = seat; b.aim = null; b.rest = between(0.2, 3); };

  /** Sends birds to the spots of a place. Where there are fewer, the others look for one of their own, so no two share one. */
  const settle = (l: Flock, some: Bird[], place: { places: Place[]; seat: Seat }, away: Spot | null, late: (b: Bird) => number) => some.map((b, i) => {
    const own = i < place.places.length ? { ...place, at: place.places[i] } : (() => { const other = landing(l.id, l.habit, 1, 5, 70, false, false, away ? beyond(b, away) : undefined); return other && { ...other, at: other.places[0] }; })();
    return own ? go(b, own.at, own.seat, l.habit.fast, away, late(b)) : false;
  }).some(Boolean);

  /** Whether a bird can fly this way without going through a house. */
  const open = (b: Pick<Bird, "from" | "to" | "out" | "in" | "secs">) => {
    // At both ends it may brush the roof that it sits on.
    const n = clamp(Math.ceil(Math.hypot(b.to.x - b.from.x, b.to.z - b.from.z) / 1.5), 12, 48);
    for (let i = 1; i < n; i++) { along(b, i / n, test); if (seats.under(test.x, test.y + 400, test.z) > test.y - (Math.min(Math.hypot(test.x - b.from.x, test.z - b.from.z), Math.hypot(test.x - b.to.x, test.z - b.to.z)) < 1.2 ? -0.3 : 0.2)) return false; }
    return true;
  };
  const speedOf = (b: Bird) => { if (b.how === "wheel") return spot(b.vx, b.vy, b.vz); if (b.how !== "fly" || b.t <= 0) return spot(); const e = 0.02, a = along(b, Math.max(0, b.t - e), spot()), c = along(b, b.t, spot()), s = Math.min(b.t, e) * b.secs || 1; return spot((c.x - a.x) / s, (c.y - a.y) / s, (c.z - a.z) / s); };
  /** Off the ground, away from whoever came too near but also on its way. */
  const leap = (b: Bird, to: Spot, away: Spot | null, up: number): Spot => {
    const d = Math.hypot(to.x - b.x, to.z - b.z) || 1, ax = away ? b.x - away.x : to.x - b.x, az = away ? b.z - away.z : to.z - b.z, a = Math.hypot(ax, az) || 1;
    return spot((ax / a) * 3.5 + ((to.x - b.x) / d) * 4, up, (az / a) * 3.5 + ((to.z - b.z) / d) * 4);
  };
  const send = (b: Bird, plan: Pick<Bird, "from" | "to" | "out" | "in" | "secs">, late: number) => { const standing = b.how === "stand"; Object.assign(b, plan, { how: "fly", t: standing ? -late / plan.secs : 0, dx: 0, dz: 0, aim: null }); };
  /** Sends a bird off to a place. */
  const go = (b: Bird, to: Place, seat: Seat, fast: number, away: Spot | null, late: number) => {
    const d = Math.hypot(to.x - b.x, to.z - b.z), rise = to.y - b.y, u = 1 / (d || 1), v = Math.min(3, fast * 0.3);
    // Down onto the ground, and up from below onto a perch.
    const plan = { from: spot(b.x, b.y, b.z), to, secs: Math.max(1.1, (d + Math.abs(rise) * 0.8) / fast * 1.15), out: b.how === "stand" ? leap(b, to, away, clamp(3.5 + d * 0.05 + rise * 0.25, 2.5, 8)) : speedOf(b), in: spot((to.x - b.x) * u * v, seat === "ground" || seat === "lawn" || seat === "shore" ? -1.8 : seat === "water" ? -0.8 : seat === "roof" ? -0.6 : 0.7, (to.z - b.z) * u * v) };
    // Frightened in the air, it beats its way up again.
    if (away && b.how === "fly") plan.out.y = Math.max(plan.out.y, 4.5);
    if (!open(plan)) return false;
    send(b, plan, late); sit(b, to, seat);
    return true;
  };
  /** The height that clears every roof on a circle, or null where towers leave no room for it. */
  const over = (x: number, z: number, r: number) => {
    const base = world.ground(x, z); let top = base + 9;
    for (let i = 0; i < 12; i++) for (const k of [0.5, 1]) top = Math.max(top, world.floor(x + Math.sin(i * 0.5236) * r * k, base + 900, z + Math.cos(i * 0.5236) * r * k));
    return top - base > 60 ? null : top;
  };
  /** Sends the whole flock up into a circle over the roofs. */
  const wheel = (l: Flock, away: Scare | null) => {
    const c = l.birds[0], r = between(15, 26), a = Math.random() * TAU, x = c.x + Math.sin(a) * r * 0.6, z = c.z + Math.cos(a) * r * 0.6, top = over(x, z, r + 5);
    if (top === null) return false;
    const { fast } = l.habit, ring = { x, y: top + between(6, 11), z, r, way: Math.random() < 0.5 ? 1 : -1, at: Math.atan2(c.x - x, c.z - z) }, turn = (ring.way * fast) / r, secs = Math.max(2.2, (ring.y - c.y) / 5), end = ring.at + turn * secs;
    const plans = l.birds.map((b) => ({ b, plan: { from: spot(b.x, b.y, b.z), to: spot(x + Math.sin(end) * r + between(-3, 3), ring.y + between(-1.5, 1.5), z + Math.cos(end) * r + between(-3, 3)), secs: secs * between(0.95, 1.1), out: b.how === "stand" ? leap(b, spot(x, 0, z), away, 5.5) : speedOf(b), in: spot(Math.cos(end) * r * turn, 0.4, -Math.sin(end) * r * turn) } }));
    if (!plans.every(({ plan }) => open(plan))) return false;
    for (const { b, plan } of plans) send(b, plan, lateness(b, away));
    l.ring = ring; ring.at = end; l.left = between(9, 24);
    return true;
  };
  /** The bird nearest to the fright goes first, and the others follow within a moment. */
  const lateness = (b: Bird, away: Scare | null) => {
    if (!away) return Math.random() * 1.2;
    const d = Math.max(0, Math.hypot(b.x - away.x, b.z - away.z) - 1);
    // In time for someone who runs through the middle of them.
    return Math.min(Math.min(0.5, d * 0.05) + Math.random() * 0.14, (d / Math.max(1, away.speed ?? 1.4)) * 0.6);
  };
  /** A short hop out of the way of someone who runs faster than a hen, to one side of them. */
  const aside = (b: Bird, l: Flock, away: Spot) => {
    const off = toward(b.x - away.x, b.z - away.z), side = Math.random() < 0.5 ? 1 : -1;
    for (const d of [3, 2]) for (const k of [1.5, -1.5, 1, -1, 2.1, -2.1]) {
      const to = stroll(b, l, off + k * side, d); if (!to) continue;
      const x = (to.x - b.x) / d, z = (to.z - b.z) / d, plan = { from: spot(b.x, b.y, b.z), to, secs: 0.6, out: spot(x * 7, 3.2, z * 7), in: spot(x * 2, -1.6, z * 2) };
      if (open(plan)) { send(b, plan, Math.random() * 0.04); sit(b, to, b.seat); return true; }
    }
    // Hemmed in, it flutters up where it is and lets them pass.
    const x = Math.sin(off), z = Math.cos(off), plan = { from: spot(b.x, b.y, b.z), to: { ...b.home, x: b.x, y: b.y, z: b.z }, secs: 0.9, out: spot(-x, 6, -z), in: spot(-x, -3, -z) };
    if (!open(plan)) return false;
    send(b, plan, 0); sit(b, plan.to, b.seat);
    return true;
  };
  /** Out of reach of someone who keeps after it: a hen onto a roof or into a tree, and other birds far away. */
  const escape = (b: Bird, l: Flock, away: Spot | null) => {
    for (let k = 0; k < 8; k++) {
      const a = away && k < 6 ? beyond(b, away) + between(-1.2, 1.2) : Math.random() * TAU, d = between(8, 40), hen = l.id === "chicken", perch: Seat = k % 2 ? "roof" : "tree", place = hen ? { places: seats.find(perch, b.x + Math.sin(a) * d, b.z + Math.cos(a) * d, 1, 0.3, taken) ?? [], seat: perch } : landing(l.id, l.habit, 1, 25, 70, false, false, away && k < 6 ? beyond(b, away) : undefined);
      if (place?.places.length && go(b, place.places[0], place.seat, l.habit.fast * (hen ? 1.3 : 1), away, 0)) return true;
    }
    return false;
  };
  /** Whether a flock, or more, is on the ground in front of someone, near enough to see it well. */
  const company = (most = 1) => flocks.filter((l) => l.on && l.slot === "land" && !l.gone && l.birds.some((b) => { const off = Math.abs(turned(ahead, Math.atan2(b.home.x - me.x, b.home.z - me.z))); return LOW_SEATS.has(b.seat) && Math.hypot(b.home.x - me.x, b.home.z - me.z) < 27 && off > 0.1 && off < side + 0.1; })).length >= most;
  /** Someone came too near, or it is time to look elsewhere. */
  const leave = (l: Flock, away: Scare | null) => {
    l.stay = between(25, 80);
    // Of those that would rather run, only the ones about to be stepped on fly, and not far.
    if (away && l.habit.runs) {
      // Someone who keeps after them drives them up onto a roof or into a tree, and the water's birds far away.
      const again = time - l.fled < 4; l.fled = time;
      if (again) for (const b of l.birds) if (b.how === "stand" && room(b) < l.habit.shy * 0.5) escape(b, l, away);
      const near = l.birds.filter((b) => b.how === "stand" && room(b) < l.habit.shy * 0.5), some = near.filter((b) => room(b) > -1.5 || !aside(b, l, away)), place = some.length ? [1, 2, 3].reduce<ReturnType<typeof landing>>((found) => found ?? landing(l.id, l.habit, some.length, 5, 22, false, false, beyond(some[0], away)), null) : null;
      if (place) settle(l, some, place, away, () => Math.random() * 0.04);
      // Nowhere to fly to, or no way there.
      for (const b of some) if (b.how === "stand") aside(b, l, away);
      return;
    }
    if (l.birds.length > 2 && Math.random() < l.habit.wheel && wheel(l, away)) return;
    // Not so far that nobody can follow them, and back to where someone stands still.
    const joins = !away && pace < 2 && !company();
    for (let k = 0; k < 4; k++) {
      const place = joins && k < 2 ? landing(l.id, l.habit, l.birds.length, 5, 13, false, false, ahead, side, true) : landing(l.id, l.habit, l.birds.length, away ? 12 : 8, away ? 45 : 40, false, Boolean(away), away && k < 3 ? beyond(l.birds[0], away) : undefined);
      if (!place) continue;
      if (settle(l, l.birds, place, away, (b) => lateness(b, away))) return;
    }
    if (!away) return;
    // Nowhere to go nearby, so they fly off over the roofs.
    const off = toward(l.birds[0].x - away.x, l.birds[0].z - away.z), { fast } = l.habit;
    for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) {
      const a = off + turn, plans = l.birds.filter((b) => b.how === "stand").map((b) => { const to = spot(b.x - Math.sin(a) * 110, b.y + between(38, 50), b.z - Math.cos(a) * 110); return { b, plan: { from: spot(b.x, b.y, b.z), to, secs: 115 / fast, out: leap(b, to, away, 7), in: spot(-Math.sin(a) * fast, 0, -Math.cos(a) * fast) } }; });
      if (!plans.every(({ plan }) => open(plan))) continue;
      for (const { b, plan } of plans) send(b, plan, lateness(b, away));
      l.gone = true;
      return;
    }
  };

  const hatch = (id: string, count: number) => membersOf(id, count).map((look): Bird => ({ ...spot(), id: look, how: "stand", yaw: Math.random() * TAU, pitch: 0, bank: 0, fold: 1, beat: Math.random() * TAU, look: 0, down: 0, hop: 0, seed: Math.random(), sits: 0, lift: 0, home: spot(), seat: "ground", aim: null, rest: 0, eats: false, from: spot(), to: spot(), out: spot(), in: spot(), secs: 1, t: 0, dx: 0, dz: 0, vx: 0, vy: 0, vz: 0 }));
  /** A new flock, already there at first, and later only where nobody sees it appear. */
  const appear = (l: Flock, night: boolean) => {
    const early = seen < 5;
    l.wait = early ? 0.08 : 0.5;
    if (!l.birds.length) {
      const n = night ? 1 : 0, turn = flocks.indexOf(l) % 4, fit = l.slot !== "land" ? [] : turn === 1 && wetNear() ? swimmers[n] : turn < 3 ? crowds[n] : [];
      // Where hens walk the streets, one flock is nearly always theirs. By chance alone, a phone with its few flocks often had none.
      const hens = flocks.indexOf(l) === 3 && lists[n].land.some(([id, seen]) => id === "chicken" && seen >= 25) && !flocks.some((o) => o !== l && o.id === "chicken" && o.birds.length) && (early || Math.random() < 0.8);
      const id = hens ? "chicken" : pick(fit.length ? fit : lists[n][l.slot]);
      // A second flock of the same kind is common, and a third looks odd.
      if (id && flocks.filter((o) => o !== l && o.id === id && o.birds.length).length > 1 && Math.random() < 0.8) return;
      if (!id) { l.wait = 3; return; }
      l.id = id; l.habit = habitOf(id, id === "chicken" ? "chicken" : LOOKS[id].way);
      l.birds = hatch(id, Math.round(between(l.habit.many[0], l.habit.many[1]) * (small ? 0.7 : 1)) || 1);
    }
    // Their shapes come first, one in each frame.
    for (const b of l.birds) if (!rowOf(b.id)) { l.wait = 0; return; }
    const { habit, birds } = l;
    if (habit.sky) {
      const soars = habit.glide > 0.9, a = Math.random() * TAU, d = between(20, soars ? 120 : 60), r = soars ? between(16, 34) : between(12, 24), x = me.x + Math.sin(a) * d, z = me.z + Math.cos(a) * d, top = over(x, z, r + 6), way = Math.random() < 0.5 ? 1 : -1;
      if (top === null) { l.birds = []; return; }
      const y = top + (soars ? between(18, 60) : between(4, 12));
      if (!early && inView(x, y, z, r)) return;
      l.ring = { x, y, z, r, way, at: Math.random() * TAU };
      for (const b of birds) { const s = Math.random() * TAU; Object.assign(b, { how: "wheel", x: x + Math.sin(s) * r, y: y + between(-3, 3), z: z + Math.cos(s) * r, vx: Math.cos(s) * habit.fast * way, vy: 0, vz: -Math.sin(s) * habit.fast * way, fold: 0, yaw: toward(Math.cos(s) * way, -Math.sin(s) * way) }); }
      l.on = true; l.wait = 0; l.left = Infinity; l.gone = false;
      return;
    }
    // The first few are on the ground in front of whoever arrives. Later more turn up ahead of someone who walks, or they would only ever pass the same ones.
    const i = flocks.indexOf(l), first = early && (l.id === "chicken" || (i < 5 && !company(2)));
    const place = first ? landing(l.id, habit, birds.length, 5, 13, false, false, ahead, side, true) : early ? landing(l.id, habit, birds.length, 5, 40, false) : pace > 4 && i % 2 ? landing(l.id, habit, birds.length, TINY, 95, true, false, ahead, 0.5) : landing(l.id, habit, birds.length, 24, 80, true);
    // Another kind may like it better here.
    if (!place) { if (Math.random() < 0.34) l.birds = []; return; }
    birds.length = Math.min(birds.length, place.places.length);
    birds.forEach((b, i) => { const p = place.places[i]; Object.assign(b, { how: "stand", x: p.x, y: p.y, z: p.z, yaw: p.yaw ?? Math.random() * TAU, pitch: 0, bank: 0, fold: 1, down: 0 }); sit(b, p, place.seat); });
    l.on = true; l.wait = 0; l.left = 0; l.gone = false; l.stay = between(15, 90);
  };

  const flockStep = (l: Flock, dt: number, night: boolean) => {
    const { habit, birds } = l, first = birds[0], far = Math.hypot(first.x - me.x, first.z - me.z), sleeps = night ? habit.out === undefined : habit.out === "night";
    if (far > (habit.sky ? SKY : GONE) || (l.gone && first.t > 0.97) || (sleeps && (far > 60 || !inView(first.x, first.y, first.z, 4)))) { l.on = false; l.birds = []; l.wait = between(0.5, 4); return; }
    if (wires && birds.some((b) => b.how === "stand" && b.home.present?.() === false)) {
      leave(l, null);
      if (birds.some((b) => b.how === "stand" && b.seat === "wire")) { l.on = false; l.birds = []; l.wait = 0.5; return; }
    }
    if (l.left > 0) {
      l.left -= dt; l.ring.at += ((l.ring.way * habit.fast) / l.ring.r) * dt;
      if (l.left <= 0) {
        // Down again, together, when there is a good spot.
        const place = landing(l.id, habit, birds.length, 6, 80, false);
        if (!place || !settle(l, birds, place, null, () => 0)) l.left = 0.2;
        else l.stay = between(20, 80);
      }
    }
    let scare: Scare | null = null, near = Infinity;
    for (const b of birds) if (b.how === "stand") { const d = room(b, notice(habit)); if (d < near) near = d; if (d < (habit.runs ? habit.shy * 0.35 : habit.shy * (0.8 + 0.4 * b.seed))) scare = from; }
    l.wait = Math.max(0, l.wait - dt);
    // When there was nowhere to go, they look again a moment later.
    if (scare) { if (!l.wait) { l.wait = 0.3; leave(l, scare); if (habit.runs && birds.some((b) => b.how === "stand" && room(b) < 0)) l.wait = 0.05; } }
    // Nobody near someone who stands still: a flock that likes the ground comes over soon.
    else if (birds.every((b) => b.how === "stand") && (l.stay -= dt * (calls && (habit.seats.ground ?? 0) + (habit.seats.lawn ?? 0) >= 5 && !habit.runs ? 12 : 1)) < 0) { if (habit.runs && Math.random() < 0.7) l.stay = 40; else leave(l, null); }
    // Never down onto someone who is there by now.
    if (l.left <= 0 && !l.gone) for (const [i, b] of birds.entries()) if ((tick + i) % 6 === 0 && b.how === "fly" && b.t > 0.35 && b.y - b.to.y < 2.5 && (b.seat === "ground" || b.seat === "lawn" || b.seat === "shore") && room(b.to) < 0.5 && from) escape(b, l, from);
    if (birds.some((b) => b.how === "wheel")) fly(l, dt);
    for (const b of birds) if (b.how !== "wheel") b.how === "stand" || b.t < 0 ? stand(b, l, dt) : glide(b, l, dt);
  };

  /** Circling together: each bird follows the circle, keeps up with the others and keeps its distance from them. After Craig Reynolds's boids. */
  const fly = (l: Flock, dt: number) => {
    const { ring, habit: { fast, sky, glide: glides } } = l, all = l.birds.filter((b) => b.how === "wheel"), n = all.length, soars = glides > 0.9, loose = sky && !soars;
    let cx = 0, cy = 0, cz = 0, ux = 0, uz = 0;
    for (const b of all) { cx += b.x / n; cy += b.y / n; cz += b.z / n; ux += b.vx / n; uz += b.vz / n; }
    for (const b of all) {
      const a = loose ? ring.at * (0.8 + b.seed * 0.5) + b.seed * TAU : ring.at + (soars ? b.seed * 4 : 0), r = ring.r * (loose ? 0.6 + 0.5 * Math.sin(time * 0.31 + b.seed * 40) : 1);
      const tx = ring.x + Math.sin(a) * r, ty = ring.y + (loose ? Math.sin(time * 0.6 + b.seed * 30) * 5 : Math.sin(ring.at * 1.7) * 1.6), tz = ring.z + Math.cos(a) * r;
      let ax = (tx - b.x) * 0.9, ay = (ty - b.y) * 1.1, az = (tz - b.z) * 0.9;
      if (!loose && !soars) { ax += (cx - b.x) * 0.5 + (ux - b.vx) * 0.9; az += (cz - b.z) * 0.5 + (uz - b.vz) * 0.9; ay += (cy - b.y) * 0.3; }
      const apart = 0.9 + 2.4 * (rows.get(b.id)?.measures.tip ?? 0.3);
      for (const o of all) if (o !== b) { const x = b.x - o.x, y = b.y - o.y, z = b.z - o.z, d = Math.hypot(x, y, z); if (d < apart && d > 0.01) { const k = (apart - d) * 9 / d; ax += x * k; ay += y * k; az += z * k; } }
      ax += Math.sin(time * 1.3 + b.seed * 90) * 2; az += Math.cos(time * 1.1 + b.seed * 70) * 2;
      const most = soars ? 6 : fast * 1.5, pull = Math.hypot(ax, ay, az), k = pull > most ? most / pull : 1;
      b.vx += ax * k * dt; b.vy += ay * k * dt - b.vy * dt * 1.2; b.vz += az * k * dt;
      // Birds hardly change their speed. They turn instead.
      const v = Math.hypot(b.vx, b.vz) || 1, want = clamp(v, fast * 0.85, fast * 1.15) / v; b.vx *= want; b.vz *= want;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      wing(b, l, b.vx, b.vy, b.vz, false, dt);
    }
  };
  /** Around whoever runs into its way, never through them, and back onto its way by the time it lands. */
  const around = (b: Bird, dt: number) => {
    const back = Math.max(0, 1 - 1.5 * dt), left = Math.min(1, (1 - b.t) / 0.25); b.dx *= back; b.dz *= back;
    const x = b.x, z = b.z; b.x += b.dx * left; b.z += b.dz * left;
    if (left === 1) for (const s of scares) {
      const far = (s.r ?? 0.3) + 0.35, ex = b.x - s.x, ez = b.z - s.z, d = Math.hypot(ex, ez);
      if (d >= far || b.y < s.y - 0.5 || b.y > s.y + 2.1) continue;
      // A little to one side as well, so it doesn't stay in front of someone who runs.
      const a = Math.atan2(ex, ez) + (b.seed < 0.5 ? 0.35 : -0.35), nx = s.x + Math.sin(a) * far, nz = s.z + Math.cos(a) * far;
      if (seats.under(nx, b.y + 400, nz) > b.y + 0.2) continue;
      b.x = nx; b.z = nz; b.dx = nx - x; b.dz = nz - z;
    }
  };
  const glide = (b: Bird, l: Flock, dt: number) => {
    const { x, y, z } = b;
    b.t = Math.min(1, b.t + dt / b.secs); along(b, b.t, b); around(b, dt);
    if (dt > 0) { const vx = (b.x - x) / dt, vy = (b.y - y) / dt, vz = (b.z - z) / dt; wing(b, l, vx, vy, vz, l.left <= 0 && !l.gone && (1 - b.t) * b.secs < 0.45, dt); if (b.t >= 1 && l.left > 0) { b.how = "wheel"; b.vx = vx; b.vy = vy; b.vz = vz; } }
    if (b.t >= 1 && l.left <= 0) { b.how = "stand"; b.rest = between(0.3, 2); }
  };
  /** How a bird holds itself in the air at a speed. */
  const wing = (b: Bird, l: Flock, vx: number, vy: number, vz: number, landing: boolean, dt: number) => {
    const ease = (k: number) => Math.min(1, dt * k), flat = Math.hypot(vx, vz), turn = flat > 0.3 ? turned(b.yaw, toward(vx, vz)) : 0, tip = rows.get(b.id)?.measures.tip ?? 0.3;
    b.yaw += turn * ease(9);
    b.bank += (clamp((turn * 0.16) / Math.max(dt, 0.008) * 0.12 + turn * 1.2, -0.9, 0.9) - b.bank) * ease(4);
    // It rears up before it lands.
    b.pitch += ((landing ? 0.7 : clamp(Math.atan2(vy, flat + 0.5), -0.5, 0.75)) - b.pitch) * ease(6);
    b.fold = Math.max(0, b.fold - dt * 9); b.look += -b.look * ease(8); b.down += -b.down * ease(8); b.hop = 0;
    // Large birds beat slowly. Many glide between a few beats.
    const glides = !landing && vy < 1.2 && (Math.sin(time * (0.5 + 0.35 / (tip + 0.2)) + b.seed * 40) + 1) / 2 < l.habit.glide;
    if (glides) b.beat = b.beat < 0 ? b.beat : -1; else b.beat = (Math.max(0, b.beat) + dt * TAU * Math.min(11, 2.2 * tip ** -0.85) * (vy > 1.5 || landing ? 1.15 : 0.9)) % (TAU * 1000);
  };

  /** A spot a few steps away, or null. */
  const stroll = (b: Bird, l: Flock, a: number, d: number): Spot | null => {
    const x = b.x - Math.sin(a) * d, z = b.z - Math.cos(a) * d, y = b.seat === "water" ? seats.afloat(x, z) : b.seat === "shore" ? (seats.wet(x, z) || roads.edge(x, z) < 1 ? null : world.floor(x, b.y + 0.5, z)) : seats.footing(x, z, l.habit.runs ? 0.4 : 0.6, b.seat === "lawn" && !l.habit.runs);
    return y === null || Math.abs(y - b.y) > 0.7 ? null : spot(x, y, z);
  };
  const stand = (b: Bird, l: Flock, dt: number) => {
    const { habit } = l, ease = (k: number) => Math.min(1, dt * k), tip = rows.get(b.id)?.measures.tip ?? 0.3, chick = b.id === "chick";
    if (b.how === "fly") b.t += dt / b.secs;
    b.fold = Math.min(1, b.fold + dt * 4.5); b.bank += -b.bank * ease(8); b.beat = Math.max(0, b.beat);
    const perched = b.seat === "roof" || b.seat === "tree" || b.seat === "lamp" || b.seat === "stem" || b.seat === "wire", owl = l.slot === "night";
    // No two hold themselves alike: some stand tall, some lie low, and every other one on a roof rests on its belly for a while.
    const rests = b.seat === "roof" && b.how === "stand" && !owl && Math.sin(time * 0.05 + b.seed * 40) > 0;
    b.pitch += ((perched && b.seat !== "stem" ? ((b.seed * 7.3) % 1) * 0.34 - (rests ? 0.2 : 0.1) : 0) - b.pitch) * ease(rests ? 2 : 8);
    b.sits += (Number(rests) - b.sits) * ease(b.how === "fly" ? 20 : 2);
    /** Birds look around in quick turns, and an owl slowly and far. */
    const glance = () => { const k = Math.floor(time * (owl ? 0.28 : 1.1) + b.seed * 20); b.look += (Math.sin(k * 12.9 + b.seed * 5) * (owl ? 2 : 0.95) - b.look) * ease(owl ? 3 : 14); };
    if (perched || b.t < 0 && b.how === "fly") {
      if (perched && b.home.yaw !== undefined) b.yaw += turned(b.yaw, b.home.yaw) * ease(2.5);
      b.down += -b.down * ease(9); b.hop = 0; glance();
      return;
    }
    const d = room(b, notice(habit)), scared = d < habit.shy + 1.5, swims = b.seat === "water";
    // Sidewalks and paths are laid while people walk, also under a bird that is already there.
    if (!swims && !b.aim && (tick + Math.floor(b.seed * 10)) % 10 === 0) { const y = world.floor(b.x, b.y + 0.4, b.z); if (Math.abs(y - b.y) < 0.6) b.y += (y - b.y) * 0.6; }
    if (scared && from && (!b.aim || (tick + Math.floor(b.seed * 9)) % 9 === 0)) {
      // Away on foot first, at a slant when the straight way is closed.
      const off = toward(b.x - from.x, b.z - from.z);
      for (const k of [0, 0.7, -0.7, 1.4, -1.4]) { const to = stroll(b, l, off + k, 1.6); if (to) { b.aim = to; break; } }
    }
    if (!b.aim && !scared && (b.rest -= dt) < 0) {
      b.rest = habit.step === "dash" ? between(1.2, 4) : habit.step === "still" ? between(8, 25) : between(1.5, 6);
      b.eats = Math.random() < (habit.step === "still" ? 0.12 : swims ? 0.25 : 0.7);
      // Chicks keep to their hen, and the others to where they came down.
      const hen = chick ? l.birds[0] : null, home = hen ?? b.home, out = Math.hypot(home.x - b.x, home.z - b.z), back = out > (hen ? 0.7 : habit.roam);
      if (hen) b.rest = between(0.2, 1.4);
      b.aim = stroll(b, l, back ? toward(home.x - b.x, home.z - b.z) + between(-0.4, 0.4) : Math.random() * TAU, back ? Math.min(out * 0.8, 3) : between(0.3, 1) * Math.min(2, habit.roam * 0.5) * (habit.step === "dash" ? 1.4 : 1));
    }
    if (b.aim) {
      const dx = b.aim.x - b.x, dz = b.aim.z - b.z, left = Math.hypot(dx, dz), runs = scared && habit.runs, v = (runs ? (swims ? 1.1 : 2.3) : habit.pace * (scared ? 1.8 : 1)) * (chick ? 1.25 : 1) * dt, turn = turned(b.yaw, toward(dx, dz));
      b.yaw += turn * ease(swims ? 2.5 : 9);
      if (left < Math.max(v, 0.04)) { b.aim = null; if (runs) b.home = spot(b.x, b.y, b.z); }
      else if (Math.abs(turn) < 1.2) { b.x += (dx / left) * v; b.z += (dz / left) * v; b.y += (b.aim.y - b.y) * Math.min(1, v / left); }
      b.look += -b.look * ease(8);
      // Pigeons and many others hold their heads still for a moment, then push them forward. Small birds hop on both feet.
      const steps = v / Math.max(0.05, tip * (habit.step === "hop" || tip < 0.195 ? 0.9 : 0.28));
      b.hop = swims ? 0 : (b.hop + steps) % 1;
      const hops = habit.step === "hop" || (tip < 0.195 && habit.step === "walk"), nods = !swims && !hops && habit.step === "walk" && !runs;
      b.down += ((nods ? -0.085 * tip * (b.hop < 0.3 ? b.hop / 0.3 : 1 - (b.hop - 0.3) / 0.7) : 0) - b.down) * (nods ? 1 : ease(9));
      return;
    }
    b.hop = 0;
    // Pecking, or for a robin one quick look and a pull.
    const s = time * (habit.step === "still" ? 0.5 : 1.5) * (tip > 0.6 ? 0.5 : 1) + b.seed * 6, pecks = b.eats && !scared ? (habit.step === "dash" ? Math.max(0, Math.sin(s * 1.7) - 0.55) * 2.2 : Math.max(0, Math.sin(s * 3.1)) ** 0.6 * (Math.sin(s * 0.9) > -0.5 ? 1 : 0)) : 0;
    b.down += (pecks - b.down) * ease(tip > 0.6 ? 5 : 15);
    if (pecks > 0.05) b.look += -b.look * ease(12); else glance();
  };

  const squirrelStep = (q: Squirrel, i: number, dt: number, night: boolean) => {
    const away = Math.hypot(q.x - me.x, q.z - me.z);
    if (!q.on || away > 80) {
      q.on = false;
      if (night || (tick + i * 7) % 19) return;
      // In a park, near a trunk to run up.
      const far = seen < 4 ? 0 : 30, a = Math.random() * 6.2832, all = things.treesNear(me.x + Math.sin(a) * far, me.z + Math.cos(a) * far), tree = all[Math.floor(Math.random() * all.length)];
      if (!tree || Math.hypot(tree.x - me.x, tree.z - me.z) < 5 || squirrels.some((o) => o.on && Math.hypot(o.x - tree.x, o.z - tree.z) < 9)) return;
      const b = Math.random() * 6.2832, d = tree.r + between(0.7, 3), x = tree.x + Math.sin(b) * d, z = tree.z + Math.cos(b) * d, y = seats.footing(x, z, 0.35, true);
      if (y === null || (seen >= 4 && inView(x, y, z))) return;
      Object.assign(q, { on: true, tree, x, y, z, yaw: b, hop: 0, go: 0, wait: between(1, 5), up: 0, flee: false });
      return;
    }
    const tx = q.tree.x - q.x, tz = q.tree.z - q.z, d = Math.hypot(tx, tz) - q.tree.r;
    if (room(q) < 3.2) q.flee = true;
    if (q.flee && d < 0.08) {
      // Up the trunk and into the leaves, until the way is clear again.
      q.yaw = toward(tx, tz);
      if (q.up < q.tree.tall) { q.up += dt * 2.6; q.hop = (q.hop + dt * 4.5) % 1; } else if ((q.wait -= dt) < -14 && away > 14) q.on = false;
      return;
    }
    if (q.flee || q.go > 0) {
      const v = q.flee ? 3.2 : 1.1; q.go -= dt;
      if (q.flee) q.yaw += turned(q.yaw, toward(tx, tz)) * Math.min(1, dt * 12);
      const go = Math.min(v * dt, q.flee ? Math.max(0.001, d) : 1), nx = q.x - Math.sin(q.yaw) * go, nz = q.z - Math.cos(q.yaw) * go;
      // Never off the grass, nor through the trunk.
      if (q.flee || (seats.footing(nx, nz, 0.3, true) !== null && Math.hypot(q.tree.x - nx, q.tree.z - nz) > q.tree.r + 0.25)) { q.x = nx; q.z = nz; } else q.go = 0;
      q.hop = (q.hop + (v * dt) / (q.flee ? 0.62 : 0.34)) % 1;
      q.y = world.floor(q.x, q.y + 0.4, q.z);
    } else { q.hop = 0; if ((q.wait -= dt) < 0) { q.wait = between(1.5, 6); q.go = between(0.4, 1.3); q.yaw = d > 4 ? toward(tx, tz) : q.yaw + between(-1.6, 1.6); } }
  };

  /** Between the blades of a lawn, the shadow lies halfway up. */
  const shade = (x: number, y: number, z: number, ground: number, size: number) => {
    const high = y - ground; if (high > 4) return;
    pose.position.set(x, ground + 0.02, z); pose.rotation.set(0, 0, 0); pose.scale.setScalar(size * (1 + high * 0.4)); pose.updateMatrix();
    shadows.add(pose.matrix, 0.42 * (1 - high / 4), 0, 0, 0); pose.scale.setScalar(1);
  };
  const draw = (dt = 0) => {
    for (const { near, far } of rows.values()) { near?.begin(); far.begin(); }
    shadows.begin();
    for (const l of flocks) if (l.on) for (const b of l.birds) {
      const row = rows.get(b.id); if (!row || !inView(b.x, b.y, b.z, 1.2)) continue;
      const away = Math.hypot(b.x - me.x, b.y - me.y, b.z - me.z), { tip, belly } = row.measures, stands = b.how === "stand", swims = b.seat === "water" && (stands || (b.how === "fly" && b.t < 0)), high = stands && (b.seat === "lawn" || b.seat === "ground" || b.seat === "shore") ? turf(b.x, b.z) : 0;
      if (away < 45 && !swims && b.how !== "wheel" && b.seat !== "tree" && b.seat !== "lamp" && b.seat !== "stem" && b.seat !== "wire") shade(b.x, b.y, b.z, (stands ? b.y : seats.under(b.x, b.y, b.z)) + high * 0.5, 0.12 + tip * 0.65);
      // A small bird would drown in the blades, so it stands higher in them, up to its belly.
      b.lift += (Math.max(0, high * 0.9 - belly) - b.lift) * Math.min(1, dt * 6);
      const hops = stands && b.hop > 0 && (l.habit.step === "hop" || (tip < 0.195 && l.habit.step === "walk")) ? Math.sin(b.hop * Math.PI) * tip * 0.35 : 0;
      // A swimmer sits in the water up to a third of its body, and rocks with it.
      pose.position.set(b.x, b.y + b.lift + hops - b.sits * belly * LOW - (swims ? belly + tip * (0.04 + 0.06 * tip) - Math.sin(time * 1.7 + b.seed * 30) * 0.012 : 0), b.z); pose.rotation.set(b.pitch, b.yaw, b.bank); pose.scale.setScalar(0.95 + 0.1 * ((b.seed * 13.7) % 1)); pose.updateMatrix(); pose.scale.setScalar(1);
      (away < CLOSE * (0.7 + tip) ? nearOf(b.id, row) : row.far).add(pose.matrix, b.fold + b.sits, b.beat, b.look, b.down, undefined, swims ? b.y : DRY);
    }
    for (const { near, far } of rows.values()) { near?.done(); far.done(); }
    if (nuts) {
      nuts.begin();
      for (const q of squirrels) if (q.on && q.up < q.tree.tall && inView(q.x, q.y + q.up, q.z)) {
        const climbs = q.up > 0, still = !q.flee && q.go <= 0, arc = still || climbs ? 0 : Math.max(0, Math.sin(q.hop * TAU)) * 0.07;
        if (!climbs) shade(q.x, q.y + arc, q.z, q.y, 0.3);
        pose.position.set(q.x, q.y + q.up + arc + (climbs ? 0 : turf(q.x, q.z) * 0.4), q.z); pose.rotation.set(climbs ? 1.5 : still ? 0 : 0.22 * Math.cos(q.hop * TAU), q.yaw, 0); pose.updateMatrix();
        nuts.add(pose.matrix, q.hop, still && q.wait > 0.4 ? 1 : 0, still ? 0.18 * Math.max(0, Math.sin(time * 11 + q.seed * 9)) * Math.max(0, Math.sin(time * 0.8 + q.seed * 30)) : 0, 0);
      }
      nuts.done();
    }
    shadows.done();
  };
  /** Follows the time of the year: birds that have flown south leave as soon as nobody sees them. */
  const season = () => {
    const now = today();
    if (now !== day) { day = now; lists = listed(); [crowds, swimmers] = sorted(); }
    for (const l of flocks) if (l.on && away(stays, l.id, day) && !l.birds.some((b) => inView(b.x, b.y, b.z, 1))) { l.on = false; l.birds = []; l.wait = 1; }
  };
  let idle = false;
  const clear = () => { if (idle) return; idle = true; for (const l of flocks) { l.on = false; l.birds = []; } for (const q of squirrels) q.on = false; draw(); };
  return {
    /** Takes every animal away until the next `follow`. */
    clear,
    /** The animals now, for tests and pictures. */
    get flocks() { return flocks; }, get squirrels() { return squirrels; },
    /** `at` is who roams, and `others` is anybody or anything else that birds keep away from. */
    follow(dt: number, at: Spot, speed: number, camera: THREE.Camera, others: readonly Scare[] = []) {
      if (!read) { read = seats.read(0.6); return; }
      me = { x: at.x, y: at.y, z: at.z }; scares = [{ ...me, speed }, ...others]; built = false;
      if (at.y - world.ground(at.x, at.z) > ALOFT || speed > 60) return clear();
      idle = false; tick++;
      if (stays.size && tick % 30 === 0) season();
      const step = Math.min(dt, 0.1), night = uniforms.uNight.value > 0.6;
      time += step; seen += step;
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const { elements: e } = camera.matrixWorld; ahead = Math.atan2(-e[8], -e[10]); pace = speed; calls = pace < 2 && tick % 30 < 1 ? !company() : pace < 2 && calls;
      // Only one flock looks for a spot in each frame, so a frame never waits.
      const waiting = flocks.filter((l) => !l.on && l.wait <= step), looking = waiting[tick % (waiting.length || 1)];
      for (const l of flocks) if (l.on) flockStep(l, step, night); else if (l === looking) appear(l, night); else l.wait = Math.max(0, l.wait - step);
      squirrels.forEach((q, i) => squirrelStep(q, i, step, night));
      draw(step);
    },
    dispose() { for (const { near, far } of rows.values()) { near?.dispose(); far.dispose(); } if (nuts) nuts.dispose(); shadows.dispose(); for (const m of materials) m.dispose(); },
  };
}
