// Align Portland's separately generated rail bed, overhead wires and train paths.
// The packed lines are deltas in decimeters. A mast also has an absolute bearing.
import { along } from "./tools.mjs";
import { checkRails } from "../../../packages/opencities/src/check.mjs";

function unpack(line, stride = 3) {
  const points = [],
    at = [0, 0, 0];
  for (let i = 0; i < line.length; i += stride) {
    const p = at.map((v, k) => (at[k] = v + line[i + k]) / 10);
    if (stride === 4) p.push(line[i + 3]);
    points.push(p);
  }
  return points;
}

function pack(points) {
  const last = [0, 0, 0];
  return points.flatMap((p) =>
    p.map((v, k) => {
      if (k === 3) return v;
      const old = last[k];
      last[k] = Math.round(v * 10);
      return last[k] - old;
    }),
  );
}

export function alignRails(rail, { id, start: [x, y], end, profile }) {
  const steel = id === "steel";
  if (!steel && id !== "tilikum") throw Error("Unknown rail crossing " + id);
  const dx = end[0] - x,
    dy = end[1] - y,
    length = Math.hypot(dx, dy);
  const station = ([a, b]) => ((a - x) * dx + (b - y) * dy) / length;
  const offset = ([a, b]) => Math.abs((b - y) * dx - (a - x) * dy) / length;
  // Select only lines that meet the bridge or its immediate approaches. This
  // excludes tracks following the riverbank behind the east end of Steel.
  const near = (p) => station(p) >= -42 && station(p) <= length + 26 && offset(p) < 17;
  const onSpan = (u) => u >= 0 && u <= length;

  function level(p, lower) {
    const u = station(p),
      v = offset(p);
    const d = Math.hypot(Math.max(0, -u, u - length), Math.max(0, v - 7));
    if (d > (lower ? 160 : 75) || (onSpan(u) && v > 11)) return p;
    // The renderer places the track bed 20 cm below the rails. Steel's
    // railroad floor stays level at 10.36 m under the sloping MAX deck.
    const height = (lower ? 10.36 : along(profile, u)) + 0.23;
    // Follow the existing leads as soon as their heights meet the deck grade.
    // Capping the difference avoids accumulating corrections on a rebuild.
    const rise = (lower ? 0.043 : 0.06) * d;
    p[2] = Math.min(height + rise, Math.max(height - rise, p[2]));
    return p;
  }

  const breaks = [0, ...profile.map(([u]) => u).filter((u) => u > 0 && u < length - 1), length];
  function fit(points, lower) {
    // Insert grade breaks along the existing alignment. The map otherwise
    // interpolates straight across the crest between sparse rail samples.
    const fitted = [];
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        q = points[i + 1];
      fitted.push(p);
      if (!q || offset(p) > 17 || offset(q) > 17) continue;
      const u = station(p),
        t = station(q);
      for (const b of t > u ? breaks : breaks.toReversed()) {
        if (b < Math.min(u, t) + 0.2 || b > Math.max(u, t) - 0.2) continue;
        fitted.push(p.map((n, k) => n + ((q[k] - n) * (b - u)) / (t - u)));
      }
    }
    return fitted.map((p) => level(p, lower));
  }

  let crossings = 0;
  rail.tracks = rail.tracks.flatMap(([kind, ...line]) => {
    const lower = Boolean(kind % 2),
      raw = unpack(line);
    if ((!steel && lower) || !raw.some(near)) return [[kind, ...line]];
    const points = fit(raw, lower);
    if (points.some((p) => Math.abs(station(p) - length / 2) < 30)) crossings++;
    if (kind !== 2 && kind !== 3) return [[kind, ...pack(points)]];
    // Only suppress automatic piers between bearings. Keep the approach
    // viaducts supported and retain each section's electrification flag.
    const parts = [];
    let start = 0,
      style;
    for (let i = 1; i < points.length; i++) {
      const mid = (station(points[i - 1]) + station(points[i])) / 2;
      const next = onSpan(mid) ? kind + 2 : kind;
      if (i > 1 && style !== next) {
        parts.push([style, ...pack(points.slice(start, i))]);
        start = i - 1;
      }
      style = next;
    }
    return [...parts, [style, ...pack(points.slice(start))]];
  });
  for (const route of rail.routes) {
    const lower = ["Cascades", "Coast Starlight"].includes(route.name);
    if (!(steel ? lower || ["Red", "Blue", "Green", "Yellow"].includes(route.name) : route.name === "Orange")) continue;
    const points = unpack(route.line);
    if (points.some(near)) route.line = pack(fit(points, lower));
  }
  rail.masts = pack(unpack(rail.masts, 4).map((p) => level(p, false)));
  const errors = checkRails(rail);
  if (errors.length || crossings < 2) throw Error(errors.join(", ") || "Check the rail alignment at " + id);
}
