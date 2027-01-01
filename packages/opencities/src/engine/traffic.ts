import type { Vector2 } from "three";
import type { Gate } from "./gates.ts";
import { kindOf, KINDS, MAP_CAR_HALF } from "./fleet-kinds.ts";

export type Road = [width: number, ...line: number[]];
/** The street shader splits each half of a wide road in two. Use the lane nearest the center. */
export const FOUR_LANES = 12.8;
export const laneCenter = (width: number) => width / (width >= FOUR_LANES ? 8 : 4);
/** A place a car stops when the light is red: how far along its route, for cars going forward (1) or back (-1). */
export type Stop = { at: number; way: 1 | -1; first: boolean };
export type Rules = { stops: Stop[][]; /** Seconds into the round of the lights. */ round: { value: number }; /** Who is in the street right now. */ who?: Body[] };
export type Car = {
  /** Signed rightward shift of the marked lanes at each street point, in meters. */ shifts?: number[];
  points: Vector2[]; /** Set on a bridge, whose road leaves the ground. */ heights?: number[]; lengths: number[]; total: number; at: number;
  /** The usual speed. Below zero goes back along the line. */ speed: number;
  /** The speed right now, never below zero. */ now: number; route: number;
  /** Which side of a one-way street it keeps to. Everywhere else the way it goes decides that. */ lane?: 1 | -1;
  /** Meters from the middle of the road to the center of its lane. */ offset: number;
  /** Use the body width on a street with marked lanes, even on the map. */ marked?: boolean;
  /** Free meters in front of it, up to someone in its lane. */ clear?: number;
  kind: number; seed: number; rolled: number; brake: number;
};
/** Someone cars brake for: the middle of a round body, in the scene's meters. */
export type Body = { x: number; y: number; z: number; r: number };

/** Seconds of green, then yellow until the second number, and all of it. The other street has the second half. */
export const GREEN = 11, YELLOW = 14, ROUND = 28;
/** Whether a street has green, yellow or red. */
export const lightAt = (round: number, first: boolean) => { const t = (round + (first ? 0 : ROUND / 2)) % ROUND; return t < GREEN ? "green" : t < YELLOW ? "yellow" : "red"; };

/** The countries that drive on the left, by the code a place's id starts with. */
const LEFT = new Set("ag ai au bb bd bm bn bs bt bw cc ck cx cy dm fj fk gb gd gg gy hk id ie im in jm je jp ke ki kn ky lc lk ls mo ms mt mu mv mw my mz na nf np nr nu nz pg pk pn sb sc sg sh sr sz tc th tk tl to tt tv tz ug vc vg vi ws za zm zw".split(" "));
export const drivesLeft = (id: string) => LEFT.has(id.split("/")[0]);

/** Joins pieces of the same street end to end, so cars can follow it. The map often splits a street at every crossing. One-way streets keep their direction, so they only join one that goes on the same way. After that they also follow the traffic around corners, such as those of a square. */
export const joined = (roads: Road[], oneWay = false): Road[] => (oneWay ? join(join(roads, 0.8, true), -0.2, true) : join(roads, 0.8, false));
/** `least` is how straight on the next piece has to go: 1 is dead ahead, and 0 a right angle. */
function join(roads: Road[], least: number, oneWay: boolean): Road[] {
  const ends = new Map<string, number[]>(), used = new Set<number>(), out: Road[] = [];
  roads.forEach(([, ...l], i) => { for (const k of [`${l[0]},${l[1]}`, `${l[l.length - 2]},${l[l.length - 1]}`]) { const e = ends.get(k); if (e) e.push(i); else ends.set(k, [i]); } });
  const back = (l: number[]) => { const r: number[] = []; for (let i = l.length - 2; i >= 0; i -= 2) r.push(l[i], l[i + 1]); return r; };
  /** Adds the straightest next piece to the end, as long as there is one. `against` says that the line runs against the traffic. */
  const grow = (line: number[], width: number, against = false) => {
    for (;;) {
      const n = line.length, x = line[n - 2], y = line[n - 1], dx = x - line[n - 4], dy = y - line[n - 3];
      let best: number[] | null = null, which = -1, straight = least;
      for (const i of ends.get(`${x},${y}`) ?? []) {
        if (used.has(i) || roads[i][0] !== width) continue;
        const l = roads[i].slice(1), on = (oneWay ? !against : l[0] === x && l[1] === y) ? l : back(l);
        if (on[0] !== x || on[1] !== y) continue;
        const ex = on[2] - x, ey = on[3] - y, k = (dx * ex + dy * ey) / (Math.hypot(dx, dy) * Math.hypot(ex, ey) || 1);
        if (k > straight) { straight = k; best = on; which = i; }
      }
      if (!best) return line;
      used.add(which);
      for (let i = 2; i < best.length; i++) line.push(best[i]);
    }
  };
  roads.forEach(([width, ...line], i) => { if (used.has(i)) return; used.add(i); const whole = grow(back(grow(line, width)), width, true); out.push([width, ...(oneWay ? back(whole) : whole)]); });
  return out;
}

