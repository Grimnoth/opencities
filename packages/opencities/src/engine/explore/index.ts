import * as THREE from "three";
import type { Place } from "../data.ts";
import type { RoadFacts } from "../road-facts.ts";
import { nearPit, type Pit } from "../pit.ts";
import { CLEARANCE, clearWalls, type Tunnel, tunnelAt, tunnelLevel, WALL_HALF } from "../tunnel.ts";
import { addTraveler } from "../beside.ts";
import type { buildCity } from "../build.ts";
import type { Walks } from "../freeways.ts";
import type { Deck, DeckPaths } from "../hills.ts";
import { pick, type Solid } from "../pick.ts";
import { type Body, stopsOf } from "../traffic.ts";
import { loadAvatar } from "./avatar.ts";
import { carryOf } from "./carry.ts";
import { besideOf } from "./beside.ts";
import { aboveHead, bubbleOf, fits, labelOf } from "./bubble.ts";
import { glintsOf, type Headlights } from "./glints.ts";
import { type Host, ME, type Other, othersOf } from "./others.ts";
import { isGear, isRide, type PaintName, type RideName, type Way } from "./kit.ts";
import { loadRide, type Ride } from "./rides/index.ts";
import { ontoDock, pavedOn, worldOf } from "./collide.ts";
import { roofsNear } from "./roofs.ts";
import { frontageBays, takesShops, type WallSign } from "./frontage.ts";
import { driveOf } from "./drive.ts";
import { ceilingOf, CITY, diveOf, HIGH, hoverOf, launch, liftOf, pullOf, RUN, steerOf, WALK } from "./jump.ts";
import { clearSight } from "./sight.ts";
import { PLATED } from "./plate-styles.ts";
import type { platesOf } from "./plates.ts";
import { projectedDistricts } from "./signs/districts.js";
import { type GardenFile, gardenOf } from "./garden.ts";
import { TALL as TALL_GRASS } from "../garden-kinds.mjs";
import { type Mosaic, type StairFile, stairsOf } from "./stairs.ts";
import { type FenceFile, fenceline, readFences, yardOf } from "./fences.ts";
import { type BoxFile, postboxesOf } from "./postboxes.ts";
import type { PowerFile, powerOf } from "./power.ts";
import { LAMPED, kindOf as lampKindOf, placedOf } from "../lamp-kinds.mjs";
import { junctionsNear } from "./boxes.ts";
import { postsOf } from "./posts.ts";
import { FLYING, heldFor, ON_FOOT, rushOf, gearOf } from "./rush.ts";
import { roadsOf } from "./roads.ts";
import { type ShopFile, shopsOf, shopStreets, sortShops } from "./shops.ts";
import type { Look } from "../shaders.ts";
import { thingsOf } from "./things.ts";
import { streetNear } from "./street-near.ts";
import type { Furniture, streetFurniture } from "./street-furniture.ts";
import type { Land } from "./bird-seats.ts";
import type { wildlifeOf } from "./wildlife.ts";
import type { SignFile, streetSigns } from "./street-signs.ts";
import { deckPaint } from "./deck-paint.ts";
import { leavesOf } from "./leaves.ts";
import { streetFrame } from "../prepare.ts";
import { Stage } from "../stage.ts";
import { marksOf } from "../road-marks.ts";
import type { Box } from "../own-lines.ts";
import { FOUR_LANES } from "../traffic.ts";
import { armsOf, mappedSidewalk, streetsOf } from "./streets.ts";
import type { MapData, walkers } from "./walkers.ts";
import { takesTrim, trimOf } from "./trim.ts";
import type { homesOf } from "./homes.ts";
import { PACE, type Roam, strideOf } from "./headset.ts";
import { backOf, EYES, pulled, roomy, type Spin, spinFrom, tilted, turned, type View } from "./views.ts";

export type StreetLoading = {
  /** Prepare the whole neighborhood at a snapped destination before moving there. */
  prepare(x: number, z: number): Promise<boolean>;
  ready(x: number, z: number): boolean;
  solids(x: number, z: number): Solid[];
  placed(): void;
};
type Setting = { /** The height that people see at a spot, which near a border can be the other map's. */ under?: (x: number, z: number, own: number) => number; mappedSidewalks?: Place["mappedSidewalks"]; cobbles?: Place["cobbles"]; fineGround: boolean; furniture?: Furniture; /** The parks and the water where birds live, in a place that has any. */ wildlife?: Land; fonts: string; signs?: () => Promise<SignFile>; tunnels?: Tunnel[]; pits?: Pit[]; street?: StreetLoading; /** Gets the graphics chip ready for something new. */ prepare: (what: THREE.Object3D) => Promise<unknown>; cancelled?: () => boolean; city: Awaited<ReturnType<typeof buildCity>>; solids: Solid[]; /** What the map says a building is for, and which are landmarks, to choose who gets a drawn row of shops. */ useOf: (id: string) => string | undefined; landmarks: ReadonlySet<string>; decks: Deck[]; floors?: Deck[]; deckPaths?: DeckPaths; renderer: THREE.WebGLRenderer; green: number[][]; roads: [width: number, ...line: number[]][]; /** Which of them are one-way, by their number. */ oneWay?: number[]; /** The same for the raised roads. */ oneWayDecks?: number[]; ownLines?: Box[]; walks?: Walks; reach: number; /** Its water, land and parks, which say where simulated people can walk. */ lie: MapData; /** The highest ground on the map, in meters. */ highest: number; /** People drive on the left here. */ left: boolean; /** One jump goes less high here than in nature. */ urban: boolean; /** The place's shops, and where a latitude and longitude are in the scene. */ shops: Promise<ShopFile | null>; /** Which place this is, such as `gb/london`, and what the map says about each street, for plates and sidewalks. */ id: string; roadFacts: () => Promise<{ road: (i: number) => Pick<RoadFacts, "name" | "sidewalk" | "surface"> | undefined } | null>; power?: () => Promise<PowerFile>; /** The place's postboxes. */ postboxes?: Promise<BoxFile | null>; /** The place's hedges, shrubs and flower beds, when it has any. */ gardens?: Promise<GardenFile | null>; /** Its outdoor stairs, when it has any, and which of them are tiled. */ stairs?: Promise<StairFile | null>; mosaics?: Mosaic[]; /** The place's fences and walls, when it has any, and its state or province, which says what they are usually made of. */ fences?: Promise<FenceFile | null>; region?: string; /** The middle of the place, as latitude and longitude. */ center?: [lat: number, lon: number]; spot: (at: [number, number]) => readonly [x: number, z: number] };
/** Where someone starts, in the scene's meters. */
export type Start = { x: number; z: number; facing: number; /** Stands right there, instead of beside the nearest street. */ exact?: boolean; /** How far they look down at first. */ rise?: number; /** Starts hovering in the air at this height, instead of on the ground. */ high?: number; /** At exactly that height, where someone else was, and on the ground if that is where it is. */ hold?: boolean; /** Starts beside a person at an invitation spot. */ beside?: boolean };
/** Where a flight to a landmark goes: first to a spot with a clear view of it, then toward its middle, `cx` and `cz`, until `left` meters are gone. `cy` is the height of its middle. `over` is the height that clears the buildings on the way, and `peak` the hills. */
export type Route = { x: number; z: number; high: number; cx: number; cz: number; cy: number; over: number; peak: number; left: number };
/** Where someone with a headset can put themselves down. */
export type Landing = { x: number; y: number; z: number };
const RADIUS = 0.35, TALL = 1.8, HAND = 1.5;
/** What someone is doing, for the buttons on the screen. */
export type Doing = { driving: boolean; hovering: boolean; /** On skis. */ skiing: boolean; /** Well above the ground. */ high: boolean; /** Coming down fast. */ diving: boolean };

/** Everything about someone on the move, so another map can take over in the middle of a step. */
export type Passing = { x: number; y: number; z: number; held: string[]; way: Way; coat: PaintName; /** Which raised road they are on, counted from the lowest, and how many are there. */ deck: { level: number; of: number } | null } & Record<"yaw" | "pitch" | "turn" | "away" | "rising" | "above" | "close" | "jumps" | "from" | "speed" | "sideways" | "forward" | "pace" | "onward" | "ahead", number> & Record<"air" | "soaring" | "high" | "diving" | "pack", boolean>;

