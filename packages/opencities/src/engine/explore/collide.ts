import { nearPit, type Pit, pushIn, sunk } from "../pit.ts";
import { FENCE_HEIGHT } from "../fence.mjs";
import { tunnelAt, WALL_HALF, type Tunnel } from "../tunnel.ts";
import type { Footing } from "../footing.ts";
import type { PortFooting } from "../ports.ts";
import type { Deck, DeckPaths, Ground } from "../hills.ts";
import { inGate, type Solid } from "../pick.ts";
import type { Yard } from "../yard.ts";
import type { Roof } from "./roofs.ts";

const CELL = 32;
/** How high a person can step up without jumping, in meters. */
const STEP = 0.6;
/** On a roof, people also get over its low edge and up its slope, even when running. */
const CLIMB = 1.6;
/** How high the wall around a railway's cutting stands over the street. */
const RAIL = 0.9;
type Piece = { ax: number; ay: number; az: number; bx: number; by: number; bz: number; half: number; prevX: number; prevZ: number; nextX: number; nextZ: number };
export type World = ReturnType<typeof worldOf>;

const inside = (s: Solid, x: number, z: number) => {
  let is = false;
  const y = -z, r = s.ring;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) is = !is; }
  return is;
};

/** The nearest spot within 4 m where a model has no wall, or null. */
function clear(s: Solid, p: { x: number; y: number; z: number }, roof: (s: Solid, x: number, z: number) => number): [number, number] | null {
  for (let r = 0.2; r <= 4; r += 0.2) for (let i = 0; i < 16; i++) {
    const x = p.x + r * Math.cos((i * Math.PI) / 8), z = p.z + r * Math.sin((i * Math.PI) / 8);
    if (roof(s, x, z) <= p.y + STEP) return [x, z];
  }
  return null;
}

/** The ground for people on foot, with the floors that a landmark's own model draws over it, such as a paved bank above a river. Each is written like a raised road: its width, then its middle line with heights. */
export function pavedOn(ground: Ground, floors: Deck[] = []): Ground {
  if (!floors.length) return ground;
  const { bridge } = worldOf([], ground, floors);
  return (x, z) => Math.max(ground(x, z), bridge(x, 1e5, z));
}

/** The nearest spot on a dock for someone who arrived beside or under it, or null. A link's address is rounded to about a meter, and many docks are hardly wider. */
export function ontoDock(p: { x: number; z: number }, dock: Ground, ground: Ground): { x: number; z: number } | null {
  const on = (x: number, z: number) => dock(x, z) > ground(x, z) + 0.05;
  if (on(p.x, p.z)) return null;
  for (let r = 0.25; r <= 2; r += 0.25) for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
    // Only from the water, so nobody is moved off a shore. A little farther in, they don't stand on its edge.
    if (on(x, z) && dock(x, z) > ground(p.x, p.z) + 0.3) { const far = r + 0.4, bx = p.x + Math.cos(a) * far, bz = p.z + Math.sin(a) * far; return on(bx, bz) ? { x: bx, z: bz } : { x, z }; }
  }
  return null;
}