/** Signed meters right of the street line, looking along traffic. */
type MotorLanes = { roads: number[]; centers: number[]; shifts?: number[] };
export type OneWay = { roads: number[]; decks: number[]; lanes?: MotorLanes[] };
export const busy = (r: Road) => r[0] >= 9 && Math.hypot(r[1], r[2]) < 5000;

/** Match the entire joined street so a changed junction cannot extend a lane into another street. */
export function motorLanes(roads: Road[], one: OneWay, lines?: Road[]) {
  const byRoute = new Map<number, MotorLanes>(), errors: string[] = [];
  if (!Array.isArray(one.lanes)) return { byRoute, errors: ["oneWay.lanes needs a list of streets"] };
  const single = new Set(one.roads);
  lines ??= joined(roads.filter((r, i) => busy(r) && single.has(i)), true);
  for (const [i, spec] of one.lanes.entries()) {
    const { roads: ids, centers, shifts } = spec ?? {}, name = `oneWay.lanes[${i}]`;
    if (!Array.isArray(ids) || !ids.length || !ids.every((j) => Number.isInteger(j) && single.has(j) && roads[j] && busy(roads[j]))) {
      errors.push(`${name} needs the indices of its one-way roads`);
      continue;
    }
    const line = [...roads[ids[0]]];
    for (const j of ids.slice(1)) {
      const [w, x, y, ...rest] = roads[j];
      if (w !== line[0] || x !== line.at(-2) || y !== line.at(-1)) { line.length = 0; break; }
      line.push(...rest);
    }
    const matches = (r: Road) => r.length === line.length && r.every((v, k) => v === line[k]);
    const route = lines.findIndex(matches);
    if (route < 0 || byRoute.has(route) || lines.some((r, j) => j > route && matches(r))) {
      errors.push(`${name} must cover one complete joined street in order, only once`);
      continue;
    }
    // Leave room for the widest vehicle allowed on the street.
    const width = 2 * Math.max(...KINDS.map((k) => k.body === "bus" && line[0] < 13 ? 0 : k.wide));
    if (!Array.isArray(centers) || ![1, 2].includes(centers.length)
      || !centers.every((v) => Number.isFinite(v) && Math.abs(v) + width / 2 <= line[0] / 2)
      || (centers.length === 2 && !(centers[0] < 0 && centers[1] > 0 && centers[1] - centers[0] >= width))) {
      errors.push(`${name} needs one center or two on opposite sides, fitting without overlap`);
      continue;
    }
    if (shifts !== undefined && (!Array.isArray(shifts) || shifts.length !== (line.length - 1) / 2
      || !shifts.every((d) => Number.isFinite(d) && centers.every((v) => Math.abs(v + d) + width / 2 <= line[0] / 2)))) {
      errors.push(`${name} needs one shift at every point, keeping both edges inside the street`);
      continue;
    }
    byRoute.set(route, spec);
  }
  return { byRoute, errors };
}

