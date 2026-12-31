/** The sums behind the ways of looking at someone who roams, apart from three.js so they can be tested. Angles are like the rest of roaming: 0 is north, and they grow toward the west. */

/** Behind the person, through their eyes, or circling them to take a picture, while they hold still. */
export type View = "behind" | "first" | "orbit";

/** The camera for a picture. With `eyes` it is still where their eyes are, because they saw the city that way before. */
export type Spin = { yaw: number; pitch: number; far: number; eyes: boolean };
/** Where a picture starts: with what they were seeing. */
export const spinFrom = (from: View, yaw: number, pitch: number, far: number): Spin => (from === "first" ? { yaw, pitch, far: ORBIT.near, eyes: true } : { yaw, pitch: tilted("orbit", Math.max(0.12, pitch)), far, eyes: false });
export const turned = (s: Spin, dx: number, dy: number): Spin => ({ ...s, yaw: s.yaw - dx * 0.005, pitch: tilted(s.eyes ? "first" : "orbit", s.pitch + dy * 0.004) });
/** Moving away from their eyes, the camera comes out behind them and circles from there. */
export const pulled = (s: Spin, by: number): Spin => (!s.eyes ? { ...s, far: zoomed(s.far, by) } : by > 1 ? { ...s, pitch: tilted("orbit", s.pitch), far: zoomed(ORBIT.near, by), eyes: false } : s);

/** How far down they can look, and up with a number below 0. Through their own eyes they can look up at a tower, and circling they can look down from above. */
export const PITCH: Record<View, [least: number, most: number]> = { behind: [-0.5, 1.2], first: [-1.2, 1.2], orbit: [-0.6, 1.45] };
export const tilted = (v: View, pitch: number) => Math.max(PITCH[v][0], Math.min(PITCH[v][1], pitch));

/** How near and how far the camera can circle, in meters. */
export const ORBIT = { near: 1.6, far: 150 };
export const zoomed = (far: number, by: number) => Math.max(ORBIT.near, Math.min(ORBIT.far, far * by));

/** The way from what the camera looks at back to the camera, one meter long. Looking is the other way. */
export const backOf = (yaw: number, pitch: number): [x: number, y: number, z: number] => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];

/** How high someone's eyes are over their feet, or over the ground under what they ride, in meters. */
export const EYES = { standing: 1.68, sitting: 1.35, cycling: 1.55, /* On the duck's back, above its body. */ duck: 2.2 };
/** Which way someone looks where they arrive. In a narrow lane a house can stand right behind them, and the camera would start against its wall, so they turn as little as they need to for the camera to fit. `room` says how far it can move back, in meters, up to `want`. */
export function roomy(yaw: number, room: (yaw: number) => number, want: number) {
  let best = yaw, most = room(yaw);
  if (most >= want / 2) return yaw;
  for (let i = 1; i <= 12; i++) {
    const to = yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 6), free = room(to);
    if (free >= want) return to;
    if (free > most + 0.1) { best = to; most = free; }
  }
  return best;
}