/** What a person can stand on and bump into: the ground, buildings, raised roads and railways. Sorted into squares, so only the nearest are ever looked at. The railways come after the city, so `railway` answers null until they are there. */
export function worldOf(solids: Solid[], earth: Ground, decks: Deck[], roof: Roof = (s) => s.high, tunnels: Tunnel[] = [], pits: Pit[] = [], paths?: DeckPaths, railway: () => Footing | null = () => null, pier: () => ((x: number, z: number) => number) | null = () => null, cargo: () => PortFooting | null = () => null) {
  let sunken = nearPit(pits), walking = earth;
  const yards = new Map<string, Yard[]>(), walls = new Map<string, Solid[]>(), roads = new Map<string, Piece[]>();
  const put = <T>(into: Map<string, T[]>, thing: T, x0: number, z0: number, x1: number, z1: number) => {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = `${i},${j}`, l = into.get(k); if (l) l.push(thing); else into.set(k, [thing]); }
  };
  const at = <T>(from: Map<string, T[]>, x: number, z: number): T[] => from.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? [];
  /** What lies on the ground: the banks and platforms of the railways, the decks of piers, and the dirt of building sites. */
  const laid = (x: number, z: number, y = Infinity) => {
    let up = Math.max(railway()?.ground(x, z, y) ?? -Infinity, pier()?.(x, z) ?? -Infinity);
    if (yards.size) for (const yard of at(yards, x, z)) up = Math.max(up, yard.up(x, z));
    return up;
  };
  const ground: Ground = (x, z) => Math.max(earth(x, z), laid(x, z));
  let reach = roof.reach;
  const setSolids = (current: Solid[], roofAt: Roof) => {
    reach = roofAt.reach;
    // A fence is drawn from the map's ground, not from the dirt behind it.
    roof = (s, x, z) => s.site ? earth(x, z) + FENCE_HEIGHT : roofAt(s, x, z);
    walls.clear();
    yards.clear();
    for (const s of current) {
      put(walls, s, s.box.min.x - 2, s.box.min.z - 2, s.box.max.x + 2, s.box.max.z + 2);
      if (s.yard) put(yards, s.yard, ...s.yard.box);
    }
  };
  setSolids(solids, roof);
  // Anything thinner than 2 meters is a cable.
  for (const [index, [width, ...l]] of decks.entries()) if (width >= 2) for (let i = 0; i + 5 < l.length; i += 3) {
    const p = { ax: l[i] / 2, az: -l[i + 1] / 2, ay: l[i + 2] / 2, bx: l[i + 3] / 2, bz: -l[i + 4] / 2, by: l[i + 5] / 2, half: width / 2 + (paths?.[index] ? 0 : 0.8),
      prevX: i ? l[i - 3] - l[i] : 0, prevZ: i ? l[i + 1] - l[i - 2] : 0,
      nextX: i + 8 < l.length ? l[i + 6] - l[i + 3] : 0, nextZ: i + 8 < l.length ? l[i + 4] - l[i + 7] : 0 };
    put(roads, p, Math.min(p.ax, p.bx) - p.half, Math.min(p.az, p.bz) - p.half, Math.max(p.ax, p.bx) + p.half, Math.max(p.az, p.bz) + p.half);
  }
  /** What someone at this height walks on beside or in a railway's cutting: its floor, or the top of the roof over it. Anywhere else it is the ground. */
  const below = (x: number, y: number, z: number) => {
    const cut = railway()?.cut(x, z), up = walking(x, z);
    return !cut ? up : cut.roofed && y > cut.y + Math.min(3, cut.deep / 2) ? Math.max(up, cut.roof) : cut.y;
  };
  /** Someone on the street stops at the wall around a cutting, and slides along it. */
  const stop = (p: { x: number; y: number; z: number }, radius: number) => {
    const open = (x: number, z: number) => { const cut = railway()?.cut(x, z); return cut && !cut.roofed && cut.deep > RAIL && p.y > cut.y + cut.deep - STEP && p.y < cut.y + cut.deep + RAIL ? p.y + 1 : -Infinity; };
    return pushIn(open, p, radius, 0);
  };

  /** The height of the raised road or railway bridge under someone's feet, if they are on one. */
  const bridge = (x: number, y: number, z: number) => {
    let up = railway()?.deck(x, y, z) ?? -Infinity;
    for (const r of at(roads, x, z)) {
      const dx = r.bx - r.ax, dz = r.bz - r.az, t = Math.max(0, Math.min(1, ((x - r.ax) * dx + (z - r.az) * dz) / (dx * dx + dz * dz || 1)));
      // The round ends fill gaps on the outside of a bend. Over the next piece
      // of the same road, follow its slope instead of standing on the higher end.
      if (t === 0 && (x - r.ax) * r.prevX + (z - r.az) * r.prevZ > 0) continue;
      if (t === 1 && (x - r.bx) * r.nextX + (z - r.bz) * r.nextZ > 0) continue;
      const high = r.ay + (r.by - r.ay) * t;
      if (high > up && high <= y + STEP && Math.hypot(r.ax + dx * t - x, r.az + dz * t - z) <= r.half) up = high;
    }
    return up;
  };

  /** Someone who stands on a cliff or an uneven roof and walks into its next step stays there. Out past the outline could be a hundred meters away, at the foot of the cliff. */
  const besideOf = (s: Solid, p: { x: number; y: number; z: number }, climb: number): [number, number] | null => {
    for (const far of [0.15, 0.3, 0.6]) for (let k = 0; k < 12; k++) {
      const x = p.x + Math.cos((k * Math.PI) / 6) * far, z = p.z + Math.sin((k * Math.PI) / 6) * far;
      if (inside(s, x, z) && Math.abs(roof(s, x, z) - p.y) <= climb) return [x, z];
    }
    return null;
  };

  return {
    ground, setSolids,
    setStairs(stairs: Pit[]) {
      walking = stairs.length ? sunk(earth, stairs) : earth;
      sunken = nearPit([...pits, ...stairs]);
    },
    /** The highest thing under someone's feet: the ground, a roof or a bridge. */
    floor(x: number, y: number, z: number) {
      const bore = tunnels.length ? tunnelAt(tunnels, x, y, z) : null;
      if (bore !== null) {
        const deck = bridge(x, y, z);
        if (Math.abs(deck - bore.floor) <= 2) return deck;
        // Some road decks leave a gap between the paving and the tunnel wall.
        if (bore.along >= 0 && bore.along <= bore.length) return bore.floor;
      }
      let up = Math.max(below(x, y, z), laid(x, z, y));
      for (const s of at(walls, x, z)) {
        // Far below or above this roof.
        if (s.low > y + CLIMB || !inside(s, x, z)) continue;
        const high = roof(s, x, z);
        if (high > up && high <= y + (s.site ? 0 : y > ground(x, z) + 2 ? CLIMB : STEP)) up = high;
      }
      return Math.max(up, bridge(x, y, z), cargo()?.deck(x, y, z, y > ground(x, z) + 2 ? CLIMB : STEP) ?? -Infinity);
    },
    /** The top of the wall at the edge of a roof. A flat roof lies a meter below it. */
    brim(x: number, y: number, z: number) {
      for (const s of at(walls, x, z)) if (inside(s, x, z) && Math.abs(roof(s, x, z) - y) < 0.1 && Math.abs(s.high - y - 1) < 0.1) return s.high;
      return y;
    },
    bridge,
    /** The height of each raised road over a spot, from the lowest up. */
    levels(x: number, z: number) {
      const all: number[] = [];
      for (let y = Infinity; ;) { const h = bridge(x, y, z); if (h === -Infinity) return all.reverse(); all.push(h); y = h - 3; }
    },
    /** Whether a round body fits here without touching a wall. It goes by outlines and never asks how high a roof is, which takes a while the first time. So it is quick enough for many spots at once, and says no under a model's roof or in its courtyard. */
    fits(x: number, y: number, z: number, radius: number, tall: number) {
      if (railway()?.push({ x, y, z }) || (tunnels.length && tunnelAt(tunnels, x, y, z, 0, radius + WALL_HALF))) return false;
      for (const s of at(walls, x, z)) {
        if (s.low > y + tall || s.high + 6 <= y || s.gates?.some((g) => { const at = inGate(g, x, y, z); return at && Math.abs(at.side) <= g.half - radius; })) continue;
        if (inside(s, x, z)) return false;
        const r = s.ring;
        for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
          const ax = r[j].x, az = -r[j].y, dx = r[i].x - ax, dz = -r[i].y - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
          if (Math.hypot(x - ax - dx * t, z - az - dz * t) < radius) return false;
        }
      }
      return true;
    },
    /** Moves a round body out of any wall it is in, so it slides along instead of stopping. */
    push(p: { x: number; y: number; z: number }, radius: number, tall: number) {
      let touched = railway()?.push(p) ?? false;
      if (cargo()?.push(p, radius, p.y > ground(p.x, p.z) + 2 ? CLIMB : STEP)) touched = true;
      for (let round = 0; round < 3; round++) {
        let moved = false, lastX = 0, lastZ = 0;
        for (const s of at(walls, p.x, p.z)) {
          if (s.low > p.y + tall || s.high + 6 <= p.y) continue;
          let near = Infinity, nx = 0, nz = 0;
          const r = s.ring;
          for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
            const ax = r[j].x, az = -r[j].y, dx = r[i].x - ax, dz = -r[i].y - az, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1)));
            const ox = p.x - ax - dx * t, oz = p.z - az - dz * t, d = Math.hypot(ox, oz);
            if (s.site && d < 1e-6) { near = 0; nx = -dz; nz = dx; break; }
            if (d < near) { near = d; nx = ox; nz = oz; }
          }
          const isIn = inside(s, p.x, p.z);
          if (!isIn && near >= radius) continue;
          if (s.site) {
            if (p.y >= roof(s, p.x, p.z)) continue;
            const k = (isIn && near ? -1 : 1) / (near || Math.hypot(nx, nz));
            nx *= k; nz *= k;
            // In a sharp corner, slide along the first fence instead of back through it.
            const by = isIn ? radius + near : radius - near, dot = nx * lastX + nz * lastZ, turn = nx * lastZ - nz * lastX;
            const along = dot < 0 && Math.abs(turn) > 1e-6 ? Math.max(-1, Math.min(1, -by * dot / turn)) : 0;
            p.x += nx * by - nz * along; p.z += nz * by + nx * along;
            lastX = nx; lastZ = nz;
            moved = touched = true;
            continue;
          }
          // In a gate, people walk under the wall, and slide along its sides.
          const gate = s.gates?.flatMap((g) => { const at = inGate(g, p.x, p.y, p.z), room = g.half - radius; return at && room > 0 && Math.abs(at.side) < g.half ? [{ ...at, room }] : []; })[0];
          if (gate && Math.abs(gate.side) <= gate.room + 1e-6) continue;
          if (gate && roof(s, p.x, p.z) > p.y + STEP) { const by = Math.sign(gate.side) * gate.room - gate.side; p.x += gate.sin * by; p.z += gate.cos * by; moved = touched = true; continue; }
          // Above this part of the roof there is no wall. From outside, look just past the edge.
          const past = isIn || near < 1e-6 ? 0 : -(near + 0.4) / near, high = roof(s, p.x + nx * past, p.z + nz * past), climb = p.y > ground(p.x, p.z) + 2 ? CLIMB : STEP;
          if (high <= p.y + climb) continue;
          // First somewhere right here at about the same height, so nobody on a roof or a cliff is moved down.
          const back = isIn ? besideOf(s, p, climb) : null;
          if (back) { [p.x, p.z] = back; moved = touched = true; continue; }
          // A 3D model's outline also covers its courtyards and gardens. Step back to the nearest open spot, not out of the whole outline.
          const free = isIn && s.rough ? clear(s, p, roof) : null;
          if (free) { p.x = free[0]; p.z = free[1]; moved = touched = true; continue; }
          const k = near > 1e-6 ? (isIn ? -(near + radius) : radius - near) / near : 0;
          p.x += nx * k; p.z += nz * k;
          moved = touched = true;
        }
        if (!moved) break;
      }
      // A tunnel that begins in a pit is a way through its wall.
      const y = p.y, free: Ground = tunnels.length ? (x, z) => (tunnelAt(tunnels, x, y, z) ? -Infinity : below(x, y, z)) : (x, z) => below(x, y, z);
      if ((sunken(p.x, p.z) || railway()?.cut(p.x, p.z)) && pushIn(free, p, radius, STEP)) touched = true;
      if (railway()?.cuts && stop(p, radius)) touched = true;
      const padding = radius + WALL_HALF;
      const bore = tunnels.length ? tunnelAt(tunnels, p.x, p.y, p.z, 0, padding) : null;
      if (!bore) return touched;
      const distance = Math.abs(bore.side) - bore.half;
      if (Math.abs(distance) >= padding) return touched;
      const shift = ((distance > 0 ? padding : -padding) - distance) * Math.sign(bore.side);
      p.x += shift * bore.dz; p.z -= shift * bore.dx;
      return true;
    },
    /** Everything standing within some meters of a spot, and a little more. */
    near(x: number, z: number, r: number) {
      const found = new Set<Solid>();
      for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const s of walls.get(`${i},${j}`) ?? []) found.add(s);
      return [...found];
    },
    /** The pieces of raised road within some meters of a spot, and a little more. */
    decksBy(x: number, z: number, r: number) {
      const found = new Set<Piece>();
      for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const p of roads.get(`${i},${j}`) ?? []) found.add(p);
      return [...found];
    },
    /** How far the camera can go back from someone's head before it meets a wall or a ceiling that a 3D model draws, up to `far` meters, or infinity. Its outline also covers lawns, arches and porches, and there it is no wall. */
    reach: (from: { x: number; y: number; z: number }, back: { x: number; y: number; z: number }, far: number) => reach?.(from, back, far) ?? Infinity,
    /** Everything standing near a line between two spots. */
    between(ax: number, az: number, bx: number, bz: number) {
      const found = new Set<Solid>(), n = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL / 2)) || 1;
      for (let i = 0; i <= n; i++) for (const s of at(walls, ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)) found.add(s);
      return [...found];
    },
  };
}