/** Keep a single lane in one queue, regardless of which side the car drew. */
export function carLane({ centers, shifts }: MotorLanes, way: number, left: boolean) {
  const center = centers[centers.length === 2 && way > 0 ? 1 : 0];
  const lane: 1 | -1 = (center < 0) !== left ? -1 : 1;
  return { lane, offset: Math.abs(center), marked: true, ...(shifts && { shifts }) };
}

/** The street line, its length and its stops stay fixed as the lanes move across it. */
export const laneShift = (c: Car, i: number, t: number) => c.shifts ? c.shifts[i] + (c.shifts[i + 1] - c.shifts[i]) * t : 0;

/** On marked lanes use the vehicle's own width even when its 9 m map box is shown. */
export const mapCarScale = (c: Pick<Car, "marked" | "offset" | "kind">) => c.marked ? KINDS[c.kind].wide / 1.9 : Math.min(1, c.offset / 2);

/** Pieces of `roads` and `decks` by their place in the list. */
export type Drive = ["roads" | "decks", number][];
/** One line of [east, north, height] in meters along all pieces of a drive. On the ground it has a point every 8 m, to follow it. Where a bridge and the ground's road overlap, the bridge counts. */
export function driveOf(pieces: Drive, roads: number[][], decks: number[][], ground: (x: number, y: number) => number) {
  type Spot = [number, number, number];
  const line: Spot[] = [];
  let raised = false, width = Infinity;
  for (const [list, i] of pieces) {
    const up = list === "decks", [wide, ...flat] = up ? decks[i] : roads[i], step = up ? 3 : 2;
    const own: Spot[] = [];
    for (let k = 0; k < flat.length; k += step) {
      const x = flat[k] / 2, y = flat[k + 1] / 2, last = own[own.length - 1];
      if (up) { own.push([x, y, flat[k + 2] / 2]); continue; }
      const parts = last ? Math.ceil(Math.hypot(x - last[0], y - last[1]) / 8) : 1;
      for (let j = 1; j <= parts; j++) { const t = last ? j / parts : 1, px = last ? last[0] + (x - last[0]) * t : x, py = last ? last[1] + (y - last[1]) * t : y; own.push([px, py, ground(px, py)]); }
    }
    if (line.length) {
      const past = (p: Spot, [a, b]: Spot[], from: Spot) => (p[0] - from[0]) * (b[0] - a[0]) + (p[1] - from[1]) * (b[1] - a[1]) > 0.1;
      if (up || !raised) while (line.length > 1 && !past(own[0], own, line[line.length - 1])) line.pop();
      else { const ways = line.slice(-2); while (own.length > 1 && !past(own[0], ways, ways[1])) own.shift(); }
    }
    line.push(...own); raised = up; width = Math.min(width, wide);
  }
  return { width, line: line.flat() };
}

/** Where cars wait on one route, from its crossings. Crossings close together count as one, so nobody waits in the middle. */
export function stopsOf(crossings: { at: number; half: number; first: boolean }[], total: number): Stop[] {
  const groups: { from: number; to: number; first: boolean; last: boolean }[] = [];
  for (const c of [...crossings].sort((a, b) => a.at - b.at)) {
    const g = groups[groups.length - 1];
    if (g && c.at - c.half - g.to < 14) { g.to = Math.max(g.to, c.at + c.half); g.last = c.first; } else groups.push({ from: c.at - c.half, to: c.at + c.half, first: c.first, last: c.first });
  }
  // The front of a car stays behind the stop line, which is 5 meters before the crossing.
  return groups.flatMap((g): Stop[] => [{ at: g.from - 8, way: 1, first: g.first }, { at: g.to + 8, way: -1, first: g.last }]).filter((s) => s.at > 0 && s.at < total);
}

