import { crownOf } from "../detail.ts";
import type { SceneData } from "../build.ts";
import { CONE, PALM, USUAL } from "../tree-shapes.mjs";
import type { Seat } from "./bird-ways.ts";
import type { World } from "./collide.ts";
import { areas } from "./furniture.ts";
import type { Roads } from "./roads.ts";
import type { Post, thingsOf } from "./things.ts";

export type Spot = { x: number; y: number; z: number };
/** Distance along a visible cable is measured in plan, not along its sag. */
export type Wire = { length: number; along: number; yaw: number; at: (distance: number) => Spot; present: () => boolean };
export type Wires = (x: number, z: number, far: number) => Wire[];
/** A spot to sit, and which way to look from there if it matters. */
export type Place = Spot & { yaw?: number; /** On top of tall grass. */ stem?: boolean; present?: () => boolean };
/** The grass that is drawn: how high it stands over a spot, and the top of a tall stem near one. */
export type Grass = { tall(x: number, z: number): number; stem(x: number, z: number, far: number): Spot | null };
export type Land = Pick<SceneData, "green" | "water" | "land" | "inland" | "islands"> & Partial<Pick<SceneData, "piers">>;
export type Things = Pick<ReturnType<typeof thingsOf>, "clear" | "treesNear" | "standing">;
/** Lamps and lights that a bird can sit on, by the post's height, and where its top really is. */
const TOPS = new Map([[8, 8.12], [4.4, 4.42]]);
const TAU = Math.PI * 2, between = (a: number, b: number) => a + Math.random() * (b - a);

/** A spot on top of a tree's crown, on the part numbered `k`, or null where another part covers it. Turns the way shaders.ts turns the tree. */
export function crownTop(t: Post, ground: number, k: number): Spot | null {
  const { high = 0, shape = USUAL, turn = 0 } = t;
  // A conifer leans a little.
  if (shape === CONE) { const off = (((turn / 43) * 7.1) % 1 - 0.5) * 0.09 * high; return { x: t.x + Math.cos(turn) * off, y: ground + high * 0.985, z: t.z + Math.sin(turn) * off }; }
  if (shape === PALM) return { x: t.x, y: ground + high * 0.92, z: t.z };
  const parts = crownOf(shape), part = parts[k % parts.length], [x, y, z, , tall] = part, top = y + tall * 0.95;
  if (parts.some((o) => o !== part && ((x - o[0]) / o[3]) ** 2 + ((top - o[1]) / o[4]) ** 2 + ((z - o[2]) / o[3]) ** 2 < 1)) return null;
  const wide = (0.85 + 0.4 * (((turn / 43) * 17.3) % 1)) * high, c = Math.cos(turn), s = Math.sin(turn);
  return { x: t.x + (c * x - s * z) * wide, y: ground + top * high, z: t.z + (s * x + c * z) * wide };
}

/** Where birds sit along an edge, in meters from the first: a few side by side, then a gap, as they really come down. `gap` is the least room that one needs. */
export function spacing(count: number, gap: number) {
  const out = [0];
  for (let side = Math.floor(between(1, 4.5)); out.length < count; side--) {
    out.push(out[out.length - 1] + gap * (side > 0 ? 1 + 0.4 * Math.random() ** 2 : between(2.2, 5.5)));
    if (side <= 0) side = Math.floor(between(1, 4.5)) + 1;
  }
  return out;
}

