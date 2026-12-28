// Brings a steep coast down to its water.
import { stepsOf } from "./ground.mjs";

/** Brings the ground down to the water along a coast. The world's heights blur a steep shore, so the land would end in the air. No ground may be higher than its distance from the water, less one step of the grid, and the sea is flat. `coasts` holds the shores in half meters, and `onLand` takes half meters. */
export function meetSea(hills, coasts, onLand) {
  const { half, across, steps, low } = hills, cell = (2 * half) / (across - 1), reach = 400, away = new Float32Array(across * across).fill(Infinity);
  for (const ring of coasts) for (let i = 1; i < ring.length; i++) {
    // Meters from the northwest corner.
    const [ax, ay, bx, by] = [ring[i - 1][0] / 2 + half, half - ring[i - 1][1] / 2, ring[i][0] / 2 + half, half - ring[i][1] / 2], dx = bx - ax, dy = by - ay, long = dx * dx + dy * dy;
    const [x0, x1, y0, y1] = [Math.min(ax, bx) - reach, Math.max(ax, bx) + reach, Math.min(ay, by) - reach, Math.max(ay, by) + reach].map((v, k) => Math.min(across - 1, Math.max(0, k % 2 ? Math.floor(v / cell) : Math.ceil(v / cell))));
    for (let j = y0; j <= y1; j++) for (let n = x0; n <= x1; n++) {
      const x = n * cell - ax, y = j * cell - ay, t = long ? Math.min(1, Math.max(0, (x * dx + y * dy) / long)) : 0, k = j * across + n;
      away[k] = Math.min(away[k], Math.hypot(x - t * dx, y - t * dy));
    }
  }
  let sum = 0;
  const up = steps.map((s, k) => { sum += s; const v = low + sum / 10; return onLand([((k % across) * cell - half) * 2, (half - Math.floor(k / across) * cell) * 2]) ? (away[k] > reach ? v : Math.min(v, Math.max(0.3, away[k] - cell))) : 0; });
  return { ...hills, steps: stepsOf(up, low) };
}