/** How far a car can go before it reaches someone in its lane. The car is at x, y, z and goes toward sin, cos. */
export function clearAhead(who: Body[], x: number, y: number, z: number, sin: number, cos: number, long = 2.2, wide = 0.95, tall = 1.4) {
  let free = Infinity;
  for (const b of who) {
    const dx = b.x - x, dz = b.z - z, along = dx * sin + dz * cos, side = Math.abs(dx * cos - dz * sin);
    // Someone right beside the car, or far above it, isn't in its way.
    if (along > 0.5 && along < 45 && side < wide + 0.25 + b.r && b.y - y < Math.max(2.5, tall) && y - b.y < 2.5) free = Math.min(free, Math.max(0, along - long - b.r - 1.2));
  }
  return free;
}

/** Each build of the same city puts cars on the same routes in the same order.
 * Check the roads before moving any car, in case the two views loaded different surveys. */
export function copyTraffic(cars: Car[], previous: Car[]) {
  if (cars.length !== previous.length) return false;
  for (const [i, car] of cars.entries()) {
    const old = previous[i];
    if (old.kind !== car.kind || old.route !== car.route || old.speed !== car.speed || old.lane !== car.lane || old.marked !== car.marked || (car.marked && old.offset !== car.offset) || old.total !== car.total || old.points.length !== car.points.length) return false;
    if (old.shifts?.length !== car.shifts?.length || car.shifts?.some((d, j) => old.shifts?.[j] !== d)) return false;
    if (car.points.some((p, j) => p.x !== old.points[j].x || p.y !== old.points[j].y || car.heights?.[j] !== old.heights?.[j])) return false;
  }
  cars.forEach((car, i) => {
    const old = previous[i];
    car.at = old.at; car.now = old.now;
    if (old.rolled !== undefined) { car.rolled = old.rolled; car.brake = old.brake; }
  });
  return true;
}

const FASTER = 3.5, BRAKE = 5, HARD = 9;
const STOP = 0.3, GATE_ROOM = Math.max(MAP_CAR_HALF, ...KINDS.map((k) => k.long)) - 2.2 + STOP;
const half = (c: Car) => KINDS[c.kind]?.long ?? 2.2;
const space = (a: Car, b: Car) => half(a) + half(b) + 2;
/** The last car looks past the end, even when all start at the same spot. */
const gapTo = (a: Car, b: Car, way: number, last: boolean, span = a.total) => {
  const d = (b.at - a.at) * way;
  return d < 0 || (!d && last) ? d + span : d;
};
const roomFor = (lane: Car[]) => {
  let need = 0;
  for (const c of lane) need += half(c) * 2 + 4.5;
  return need < lane[0].total;
};
/** Cars that go the same way in the same lane of a route, in order. */
export function lanesOf(cars: Car[]) {
  const lanes = new Map<string, Car[]>();
  for (const c of cars) { const k = `${c.route}${c.speed > 0 ? "+" : "-"}${c.lane ?? ""}`, l = lanes.get(k); if (l) l.push(c); else lanes.set(k, [c]); }
  for (const l of lanes.values()) l.sort((a, b) => a.at * Math.sign(a.speed) - b.at * Math.sign(b.speed));
  return [...lanes.values()];
}

/** Where a bus wouldn't fit between its neighbors, pick a car instead. */
export function fitBuses(cars: Car[], country: string) {
  if (!cars.some((c) => KINDS[c.kind].body === "bus")) return;
  for (const lane of lanesOf(cars)) {
    const n = lane.length, room = roomFor(lane);
    if (n < 2) continue;
    for (let i = 0; i < n; i++) {
      const c = lane[i];
      if (KINDS[c.kind].body !== "bus") continue;
      const before = lane[(i + n - 1) % n], after = lane[(i + 1) % n], way = Math.sign(c.speed);
      if (!room || gapTo(before, c, way, !i) < space(before, c) || gapTo(c, after, way, i + 1 === n) < space(c, after)) c.kind = kindOf(country, c.seed, false);
    }
  }
}

