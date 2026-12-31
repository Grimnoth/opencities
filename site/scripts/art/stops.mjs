// What stands on a paving, such as posts, blocks and tables, has to stop people. A model that is `open` stops nobody, and people step onto anything whose light version is lower than 60 cm.
/** Lowest and highest part of something, in meters over the ground, that someone's body would pass through. */
const LOW = 0.85, HIGH = 2, REACH = 0.6;

const sides = (P) => P.map((p, i) => [p, P[(i + 1) % P.length]]);
/** How far a spot is from an outline. Inside it is 0. */
export function away([x, y], P) {
  let within = false, best = Infinity;
  for (const [[a, b], [c, d]] of sides(P)) {
    if ((b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a) within = !within;
    const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)));
    best = Math.min(best, Math.hypot(a + t * (c - a) - x, b + t * (d - b) - y));
  }
  return within ? 0 : best;
}

/** Says so if paving faces down. It would still be drawn, but the builder works out from the way it faces how much sky it sees, so it would get dark patches. `near` is a list of corners, as below. */
export function faceDown(near) {
  let up = 0, down = 0;
  for (let i = 0; i + 2 < near.length; i += 3) {
    const [a, b, c] = near.slice(i, i + 3), [u, v] = [b, c].map((p) => p.map((n, k) => n - a[k])), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    // Only what lies flat on the ground. The underside of a table may face down.
    if (Math.max(a[2], b[2], c[2]) > 0.6 || Math.abs(n[2]) < 0.8 * Math.hypot(...n)) continue;
    if (n[2] > 0) up += n[2]; else down -= n[2];
  }
  if (down > 0.05 * up) return "Paving faces down. Give the corners of its triangles counterclockwise, as seen from above.";
}

/**
 * Says what is wrong with a paving model, or nothing. `near` and `far` are its detailed and light triangles, as lists of corners `[x, y, h]`:
 * meters east and north, and meters over the ground. `stops` are the outlines that stop people.
 */
export function wrongWith(near, far, stops) {
  const boxes = stops.map((P) => [0, 1].flatMap((k) => [Math.min(...P.map((p) => p[k])) - REACH, Math.max(...P.map((p) => p[k])) + REACH])), by = (p) => stops.some((P, i) => { const [a, b, c, d] = boxes[i]; return p[0] >= a && p[0] <= b && p[1] >= c && p[1] <= d && away(p, P) < REACH; });
  for (let i = 0; i + 2 < near.length; i += 3) {
    const t = near.slice(i, i + 3), h = t.map((p) => p[2]);
    if (Math.max(...h) < LOW || Math.min(...h) > HIGH) continue;
    const loose = t.find((p) => !by(p));
    if (loose) return `Something ${Math.max(...h).toFixed(1)} m tall stands ${loose[0].toFixed(1)} m east and ${loose[1].toFixed(1)} m north of the place's center, and people walk through it. Give its outline to \`stop\`.`;
  }
  const high = far.filter((p) => p[2] >= LOW), low = stops.find((P) => !high.some((p) => away(p, P) < REACH));
  if (low) return `The light version is too low ${low[0][0].toFixed(1)} m east and ${low[0][1].toFixed(1)} m north of the place's center, so people step over what stands there. Draw it at least ${LOW} m over the ground.`;
}