/** Finds real spots for birds around someone: places to stand, roof edges, treetops, lamps and water. */
export function seatsOf(world: Pick<World, "ground" | "floor" | "push" | "bridge" | "brim">, roads: Pick<Roads, "edge">, things: Things, land: Land, grass?: Grass, wires?: Wires) {
  const coastal = !land.inland && land.land.length > 0, parks = areas(), water = areas(), shore = areas(), islands = areas(), test = { x: 0, y: 0, z: 0 };
  /** Reading a whole city's parks takes a while, so it goes on between frames. */
  const reading = (function* () { for (const [into, rings] of [[parks, land.green], [water, land.water], [islands, land.islands], [islands, land.piers ?? []], [shore, coastal ? land.land : []]] as const) for (const ring of rings) { yield* into.add(ring); yield; } })();
  const wet = (x: number, z: number) => (water.has(x, z) || (coastal && !shore.has(x, z))) && !islands.has(x, z);
  /** Out here the sea is drawn, at 0. Coarse ground heights can say more, as beside the narrow walls off Waikiki. */
  const sea = (x: number, z: number) => coastal && !shore.has(x, z) && !water.has(x, z) && !islands.has(x, z);
  /** What is under a spot, for birds: the sea where nothing stands in it. */
  const under = (x: number, y: number, z: number) => { const top = world.floor(x, y, z); return top > 0 && sea(x, z) && top < world.ground(x, z) + 0.01 ? 0 : top; };
  const roofed = (x: number, y: number, z: number) => world.floor(x, y + 400, z) > y + 1;

  /** The ground where a bird can stand with some room, or null. Never the road, nor behind the houses, nor in grass that is higher than they are. */
  const footing = (x: number, z: number, room: number, lawn = false) => {
    if (wet(x, z)) return null;
    const park = parks.has(x, z), edge = roads.edge(x, z);
    if ((lawn && !park) || edge < room + 0.3 || (edge > 7 && !park) || (grass?.tall(x, z) ?? 0) > 0.2) return null;
    const y = world.ground(x, z);
    if (world.bridge(x, y + 30, z) > y - 3 || !things.clear(x, z, room - 1)) return null;
    test.x = x; test.y = y; test.z = z;
    if (world.push(test, room, 0.6) || roofed(x, y, z)) return null;
    return world.floor(x, y + 0.4, z);
  };
  /** The height of open water, or null. */
  const afloat = (x: number, z: number, room = 2) => {
    if (!wet(x, z) || !wet(x + room, z) || !wet(x - room, z) || !wet(x, z + room) || !wet(x, z - room)) return null;
    const y = world.ground(x, z);
    return world.bridge(x, y + 30, z) > y - 3 || roofed(x, y, z) ? null : sea(x, z) ? 0 : y;
  };
  /** Follows a line away from the street until a roof begins, and gives the spot just inside its edge. */
  const eave = (x: number, z: number, dx: number, dz: number, far: number) => {
    const y = world.ground(x, z), top = (d: number) => world.floor(x + dx * d, y + 400, z + dz * d);
    if (top(0) > y + 2) return null;
    let a = 0, b = 0;
    for (let d = 1; d <= far; d++) if (top(d) > y + 3) { b = d; break; } else a = d;
    if (!b) return null;
    for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (top(m) > y + 3) b = m; else a = m; }
    const d = b + 0.03, high = top(d);
    return high > y + 38 ? null : { x: x + dx * d, y: high, z: z + dz * d };
  };
  /** A row of spots along the edge of a roof. */
  const row = (x: number, z: number, count: number, gap: number): Place[] | null => {
    const a = Math.random() * TAU, dx = Math.sin(a), dz = Math.cos(a), one = eave(x, z, dx, dz, 26);
    if (!one) return null;
    const two = eave(x + dz * 0.8, z - dx * 0.8, dx, dz, 28);
    if (!two || Math.abs(two.y - one.y) > 0.4) return null;
    const l = Math.hypot(two.x - one.x, two.z - one.z), ex = (two.x - one.x) / l, ez = (two.z - one.z) / l;
    // Too slanted a look at the wall to follow it well.
    if (Math.abs(ex * dz - ez * dx) < 0.55) return null;
    // Outward is square to the edge, on the street's side.
    const s = ez * dx - ex * dz > 0 ? 1 : -1, ox = -s * ez, oz = s * ex, out: Place[] = [];
    // Its feet stay on the wall, also when it leans out.
    const inward = Math.min(0.18, 0.04 + gap * 0.32);
    let more = 0, last = 0;
    for (const step of spacing(count, gap)) {
      // Most look out over the street, some along the edge, and a few the other way. One that sits along the edge is longer, and needs more room.
      const look = Math.random() < 0.6 ? between(-0.6, 0.6) : Math.random() < 0.6 ? (Math.random() < 0.5 ? -1 : 1) * between(0.8, 1.5) : Math.PI + between(-0.6, 0.6), long = Math.abs(Math.sin(look));
      if (step) more += gap * 0.7 * (long + last);
      last = long;
      const at = step + more;
      const back = inward * between(0.7, 1.1), px = one.x + ex * at - ox * back, pz = one.z + ez * at - oz * back, y = world.floor(px, one.y + 0.5, pz);
      // The wall turns a corner here.
      if (Math.abs(y - one.y) > 0.35 || world.floor(px + ox * 0.6, one.y + 0.5, pz + oz * 0.6) > one.y - 1.5) break;
      out.push({ x: px, y: world.brim(px, y, pz), z: pz, yaw: Math.atan2(-ox, -oz) + look });
    }
    return out.length ? out : null;
  };
  const around = (x: number, z: number, count: number, wide: number, high: (x: number, z: number) => number | null, first: number): Place[] => {
    const out: Place[] = [{ x, y: first, z }];
    for (let i = 1; i < count; i++) for (let k = 0; k < 3; k++) {
      const a = Math.random() * TAU, d = 0.4 + Math.sqrt(Math.random()) * wide, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d, y = high(px, pz);
      if (y !== null && Math.abs(y - first) < 0.8 && out.every((o) => Math.hypot(o.x - px, o.z - pz) > 0.3)) { out.push({ x: px, y, z: pz }); break; }
    }
    return out;
  };

  return {
    wet, footing, afloat, under,
    /** Reads on for some milliseconds. Returns whether everything is known. */
    read(ms: number) { const until = performance.now() + ms; let done; do done = reading.next().done; while (!done && performance.now() < until); return Boolean(done); },
    /** Spots for up to `count` birds near one place, or null if this isn't one. `wide` is how far one spreads its wings. */
    find(seat: Seat, x: number, z: number, count: number, wide: number, taken: (p: Spot) => boolean): Place[] | null {
      const spread = Math.max(1.2, Math.sqrt(count) * (0.6 + wide));
      if (seat === "lamp") {
        let best: Spot | null = null, near = 26;
        for (const p of things.standing) {
          if (p.utility) continue;
          const top = TOPS.get(p.tall), d = Math.hypot(p.x - x, p.z - z);
          if (top === undefined || d > near) continue;
          const at = { x: p.x, y: world.ground(p.x, p.z) + top, z: p.z };
          if (!taken(at)) { best = at; near = d; }
        }
        return best && [best];
      }
      if (seat === "tree") {
        const trees = things.treesNear(x, z).filter((t) => (t.high ?? 0) > 3.5);
        if (!trees.length) return null;
        const t = trees[Math.floor(Math.random() * trees.length)], close = trees.filter((o) => Math.hypot(o.x - t.x, o.z - t.z) < 14), out: Place[] = [];
        for (let k = 0; k < count * 4 && out.length < count; k++) {
          const u = count > 3 && k ? close[Math.floor(Math.random() * close.length)] : t, at = crownTop(u, world.ground(u.x, u.z), Math.floor(Math.random() * 40));
          if (at && !taken(at) && out.every((o) => Math.hypot(o.x - at.x, o.z - at.z) > 0.25)) out.push(at);
        }
        return out.length ? out : null;
      }
      if (seat === "roof") return row(x, z, count, wide * 0.55);
      if (seat === "water") { const y = afloat(x, z, 2.5); return y === null ? null : around(x, z, count, spread * 1.6, afloat, y); }
      if (seat === "shore") {
        // On land, with water a few steps away.
        if (wet(x, z)) return null;
        const a = Math.random() * TAU, near = [0, 1, 2, 3, 4, 5].some((k) => wet(x + Math.sin(a + k * 1.047) * 4, z + Math.cos(a + k * 1.047) * 4));
        if (!near) return null;
        const stand = (px: number, pz: number) => { if (wet(px, pz) || roads.edge(px, pz) < 1.2) return null; const y = world.ground(px, pz); return roofed(px, y, pz) || world.bridge(px, y + 30, pz) > y - 3 || !things.clear(px, pz, -0.4) ? null : world.floor(px, y + 0.4, pz); }, y = stand(x, z);
        return y === null ? null : around(x, z, count, spread, stand, y);
      }
      if (seat === "wire") {
        const margin = Math.max(1.5, wide * 3), offsets = spacing(count, Math.max(0.35, wide * 1.8)), needed = offsets[offsets.length - 1];
        for (const wire of wires?.(x, z, 24) ?? []) {
          if (wire.length < 2 * margin + needed) continue;
          const start = Math.max(margin, Math.min(wire.length - margin - needed, wire.along - needed / 2));
          const row = offsets.map((d) => ({ ...wire.at(start + d), yaw: wire.yaw + (Math.random() < 0.5 ? 0 : Math.PI) + between(-0.15, 0.15), present: wire.present }));
          if (row.every((p) => !taken(p) && things.clear(p.x, p.z, wide * 0.5) && world.floor(p.x, p.y + 400, p.z) <= p.y - 0.5 && !world.push({ ...p }, wide * 0.55, 0.5))) return row;
        }
        return null;
      }
      // Tall grass would hide them, so only small birds come down there, on top of its stems.
      if (grass && grass.tall(x, z) > 0.2) {
        if (wide > 0.255) return null;
        const out: Place[] = [];
        for (let k = 0; k < count * 2 && out.length < Math.min(count, 5); k++) {
          const a = Math.random() * TAU, d = k && between(0.7, 3.5), at = grass.stem(x + Math.sin(a) * d, z + Math.cos(a) * d, 0.8);
          if (at && !taken(at) && out.every((o) => Math.hypot(o.x - at.x, o.z - at.z) > 0.45)) out.push({ ...at, stem: true });
        }
        return out.length ? out : null;
      }
      const lawn = seat === "lawn", y = footing(x, z, 0.9, lawn);
      return y === null ? null : around(x, z, count, spread, (a, b) => footing(a, b, 0.6, lawn), y);
    },
  };
}
