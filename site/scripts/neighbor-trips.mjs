import { zeroOf } from "../../packages/opencities/src/engine/sea.mjs";
import { METERS, middle, project } from "../../packages/opencities/src/builder/geo.mjs";
import { createAreaWindow, inside, within } from "../../packages/opencities/src/engine/area-window.ts";
import { worldOf } from "../../packages/opencities/src/engine/explore/collide.ts";
import { groundOf } from "../../packages/opencities/src/engine/hills.ts";
import { roadsOf } from "../../packages/opencities/src/engine/explore/roads.ts";

const STEP = 3, AHEAD = 1500;
const flatWidth = (lat) => METERS * Math.cos(lat * Math.PI / 180);
const shortest = (lon) => ((lon + 180) % 360 + 360) % 360 - 180;
const distance = (a, b) => Math.hypot((b[0] - a[0]) * METERS, shortest(b[1] - a[1]) * flatWidth(a[0]));
const format = (at) => at.map((v) => v.toFixed(5)).join(", ");
const flush = () => new Promise((resolve) => setImmediate(resolve));

function sample(line) {
  const points = [{ at: line[0], meters: 0 }];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], span = distance(a, b), start = points.at(-1).meters;
    const steps = Math.ceil(span / STEP);
    for (let j = 1; j <= steps; j++) points.push({
      at: [a[0] + (b[0] - a[0]) * j / steps, a[1] + shortest(b[1] - a[1]) * j / steps],
      meters: start + span * j / steps,
    });
  }
  return points;
}

function surfaces(map, kind) {
  const deck = kind === "deck", stride = deck ? 3 : 2;
  const segment = deck ? map.scene.decks : map.scene.roads;
  const { from } = project(map.center);
  const wide = flatWidth(map.center[0]);
  const roads = (segment ?? []).filter(([width, ...line]) => width >= (deck ? 4 : 1) && line.length >= 2 * stride)
    .map(([width, ...line]) => [width, ...line.filter((_, i) => i % stride < 2)]);
  const index = roadsOf(roads), ground = groundOf(map.scene.hills);
  const world = deck && worldOf([], ground, segment ?? []);
  const low = zeroOf(map.scene.hills, map);
  return {
    lines: roads.map(([width, ...line]) => {
      const points = Array.from({ length: line.length / 2 }, (_, i) => {
        const { lat, lon } = from(line.slice(i * 2, i * 2 + 2));
        return [lat, lon];
      });
      return { points, length: points.reduce((n, at, i) => i ? n + distance(points[i - 1], at) : 0, 0), width };
    }),
    heights([lat, lon], [beforeLat, beforeLon]) {
      const x = shortest(lon - map.center[1]) * wide, z = (map.center[0] - lat) * METERS;
      const dx = shortest(lon - beforeLon) * wide, dz = (beforeLat - lat) * METERS;
      const onRoad = [...index.near(x, z, 20)].some((piece) => index.away(piece, x, z) <= piece.width / 2 &&
        Math.abs(piece.dx * dx + piece.dz * dz) >= Math.hypot(dx, dz) * 0.8);
      if (!onRoad) return [];
      return (world ? world.levels(x, z) : [ground(x, z)]).map((h) => h + low);
    },
  };
}

function windowFor(areas, id, load, release = () => {}) {
  return createAreaWindow({ areas, first: { id, value: id }, load, release, change() {} });
}

/** Follow sampled positions through the controller, looking 1,500 meters along the route. */
async function cross(areas, from, to, points) {
  const window = windowFor(areas, from.id, async (id) => id);
  let ahead = 0, previous, seam;
  try {
    for (const { at, meters } of points) {
      while (ahead + 1 < points.length && points[ahead].meters < meters + AHEAD) ahead++;
      window.update(at, points[ahead].at);
      if (window.status().pending) await flush();
      const { active, resident } = window.status();
      if (resident.length > 2 || inside(active === from.id ? from : to, at) < 0 || (seam && active === from.id)) return null;
      if (active === to.id && !seam) {
        if (!previous || inside(from, at) < 0) return null;
        seam = { at, previous };
      }
      previous = at;
    }
    return seam;
  } finally { window.dispose(); }
}

