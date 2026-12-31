// The list of a place's solar panels, as the site keeps it and the viewer reads it.

/** What the viewer reads, by the square that each building belongs to. What stands on the ground is under "". `on` holds the numbers of plain and detailed buildings with panels, which get nothing else on their roof. */
export type SolarFile = { squares: Record<string, number[]>; on: number[] };
/** One flat rectangle of panels side by side, or a steel post. Meters and radians, in the scene. `face` is the compass direction it faces, and `tilt` is 0 when it lies flat. */
export type Sheet = { x: number; y: number; z: number; face: number; tilt: number; across: number; up: number; cols: number; rows: number; kind: number };
export const KIND = { black: 0, blue: 1, steel: 2 } as const;

const TAU = Math.PI * 2, STEPS = 9;

/** Each sheet as whole numbers, written as the difference from the one before: centimeters, tenths of a degree, then how many panels, then the kind. */
export function packSheets(sheets: Sheet[]) {
  const last = new Array(STEPS + 1).fill(0), out: number[] = [];
  for (const s of sheets) [s.x * 100, s.y * 100, s.z * 100, (s.face * 3600) / TAU, (s.tilt * 3600) / TAU, s.across * 100, s.up * 100, s.cols, s.rows, s.kind].forEach((v, i) => { const n = Math.round(v); out.push(n - last[i]); last[i] = n; });
  return out;
}
export function unpackSheets(list: number[]) {
  const last = new Array(STEPS + 1).fill(0), out: Sheet[] = [];
  for (let at = 0; at + STEPS < list.length; at += STEPS + 1) {
    for (let i = 0; i <= STEPS; i++) last[i] += list[at + i];
    const [x, y, z, face, tilt, across, up, cols, rows, kind] = last;
    out.push({ x: x / 100, y: y / 100, z: z / 100, face: (face * TAU) / 3600, tilt: (tilt * TAU) / 3600, across: across / 100, up: up / 100, cols, rows, kind });
  }
  return out;
}