function advance(c: Car, dt: number, span = c.total) {
  const at = c.at + Math.sign(c.speed) * c.now * dt;
  if (c.speed > 0 && at >= c.total) c.at = (at - c.total) % span + (c.total - span);
  else if (c.speed < 0 && at < 0) c.at = (at % span + span) % span;
  else c.at = at;
}

/** Moves every car. With rules, they stop at red lights and behind each other. `gates` are where each route crosses tracks, and cars wait there for a train with or without rules. */
export function moveCars(cars: Car[], dt: number, rules: Rules | null, lanes: Car[][], gates?: Gate[][] | null) {
  if (!rules && !gates) for (const c of cars) {
    c.now = Math.min(Math.abs(c.speed), c.now + FASTER * dt);
    advance(c, dt);
  }
  else for (const lane of lanes) {
    const { total, route } = lane[0], way = Math.sign(lane[0].speed), stops = rules?.stops[route], shut = gates?.[route]?.filter((g) => g.way === way && g.crossing.shut);
    // If a gate is right at the entry, restart on the approach, not with a bumper through
    // the arm. Both views extrapolate the end segment. Keep that space when the arm lifts.
    let span = total;
    const possible = gates?.[route];
    if (possible) for (const g of possible) if (g.way === way) span = Math.max(span, total + GATE_ROOM - (way > 0 ? g.at : total - g.at));
    // Too full to keep apart, on a very short street.
    const follow = lane.length > 1 && roomFor(lane);
    for (let i = 0; i < lane.length; i++) {
      const c = lane[i], speed = KINDS[c.kind]?.body === "bus" ? Math.min(11, Math.abs(c.speed)) : Math.abs(c.speed);
      let most = Math.min(speed, c.now + FASTER * dt);
      if (stops) for (const s of stops) {
        // Cars start their route again at its end, so they also look past it.
        // The stops mark the middle of a 4.4 m car. Keep every front bumper there.
        const d = ((((s.at - c.at) * way + 2.2 - half(c)) % span) + span) % span;
        if (s.way !== way || d > 60 || lightAt(rules!.round.value, s.first) === "green") continue;
        // Too late to stop, so it drives on.
        if ((c.now * c.now) / (2 * HARD) > d) continue;
        most = Math.min(most, d < 0.3 ? 0 : Math.sqrt(2 * BRAKE * d));
      }
      if (shut) for (const g of shut) {
        // A lowered arm must clear both the map box and the street model, even if the view changes while waiting.
        const d = ((((g.at - c.at) * way + 2.2 - Math.max(MAP_CAR_HALF, half(c))) % span) + span) % span;
        if (d > 60 || (c.now * c.now) / (2 * HARD) > d) continue;
        most = Math.min(most, d < STOP ? 0 : Math.sqrt(2 * BRAKE * d));
      }
      if (c.clear !== undefined && c.clear < 45) most = Math.min(most, c.clear < 0.2 ? 0 : Math.sqrt(2 * BRAKE * c.clear));
      let gap = Infinity;
      if (follow) {
        const next = lane[(i + 1) % lane.length];
        gap = gapTo(c, next, way, i + 1 === lane.length, span);
        const free = gap - space(c, next);
        // Two cars may already overlap when someone starts walking. Let the one ahead pull away.
        most = Math.min(most, free < 0 ? next.now + 2 * free : Math.sqrt(next.now * next.now + 2 * BRAKE * free));
      }
      const now = Math.min(Math.max(most, c.now - HARD * 1.5 * dt, 0), dt ? gap / dt : Infinity);
      const brake = c.brake ?? 0;
      c.brake = brake + (Number(now < 0.2 || c.now - now > dt) - brake) * Math.min(1, 12 * dt);
      c.now = now;
    }
    for (const c of lane) advance(c, dt, span);
  }
}
