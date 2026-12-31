// Keeps outlines that were found in satellite photos off the streets and out of the water. Some are a few years old, and some were never a building.
import { boxOf, insideOf, project } from "./geo.mjs";
import { ROADS, widthOf } from "./roads.mjs";
import { join } from "./shapes.mjs";
import { onRoads, within } from "./standing.mjs";

/** The pieces that stand on dry land beside the streets. One goes if its middle is on a street or in water, or a third of it. `ground` is what the map has there. Bridges and tunnels don't count, because a house can stand under or over them. */
export function clear(pieces, { center, ground }) {
  const { to } = project(center), line = (list) => (list ?? []).filter(Boolean).map((q) => to(q)), lakes = ground.filter((e) => e.type !== "node" && e.tags?.natural === "water" && e.tags.intermittent !== "yes");
  const rings = (e, inner) => (e.type === "way" ? (inner ? [] : [line(e.geometry)]) : join((e.members ?? []).filter((m) => m.type === "way" && (m.role === "inner") === inner).map((m) => line(m.geometry)))).filter((r) => r.length > 3);
  const river = ({ width, waterway }) => Number.parseFloat(width) || (waterway === "river" ? 12 : 0);
  const road = onRoads(ground.filter((e) => e.type === "way" && ROADS[e.tags?.highway] && !e.tags.bridge && !(e.tags.tunnel && e.tags.tunnel !== "no")).map((e) => [widthOf(e.tags) - 1, line(e.geometry)]).concat(ground.filter((e) => e.type === "way" && e.tags?.waterway && !e.tags.tunnel && river(e.tags) > 5).map((e) => [river(e.tags) - 1, line(e.geometry)])));
  const water = within(lakes.flatMap((e) => rings(e, false))), isle = within(lakes.flatMap((e) => rings(e, true))), closed = (q) => road(q) || (water(q) && !isle(q)), N = 9;
  return pieces.filter((piece) => {
    const ring = line(piece.ring.map(([lon, lat]) => ({ lat, lon }))), [x0, y0, x1, y1] = boxOf(ring), holds = insideOf(ring);
    if (closed([0, 1].map((k) => ring.reduce((s, q) => s + q[k], 0) / ring.length))) return false;
    let all = 0, shut = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = [x0 + ((x1 - x0) * (i + 0.5)) / N, y0 + ((y1 - y0) * (j + 0.5)) / N]; if (holds(q)) { all++; if (closed(q)) shut++; } }
    return shut * 3 <= all;
  });
}