/** A failed fetch holds the old map. A retried request canceled on reversal must be released if it finishes late. */
async function recover(areas, from, to, start, seam) {
  const loads = [], released = [];
  const window = windowFor(areas, from.id, (id, signal) => new Promise((resolve, reject) => {
    loads.push({ id, signal, resolve, reject });
  }), (value) => released.push(value));
  try {
    const held = () => window.current()?.id === from.id;
    window.update(seam);
    await flush();
    if (!held() || loads[0]?.id !== to.id) return "the old map was not held while the next map was loading";
    loads[0].reject(new Error("simulated fetch failure"));
    await flush();
    window.update(seam);
    await flush();
    if (!held() || window.status().failed !== to.id || loads.length !== 1) return "a failed load did not keep the old map until retry";

    window.retry();
    await flush();
    const late = loads[1];
    if (!held() || late?.id !== to.id) return "retry did not request the destination";
    window.update(start);
    if (!late.signal.aborted || !held()) return "turning back did not cancel the destination load";
    window.update(seam);
    await flush();
    late.resolve("late result");
    await flush();
    if (!held() || !released.includes("late result") || loads[2]?.id !== to.id) return "an obsolete load was not released while the new request was pending";
    loads[2].resolve(to.id);
    await flush();
    if (window.current()?.id !== to.id || window.status().failed) return "the fresh load did not make the destination active";
  } finally { window.dispose(); }
}

export async function checkTrips(a, b) {
  const areas = [a, b];
  async function tryLine(line, kind, surface) {
    const points = sample(line);
    if (!points.some(({ at }) => areas.every((map) => inside(map, at) > 0))) return;
    const back = points.toReversed().map(({ at, meters }) => ({ at, meters: points.at(-1).meters - meters }));
    const directions = [[a, b, points], [b, a, back]];
    let seams = await Promise.all(directions.map(([from, to, path]) => cross(areas, from, to, path)));
    if (seams.some((at) => !at)) {
      directions[0][2] = back;
      directions[1][2] = points;
      seams = await Promise.all(directions.map(([from, to, path]) => cross(areas, from, to, path)));
    }
    if (seams.some((seam) => !seam)) return;
    let gap = 0;
    if (surface) for (const { at, previous } of seams) {
      const [left, right] = surface.map((view) => view.heights(at, previous));
      if (!left.length || left.length !== right.length) return;
      gap = Math.max(gap, ...left.map((h, i) => Math.abs(h - right[i])));
    }
    if (gap > 4) return;
    const spots = seams.map(({ at }) => format(at)).join(" / ");
    const warnings = kind === "geographic" ? [`No shared road or deck found at ${spots}. Check the streets in the viewer before using this route for surface travel.`] : [];
    if (gap > 0.1) warnings.push(`Check the ${kind} heights at ${spots}. Surfaces differ by up to ${gap.toFixed(3)} m.`);
    let trips = 0;
    for (const [i, [from, to, path]] of directions.entries()) {
      const { at } = seams[i], failed = await recover(areas, from, to, path[0].at, at);
      if (failed) warnings.push(`${from.id} → ${to.id} at ${format(at)}: ${failed}.`);
      else trips++;
    }
    return { kind, trips, warnings, gap: surface ? gap : null, route: `${kind} handoffs at ${spots}` + (surface ? `, maximum height difference ${(gap * 1000).toFixed(3)} mm` : "") };
  }

  for (const kind of ["deck", "road"]) {
    const surface = areas.map((map) => surfaces(map, kind));
    // The bridge can be split into short pieces at its crest. Use a known
    // straight grade as a bearing, then require both surfaces at each switch.
    if (kind === "deck") for (const { places, from, to } of a.spans ?? []) {
      if (!places.includes(b.id)) continue;
      const extra = 180 / distance(from, to);
      const extend = (p, q) => p.slice(0, 2).map((v, i) => v + extra * (v - q[i]));
      const trip = await tryLine([extend(from, to), extend(to, from)], kind, surface);
      if (trip) return trip;
    }
    const lines = surface.flatMap((view) => view.lines).map((line) => ({ ...line,
      border: areas.some((map) => map.link && map.preferred && line.points.some((at) => within([map.preferred], at) >= 0))
        || areas.every((map) => map.border && line.points.some((at) => inside(map, at) > 0 && within(map.border, at) >= 0)),
    })).sort((a, b) => b.border - a.border || b.length - a.length || b.width - a.width);
    for (const { points } of lines) {
      const result = await tryLine(points, kind, surface);
      if (result) return result;
    }
  }
  // A joining area can have its center off the road or outside a bent preferred outline.
  const starts = areas.map(({ link, preferred, center }) => {
    if (!link || !preferred?.length) return [center];
    const midpoints = preferred.map((at, i) => middle([at, preferred[(i + 1) % preferred.length]]));
    return [middle(preferred), ...midpoints].filter((at) => within([preferred], at) >= 0).concat([center]);
  });
  for (const start of starts[0]) for (const end of starts[1]) {
    const result = await tryLine([start, end], "geographic");
    if (result) return result;
  }
  const route = `${format(a.center)} / ${format(b.center)}`;
  return { kind: "unreachable", trips: 0, warnings: [`No two-way handoff found between ${route}. Check the map overlap, borders and any joining area's preferred outline.`], route };
}