/** Someone in the city, on foot or on something to ride, seen from behind, through their own eyes, or circled. */
export async function explorer({ under, mappedSidewalks, cobbles, fineGround, furniture, wildlife, fonts, signs, tunnels = [], pits, city, renderer, solids, useOf, landmarks, prepare, decks, floors, deckPaths, green, roads, oneWay, walks, oneWayDecks, ownLines, reach, lie, highest, shops: file, id, roadFacts, power, postboxes, gardens, stairs, mosaics, fences, region, center, spot, left, urban, street, cancelled = () => false }: Setting, folder: string, name: string, start: Start) {
  const motorDecks = deckPaths ? decks.filter((_, i) => !deckPaths[i] || deckPaths[i] === "lanes") : decks;
  let walk: number[][] | undefined;
  void file.then((f) => { walk = f?.paths?.walk; });
  // Ask alongside the avatar. A missing or late file must never hold up arrival.
  let sidewalk: ((i: number) => ReturnType<typeof mappedSidewalk>) | undefined;
  const sides = mappedSidewalks && roadFacts().catch(() => null).then(facts => {
    const quays = fineGround && mappedSidewalks.quays ? new Set(mappedSidewalks.quays) : undefined;
    if (facts) sidewalk = i => mappedSidewalk(quays, facts.road(i));
  });
  const avatar = await loadAvatar(folder, name, renderer, city.light);
  if (cancelled()) { avatar.dispose(); return null; }
  const ground = pavedOn(under ? (x, z) => under(x, z, city.ground(x, z)) : city.ground, floors), laid = pavedOn(() => -Infinity, floors), walls = worldOf(solids, ground, decks, roofsNear(street ? [] : city.pieces()), tunnels, pits, deckPaths, () => city.rails()?.footing ?? null, () => city.afloat(), () => city.cargo());
  const pauseEntry = async () => {
    await streetFrame();
    if (!cancelled()) return false;
    avatar.dispose();
    return true;
  };
  if (await pauseEntry()) return null;
  const streetsNow = city.streets(), net = roadsOf(streetsNow), things = thingsOf(ground, net);
  /** The trains and vehicles that people stand on. */
  const atop = carryOf();
  /** Buildings, and also trees, posts and cars. */
  let paving: ReturnType<typeof streetsOf> | undefined, climbs: ReturnType<typeof stairsOf> | null = null;
  const world = { ...walls,
    floor(x: number, y: number, z: number) {
      const base = walls.floor(x, y, z);
      const pool = city.pools()?.floor(x, y, z) ?? null, bed = pool !== null && pool > base ? pool : base;
      let paved = paving ? Math.max(paving.floor(x, base, z), bed) : bed;
      if (climbs) paved = climbs.floor(x, y, z, paved);
      // A headset and skis have a floor of their own, which stands still.
      return roam || skis ? paved : atop.floor(x, y, z, paved);
    },
    /** On top of a train or a car, people pass through whatever it passes through. */
    push(p: { x: number; y: number; z: number }, radius: number, tall: number) { if (atop.riding) return false; const a = things.push(p, radius, tall), b = walls.push(p, radius, tall), c = climbs?.push(p, radius) ?? false; return a || b || c; } };
  if (await pauseEntry()) return null;
  // Prepare traffic and sidewalk crossings before adding anything to the scene.
  const met = net.crossings(net.pieces), long = new Map(net.pieces.map((p) => [p.road, p.from + p.long]));
  if (await pauseEntry()) return null;
  const arms = armsOf(roads), junctions = city.country ? undefined : junctionsNear(roads, oneWay);
  if (await pauseEntry()) return null;
  const at = new THREE.Vector3(start.x, 0, start.z), held = new Set<string>(), eye = new THREE.Vector3(), aim = new THREE.Vector3(), ray = new THREE.Ray();
  let yaw = start.facing, pitch = 0.12, turn = 0, away = 4.6, rising = 0, air = false, soaring = false, above = 0, close = 0, jumps = 0, from = 0, speed = 1, sideways = 0, forward = 0;
  /** `pack` is on from the first jump, or from when someone asks to hover, until they land or turn it off. `carry` is on while they have flying gear with them, on the ground too. */
  /** `high` is on from well above the ground until landing. `diving` is on while someone asks to come down. */
  let high = false, diving = false;
  /** The speed while hovering. It starts from how fast someone was already going, and changes gently. */
  let pace = 0;
  /** How long someone has been going, which builds up speed: any way on foot, and forward on a ride. */
  let onward = 0;
  /** How fast they really get ahead, in meters per second, so the map can load far enough in front of them. */
  let swift = 0;
  /** Which way they really get ahead, counted as `yaw` is. */
  let heading = start.facing;
  let pack = false, carry = false, driving = false, car: Ride | null = null, ride: RideName | null = null, coat: PaintName = "red", now: Way = "walk", asked = 0, gone = false, alone = 0, tell: (d: Doing) => void = () => {};
  /** Someone with a headset, who sees through the person's own eyes. */
  let roam: Roam | null = null;
  /** Whose ride this person is on, and in which seat, while someone else takes them along. */
  let aboard: { id: string; seat: number } | null = null;
  /** How they are seen. While the camera circles them, `spin` holds where it is, apart from where they look. */
  let view: View = "behind";
  let spin: Spin = { yaw: 0, pitch: 0, far: 4.6, eyes: false };
  /** Circling is for pictures, so nobody moves. Someone on another's ride still goes where it goes. */
  const still = () => view === "orbit";
  /** The light on everybody, what this person says, and the other people here, once there are any. */
  let others: ReturnType<typeof othersOf> | null = null, named = true;
  let drive = driveOf(world);
  const say = () => tell({ driving, hovering: pack, skiing: Boolean(skis), high, diving });
  /** Skis, while someone wears them. Their code loads the first time. */
  let skis: { kit: typeof import("./ski.ts"); run: import("./ski.ts").Run; gear: import("./ski.ts").Skis; hop: boolean; lean: number; /** After a fall, the snowball they are in, whether they asked to get out, and how long they still take to climb up out of it. */ ball: import("./ski.ts").Ball | null; out: boolean; climb: number; snow: ReturnType<typeof import("./ski.ts").snowOf> } | null = null;
  /** Takes the skis off. Whoever is in the air falls from there. */
  const unski = () => {
    if (!skis) return;
    const { run, ball, snow } = skis;
    skis = null;
    // Whoever takes them off in midair flies on as fast as they were going, not as fast as before they put them on.
    pace = !ball && run.air ? run.speed : 0;
    snow.dispose();
    if (ball) { run.air = ball.air; run.vy = ball.vy; avatar.group.visible = true; }
    turn = run.heading;
    avatar.group.rotation.set(0, turn, 0);
    avatar.wear("jetpack");
    avatar.hover(false, false, 0, 0, 0);
    avatar.play("idle");
    rising = run.air ? run.vy : 0; air = run.air; from = at.y; jumps = 0; speed = 1; onward = 0;
    say();
  };
  const closed = () => gone || cancelled();
  const ready = () => !closed() && (!street || street.ready(at.x, at.z));
  let planted: Int16Array | null = null, contact = solids, moving = 0;
  const refresh = (x: number, z: number) => {
    const next = street?.solids(x, z);
    if (next && next !== contact) { contact = next; walls.setSolids(next, roofsNear(city.pieces())); }
    const list = city.trees();
    if (list !== planted) { things.plant(list, city.streamTrees); planted = list; }
  };
  /** How far the camera can move back from the person before it meets a wall, up to 4.6 m. */
  const roomBehind = (facing: number) => {
    aim.set(at.x, at.y + 1.5, at.z);
    const back = new THREE.Vector3(...backOf(facing, 0.12)), sight = new THREE.Ray(aim, back);
    const wall = pick(sight, world.between(at.x, at.z, at.x + back.x * 5, at.z + back.z * 5).filter((s) => !s.site && !s.rough));
    return Math.min(4.6, Math.max(0, Math.min(wall ? distanceTo(sight, wall) : Infinity, world.reach(aim, back, 5)) - 0.4));
  };
  /** Puts the person beside the nearest street or on the nearest bridge, never inside a building. */
  const placeAt = (px: number, pz: number, side: ReturnType<typeof streetNear>) => {
    refresh(side?.x ?? px, side?.z ?? pz);
    const facing = yaw;
    if (side) { at.set(side.x, side.y ?? world.ground(side.x, side.z), side.z); yaw = Math.cos(side.along - facing) < 0 ? side.along + Math.PI : side.along; }
    else at.set(px, world.ground(px, pz), pz);
    if (!driving) { world.push(at, RADIUS, TALL); yaw = roomy(yaw, roomBehind, 4.6); }
    if (skis) { skis.run = skis.kit.start(at.x, at.y, at.z, yaw + Math.PI); skis.ball = null; skis.climb = 0; skis.snow.hide(); }
    // Looking down the street, whichever way is closer to where they looked before.
    pitch = 0.12; turn = yaw + Math.PI; away = driving ? 8 : 4.6; rising = 0; above = 0; air = false;
    drive.set(0, turn);
    if (driving) drive.settle(at, turn);
    if (pack) { pack = false; say(); }
  };
  // A slow street file must neither delay a walk nor move someone who has set off.
  let retryArrival: (() => void) | undefined;
  const go = async (px: number, pz: number, exact = false) => {
    if (closed()) return false;
    finish(false);
    retryArrival = undefined;
    const move = ++moving, paths = walk;
    const waiting = sides && !sidewalk && !exact && !driving;
    const side = exact ? null : streetNear(roads, driving ? motorDecks : decks, px, pz, driving ? { left, facing: yaw } : undefined, paths, sidewalk);
    if (street && !await street.prepare(side?.x ?? px, side?.z ?? pz)) return false;
    if (closed() || move !== moving) return false;
    placeAt(px, pz, side);
    street?.placed();
    if (waiting && side && side.y === undefined) {
      const { x, z } = at;
      retryArrival = () => {
        if (closed() || move !== moving || at.x !== x || at.z !== z) return;
        const next = streetNear(roads, decks, px, pz, undefined, paths, sidewalk);
        if (!next || (next.x === side.x && next.z === side.z) || (street && !street.ready(next.x, next.z))) return;
        // Keep the camera where the person has turned it.
        refresh(next.x, next.z);
        at.set(next.x, next.y ?? world.ground(next.x, next.z), next.z);
        world.push(at, RADIUS, TALL);
      };
    }
    return true;
  };
  /** Keeps whoever just arrived in the air, facing one way. */
  const aloft = (y: number, facing: number, hold = false) => {
    unski();
    from = at.y;
    at.y = hold ? Math.max(y, world.floor(at.x, y + 1, at.z)) : Math.max(y, world.floor(at.x, 1e5, at.z) + 25);
    yaw = facing; turn = yaw + Math.PI; pitch = -0.02; pace = onward = rising = 0; jumps = speed = 1;
    drive.set(0, turn);
    air = pack = soaring = high = true; diving = false;
    say();
  };
  /** The flight to a landmark that is under way. Any control ends it. */
  let trip: { look: () => Route | null; end: (there: boolean) => void; last: boolean; long: number } | null = null;
  const finish = (there: boolean) => { const t = trip; if (!t) return; trip = null; onward = 0; pace = there ? 0 : Math.min(pace, 170); t.end(there); };
  /** One step of that flight: one arc up, over everything in between, and down to the landmark. */
  const glide = (dt: number) => {
    const to = trip!.look();
    if (!to) return finish(false);
    const back = [to.x - to.cx, to.z - to.cz], far = Math.hypot(back[0], back[1]), mid = Math.hypot(at.x - to.cx, at.z - to.cz);
    // Someone already on the side with the clear view flies straight in.
    trip!.last ||= Math.hypot(to.x - at.x, to.z - at.z) < 40 || (mid <= far + 30 && ((at.x - to.cx) * back[0] + (at.z - to.cz) * back[1]) / (mid * far || 1) > 0.5);
    const last = trip!.last;
    if (last && (to.left <= 0 || (mid < 20 && at.y - to.high < 40))) return finish(true);
    // Far above a low stop, as when leaving a very tall tower beside it, `to.left` has no end yet, and the speed would stop being a number.
    const dx = (last ? to.cx : to.x) - at.x, dz = (last ? to.cz : to.z) - at.z, d = Math.hypot(dx, dz) || 1, left = last ? (Number.isFinite(to.left) ? to.left : mid) : d + far;
    trip!.long ||= left;
    // It ends a little to one side, so nobody stands in front of what they came to see. A narrow screen has less room for that.
    const beside = last ? 0.18 * Math.min(1, (lens?.aspect ?? 1) / 1.6) * Math.max(0, 1 - left / 200) : 0;
    const way = Math.atan2(-dx, -dz) + beside, off = Math.atan2(Math.sin(way - yaw), Math.cos(way - yaw));
    yaw += off * Math.min(1, dt * 3); turn = yaw + Math.PI;
    // On the way down, the view tilts to keep the landmark in the middle.
    const tilt = last || d < 500 ? Math.max(-0.35, Math.min(0.6, Math.atan2(at.y - to.cy, mid) * 0.85 - above * 0.12)) : -0.02;
    pitch += (tilt - pitch) * Math.min(1, dt * 2);
    const down = last ? 0 : Math.min(1, Math.max(0, (d - 100) / Math.min(trip!.long * 0.6, Math.max(900, (Math.max(to.peak, to.over) - to.high) * 1.5)))), arc = down * down * (3 - 2 * down), over = (y: number) => to.high + (Math.max(to.high, y) - to.high) * arc;
    // `least` is what it must clear before it speeds up, and `need` the whole arc.
    let least = over(to.over);
    const need = Math.max(least, over(Math.max(to.peak, world.ground(at.x, at.z) + Math.min(420, 60 + trip!.long * 0.12))));
    const ahead = Math.min(last ? d / 2 : d, 40 + pace * 1.5);
    for (let k = 1; k <= 10; k++) least = Math.max(least, world.ground(at.x + (dx / d) * ahead * k / 10, at.z + (dz / d) * ahead * k / 10) + 40);
    // Close to the landmark, coming down goes before going on.
    const most = Math.max(140, pace, trip!.long / 30);
    at.y = Math.max(at.y + Math.max(-most, Math.min(most, (Math.max(need, least) - at.y) * 2.2)) * dt, world.ground(at.x, at.z) + 3);
    // Longer trips fly faster, so even the longest one takes seconds.
    const free = Math.max(0, Math.min(1, 1 - (least - at.y - 20) / (60 + trip!.long * 0.01))) * Math.max(0, Math.cos(off)) * (d < 700 ? Math.max(0, Math.min(1, 1.3 - (at.y - Math.max(need, least)) / 150)) : 1);
    pace += (Math.min(Math.max(170, trip!.long / 6), 25 + left * 0.9) * free - pace) * Math.min(1, dt * 2.5);
    const go = Math.min(pace * dt, d);
    at.x = Math.max(-reach, Math.min(reach, at.x + (dx / d) * go)); at.z = Math.max(-reach, Math.min(reach, at.z + (dz / d) * go));
    if (driving) drive.set(pace, turn);
  };
  /** It says whether they left the ground or went higher, which they can't while the map moves them. */
  const jump = () => {
    if (roam || aboard || still() || !ready()) return false;
    finish(false);
    if (skis) {
      // In a snowball, the jump button asks to get out.
      if (skis.ball) { skis.out = true; return false; }
      // Not while still climbing out, or a second press to break out would throw them into the air.
      if (skis.climb > 0) return false;
      if (!skis.run.air) skis.hop = true;
      return !skis.run.air;
    }
    if (!air) { from = at.y; jumps = 0; }
    jumps++;
    diving = false;
    // The first jump turns hovering on, so nobody drops back down at the top. Turned off in the air, it stays off until the next first jump.
    if (jumps === 1 && !pack) { pack = true; say(); }
    rising = speed = launch(at.y - from, jumps, ceilingOf(highest, from), urban ? CITY : HIGH);
    air = true;
    if (driving) car!.jump(jumps > 1 ? 1 : 0);
    else if (jumps > 1) avatar.flip();
    return true;
  };
  const hover = (on: boolean) => {
    if (roam || aboard || skis || still()) return;
    finish(false);
    if (on === pack || (on && !ready())) return;
    pack = on;
    if (pack && at.y - world.floor(at.x, at.y, at.z) < 6) jump();
    say();
  };
  /** Gets on what was chosen, or off it. On an open ride, the person is seen sitting on it. */
  const mount = (on: boolean) => {
    const already = driving === on;
    driving = on;
    if (car) car.group.visible = car.jets.visible = on;
    avatar.group.visible = !on || Boolean(car!.seat);
    avatar.sit(on ? car!.sit ?? null : null);
    if (on) {
      car!.group.position.copy(at);
      car!.group.rotation.y = turn;
    }
    if (already) return;
    const safe = ready();
    if (safe) refresh(at.x, at.z);
    if (on) {
      const side = drive.cycling || air || !safe ? null : streetNear(roads, motorDecks, at.x, at.z, { left, facing: turn - Math.PI });
      // From the sidewalk, it starts on the road beside it.
      const lane = side && side.far < 14 && Math.abs((side.y ?? world.ground(side.x, side.z)) - at.y) < 3
        ? streetNear(roads, motorDecks, at.x, at.z, { left, facing: yaw }) : null;
      if (lane && (!street || street.ready(lane.x, lane.z))) placeAt(at.x, at.z, lane);
      else { drive.set(air ? WALK : 0, turn); if (safe) drive.settle(at, turn); }
    } else if (safe) world.push(at, RADIUS, TALL);
    if (on) car!.group.position.copy(at);
    say();
  };
  // Whoever comes to someone else arrives a step to their right, so they see each other.
  const step = start.beside ? 1.6 : 0;
  if (!await go(start.x + Math.cos(start.facing) * step, start.z - Math.sin(start.facing) * step, start.exact)) { avatar.dispose(); return null; }
  // A link with only a spot often names a building. From deep inside a large one the walls can lead to another blank corner, so begin on its street.
  if (start.hold && start.high === undefined && Math.hypot(at.x - start.x, at.z - start.z) > step + 2 && !await go(start.x, start.z)) { avatar.dispose(); return null; }
  pitch = start.rise ?? pitch;
  // Not for those whom the nearest street has moved.
  let berth = start.high === undefined && Math.hypot(at.x - start.x, at.z - start.z) <= step + 2 ? { x: at.x, z: at.z } : null;
  if (start.hold) {
    // On the ground they stand where the other person walked, and look the same way.
    if (start.high !== undefined && start.high - at.y > 2) aloft(start.high, start.facing, true);
    else { yaw = start.facing; turn = yaw + Math.PI; drive.set(0, turn); }
  } else if (start.high !== undefined) aloft(start.high, start.facing);
  if (await pauseEntry()) return null;
  const lamp = city.lamp, bubble = bubbleOf(), label = labelOf(), head = new THREE.Vector3(), gaze = new THREE.Vector3();
  avatar.group.position.copy(at);
  // Out of sight until all of it is ready. The map is still seen from above meanwhile, and it keeps moving.
  const stage = new Stage(prepare);
  stage.visible = false;
  city.scene.add(stage);
  const cars = city.readyClose();
  addTraveler(stage, avatar.group, avatar.jets, bubble.sprite, label.sprite);
  const marks = marksOf(id, left), raised = city.country ? undefined : deckPaint(stage, decks, city.skin, marks, { single: oneWayDecks && new Set(oneWayDecks), paths: deckPaths, ownLines });
  const streets = streetsOf(stage, roads, green, city.ground, city.skin, city.country, pits, arms, city.closeUp.small, junctions, marks, new Set(oneWay ? oneWay.map((i) => roads[i]) : roads.filter(([w]) => w >= FOUR_LANES)), walks, Boolean(city.look.concrete), city.look.street), surface = { ...city.skin.uniforms, ...city.light }, posts = postsOf(stage, net, walls, surface, city.spots, city.dim, left, things.stand, city.country, junctions, city.look.street?.twinLamps, LAMPED[id] ? roadsOf(roads) : undefined,
    // Placed monument lamps, at their mapped spots. `facing` is degrees clockwise from north;
    // a lamp's shield faces +z, and scene z runs south, so the turn is pi minus the bearing.
    placedOf(id).map((lamp) => { const [x, z] = spot(lamp.at); return { kind: lamp.kind, x, z, turn: Math.PI - (lamp.facing * Math.PI) / 180 }; }));
  // A place known for its lamps gets them once the street names arrive; until then, and if they
  // never do, its lamps are generic. Only such a place asks for the names for this.
  if (LAMPED[id]) void roadFacts().then((facts) => { if (facts && !closed()) posts.lampKinds((i) => lampKindOf(id, facts.road(i)?.name)); }).catch(() => {});
  const glints = glintsOf(stage, city.light, city.skin.uniforms.uSnow, city.scale, city.closeUp.small), signsLit = () => streets.signs(city.nightLights(), () => shops?.lights() ?? [], spot);
  /** The person's own car, as its headlights see it. */
  const own: Headlights = { x: 0, y: 0, z: 0, sin: 0, cos: 1, pitch: 0, long: 2.25 };
  const fronts = frontages(stage, walls, city.district, city.light.uNight, things, net, streets, city.look, (id) => takesShops(id, useOf(id), landmarks));
  paving = streets;
  void city.walkways.then((is) => { if (is && !closed()) streets.walking(is); });
  if (sides) void sides.then(() => { if (!closed() && sidewalk) streets.sidewalks(sidewalk); });
  if (cobbles) void roadFacts().then((facts) => { if (!closed() && facts) streets.cobbles((i) => facts.road(i)?.surface === "setts", cobbles); }).catch(() => {});
  const leaves = leavesOf(city, renderer, prepare), who: Body[] = [];
  // Traffic follows the same lights that people see.
  city.obey({ stops: streetsNow.map((_, i) => (met.has(i) && !city.country ? stopsOf(met.get(i)!, long.get(i)!) : [])), round: posts.round, who });
  const trim = trimOf(stage, walls, net, city.look, surface, city.closeUp.small);
  let shops: ReturnType<typeof shopsOf> | null = null, plates: ReturnType<typeof platesOf> | null = null, lens: THREE.PerspectiveCamera | null = null;
  // Signs go up when the list arrives. Without it, the streets work as before.
  const plated = PLATED[id];
  const paths = Promise.all([file, plated ? roadFacts().catch(() => null) : null, plated?.other?.areas().catch(() => null),
    plated ? import("./plates.ts").catch((e) => { console.warn("Street plates:", e); return null; }) : null]).then(async ([f, facts, areas, mounts]) => {
    const sorted = f && await sortShops(f, spot, streetFrame);
    if (closed()) return;
    // Plates first, so that shop signs leave them room.
    if (facts && plated && mounts) {
      const { platesOf, outsideOf } = mounts;
      const { style, not, other } = plated, usual = outsideOf(areas?.map((ring) => ring.map(spot)));
      const district = projectedDistricts(id, spot);
      plates = platesOf(stage, walls, roads, (i) => facts.road(i)?.name, outsideOf(not?.map((ring) => ring.map(spot))), (p, name) => {
        const ordinary = other && !usual(p) ? other.style : style;
        const local = district(p, name);
        return local ? { ...ordinary, blade: local.style, name2: local.name2 } : ordinary;
      }, style, net, surface, city.closeUp.small, fonts);
      if (style.post) posts.named(plates.posts);
    }
    if (!f) return;
    // Where a place paves its walking streets, they are no streets for cars, and shops face them all the same. `setts` says that it does. Any other place keeps its streets as they are.
    shops = shopsOf(stage, walls, f.paths?.setts ? shopStreets(streetsNow, f.paths) : net, f, spot, surface, city.closeUp.small, plates?.around, city.upstairs, sorted ?? undefined, city.look.street?.awnings);
    if (f.paths) {
      streets.paths(f.paths);
      const net = roadsOf([...f.paths.walk, ...f.paths.cycles, ...f.paths.blue]);
      posts.keepClear(net);
      return { net, walks: f.paths.walk.length };
    }
  });
  let mail: ReturnType<typeof postboxesOf> | null = null;
  void postboxes?.then((f) => { if (f && !closed()) mail = postboxesOf(stage, net, walls, surface, id, f, spot, things.box); });
  let lines: ReturnType<typeof powerOf> | undefined;
  if (power) void Promise.all([import("./power.ts"), power(), paths, sides]).then(([{ powerOf }, file, lanes]) => {
    if (closed()) return;
    // Side-specific tags refer to the original roads, not the joined traffic routes.
    const streetsHere = sidewalk || walks?.length ? roads : streetsNow;
    lines = powerOf(stage, streetsHere === streetsNow ? net : roadsOf(roads), walls, surface, file, spot, (list) => {
      things.power(list);
      posts.avoidPoles(things.nearPole);
    }, lanes, (i, side) => streets.hasSidewalk(streetsHere[i], side));
  }).catch((e) => { if (!closed()) console.warn("Overhead lines:", e); });
  let garden: ReturnType<typeof gardenOf> | null = null;
  // The slopes beside tiled stairs are planted, so the stairs come first.
  void Promise.all([gardens, stairs]).then(([g, f]) => {
    if (closed()) return;
    if (f) climbs = stairsOf(stage, net, walls, surface, f, spot, city.closeUp.small, mosaics, floors?.length ? (x, z) => laid(x, z) > -Infinity : undefined);
    const planted = climbs?.planted ?? [];
    if (g || planted.length) garden = gardenOf(stage, net, walls, surface, g ?? { plants: [] }, spot, city.closeUp.small, things.hedge, planted);
  });
  let meadow: ReturnType<typeof import("./meadow.ts").meadowOf> | null = null;
  void gardens?.then(async (f) => {
    if (!f?.plants.some(([, kind]) => TALL_GRASS.includes(kind))) return;
    const { meadowOf } = await import("./meadow.ts");
    if (!closed()) meadow = meadowOf(stage, net, walls, { defines: city.skin.defines, uniforms: surface }, f, spot, city.closeUp.small, (x, z) => streets.paved(x, z, 0.35));
  }).catch((e) => console.warn("The tall grass is missing:", e));
  let fenced: ReturnType<typeof fenceline> | null = null;
  // Building sites have fences also where the map has no others.
  const yard = (fences ?? Promise.resolve(null)).then((f) => (f ? readFences(f, spot, id, region, closed) : yardOf()));
  void yard.then((yard) => { if (!closed()) fenced = fenceline(stage, net, walls, surface, yard, city.closeUp.small, things.fence, !city.country); });
  let homes: ReturnType<typeof homesOf> = null;
  // Only a place whose style asks for them loads the code.
  if (city.look.homes || city.look.street?.awnings) void Promise.all([import("./homes.ts"), yard]).then(([{ homesOf }, yard]) => {
    if (!closed()) homes = homesOf(stage, walls, net, city.look, surface, city.closeUp.small, city.look.homes?.town ? spot(city.look.homes.town.at) : null, yard);
  }).catch((e) => { if (!closed()) console.warn("Small houses:", e); });
  let items: ReturnType<typeof streetFurniture> | undefined;
  if (furniture) void Promise.all([import("./street-furniture.ts"), furniture.read(), file]).then(([{ streetFurniture }, f, street]) => {
    // Walking streets come first, because `walks` counts them.
    const p = street?.paths, paths = p && { net: roadsOf([...p.walk, ...p.cycles, ...p.blue]), walks: p.walk.length };
    if (!closed()) items = streetFurniture(stage, walls, net, things, f, spot, surface, city.closeUp.small, furniture, city.country, street?.shops ?? [], paths);
  }).catch((e) => { if (!closed()) console.warn("Street furniture:", e); });
  let animals: ReturnType<typeof wildlifeOf> | undefined, wild = true;
  if (wildlife) void import("./wildlife.ts").then(({ animalsOf, wildlifeOf }) => { const here = animalsOf(id); if (here && !closed()) animals = wildlifeOf(stage, world, net, things, surface, wildlife, city.closeUp.small, here, { tall: (x, z) => meadow?.tall(x, z) ?? 0, stem: (x, z, far) => meadow?.stem(x, z, far) ?? null }, (x, z) => { let up = 0; for (const tall of city.closeUp.turf) up = Math.max(up, tall(x, z)); return up; }, { where: center && { country: id.split("/")[0], region, lat: center[0], lon: center[1] }, day: city.day }, power ? (x, z, far) => lines?.wires(x, z, far) ?? [] : undefined); }).catch((e) => { if (!closed()) console.warn("Wildlife:", e); });
  let names: ReturnType<typeof streetSigns> | undefined;
  if (signs) void Promise.all([import("./street-signs.ts"), signs(), paths]).then(([{ streetSigns }, f, paths]) => {
    if (!closed() && ((!plated && f.corners.length) || f.stations?.length)) names = streetSigns(stage, walls, net, things, plated ? { ...f, corners: [] } : f, spot, surface, city.closeUp.small, fonts, paths,
      city.terrain && { terrain: city.terrain, paving: streets.materials(), pits: pits ?? [] });
  }).catch((e) => { if (!closed()) console.warn("Street signs:", e); });
  /** Simulated people on the streets. Until someone turns them on, nothing about them is loaded. */
  let crowd: Awaited<ReturnType<typeof walkers>> | null = null, calling: AbortController | null = null;
  const people = async (url: string | null) => {
    calling?.abort();
    calling = null;
    crowd?.dispose();
    crowd = null;
    if (!url || closed()) return;
    const mine = calling = new AbortController(), { signal } = mine, sunken = nearPit(pits ?? []);
    const clear = (x: number, z: number, r: number) => { const y = ground(x, z); return !sunken(x, z) && !things.push({ x, y, z }, r, TALL) && walls.fits(x, y, z, r, TALL); };
    try {
      const [{ walkers }, f] = await Promise.all([import("./walkers.ts"), file]);
      if (signal.aborted) return;
      const made = await walkers({ url, signal, scene: stage, map: lie, roads: net, paths: f?.paths, ground, floor: (x, z) => streets.floor(x, ground(x, z), z), clear, small: city.closeUp.small, country: city.country });
      if (signal.aborted) made?.dispose(); else crowd = made;
    } catch (e) { if (!signal.aborted) throw e; }
  };
  const caster = new THREE.Raycaster();
  const poseCar = (dt: number, floor: number, hovering: boolean, boost: boolean, wheel: number, pedaling = false) => {
    const ground = (o: number) => world.floor(at.x + Math.sin(turn) * o, at.y, at.z + Math.cos(turn) * o), rise = ground(drive.half) - ground(-drive.half);
    const slope = Math.abs(rise) > 1.6 ? 0 : Math.atan(rise / (2 * drive.half));
    city.tunnels.own = { x: at.x, y: at.y, z: at.z, sin: Math.sin(turn), cos: Math.cos(turn), pitch: slope, long: drive.half };
    car!.pose(dt, { under: city.tunnels.at(at.x, at.y + 0.5, at.z), x: at.x, y: at.y, z: at.z, heading: turn, speed: drive.along(turn), wheel, pedaling, slope, high: at.y - floor, air, hovering, boost, rising });
  };
  /** One step with a headset: a calm pace, straight where they look, and up or down only when they ask. */
  const tread = (dt: number, asks: Roam) => {
    yaw = asks.facing; turn = yaw + Math.PI;
    const [dx, dz] = strideOf(asks, pack, dt), n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25));
    asks.step[0] = asks.step[1] = 0;
    for (let i = 0; i < n; i++) { at.x += dx / n; at.z += dz / n; world.push(at, RADIUS, TALL); }
    at.x = Math.max(-reach, Math.min(reach, at.x)); at.z = Math.max(-reach, Math.min(reach, at.z));
    const floor = world.floor(at.x, at.y, at.z), was = pack, wasHigh = high;
    if (asks.lift > 0 && !pack) { pack = air = soaring = true; from = at.y; }
    if (pack) {
      rising = 0;
      at.y = Math.min(Math.max(floor, at.y + asks.lift * (asks.fast ? PACE.climb : PACE.lift) * dt), highest + 1500);
      if (asks.lift <= 0 && at.y <= floor + 0.01) pack = air = soaring = false;
    } else if (air || at.y > floor + 0.7) {
      air = true;
      rising -= 9.8 * dt;
      at.y = Math.max(floor, at.y + rising * dt);
      if (at.y <= floor) { air = false; rising = 0; }
    } else at.y += (floor - at.y) * Math.min(1, dt * 12);
    // Under a hill, the roof of the tunnel stops them.
    const bore = tunnels.length ? tunnelLevel(tunnels, at.x, at.y, at.z, 0) : null;
    if (bore !== null && at.y > bore + CLEARANCE - TALL) at.y = bore + CLEARANCE - TALL;
    high = pack && at.y - floor > 8;
    if (pack !== was || high !== wasHigh) say();
    // Cars see them too.
    who.length = 0;
    who.push({ x: at.x, y: at.y, z: at.z, r: RADIUS });
  };
  const poseAvatar = (dt: number) => {
    if (driving && car!.seat) { car!.seat.getWorldPosition(avatar.group.position); car!.seat.getWorldQuaternion(avatar.group.quaternion); }
    else {
      avatar.group.position.copy(at);
      // Skis lie along the slope.
      const slope = skis && !skis.run.air ? -Math.atan(skis.kit.gradeOf(world, at, turn)) : 0;
      avatar.group.rotation.set(slope, turn, 0, "YXZ");
      // And sideways, so neither ski sinks into a hillside. Only the skis, so the person stands upright.
      if (skis) skis.gear.roll = skis.run.air ? 0 : -Math.atan(skis.kit.gradeOf(world, at, turn - Math.PI / 2));
    }
    avatar.step(dt);
  };

  const walker = {
    at, held, go,
    /** Walls and roofs changed, as when a building shows its detail. */
    resurface(next: Solid[]) { contact = next; walls.setSolids(next, roofsNear(city.pieces())); },
    /** Flies to a landmark by itself, on foot or on a ride, from the ground or the air. It gives true once there, and false if someone takes over. */
    fly(look: () => Route | null) {
      if (roam || aboard || still()) return Promise.resolve(false);
      finish(false);
      unski();
      from = at.y; air = pack = soaring = high = true; diving = false; rising = jumps = onward = 0; speed = 1;
      return new Promise<boolean>((end) => { trip = { look, end, last: false, long: 0 }; say(); });
    },
    /** Turns whoever is on foot toward a spot. */
    face(x: number, z: number) { if (!driving && !roam && !aboard && Math.hypot(x - at.x, z - at.z) > 1) { yaw = Math.atan2(at.x - x, at.z - z); turn = yaw + Math.PI; drive.set(0, turn); } },
    /** Goes to a spot in the air and hovers there. */
    async soar(to: { x: number; z: number; high: number; facing: number }) { if (roam || aboard || !await go(to.x, to.z, true)) return false; aloft(to.high, to.facing); return true; },
    /** Goes to someone who is here, once: a few steps in front of them, looking at them, and in the air if they fly. */
    async visit(id: string) {
      const find = () => others?.everybody().find((o) => o.id === id && o.on !== ME);
      let to = find();
      if (!to || roam || aboard || closed()) return false;
      finish(false);
      const move = ++moving;
      if (street && !await street.prepare(to.x, to.z)) return false;
      if (closed() || move !== moving || roam || aboard) return false;
      // They may have moved while the streets around them loaded. If they went far, the spot that is ready is still where they just were.
      const now = find();
      if (now && Math.hypot(now.x - to.x, now.z - to.z) < 40) to = now;
      refresh(to.x, to.z);
      // Someone in the middle of a small jump is met on the ground.
      const under = world.floor(to.x, to.y, to.z);
      to = { ...to, air: to.air && to.y - under > 6 };
      if (!to.air) to.y = under;
      const spot = besideOf(to, (p) => { world.push(p, RADIUS, TALL); p.x = Math.max(-reach, Math.min(reach, p.x)); p.z = Math.max(-reach, Math.min(reach, p.z)); return world.floor(p.x, p.y, p.z); });
      const facing = Math.atan2(to.x - spot.x, to.z - spot.z) - Math.PI;
      at.set(spot.x, spot.y, spot.z);
      if (to.air) aloft(to.y, facing, true);
      else {
        yaw = facing; turn = yaw + Math.PI; pitch = 0.12; rising = above = pace = onward = 0; air = soaring = high = diving = pack = false;
        drive.set(0, turn);
        if (driving) drive.settle(at, turn);
        say();
      }
      // They look at each other, seen a little from the side, so nobody hides the other.
      yaw += 0.35; alone = HAND;
      away = driving ? 8 : 4.6;
      street?.placed();
      return true;
    },
    /** Where the person looks: 0 is north, and it grows toward the west. */
    facing: () => yaw,
    /** How fast they really move over the ground, in meters per second. */
    speed: () => swift,
    /** Which way they move over the ground, counted as `facing` is. Someone who stands goes where they look. */
    heading: () => (swift > 3 ? heading : yaw),
    /** A thumb stick, from -1 to 1 each way. */
    push(x: number, y: number) { sideways = x; forward = y; },
    /** Again and again without landing, on the way up, falling or hovering. The first one turns hovering on. */
    jump,
    /** Starts or stops hovering. From the ground it jumps first, and it lasts until landing. */
    hover() { hover(!pack); },
    /** Comes down fast for as long as it is on, falling or hovering. It does nothing on the ground, so holding the key to run doesn't cut a jump short. */
    dive(on: boolean) { if (roam || aboard || skis || still()) return; if (on) finish(false); const to = on && air; if (to !== diving) { diving = to; say(); } },
    /** Changes how someone gets around, right where they are: on foot, on something to ride, or with something to fly with. Nothing takes off by itself, and whoever is in the air stays there. A ride is loaded when it is chosen. If that fails, everything stays as it was. */
    async use(way: Way, paint: PaintName, url: string) {
      if (closed() || roam) return;
      finish(false);
      unski();
      const request = ++asked;
      // On someone else's ride, the choice waits until they get off.
      if (aboard) { if (!isRide(way)) { now = way; carry = isGear(way); } return; }
      if (isRide(way)) {
        if (way !== ride || paint !== coat) {
          const made = await loadRide(way, paint, url, renderer, city.light, city.scene, () => request !== asked || closed()).catch((e) => { if (request === asked && !closed()) throw e; });
          // Something else was chosen while it loaded, or the city was left.
          if (!made) return;
          if (request !== asked || closed()) return made.dispose();
          car?.dispose();
          if (drive.cycling || way === "bike") {
            const speed = drive.along(turn);
            drive = driveOf(world, way);
            drive.set(speed, turn);
            if (driving && ready()) drive.settle(at, turn);
          }
          car = made; ride = way; coat = paint;
          addTraveler(city.scene, car.group, car.jets);
        }
        carry = false;
        now = way;
        mount(true);
      } else {
        mount(false);
        now = way;
        carry = isGear(way);
        avatar.wear(isGear(way) ? way : "jetpack");
        if (!carry) hover(false);
      }
    },
    /** Puts skis on where they are, on foot, or takes them off. */
    async ski(on: boolean) {
      if (closed() || roam || aboard) return;
      finish(false);
      const request = ++asked;
      if (!on) return unski();
      if (skis) return;
      const kit = await import("./ski.ts");
      // Something else was chosen while it loaded, or the city was left.
      if (request !== asked || closed() || aboard) return;
      mount(false);
      now = "walk"; carry = pack = soaring = diving = high = false;
      let gear!: import("./ski.ts").Skis;
      avatar.wear((body) => (gear = kit.skisOf(body)));
      const run = kit.start(at.x, at.y, at.z, turn);
      run.air = air; run.vy = air ? rising : 0;
      const snow = kit.snowOf(renderer, city.light);
      addTraveler(city.scene, snow.ball, snow.puffs);
      skis = { kit, run, gear, hop: false, lean: 0, ball: null, out: false, climb: 0, snow };
      say();
    },
    /** What others see of someone on skis: skiing, or rolling in a snowball. */
    snow: (): "ski" | "snowball" | null => (!skis ? null : skis.ball ? "snowball" : "ski"),
    /** How fast someone on skis goes, in meters per second, and how far they have come. `out` is true when they can break out of a snowball. */
    skiRun: () => (!skis ? null : skis.ball ? { speed: skis.kit.pace(skis.ball), meters: skis.ball.meters, out: skis.ball.age > skis.kit.ESCAPE } : { speed: skis.run.speed, meters: skis.run.meters, out: false }),
    /** What they are doing right now, for the next map. */
    pass: (): Passing => {
      const decks = air ? [] : world.levels(at.x, at.z), level = decks.findIndex((d) => Math.abs(d - at.y) < 1.5);
      return { deck: level < 0 ? null : { level, of: decks.length }, x: at.x, y: at.y, z: at.z, held: [...held], way: now, coat, yaw, pitch, turn, away, rising, above, close, jumps, from, speed, sideways, forward, pace, onward, ahead: drive.along(turn), air, soaring, high, diving, pack };
    },
    /** Goes on from where someone was in another map, without losing speed. They should already be on the same ride. */
    take(p: Passing) {
      unski();
      finish(false);
      moving++;
      refresh(p.x, p.z);
      at.set(p.x, p.air ? p.y : Math.max(p.y, world.ground(p.x, p.z)), p.z);
      held.clear();
      for (const k of p.held) held.add(k);
      ({ yaw, pitch, turn, away, rising, above, close, jumps, from, speed, sideways, forward, pace, onward, air, soaring, high, diving, pack } = p);
      drive.set(p.ahead, turn);
      // The same bridge can be a few meters higher or lower on the next map, so they stay on the same deck.
      const decks = p.deck ? world.levels(p.x, p.z) : [];
      if (p.deck && decks.length) {
        const road = decks.length === p.deck.of ? decks[p.deck.level] : decks.reduce((a, b) => (Math.abs(b - p.y) < Math.abs(a - p.y) ? b : a));
        // Maps project longitude at different latitudes. Keep the exact height
        // when they agree to a tenth of a millimeter on the same slope.
        at.y = Math.abs(road - p.y) < 0.0001 ? p.y : road;
      }
      // The two maps can differ a little, and nobody may arrive inside a wall.
      if (driving) drive.settle(at, turn); else world.push(at, RADIUS, TALL);
      say();
    },
    /** Tells someone each time driving or hovering starts or stops. */
    watch(f: (d: Doing) => void) { tell = f; say(); },
    /** Another person is here, or has moved. `car` is the file of the car. */
    meet(id: string, who: string, step: Other, car: string, name = "") { if (!closed()) (others ??= othersOf({ scene: city.scene, light: city.light, renderer, ground: world.ground, folder, car, named: () => named })).set(id, who, step, name); },
    /** They left. Without an id, everybody did. */
    part(id?: string) { if (id === undefined) others?.clear(); else others?.remove(id); },
    /** Someone got on another person's ride, or on this person's with `ME`, or off with null. */
    seat(id: string, on: string | null, seat = 0) { others?.ride(id, on, seat); },
    /** Everybody else on this map, with where they are and how far that is in meters. */
    everybody: () => (others?.everybody() ?? []).map((o) => ({ ...o, /** On this person's own ride. */ mine: o.on === ME, far: Math.hypot(o.x - at.x, o.y - at.y, o.z - at.z) })),
    /** Everybody within so many meters, nearest first, with what they ride. */
    nearby: (reach: number) => others?.near(reach) ?? [],
    /** Gets on someone's ride, who takes this person along from then on, or off it with null: on the ground where they are, or hovering in the air. */
    board(on: { id: string; seat: number } | null) {
      if (roam || closed() || Boolean(on) === Boolean(aboard)) { if (on && aboard) aboard = on; return; }
      finish(false);
      unski();
      held.clear(); sideways = forward = pace = onward = rising = 0; diving = false;
      if (on) { asked++; mount(false); aboard = on; pack = air = soaring = high = false; say(); return; }
      // Off to the side, each from their own seat, so nobody ends up standing inside the ride.
      const out = [2.4, -2.4, 3.6][(aboard!.seat - 1) % 3] ?? 2.4;
      at.x += Math.cos(turn) * out; at.z -= Math.sin(turn) * out;
      aboard = null;
      avatar.sit(null);
      avatar.wear(isGear(now) ? now : "jetpack");
      const floor = world.floor(at.x, at.y, at.z);
      if (at.y - floor > 2) { from = floor; air = pack = soaring = high = true; jumps = speed = 1; }
      else { at.y = floor; world.push(at, RADIUS, TALL); }
      drive.set(0, turn);
      if (isRide(now) && car) mount(true);
      say();
    },
    /** A name over this person. */
    name: label.name,
    /** Whether names show on this screen, over everybody here and on the map. It changes nothing for others. */
    names(show: boolean) { named = show; },
    /** Puts simulated people on the streets, from the file at this address, or takes them away with null. They are scenery, and nobody else sees them. */
    people,
    /** Shows the birds and squirrels, as from the start, or takes them away. */
    animals(on: boolean) { wild = on; if (!on) animals?.clear(); },
    get named() { return named; },
    /** An emoji over someone's head, or over this person's own. */
    say(emoji: string, id?: string) { if (id === undefined) bubble.say(emoji); else others?.say(id, emoji); },
    /** The lights, signs, benches and other things that stand in the street around them. */
    posts: () => [...things.standing, ...things.furniture.flatMap((f) => f.posts)],
    /** The wall that the shops nearby take. */
    shopSpaces: () => shops?.spaces(),
    /** The shop whose sign is at a spot on the screen, from -1 to 1 each way. */
    shop(x: number, y: number) {
      if (!shops || !lens) return null;
      caster.setFromCamera(new THREE.Vector2(x, y), lens);
      const r = caster.ray, o = r.origin, d = r.direction;
      return shops.under(r, (far) => { const wall = pick(r, world.between(o.x, o.z, o.x + d.x * far, o.z + d.z * far).filter((s) => !s.site)); return Boolean(wall) && distanceTo(r, wall!) < far; });
    },
    /** Hands the person to someone with a headset, or back to the keys. They go on foot, and whoever is in the air stays there. */
    embody(asks: Roam | null) {
      if (roam === asks) return;
      finish(false);
      unski();
      view = "behind";
      held.clear();
      sideways = forward = pace = onward = rising = 0; diving = false;
      if (asks) { asked++; mount(false); now = "walk"; carry = false; avatar.hover(false, false, 0, 0, 0); }
      else { pitch = 0.12; away = 1; }
      roam = asks;
      say();
    },
    /** Follows something thrown from a hand to where it lands. There is no spot when a wall is in the way, or nobody could stand there. */
    throw(start: THREE.Vector3, way: THREE.Vector3): { line: THREE.Vector3[]; spot: Landing | null } {
      const line: THREE.Vector3[] = [], p = start.clone(), v = way.clone().multiplyScalar(11);
      for (let i = 0; i < 48; i++) {
        const before = p.y;
        p.addScaledVector(v, 0.05); v.y -= 9.8 * 0.05;
        const floor = world.floor(p.x, before, p.z);
        if (p.y <= floor) {
          const spot = { x: p.x, y: floor, z: p.z };
          world.push(spot, RADIUS, TALL);
          const fits = Math.hypot(spot.x - p.x, spot.z - p.z) < 1 && Math.abs(spot.x) < reach && Math.abs(spot.z) < reach && (!street || street.ready(spot.x, spot.z));
          line.push(new THREE.Vector3(spot.x, floor, spot.z));
          return { line, spot: fits ? { ...spot, y: world.floor(spot.x, floor, spot.z) } : null };
        }
        if (walls.push({ x: p.x, y: p.y, z: p.z }, 0.05, 0.05)) break;
        line.push(p.clone());
      }
      return { line, spot: null };
    },
    /** Puts someone with a headset down where they pointed. */
    land(spot: Landing) { if (!ready()) return; at.set(spot.x, spot.y, spot.z); pack = air = soaring = high = false; rising = 0; say(); },
    look(dx: number, dy: number) {
      if (still()) { spin = turned(spin, dx, dy); return; }
      alone = HAND; yaw -= dx * 0.005; pitch = tilted(view, pitch + dy * 0.004);
    },
    /** Brings the circling camera nearer or farther, by a factor. */
    zoom(by: number) { if (still()) spin = pulled(spin, by); },
    view: () => view,
    /** Changes how they are seen. Circling them holds them right where they are, in midair too. A headset has its own. */
    setView(next: View) {
      if (roam || next === view) return;
      if (next === "orbit") {
        finish(false);
        held.clear(); sideways = forward = pace = onward = rising = swift = 0; diving = false;
        drive.set(0, turn);
        spin = spinFrom(view, yaw, pitch, Math.max(4.6, away));
      }
      // After a picture, they look the way they did before.
      else pitch = tilted(next, pitch);
      view = next;
      say();
    },
    /** Moves the person one step, and puts the camera behind them. */
    step(dt: number, camera: THREE.PerspectiveCamera) {
      const { x: wasX, z: wasZ } = at;
      atop.look(at, city.rails()?.movers, city.cars);
      // A train or a car takes whoever stands on it along, and around its curves.
      const bend = atop.along(at, dt), drift = atop.pace;
      if (bend) { if (driving) drive.set(drive.along(turn), turn + bend); turn += bend; yaw += bend; }
      const safe = ready(), before = at.y;
      if (safe) refresh(at.x, at.z);
      streets.follow(at.x, at.z, contact, 3);
      streets.plant(at.x, at.z, things.planting, net, things.treesNear);
      raised?.follow(at.x, at.z);
      if (streets.shiny()) {
        // The lights ahead count, because nobody sees what a puddle behind them mirrors.
        camera.getWorldDirection(gaze).setY(0).normalize().multiplyScalar(20);
        streets.lights(signsLit(), city.cars, at.x + gaze.x, at.z + gaze.z);
      }
      // Only traffic that could be reached in this step.
      things.drive(city.cars, at);
      const ahead = Number(held.has("up")) - Number(held.has("down")) + forward, side = Number(held.has("right")) - Number(held.has("left")) + sideways, hovering = air && pack && rising < 3 && (soaring || at.y - world.floor(at.x, at.y, at.z) > 4), pressed = Math.hypot(ahead, side) > 0.15, flying = air && pack, going = !flying && !driving && pressed, fast = (held.has("fast") && !diving) || Math.hypot(sideways, forward) > 0.92 ? RUN : WALK;
      if (retryArrival) {
        if (pressed || air || driving || skis || trip || roam || aboard) retryArrival = undefined;
        else if (sidewalk && safe) { retryArrival(); retryArrival = undefined; }
      }
      // The docks load after the streets. Whoever has not moved since they arrived beside one stands on it then.
      if (berth) {
        const dock = city.docks();
        if (pressed || air || driving || skis || trip || roam || aboard || at.x !== berth.x || at.z !== berth.z) berth = null;
        else if (dock && safe) { const spot = ontoDock(at, dock, city.ground); if (spot) { at.x = spot.x; at.z = spot.z; } berth = null; }
      }
      let floor = at.y;
      if (trip && pressed) finish(false);
      if (roam) { if (safe && dt > 0) tread(dt, roam); }
      else if (aboard) {
        // Whoever drives decides where it goes, and which way everybody looks.
        const h = others?.host(aboard.id);
        if (h) {
          at.set(h.x, h.y, h.z); turn = h.turn;
          alone = Math.max(0, alone - dt);
          if (!alone) { const off = turn - Math.PI - yaw; yaw += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * 3.5); }
        }
        floor = world.floor(at.x, at.y, at.z);
        who.length = 0;
      }
      else if (still()) {
        sideways = forward = 0;
        held.clear();
        floor = driving ? drive.floor(at, turn) : world.floor(at.x, at.y, at.z);
        // A dock that loads after they came lifts them out of the water.
        if (!air && !skis && floor > at.y) at.y = floor;
        if (driving) poseCar(dt, floor, air && pack, false, 0);
        // Skis stay as they were.
        else if (skis) avatar.play("idle");
        else if (air) avatar.fly(0, at.y - floor);
        else avatar.play("idle");
        poseAvatar(dt);
        atop.stand(at, air, driving);
        // Cars still see them, and stop.
        who.length = 0;
        if (!atop.riding) for (const o of driving ? drive.ends : [0]) who.push({ x: at.x + Math.sin(turn) * o, y: at.y, z: at.z + Math.cos(turn) * o, r: driving ? drive.radius : RADIUS });
      }
      else if (trip && dt > 0) {
        glide(dt);
        floor = world.floor(at.x, at.y, at.z);
        avatar.hover(!driving, !driving, 0, Math.min(1, pace / 85), 1);
        if (driving) poseCar(dt, floor, true, false, 0); else avatar.fly(0, at.y - floor);
        poseAvatar(dt);
        who.length = 0;
      } else if (skis && safe && dt > 0) {
        const s = skis, r = s.run, tuck = ahead > 0.3, brake = ahead < -0.3, steer = Math.max(-1, Math.min(1, side));
        const slope = { floor: (x: number, y: number, z: number) => world.floor(x, y, z), push: (p: { x: number; y: number; z: number }, radius = RADIUS) => Boolean(world.push(p, radius, TALL)) };
        let spray = 0;
        if (s.ball) {
          const b = s.ball, broke = s.kit.rollStep(b, slope, s.out, dt) || Math.abs(b.x) > reach || Math.abs(b.z) > reach;
          at.set(Math.max(-reach, Math.min(reach, b.x)), b.y, Math.max(-reach, Math.min(reach, b.z)));
          if (s.kit.pace(b) > 0.3) turn = Math.atan2(b.vx, b.vz);
          s.snow.roll(b, dt);
          air = b.air; rising = b.vy;
          if (broke) {
            s.snow.burst(b);
            s.run = s.kit.backOn(b, turn);
            s.ball = null; s.climb = s.kit.CLIMB_OUT;
          }
        } else {
          // Climbing up out of the snow takes nothing from how fast they go.
          s.climb = Math.max(0, s.climb - dt);
          r.x = at.x; r.y = at.y; r.z = at.z;
          const fell = s.kit.skiStep(r, { steer, tuck, brake, hop: s.hop }, slope, dt);
          if (Math.abs(r.x) > reach || Math.abs(r.z) > reach) r.speed = 0;
          at.set(Math.max(-reach, Math.min(reach, r.x)), r.y, Math.max(-reach, Math.min(reach, r.z)));
          turn = r.heading;
          if (fell) s.ball = s.kit.startBall(r);
          s.gear.tuck = Number(tuck && r.speed >= 6);
          s.lean += ((r.air ? 0 : steer * Math.min(1, r.speed / 12)) - s.lean) * Math.min(1, dt * 6);
          // Snow flies from turning and braking, and a little from going fast.
          spray = r.air || fell ? 0 : Math.min(1, r.speed / 10) * Math.min(1, (brake ? 1 : 0) + Math.abs(steer) * 0.9 + Math.max(0, r.speed - 15) / 25);
          air = r.air; rising = r.vy;
        }
        s.out = s.hop = false;
        s.snow.step(dt, at);
        floor = world.floor(at.x, at.y + 1.5, at.z);
        avatar.hover(true, true, s.lean, 0, 0);
        avatar.play(spray ? "run" : "idle", spray ? spray * 1.8 : 1);
        poseAvatar(dt);
        // Up out of the snow.
        if (s.climb > 0) avatar.group.position.y -= (s.climb / s.kit.CLIMB_OUT) * 1.3;
        // The view swings behind them, unless someone has just looked around.
        alone = Math.max(0, alone - dt);
        if (!alone) { const off = turn - Math.PI - yaw; yaw += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * (s.ball ? 1.5 : 3)); }
        who.length = 0;
        who.push({ x: at.x, y: at.y, z: at.z, r: s.ball?.radius ?? RADIUS });
      } else if (safe && dt > 0) {
        // A ride that a wall has stopped builds up its speed again.
        onward = heldFor(driving && !hovering && drive.along(turn) < 5 ? Math.min(onward, 0.5) : onward, (driving ? ahead : Math.hypot(ahead, side)) > 0.5, dt);
        const rush = rushOf(onward), gear = gearOf(onward), run = fast * (1 + (ON_FOOT - 1) * rush) * gear;
        if (going) {
          const way = Math.atan2(-Math.sin(yaw) * ahead + Math.cos(yaw) * side, -Math.cos(yaw) * ahead - Math.sin(yaw) * side), off = Math.atan2(Math.sin(way - turn), Math.cos(way - turn));
          turn += off * Math.min(1, dt * 12);
          // Small steps, so nobody runs through a wall when the computer is slow.
          const n = Math.ceil((run * dt) / 0.25);
          for (let i = 0; i < n; i++) { at.x += (Math.sin(way) * run * dt) / n; at.z += (Math.cos(way) * run * dt) / n; world.push(at, RADIUS, TALL); }
          at.x = Math.max(-reach, Math.min(reach, at.x)); at.z = Math.max(-reach, Math.min(reach, at.z));
        }
        const boost = driving && !hovering && !diving && held.has("fast") && ahead > 0;
        if (driving && !flying) turn = drive.step(at, turn, dt, { gas: Math.max(-1, Math.min(1, ahead)), steer: Math.max(-1, Math.min(1, side)), boost, air, rush, gear });
        soaring = hovering;
        // A jump starts with the speed someone has, and takes nothing away from a flight.
        if (!flying) pace = driving ? drive.along(turn) : going ? run : 0;
        else {
          // Any direction counts at once, on the way up too. Flying forward, left and right also turn the view, for long curves. With nothing pressed they stay where they are.
          const lean = Math.max(-1, Math.min(1, ahead)), across = Math.max(-1, Math.min(1, side));
          if (hovering) yaw -= across * Math.max(0, lean) * 1.1 * dt;
          ({ turn, pace } = steerOf({ turn, pace }, { yaw, ahead: lean, side: across, run: driving ? WALK : run, top: hoverOf(1).ahead * (1 + (FLYING - 1) * rush) * gearOf(onward, true), rising: !hovering, ride: driving }, dt));
          const n = Math.max(1, Math.ceil((Math.abs(pace) * dt) / 0.25));
          if (hovering && !diving) rising += (-hoverOf(lean).sink - rising) * Math.min(1, dt * 5);
          for (let i = 0; i < n; i++) { at.x += (Math.sin(turn) * pace * dt) / n; at.z += (Math.cos(turn) * pace * dt) / n; if (driving) drive.settle(at, turn); else world.push(at, RADIUS, TALL); }
          // The car keeps this speed when it stops hovering.
          if (driving) drive.set(pace, turn);
          at.x = Math.max(-reach, Math.min(reach, at.x)); at.z = Math.max(-reach, Math.min(reach, at.z));
        }
        // A car can leave the edge of the map only as far as people can.
        if (driving) { at.x = Math.max(-reach, Math.min(reach, at.x)); at.z = Math.max(-reach, Math.min(reach, at.z)); }
        // Whoever leaves a moving roof keeps its speed until they land, or glides to a stop once they hover.
        if (air && !atop.riding && (drift.x || drift.z)) {
          const n = Math.ceil((Math.hypot(drift.x, drift.z) * dt) / 0.25), slow = hovering ? Math.exp(-2.5 * dt) : 1;
          for (let i = 0; i < n; i++) { at.x += (drift.x * dt) / n; at.z += (drift.z * dt) / n; if (driving) drive.settle(at, turn); else world.push(at, RADIUS, TALL); }
          at.x = Math.max(-reach, Math.min(reach, at.x)); at.z = Math.max(-reach, Math.min(reach, at.z));
          drift.x *= slow; drift.z *= slow;
        }
        // Rising takes the most power, and coming down fast almost none.
        avatar.hover(hovering && !driving, (carry || (pack && air)) && !driving, side, Math.min(1, pace / 85), !pack ? 0 : diving ? 0.2 : rising > 3 ? 1.2 : 0.7 + 0.3 * Math.min(1, Math.abs(pace) / 85));
        floor = driving ? drive.floor(at, turn) : world.floor(at.x, at.y, at.z);
        // Small drops, such as a slope, are walked down instead of fallen.
        if (!air && at.y > floor + 0.5) { air = true; from = at.y; jumps = 0; speed = 1; }
        if (air) { if (diving) rising = diveOf(rising, dt, ceilingOf(highest, from)); else if (!hovering) rising -= pullOf(rising) * dt; at.y = liftOf(at.y, rising, floor, dt); if (rising <= 0 && at.y <= floor) { at.y = floor; air = false; if (driving) car!.land(-rising); else if (!pressed) avatar.land(); if (pack) { pack = false; say(); } } } else at.y = floor;
        if (!air) { rising = 0; drift.x = drift.z = 0; }
        // Under a hill, the roof of the tunnel stops them.
        const bore = tunnels.length ? tunnelLevel(tunnels, at.x, before, at.z, 0) : null;
        if (bore !== null && at.y > bore + CLEARANCE - TALL) { at.y = bore + CLEARANCE - TALL; rising = Math.min(0, rising); }
        const up = air && (high || at.y - floor > 8);
        if (up !== high || (diving && !air)) { high = up; diving &&= air; say(); }
        if (driving) {
          poseCar(dt, floor, hovering, boost, flying ? -side * 0.4 : drive.wheel, ahead > 0);
          // The view swings behind the car, unless someone has just looked around.
          alone = Math.max(0, alone - dt);
          if (!hovering && !alone && (drive.along(turn) > 3 || view === "first")) { const off = turn - Math.PI - yaw; yaw += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * 3.5); }
        } else if (air) avatar.fly(rising / speed, at.y - floor);
        else if (going) avatar.play("run", (fast === RUN ? 1.8 : 1.1) + 0.7 * rush, (fast === RUN ? 0.16 : -0.1) + 0.12 * rush);
        else avatar.play("idle");
        poseAvatar(dt);
        atop.stand(at, air, driving);
        // Cars see the person, or the whole length of the car. The one under them doesn't stop for them.
        who.length = 0;
        if (!atop.riding) for (const o of driving ? drive.ends : [0]) who.push({ x: at.x + Math.sin(turn) * o, y: at.y, z: at.z + Math.cos(turn) * o, r: driving ? drive.radius : RADIUS });
        // A car that comes too close pushes, and nobody stands inside one.
        if (!going && !driving) world.push(at, RADIUS, TALL);
        else if (driving && Math.abs(drive.along(turn)) < 0.5) drive.settle(at, turn);
      } else {
        // A newly transferred frame must place the ride without simulating
        // another collision or a step down onto the receiving deck.
        if (driving) poseCar(0, drive.floor(at, turn), hovering, false, drive.wheel);
        poseAvatar(0);
      }
      if (dt > 0) swift += (Math.min(1000, Math.hypot(at.x - wasX, at.z - wasZ) / dt) - swift) * Math.min(1, dt * 4);
      if (dt > 0 && Math.hypot(at.x - wasX, at.z - wasZ) > 0.01) heading = Math.atan2(wasX - at.x, wasZ - at.z);
      leaves.follow(at, dt);
      lines?.follow(at.x, at.z, contact);
      posts.follow(at.x, at.z, dt);
      plates?.follow(renderer, at.x, at.z, street ? contact : undefined);
      shops?.follow(renderer, at.x, at.z, street ? contact : undefined);
      fronts.follow(at.x, at.z, contact, yaw, planted, plates, shops);
      homes?.follow(at.x, at.z, contact, shops);
      mail?.follow(at.x, at.z, street ? contact : undefined);
      garden?.follow(at.x, at.z, contact);
      city.pools()?.wade([{ id: ME, x: at.x, y: at.y, z: at.z, r: driving ? drive.radius : RADIUS, tall: TALL, air }, ...(others?.everybody() ?? []).map((o) => ({ id: o.id, x: o.x, y: o.y, z: o.z, r: RADIUS, tall: TALL, air: o.air }))], dt);
      meadow?.follow(at, dt, contact);
      climbs?.follow(at.x, at.z, contact);
      fenced?.follow(at.x, at.z, contact);
      names?.follow(renderer, at.x, at.z, contact);
      items?.follow(at.x, at.z, contact);
      if (wild && ready()) animals?.follow(dt, at, swift, camera, others?.around(130));
      lens = camera;
      const coupe = driving && !car!.seat;
      if (!driving) city.tunnels.own = null;
      lamp.step(coupe, city.tunnels.at(at.x, at.y + 0.5, at.z));
      if (glints.falling(dt, at.y)) {
        camera.getWorldDirection(gaze).setY(0).normalize().multiplyScalar(12);
        if (coupe) Object.assign(own, { x: at.x, y: at.y, z: at.z, sin: Math.sin(turn), cos: Math.cos(turn) });
        glints.show(glints.choose(posts.lit, signsLit(), city.cars, coupe ? own : null, at.x + gaze.x, at.z + gaze.z));
      }
      if (roam) {
        trim.follow(at, contact);
        avatar.group.visible = false;
        crowd?.follow(at, dt, city.raining(), yaw);
        others?.step(dt, at, camera, 1);
        bubble.sprite.visible = label.sprite.visible = false;
        return aim.set(at.x, at.y + 1.5, at.z);
      }

      const sitting = driving || Boolean(aboard);
      // Inside a snowball there is nothing to see, so it is watched from outside.
      if (!skis?.ball && (view === "first" || (still() && spin.eyes))) {
        aim.set(at.x, at.y + (driving && drive.cycling ? EYES.cycling : driving && now === "duck" ? EYES.duck : sitting ? EYES.sitting : EYES.standing), at.z);
        eye.copy(aim);
        // On skis they look down the slope, or a steep one would leave only sky.
        const [bx, by, bz] = still() ? backOf(spin.yaw, spin.pitch) : backOf(yaw, pitch + (skis ? Math.max(0, -Math.atan(skis.kit.gradeOf(world, at, turn))) * 0.8 : 0));
        camera.position.copy(eye);
        camera.near = 0.15;
        camera.updateProjectionMatrix();
        camera.lookAt(eye.x - bx, eye.y - by, eye.z - bz);
        camera.updateMatrixWorld();
        trim.follow(camera, contact);
        crowd?.follow(at, dt, city.raining(), yaw, camera);
        others?.step(dt, at, camera, driving && !car!.seat ? 1.7 : 1, { x: at.x, y: at.y, z: at.z, turn, air, speed: swift, seats: driving ? car!.seats : undefined, sit: driving ? car!.along ?? car!.sit : undefined }, aboard && { body: avatar, on: aboard.id, seat: aboard.seat });
        // After the others, which place this body on another's ride. Nobody sees themselves.
        avatar.group.visible = false;
        if (car) car.group.visible = driving;
        bubble.sprite.visible = label.sprite.visible = false;
        // The city keeps loading around the person.
        return aim.set(at.x, at.y + 1.5, at.z);
      }
      /** What this person takes others along on, and their own body while someone takes them along. */
      const mine: Host = { x: at.x, y: at.y, z: at.z, turn, air, speed: swift, seats: driving ? car!.seats : undefined, sit: driving ? car!.along ?? car!.sit : undefined }, guest = aboard && { body: avatar, on: aboard.id, seat: aboard.seat };
      aim.set(at.x, at.y + (sitting ? (driving && drive.cycling ? 1.02 : 1.3) : 1.5), at.z);
      // High up, the camera moves back and looks down a little, to show the city.
      above += ((still() ? 0 : Math.min(3, Math.max(0, at.y - floor) / 25)) - above) * Math.min(1, dt * 5);
      close += (Number(hovering) - close) * Math.min(1, dt * 2);
      // On skis the camera falls back with speed, and looks down the slope.
      const steep = skis ? Math.max(0, -Math.atan(skis.kit.gradeOf(world, at, turn))) : 0;
      const far = ((driving && drive.cycling ? 6.2 : sitting ? 7.4 + (driving ? Math.max(0, drive.along(turn)) * 0.022 : 0) : 4.6 + (!skis ? 0 : skis.ball ? 1.5 + skis.ball.radius * 2 + skis.kit.pace(skis.ball) * 0.09 : 0.8 + skis.run.speed * 0.09)) + 5 * Math.sqrt(above)) * (1 - 0.4 * close), down = Math.min(1.2, pitch + above * 0.12 + steep * 0.8);
      const back = new THREE.Vector3(...(still() ? backOf(spin.yaw, spin.pitch) : backOf(yaw, down))), want = still() ? spin.far : far;
      ray.set(aim, back);
      const around = world.between(at.x, at.z, at.x + back.x * (want + 0.5), at.z + back.z * (want + 0.5)).filter((s) => !s.site), wall = pick(ray, around.filter((s) => !s.rough)), hit = new THREE.Vector3();
      let room = want;
      // A 3D model stops the camera only where it draws something, so people can be seen under an arch or a porch.
      if (around.some((s) => s.rough && pick(ray, [s]))) room = Math.max(0.15, Math.min(room, world.reach(aim, back, want + 0.4) - 0.4));
      if (wall) { const d = distanceTo(ray, wall); if (d < room + 0.4) room = Math.max(0.15, d - 0.4); }
      // The camera stops at the inside of a tunnel wall unless the ray goes out a portal.
      const tunnel = tunnels.length ? tunnelAt(tunnels, aim.x, aim.y, aim.z, 0) : null;
      if (tunnel) {
        const across = back.x * tunnel.dz - back.z * tunnel.dx;
        if (Math.abs(across) > 1e-9) {
          const distance = (Math.sign(across) * (tunnel.half - WALL_HALF) - tunnel.side) / across;
          const along = tunnel.along + distance * (back.x * tunnel.dx + back.z * tunnel.dz);
          if (distance >= 0 && along >= 0 && along <= tunnel.length) {
            const inside = Math.max(0.05, distance - 0.35);
            room = Math.min(room, inside);
            away = Math.min(away, inside);
          }
        }
      }
      // In quickly, so a wall never fills the view, and out slowly.
      away += (room - away) * Math.min(1, dt * (room < away ? 30 : still() ? 12 : 3));
      // With no room behind, the person would fill the view.
      avatar.group.visible = (!driving || Boolean(car?.seat)) && away > 1.5 && !skis?.ball;
      if (car) car.group.visible = driving && away > (drive.cycling || still() ? 1.5 : 3);
      eye.copy(aim).addScaledVector(back, away);
      const level = tunnels.length ? tunnelLevel(tunnels, eye.x, at.y, eye.z) : null;
      // Out of tunnels, hills and roofs stay out of the way. On skis the camera trails far enough that it sees from close by, or walls beside it would be cut.
      const under = (x: number, z: number) => world.floor(x, aim.y, z);
      let near = skis ? 0.3 : Math.max(0.3, (away - 5) * 0.5);
      if (level === null) near = clearSight(aim, eye, under, near);
      else {
        eye.y = Math.max(level + 0.3, Math.min(eye.y, level + CLEARANCE - 0.3));
        // The camera of a fast car leaves out what is right in front of it. In a tunnel that would be the wall.
        if (clearWalls(tunnels, eye, at.y) || tunnel) near = 0.3;
      }
      camera.position.copy(eye);
      // High up nothing is close, and distant buildings would flicker.
      camera.near = near;
      camera.updateProjectionMatrix();
      camera.lookAt(hit.copy(aim));
      camera.updateMatrixWorld();
      trim.follow(camera, contact);
      crowd?.follow(at, dt, city.raining(), yaw, camera);
      others?.step(dt, at, camera, coupe ? 1.7 : 1, mine, guest);
      head.set(at.x, at.y + Math.max(aboveHead(now), skis?.ball ? skis.ball.radius * 2 + 0.4 : 0), at.z);
      head.y += label.step(head, eye, named && away > 1.5, fits(camera));
      bubble.step(dt, head, eye);
      return aim;
    },
    leave() { if (gone) return; finish(false); gone = true; moving++; asked++; void people(null); city.obey(null); others?.dispose(); bubble.dispose(); label.dispose(); skis?.snow.dispose(); lamp.off(); avatar.dispose(); car?.dispose(); leaves.dispose(); fronts.dispose(); streets.dispose(); raised?.dispose(); garden?.dispose(); meadow?.dispose(); climbs?.dispose(); fenced?.dispose(); trim.dispose(); homes?.dispose(); posts.dispose(); glints.dispose(); shops?.dispose(); plates?.dispose(); mail?.dispose(); lines?.dispose(); names?.dispose(); items?.dispose(); animals?.dispose(); stage.removeFromParent(); },
  };
  await Promise.all([stage.settled(), cars]);
  // The first picture had to lay all of this at once, which froze the page. So it lies there before, one part at a time.
  for (const lay of [() => streets.follow(at.x, at.z, contact), () => posts.follow(at.x, at.z, 0), () => trim.follow(at, contact)]) {
    if (closed()) break;
    lay();
    await streetFrame();
  }
  if (closed()) { walker.leave(); return null; }
  stage.visible = true;
  return walker;
}

