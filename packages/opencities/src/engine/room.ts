/** The sums behind walking inside a building, apart from three.js so they can be tested. Spots are meters east and south of the middle of the room, as in the viewer: x and z. */
import { PITCH, tilted, type View } from "./explore/views.ts";

/** A spot in a room with its height: meters east, north and up. */
type High = [east: number, north: number, up: number];
/** How a room is lit at one time of day. Colors are "#rrggbb". */
export type RoomLight = {
  /** The soft light from all around: its color from above, from below, and how strong it is. */
  sky: string; floor: string; fill: number;
  /** What shows through openings. */
  background: string;
  /** Lights that shine every way. */
  lamps?: { at: High; color: string; strength: number }[];
  /** Beams, such as the sun through a window. `angle` is in degrees from the middle of the beam to its edge. */
  spots?: { from: High; to: High; color: string; strength: number; angle: number }[];
};

/** A room that sets no light of its own gets an even one. */
const PLAIN: RoomLight = { sky: "#ffffff", floor: "#8c8880", fill: 2.2, background: "#9fc4e8" };
const DARK = "#0b1224";
/** The light by day and by night. Without one for the night, the sun's beams go out and the rest dims. */
export function lightsOf(room: Pick<RoomFile, "light">): [day: RoomLight, night: RoomLight] {
  const day = room.light?.day ?? PLAIN;
  return [day, room.light?.night ?? { ...day, fill: day.fill * 0.45, background: DARK, spots: [] }];
}

/** What `interiors/<id>.json` says. There, spots are meters east and north. */
export type RoomFile = {
  id: string; name: string; door: [lat: number, lon: number]; reach: number;
  start: { at: [east: number, north: number]; facing: number };
  outline: [east: number, north: number][];
  columns?: [east: number, north: number, radius: number][];
  /** How high the walls are, how wide the half ball over them is, and how high it is outside that half ball, as in a niche. */
  ceiling: { wall: number; dome?: number; niche?: number };
  light?: { day: RoomLight; night?: RoomLight };
  model: string;
};

/** Whether a spot is on the floor. */
export function onFloor(room: Pick<RoomFile, "outline">, x: number, z: number) {
  let is = false;
  const n = -z, o = room.outline;
  for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [ax, an] = o[i], [bx, bn] = o[j]; if (an > n !== bn > n && x < ((bx - ax) * (n - an)) / (bn - an) + ax) is = !is; }
  return is;
}

/** Moves someone of a given radius out of walls and columns, so they slide along them. */
export function keepIn(room: Pick<RoomFile, "outline" | "columns">, p: { x: number; z: number }, radius: number) {
  for (let round = 0; round < 3; round++) {
    for (const [cx, cn, r] of room.columns ?? []) {
      const dx = p.x - cx, dz = p.z + cn, d = Math.hypot(dx, dz);
      if (d < r + radius && d > 1e-6) { p.x = cx + (dx / d) * (r + radius); p.z = -cn + (dz / d) * (r + radius); }
    }
    let near = Infinity, qx = 0, qz = 0;
    const o = room.outline;
    for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
      const ax = o[j][0], az = -o[j][1], dx = o[i][0] - ax, dz = -o[i][1] - az, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1))), x = ax + dx * t, z = az + dz * t, d = Math.hypot(p.x - x, p.z - z);
      if (d < near) { near = d; qx = x; qz = z; }
    }
    const is = onFloor(room, p.x, p.z);
    if (is && near >= radius) continue;
    // Away from the nearest wall, toward the inside.
    const way = near > 1e-6 ? (is ? 1 : -1) / near : 0;
    p.x = qx + (p.x - qx) * way * radius; p.z = qz + (p.z - qz) * way * radius;
  }
  return p;
}

export function ceilingAt({ ceiling: { wall, dome, niche } }: Pick<RoomFile, "ceiling">, x: number, z: number) {
  if (!dome) return wall;
  const r = Math.hypot(x, z);
  return r < dome ? wall + Math.sqrt(dome * dome - r * r) : niche ?? wall;
}

/** Keeps someone high up from being pulled down at once. They slide along the wall above a niche instead of under its low ceiling, and along the steep edge of a dome. Its flatter middle still brings them down gently. `head` is how high their head is. */
export function keepOver({ ceiling: { wall, dome, niche } }: Pick<RoomFile, "ceiling">, p: { x: number; z: number }, head: number, radius: number) {
  if (!dome || head <= (niche ?? wall) + 0.01) return p;
  const r = Math.hypot(p.x, p.z), over = Math.max(0, head - 0.01 - wall), most = Math.min(dome - radius, Math.max(dome * Math.SQRT1_2, Math.sqrt(Math.max(0, dome * dome - over * over))));
  if (r > most) { p.x *= most / r; p.z *= most / r; }
  return p;
}

/** How far up people can look inside with the person in view, in radians: nearly straight up, to see the top of a dome. */
const TOP = 1.45;
export const tiltedIn = (v: View, pitch: number) => (v === "behind" ? Math.max(-TOP, Math.min(PITCH.behind[1], pitch)) : tilted(v, pitch));
/** How much someone looks up at the ceiling rather than at the room, from 0 to 1. At 0 the camera is as it is outside. */
export const upward = (pitch: number) => { const k = Math.max(0, Math.min(1, (-pitch + PITCH.behind[0]) / 0.4)); return k * k * (3 - 2 * k); };
/** Looking up, the camera stays this far behind the person and this far under what it looks at, so they are below the picture and not in front of the ceiling. */
const BEHIND = 1.7, UNDER = 1.2;

/** Where the camera goes to look at a spot from so far back, along a way one meter long. It slides along walls instead of closing in, and rises when there is no room behind. `slid` says a wall moved it. `up` is how much they look up at the ceiling. */
export function cameraAt(room: Pick<RoomFile, "outline" | "columns" | "ceiling">, from: { x: number; y: number; z: number }, way: [number, number, number], far: number, up = 0) {
  const long = Math.hypot(way[0], way[2]) * far, back = far * (1 + (Math.max(1, BEHIND / (long || 1)) - 1) * up), low = way[1] * far;
  const eye = { x: from.x + way[0] * back, y: from.y + low + (Math.max(low, -UNDER) - low) * up, z: from.z + way[2] * back }, { x, z } = eye;
  keepIn(room, eye, 0.3);
  keepOver(room, eye, Math.min(from.y, room.ceiling.wall), 0.3);
  // Never around the edge of a niche, where the wall would hide the person.
  const n = Math.ceil(Math.hypot(eye.x - from.x, eye.z - from.z) / 0.1);
  for (let i = 1; i <= n; i++) if (!onFloor(room, from.x + ((eye.x - from.x) * i) / n, from.z + ((eye.z - from.z) * i) / n)) { const k = Math.max(0, i - 3) / n; eye.x = from.x + (eye.x - from.x) * k; eye.z = from.z + (eye.z - from.z) * k; break; }
  const slid = Math.hypot(eye.x - x, eye.z - z) > 0.01, flat = Math.hypot(eye.x - from.x, eye.z - from.z);
  if (slid && flat < 2.5) eye.y += Math.max(0, from.y + (2.5 - flat) - eye.y) * (1 - up);
  eye.y = Math.max(0.3, Math.min(eye.y, ceilingAt(room, eye.x, eye.z) - 0.5));
  return { ...eye, slid };
}
