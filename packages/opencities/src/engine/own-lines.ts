import type { Model } from "./models.ts";

/** Models of bridges that paint their own lane lines on the map's road. The road under them gets asphalt only. Add a new one here, by its file's name, if its lines lie at least 10 cm over the road. Lower ones are covered by ours. */
const OWN_LINES = new Set(["golden-gate-south", "golden-gate-middle", "golden-gate-north"]);

/** The long box around a bridge, turned the way the bridge runs. */
export type Box = { x: number; z: number; tx: number; tz: number; low: [number, number]; high: [number, number] };
export function boxesOf(models: Pick<Model, "name" | "corners">[] = []): Box[] | undefined {
  const boxes = models.filter((m) => OWN_LINES.has(m.name ?? "")).map(({ corners }) => {
    const spots: [number, number][] = [];
    for (let i = 0, east = 0, north = 0; i < corners.length; i += 3) { east += corners[i]; north += corners[i + 2]; spots.push([east / 10, -north / 10]); }
    const x = spots.reduce((s, p) => s + p[0], 0) / spots.length, z = spots.reduce((s, p) => s + p[1], 0) / spots.length;
    let xx = 0, zz = 0, xz = 0;
    for (const [u, v] of spots) { xx += (u - x) ** 2; zz += (v - z) ** 2; xz += (u - x) * (v - z); }
    const turn = Math.atan2(2 * xz, xx - zz) / 2, tx = Math.cos(turn), tz = Math.sin(turn), low: Box["low"] = [0, 0], high: Box["high"] = [0, 0];
    for (const [u, v] of spots) [(u - x) * tx + (v - z) * tz, (v - z) * tx - (u - x) * tz].forEach((d, i) => { low[i] = Math.min(low[i], d); high[i] = Math.max(high[i], d); });
    return { x, z, tx, tz, low, high };
  });
  return boxes.length ? boxes : undefined;
}