/** How far along a ray a building's nearest wall is. */
function distanceTo(ray: THREE.Ray, s: Solid) {
  const { origin: o, direction: d } = ray;
  let near = Infinity;
  s.ring.forEach((a, i) => {
    const b = s.ring[(i + 1) % s.ring.length], ex = b.x - a.x, ez = a.y - b.y, det = d.x * ez - d.z * ex;
    if (Math.abs(det) < 1e-9) return;
    const wx = a.x - o.x, wz = -a.y - o.z, k = (wx * ez - wz * ex) / det, along = (wx * d.z - wz * d.x) / det;
    if (k > 0 && along >= 0 && along <= 1) near = Math.min(near, k);
  });
  return near;
}

// Local study. One batch of street details, created only by the walking viewer.
function frontages(scene:THREE.Scene, world:ReturnType<typeof worldOf>, district:number, night:{value:number},things:ReturnType<typeof thingsOf>,net:ReturnType<typeof roadsOf>, streets:ReturnType<typeof streetsOf>, style:Look, sells:(id:string)=>boolean){
 if(district<0)return {follow(..._args:unknown[]){},dispose(){}}
 const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})
 // Keep the brightest trim above 1.0 when storing normalized colors.
 material.color.setScalar(1.25)
 const mesh=new THREE.Mesh(new THREE.BufferGeometry(),material)
 mesh.renderOrder=11;scene.add(mesh)
 let x0=Infinity,z0=Infinity
 const schemes=[
  [0x172835,0xb78c55,0x364554,0x9ba8a4], // New York
  [0x692f23,0xd0a577,0x31423f,0xb46b52], // Philadelphia
  [0x173d38,0xe2c88f,0x922e24,0xe7d4ad], // Paris
  [0x143733,0xcea261,0x4b2021,0x9f6048] // London
 ]
 const [paint,trim,accent,stone]=schemes[district]
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=272
 const ctx=canvas.getContext('2d')!
 const hex=(v:number)=>'#'+v.toString(16).padStart(6,'0')
 const rect=(c:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 for(let i=0;i<4;i++){
  ctx.save();ctx.translate(i*256,0)
  const frame=hex(i%2?accent:paint),gold=hex(trim), edge=hex(stone)
  rect(frame,0,0,256,256)
  rect('#0005',0,0,256,8);rect(gold,0,10,256,2)
  rect('#111a1e',6,49,244,199);rect(gold,3,44,250,3)
  // Use the existing four panels for a warm shop, gallery, lobby and dark frontage.
  const interior=['#edb773','#bb8760','#c9d2ce','#737f84'][i]
  rect('#ffffff20',0,14,256,2)
  rect('#040f1455',0,40,256,4)
  for(let q=0;q<4;q++){
    rect('#110d0a44',q*64+8,18,51,18)
    rect('#e0c39d55',q*64+8,18,51,1)
  }
  const n=district===0?5:4
  for(let j=0;j<n;j++){
   const w=236/n-4,x=12+j*236/n
   const door=j===(i%2?1:n-1)
   let glass=ctx.createLinearGradient(0,58,0,227)
   glass.addColorStop(0,'#35434b');glass.addColorStop(.32,i===1?'#9d8163':'#627883');glass.addColorStop(.33,'#455963');glass.addColorStop(.51,'#25313a');glass.addColorStop(1,'#141e26')
   ctx.fillStyle=glass;ctx.fillRect(x,55,w,door?188:163)
   rect(frame,x,89,w,6);rect('#d3baa3',x,89,w,1)
   if(door){rect(gold,x+4,149,2,35);rect(frame,x,218,w,17)}
   else{
    rect('#161c20',x+1,176,w-2,42);rect('#826047',x+1,179,w-2,6)
    for(let k=0;k<5;k++){
     let y=151+((j*13+i*7+k*17)%23)
     rect(['#714539','#89765a','#b69873','#424c45'][(i+j+k)%4],x+2+k*w*.18,y,w*.15,176-y)
    }
    rect('#ffdc9b',x+w*.38,108,w*.24,3);rect('#ffce7b33',x+w*.24,110,w*.52,6)
    rect(frame,x,222,w,20);rect('#15252966',x+2,224,w-4,14)
   }
   const shade=ctx.createLinearGradient(x,0,x+w,0)
   shade.addColorStop(0,'#060c1688');shade.addColorStop(.4,'#13172111');shade.addColorStop(1,'#070b1499')
   if(!door&&i!==3){
    rect(interior,x,99,w,73)
    rect('#40291b44',x,113,w,59)
    rect('#fff0bb',x+w*.25,101,w*.5,4)
    const lobby=i===2
    if(lobby){
      rect('#544f43',x,128,w,44)
      rect('#ad895d',x+1,137,w-2,6)
      rect('#d9bd81',x,137,w,1)
      rect('#253830',x+5,114,3,24)
      rect('#1d372d',x+2,110,10,13)
    }else if(i===1){
      const shadeLine=119+(j%2)*8
      rect('#dcad71',x,109,w,60)
      rect('#a17551',x,111,w,56)
      rect('#39261e',x+w*.5,100,1,shadeLine-100)
      rect('#3b2516',x+w*.34,shadeLine,w*.32,6)
      rect('#ffda87',x+w*.30,shadeLine+6,w*.4,2)
      rect('#52372b',x,146,w,5)
      for(let q=0;q<2;q++){
        rect('#473024',x+(q+.5)*w*.4,151,3,21)
        rect('#e8d3ab',x+(q+.42)*w*.4,141,w*.13,5)
      }
    }else for(let q=0;q<2;q++){
      rect('#3f3024',x,141+q*27,w,4)
      for(let k=0;k<4;k++){
        const size=6+(k*7+i*13+j*5+q*2)%15
        rect(['#6d3b21','#e4b788','#93492e','#465650'][(k+j+q)%4],x+3+k*w*.22,141+q*27-size,w*.16,size)
      }
    }
   }
   if(door){
    rect('#18232b',x,99,w,110)
    rect('#293840',x+5,104,w-10,97)
    rect('#131d1f',x+6,168,w-12,32)
    rect('#d1b078',x+1,98,w-2,2)
    rect('#c39f6e',x+3,203,w-6,2)
   }
   // Glazed transoms, recessed doors and illuminated displays, baked into the existing atlas.
   if(!door){
     const h=i===3?128:105
     const light=ctx.createLinearGradient(x,99,x,211)
     light.addColorStop(0,'#fce39a80');light.addColorStop(.65,'#d0712c36');light.addColorStop(1,'#1c1011ae')
     ctx.fillStyle=light;ctx.fillRect(x,98,w,118)
     if(district===2&&i===0){
       for(let row=0;row<2;row++){
        const y=172+row*21
        rect('#352119',x,y,w,6);rect('#cb9153',x,y,w,2)
        for(let k=0;k<4;k++){
          const a=x+w*(.15+.23*k)
          ctx.fillStyle=['#fff3c1','#c78136','#eab56c','#9d5526'][(j+k+row+i)%4]
          ctx.beginPath();ctx.ellipse(a,y-5,w*.098,4,(k-2)*.14,0,Math.PI*2);ctx.fill()
          rect('#fff0c5aa',a-2,y-7,4,1)
        }
       }
     }
     if(district!==2&&i!==2){
       const book=i===0||district===1
       for(let k=0;k<(book?6:2);k++){
         const h=10+(k*13+j*17)%16
         const left=x+3+k*(w-6)/(book?6:2)
         const width=(w-6)/(book?6:2)-1
         rect(['#98543b','#243839','#e3b97b','#69333a'][(k+i+j)%4],left,198-h,width,h)
         rect('#ffefad',left,201-h,width,1)
       }
       rect('#d4a55e',x,198,w,2)
     }
     rect('#261914',x,210,w,5)
     rect(gold,x,207,w,2)
     rect('#fff1bb',x+2,h,w-4,2)
   }else{
     rect('#72502d',x+6,106,w-12,95)
     rect('#42332c',x+10,112,w-20,75)
     rect('#e2bc7d',x+10,117,w-20,2)
     rect('#271912',x+9,156,w-18,4)
     rect(gold,x+w-8,143,2,35)
   }
   for(let a=0;a<3;a++){
     const u=x+w*(a+.5)/3
     rect(gold,u-1,56,1,25)
     rect('#ffeba9',u-2,66,4,5)
   }
   ctx.fillStyle=shade;ctx.fillRect(x,55,w,163)
   ctx.save();ctx.beginPath();ctx.rect(x,56,w,161);ctx.clip()
   ctx.fillStyle='#deeff426';ctx.beginPath()
   const u=x+(j*19+i*31)%30
   ctx.moveTo(u,56);ctx.lineTo(u+22,56);ctx.lineTo(u-14,215);ctx.lineTo(u-33,215);ctx.fill();ctx.restore()
   rect('#e4e9d866',x,56,2,160)
   if(!door){
     rect('#dce8eb29',x,55,w,29)
     rect('#fff8cc77',x+1,77,w-2,2)
     rect('#fbdfab',x+1,172,w-2,2)
   }
   rect('#071620',x,83,w,5)
   if(door){rect('#101c22',x+2,91,w-4,6);rect(gold,x+5,146,3,38)}
   else rect('#362a2288',x,207,w,9)
  }
  // The same four bays carry different displays with no extra texture or draw.
  const ink=district===3?'#173532':district===1?'#62342a':district===2?'#4a1821':'#233747'
  rect(ink,0,14,256,26)
  rect(gold,5,37,246,1)
  if(i===0||i===2)for(let k=0;k<4;k++){
    const x=32+k*64
    rect(gold,x-21,20,42,1);rect(gold,x-21,33,42,1)
    ctx.fillStyle=gold;ctx.beginPath();ctx.moveTo(x-7,27);ctx.lineTo(x,22);ctx.lineTo(x+7,27);ctx.lineTo(x,32);ctx.fill()
  }
  if(i===1||i===3){
    for(let q=0;q<9;q++)rect(q%2?'#976a45':gold,70+q*13,23,8,7)
    rect('#ffe7b7',53,26,10,1);rect('#ffe7b7',191,26,10,1)
  }
  for(let j=0;j<n;j++){
    const w=236/n-4,x=12+j*236/n
    if(j===(i%2?1:n-1))continue
    if(i===3){
      // Deep shelving, varied book spines and picture frames.
      rect('#261c18',x+2,103,w-4,101)
      for(let row=0;row<3;row++){
        const y=132+row*32
        for(let k=0;k<7;k++){
          const h=11+(row*7+j*13+k*3)%16
          const u=x+4+k*(w-8)/7
          rect(['#a75535','#ccaf78','#426461','#a9946c','#623a2d'][(k+row+j)%5],u,y-h,(w-8)/7-1,h)
          rect('#f3c689',u,y-h+4,3,1)
        }
        rect('#bc8c54',x+2,y,w-4,3)
      }
    }else if(i===2){
      rect('#283131',x+1,103,w-2,100)
      rect('#c79861',x+6,113,w-12,52)
      rect('#eee2c8',x+8,115,w-16,48)
      rect(['#5c7984','#ae5634','#344d42'][j%3],x+11,118,w-22,40)
      ctx.fillStyle='#ffe4a1';ctx.beginPath();ctx.arc(x+w*.48,131,6,0,Math.PI*2);ctx.fill()
      rect('#8b6c52',x,177,w,5)
      rect('#cdb38d',x+w*.35,172,w*.3,4)
    }else if(i===1){
      rect('#ffecb6',x+w*.24,112,w*.52,4)
      rect('#372a22',x+w*.48,97,1,14)
      rect('#784831',x,170,w,6)
      for(const sign of [-1,1]){
        const u=x+w*.5+sign*w*.24
        rect('#162e26',u-3,148,6,22)
        rect('#294638',u-2,144,4,6)
        rect('#eabe79',u-3,155,6,7)
      }
    }
    rect('#cbe6ff26',x+1,91,w*.24,114)
    rect('#fff6db88',x+2,110,1,85)
    rect('#090e1888',x+w-4,94,4,118)
  }
  if(district===3){
    for(let j=0;j<4;j++){
      const x=39+j*59
      ctx.strokeStyle='#0d2325';ctx.lineWidth=9;ctx.beginPath();ctx.arc(x,84,26,Math.PI,2*Math.PI);ctx.stroke()
      ctx.lineWidth=3;ctx.strokeStyle='#cda263';ctx.stroke()
      for(let k=-2;k<=2;k++){
        ctx.beginPath();ctx.moveTo(x,84);ctx.lineTo(x+23*Math.sin(k*.53),84-23*Math.cos(k*.53));ctx.stroke()
      }
    }
    for(const x of [0,239]){
      rect('#883930',x,0,17,247);rect('#cc7651',x+2,0,3,245);rect('#d9ad6a',x,46,17,6)
    }
  }
  rect(edge,0,248,256,8);rect('#15100d55',0,242,256,8)
  ctx.restore()
 }
 rect('#fff',1008,260,16,12)
 const atlas=new THREE.CanvasTexture(canvas)
 material.map=atlas
 const bays = frontageBays();
 const rebuild=(x:number,z:number,facing:number,signs:WallSign[])=>{
  bays.reset(signs);
  const positions:number[]=[],colors:number[]=[],uv:number[]=[],order:number[]=[]
  const indexQuad=()=>{
    const a=positions.length/3
    order.push(a,a+1,a+2,a,a+2,a+3)
  }
  const nearby=world.near(x,z,72)
  const edges:{x:number;z:number;dx:number;dz:number;nx:number;nz:number;len:number;floor:number;high:number;dist:number}[]=[]
  for(const s of nearby){
   const ring=s.ring
   if(s.site||s.contributed||s.rough||s.open||s.gates||ring.length<3)continue
   // trim.ts already draws the cornice, door and balcony of these.
   if(!sells(s.id)||takesTrim(s,style))continue
   const turn=Math.sign(ring.reduce((sum,a,i)=>{const b=ring[(i+1)%ring.length];return sum+a.x*b.y-b.x*a.y},0))
   for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],len=a.distanceTo(b)
    if(len<2.8)continue
    const dx=(b.x-a.x)/len,dz=(a.y-b.y)/len,nx=-dz*turn,nz=dx*turn
    const off=(x-a.x)*nx+(z+a.y)*nz
    if(off<0||off>72)continue
    const near=Math.max(0,Math.min(len,(x-a.x)*dx+(z+a.y)*dz))
    const dist=Math.hypot(x-a.x-dx*near,z+a.y-dz*near)
    if(dist>72)continue
    const floor=world.ground(a.x+dx*near+nx*.2,-a.y+dz*near+nz*.2)
    if(s.low>floor+1||s.high<floor+3.8)continue
    edges.push({x:a.x,z:-a.y,dx,dz,nx,nz,len,floor,high:s.high,dist})
   }
  }
  // Score the visible end of a long corner even if its midpoint is behind the eye.
  const sin=Math.sin(facing),cos=Math.cos(facing),depth=(x1:number,z1:number)=>(x1-x)*sin+(z1-z)*cos
  const rank=(e:typeof edges[number])=>district===1?e.dist+(Math.min(depth(e.x,e.z),depth(e.x+e.dx*e.len,e.z+e.dz*e.len))>1?60:0):e.dist+(depth(e.x+e.dx*e.len/2,e.z+e.dz*e.len/2)>4?60:0)
  edges.sort((a,b)=>rank(a)-rank(b))
  let budget=52
  for(const e of edges){
   if(!budget)break
   const {dx,dz,nx,nz,len,floor}=e
   const count=Math.max(1,Math.round(len/[6.6,5.2,5.6,5.1][district])),step=len/count
   const shade=.72+.24*Math.max(0,-nx*.62+nz*.5)
   const quad=(a:number,b:number,y:number,t:number,d:number,f:number,c:number,light=1)=>{
    const v=(u:number,h:number,o:number)=>{
     positions.push(e.x+dx*u+nx*o,floor+h,e.z+dz*u+nz*o)
     const k=light*shade/255
     colors.push((c>>16)*k,((c>>8)&255)*k,(c&255)*k)
    }
    indexQuad();v(a,y,d);v(b,y,d);v(b,t,f);v(a,t,f)
   }
   for(let i=0;i<count&&budget;i++){
    const m=step*(i+.5),a=m-step*.47,b=m+step*.47
    if(Math.hypot(e.x+dx*m-x,e.z+dz*m-z)>(district===3?72:65))continue
    if (bays.occupied(e, i*step, (i+1)*step)) continue
    budget--
    const varied=Math.abs(Math.floor(e.x*.71+e.z*.33)+i*7)%11
    const enamel=district===2?(Math.floor(e.x+e.z)%2===0?0x651925:0x183c32):varied<7?paint:accent
    const wall=(l:number,r:number,y:number,t:number,d:number,c:number,k=1)=>quad(l,r,y,t,d,d,c,k)

    wall(district===3?m-step*.499:a,district===3?m+step*.499:b,.05,3.72,.048,0xffffff)
    const panel=Math.abs(Math.floor(e.x*13+e.z*17)+Math.floor(i/2)*3)%4; const lo=(panel+.006)/4,hi=lo+.247
    uv.push(lo,.0662,hi,.0662,hi,.9926,lo,.9926)
    quad(a,b,3.7,3.79,.29,.05,0xffffff)
    const awning=district===2?panel!==2:district===0?panel===1||panel===2:panel===0&&varied<6
    if(e.dist<30&&step>3.6&&e.high-floor>5.2){
      const bracket=district===0?0x39434b:district===1?0x7f3b21:0x493f31
      for(const x of [a+.17,b-.28]){
        wall(x,x+.11,.25,3.59,.28,bracket)
        wall(x,x+.035,.35,3.55,.285,trim)
        wall(x-.04,x+.15,.12,.48,.33,bracket,.71)
      }
      if(!awning&&varied%3===1){
        quad(a+.02,b-.02,3.15,3.26,.98,.07,bracket)
        wall(a+.02,b-.02,3.04,3.15,.98,enamel)
        wall(a+.02,b-.02,3.075,3.105,.99,trim)
      }
    }
    if(awning && (step>=3.5||district===2)){
     const strips=district===2&&panel===0?9:1
     for(let j=0;j<strips;j++){
      const l=a+(b-a)*j/strips,r=a+(b-a)*(j+1)/strips,col=j%2?0xf4dfb6:enamel
      quad(l,r,2.61,3.14,1.42,.105,col,1.15)
      wall(l,r,2.39,2.61,1.42,col,1.04)
      wall(l,r,2.39,2.425,1.425,trim)
     }
    }
    if(e.dist<44 && e.high-floor>=6.36){
      const pier=district===1?0x813b27:district===0?0x49515b:0xd8c6a9
      const depth=district===0?.38:.22
      wall(a,a+.23,.16,3.83,depth,pier)
      wall(a+.23,a+.34,.16,3.83,depth-.04,pier,.43)
      wall(a-.04,a+.34,.04,.52,depth+.04,pier,.62)
      wall(a,b,3.64,3.83,.32,pier)
      wall(a,b,3.47,3.64,.22,pier,.42)
      if(e.dist<33&&!awning&&varied%3===0){
       wall(b-.92,b-.12,2.85,3.46,.36,enamel)
       wall(b-.85,b-.19,2.94,3.01,.365,trim)
      }
    }
    if(e.dist<40 && step>3.2){
      const count=district===0?5:4
      for(let j=1;j<count;j++){
        const u=a+(b-a)*(10+j*236/count)/256
        wall(u-.045,u+.045,.33,2.86,.139,enamel,.88)
        wall(u-.032,u-.014,.33,2.86,.146,trim,1.16)
      }
      wall(a,b,2.93,3.02,.15,trim)
      if(district===0){
        quad(a,b,3.72,3.72,.09,.75,0x435363)
        wall(a,b,3.65,3.78,.755,0xbab4a0)
        for(let u=a+.11;u<b;u+=.71)quad(u,u+.05,3.61,3.61,.08,.75,0x233241)
      }
    }
    while(uv.length<positions.length/3*2)uv.push(.995,.015)
   }
  }
  // Match the existing trunk collisions and local street widths.
  let grates=0,beds=0
  for(const tree of things.treesNear(x,z)){
   const tx=tree.x,tz=tree.z
   let edge=Infinity,wide=0,dx=1,dz=0
   for(const road of net.near(tx,tz,12)){
    const gap=net.away(road,tx,tz)-road.width/2
    if(gap<edge){edge=gap;wide=road.width>=9?7:4;dx=road.dx;dz=road.dz}
   }
   if(edge<.55||edge>wide-.5)continue
   const radius=Math.min(.84,edge-.10,wide-edge-.04)
   if(radius<tree.r+.04)continue
   const clearLane=Math.max(edge-radius-.35,wide-edge-radius)
   const bed=wide===7&&edge>1.25&&edge<2.7&&clearLane>2.1
   const height = streets.treeBed(tx, tz, dx, dz, radius);
   if (!height) continue;
   const tile=(u:number,v:number,w:number,h:number,color:number,lift:number)=>{
    const put=(a:number,b:number)=>{
     const px=tx+a*dx-b*dz,pz=tz+a*dz+b*dx
     positions.push(px,height(a,b)+lift,pz)
     colors.push((color>>16)/255,((color>>8)&255)/255,(color&255)/255)
     uv.push(.995,.015)
    }
    indexQuad();put(u,v);put(w,v);put(w,h);put(u,h)
   }
   const r=radius
   tile(-r,-r,r,r,0x443c31,0)
   tile(.04-r,.04-r,r-.04,r-.04,bed?0x443826:0x171e20,.009)
   if(bed){
    beds++
    const ironRim=0x454744
    for(const sign of [-1,1]){
     tile(sign*(r-.085),-r,sign*r,r,ironRim,.025)
     tile(-r,sign*(r-.085),r,sign*r,ironRim,.026)
     tile(sign*(r-.073),-r,sign*(r-.061),r,0xbab091,.028)
    }
    const corner=(u:number,v:number,lift:number,c:number)=>{
     const px=tx+u*dx-v*dz,pz=tz+u*dz+v*dx
     positions.push(px,height(u,v)+lift,pz)
     colors.push((c>>16)/255,((c>>8)&255)/255,(c&255)/255)
     uv.push(.995,.015)
    }
    for(let j=0;j<27;j++){
     const angle=j*2.40,along=Math.sin(angle),across=Math.cos(angle)
     const d=(r-.21)/Math.max(Math.abs(along),Math.abs(across))
     const u=along*d,v=across*d
     if(d<tree.r+.02)continue
     for(let k=0;k<5;k++){
      const a=k*1.257+angle,du=Math.sin(a)*.115,dv=Math.cos(a)*.115
      const leafTip=.10+((j*11+k*7)%16)*.009
      const first=positions.length/3;order.push(first,first+1,first+2)
      corner(u-dv*.43,v+du*.43,.02,0x162815)
      corner(u+dv*.43,v-du*.43,.02,0x263c20)
      corner(u+du,v+dv,leafTip,k%3===0?0xacc36b:0x66934c)
     }
    }
   }else{
    grates++
    for(let j=1;j<15;j++){
     const u=-r+j*r/8
     tile(u,-r+.06,u+.051,r-.06,0x59605b,.017)
    }
    tile(-r,-.044,r,.044,0x565953,.022)
   }
  }
  mesh.userData.streetStudy={grates,beds}
  const geo=new THREE.BufferGeometry()
  const tex=new Uint16Array(uv.length),rgb=new Uint8Array(colors.length)
  for(let i=0;i<uv.length;i++)tex[i]=Math.round(uv[i]*65535)
  for(let i=0;i<colors.length;i++)rgb[i]=Math.round(colors[i]*204)
  geo.setIndex(order)
  geo.setAttribute('uv',new THREE.BufferAttribute(tex,2,true))
  const values=positions,packed=new Int16Array(values.length)
      const ox=Math.round(x),oz=Math.round(z),oy=Math.round(values[1]??0)
      let fits=true
      for(let j=0;j<values.length;j+=3){
        const a=Math.round((values[j]-ox)*384),b=Math.round((values[j+1]-oy)*512),c=Math.round((values[j+2]-oz)*384)
        if(Math.abs(a)>32767||Math.abs(b)>32767||Math.abs(c)>32767){fits=false;break}
        packed[j]=a;packed[j+1]=b;packed[j+2]=c
      }
      // Rebuilds move the origin. An oversized layer uses its original world coordinates.
      if(fits){mesh.position.set(ox,oy,oz);mesh.scale.set(1/384,1/512,1/384)}
      else{mesh.position.set(0,0,0);mesh.scale.set(1,1,1)}
      const xyz=fits?new THREE.BufferAttribute(packed,3):new THREE.Float32BufferAttribute(values,3)
  geo.setAttribute('position',xyz)
  geo.setAttribute('color',new THREE.BufferAttribute(rgb,3,true))
  mesh.geometry.dispose();mesh.geometry=geo
 }
 let last:Solid[]|undefined, previous:Int16Array|null=null,look=0,stamp=-1
 return {follow(x:number,z:number,contact:Solid[],facing:number,trees:Int16Array|null,plates:ReturnType<typeof platesOf>|null,shops:ReturnType<typeof shopsOf>|null){
  const rev = (plates?.revision() ?? 0) + (shops?.revision() ?? 0)
  mesh.visible=district>=0&&night.value<.3
  if (!mesh.visible) return;
  const moved = last !== contact || previous !== trees || Math.cos(look-facing) < .35 || Math.hypot(x-x0,z-z0) > 12;
  if (moved || stamp !== rev) {
    stamp = rev;
    const signs = [...(plates?.up() ?? []).filter(p => !p.style.post), ...(shops?.up() ?? [])];
    if (!moved && !bays.changed(signs)) return;
    last=contact; x0=x; z0=z; look=facing; previous=trees;
    rebuild(x,z,facing,signs)
  }
 },dispose(){mesh.removeFromParent();mesh.geometry.dispose();atlas.dispose();material.dispose()}}
}
