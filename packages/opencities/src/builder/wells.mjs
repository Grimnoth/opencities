// Light wells: the narrow shafts inside a block, which some cities map as low sections of their own.
import { area, inside } from "./geo.mjs";

/** How much of a section's edge has another section of its building right behind it, from 0 to 1. Rings are in half meters. */
export function enclosed(ring, others) {
  const turn = area(ring) < 0 ? -1 : 1;
  let all = 0, held = 0;
  ring.forEach(([ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length], long = Math.hypot(bx - ax, by - ay), n = Math.ceil(long);
    if (long < 0.1) return;
    // A spot every half meter, 30 cm outside the edge.
    for (let k = 0; k < n; k++) {
      const s = (k + 0.5) / n, q = [ax + (bx - ax) * s + (((by - ay) * turn) / long) * 0.6, ay + (by - ay) * s - (((bx - ax) * turn) / long) * 0.6];
      all += long / n;
      if (others.some((o) => inside(q, o))) held += long / n;
    }
  });
  return all ? held / all : 0;
}

/** A building's sections without its light wells. A well is small, much lower than the building, and has the rest of the building on every side, so a low wing or porch at the edge always stays. */
export function withoutWells(sections, { most, under }) {
  const high = Math.max(...sections.map((m) => m.top));
  return sections.filter((m) => !(m.base < 1 && m.size < most && m.top <= high * under && enclosed(m.ring, sections.filter((o) => o !== m).map((o) => o.ring)) > 0.95));
}
