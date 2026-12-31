type Position = [lat: number, lon: number];
export type Area = { id: string; center: Position; reach: number; /** The city's real border. A hole is a ring inside another. */ border?: Position[][]; /** Joins two places, and isn't one itself. */ link?: boolean; /** The city that a joining map belongs to, when it is the rest of a city and not a road between two. */ part?: string; /** The stretch where a joining road agrees with its approaches. */ preferred?: Position[] };
type Resident<T> = { id: string; value: T };
type Pending = { id: string; controller: AbortController };

const METERS = 111_320;
const HYSTERESIS = 250;
/** How far past a border someone goes before the city changes, and how close to the end of a map a border stops counting, in meters. */
const PAST = 100, END = 300;

/** Distance from the nearest edge, negative outside the square. */
export function inside({ center: [lat, lon], reach }: Area, at: Position) {
  const north = Math.abs(at[0] - lat) * METERS;
  const turn = ((at[1] - lon + 180) % 360 + 360) % 360 - 180;
  const east = Math.abs(turn) * Math.cos(lat * Math.PI / 180) * METERS;
  return reach - Math.max(east, north);
}

/** Meters inside a city's border, negative outside it. */
export function within(border: Position[][], [lat, lon]: Position) {
  const wide = Math.cos(lat * Math.PI / 180) * METERS;
  let is = false, near = Infinity;
  for (const ring of border) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = (ring[j][1] - lon) * wide, ay = (ring[j][0] - lat) * METERS, bx = (ring[i][1] - lon) * wide, by = (ring[i][0] - lat) * METERS, dx = bx - ax, dy = by - ay;
    if (ay > 0 !== by > 0 && 0 < ax - (ay * dx) / dy) is = !is;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    near = Math.min(near, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return is ? near : -near;
}

const boxes = new WeakMap<Position[][], number>(), pairs = new WeakMap<Position[][], WeakMap<Position[][], boolean>>();
/** How much a border holds, in square degrees, to tell which of two is smaller. */
function sizeOf(border: Position[][]) {
  let size = boxes.get(border);
  if (size === undefined) boxes.set(border, (size = Math.max(0, ...border.map((ring) => Math.abs(ring.reduce((t, [lat, lon], i) => { const [y, x] = ring[(i + 1) % ring.length]; return t + lat * x - y * lon; }, 0) / 2)))));
  return size;
}
/** Whether a border lies inside a larger one, as the Bronx does in New York City. The two may share a stretch, which is drawn a little differently on each. A town that a city only wraps around, as Boston does around Brookline, has nothing deep inside it. */
export function nested(inner: Position[][], outer: Position[][]) {
  if (inner === outer || sizeOf(inner) >= sizeOf(outer)) return false;
  let known = pairs.get(inner);
  if (!known) pairs.set(inner, (known = new WeakMap()));
  let is = known.get(outer);
  if (is === undefined) { const deep = inner.flat().map((p) => within(outer, p)); known.set(outer, (is = deep.some((d) => d > HYSTERESIS) && deep.filter((d) => d > -HYSTERESIS).length >= deep.length * 0.9)); }
  return is;
}

/** Which of the cities whose borders hold a spot it belongs to, as a place in the list. A borough comes before the city around it, and then the one it lies deepest in. `owners` has the border of each and how deep the spot lies in it. */
export function innermost(owners: [border: Position[][], deep: number][]) {
  let best = -1;
  owners.forEach(([border, deep], i) => {
    if (owners.length > 1 && owners.some(([other]) => nested(other, border))) return;
    if (best < 0 || deep > owners[best][1]) best = i;
  });
  return best;
}

/** Which city a spot belongs to, and usually which map draws it: the real border first, and then the map that reaches furthest past it. The first one gets what nobody covers. */
export function ownerOf(areas: Area[], at: [lat: number, lon: number]) {
  let best = 0, score = -Infinity;
  const homes: number[] = [], owners: [NonNullable<Area["border"]>, number][] = [];
  areas.forEach((a, i) => {
    const deep = inside(a, at);
    if (deep < 0) return;
    const far = a.border && !a.link ? within(a.border, at) : -1;
    if (far >= 0) { homes.push(i); owners.push([a.border!, far]); }
    else if (deep > score) { best = i; score = deep; }
  });
  return homes.length ? homes[innermost(owners)] : best;
}

/** Which map draws a spot. A joining road draws its own preferred stretch, as it does for whoever crosses it, so nobody travels above or below the road they see. */
export function drawerOf(areas: Area[], at: [lat: number, lon: number]) {
  const link = areas.findIndex((a) => a.link && a.preferred && inside(a, at) >= 0 && within([a.preferred], at) >= 0);
  return link >= 0 ? link : ownerOf(areas, at);
}

/** Each map measures longitude at its own latitude. Line up the camera's
 * target in both maps, preserving its distance and angle to the traveler. */
export function neighborX(x: number, offset: number, here: number, there: number) {
  return (x - offset) * Math.cos(there * Math.PI / 180) / Math.cos(here * Math.PI / 180);
}

/** Sample the border on lines of longitude and latitude shared by both views,
 * about 40 meters apart. Keep the old texture budget on very large maps. One
 * more square on every side belongs to the open map, so where a neighbor's map
 * ends is a line like any other, and people beside it stand on what they see. */
export function maskGrid([lat, lon]: [number, number], boxes: { x: number; z: number; reach: number }[]) {
  const wide = 111320 * Math.cos(lat * Math.PI / 180);
  const left = Math.min(...boxes.map((b) => b.x - b.reach)), right = Math.max(...boxes.map((b) => b.x + b.reach));
  const top = Math.min(...boxes.map((b) => b.z - b.reach)), bottom = Math.max(...boxes.map((b) => b.z + b.reach));
  if (!(left < right && top < bottom)) throw new Error("Invalid neighbor bounds");
  for (let cells = 2500; cells >= 1; cells /= 2) {
    const dx = wide / cells, dz = 111320 / cells;
    const x0 = (Math.floor((lon + left / wide) * cells) - 1 - lon * cells) * dx;
    const z0 = (Math.floor((top / 111320 - lat) * cells) - 1 + lat * cells) * dz;
    const cols = Math.ceil((right - x0) / dx) + 1, rows = Math.ceil((bottom - z0) / dz) + 1;
    if (cols * rows <= 512 * 512 && Math.max(cols, rows) <= 1024) return { x0, z0, dx, dz, cols, rows };
  }
  throw new Error("Invalid neighbor bounds");
}
/** The map that someone at a spot is on, or null where there is none. `now` is the one they come from, and they keep it a little past its border. */
export function mapFor(areas: Area[], now: Area | null | undefined, point: Position) {
  // Between cities, the real border decides. Without one, or near the end of a map, it is the map someone is deepest in.
  const homes: Area[] = [], owners: [Position[][], number][] = [];
  for (const area of areas) {
    if (area.link || !area.border || inside(area, point) < END) continue;
    const far = within(area.border, point);
    if (far >= 0) { homes.push(area); owners.push([area.border, far]); }
  }
  const at = innermost(owners);
  let home: Area | null = at < 0 ? null : homes[at];
  // Just past a borough's border someone is already deep in the city around it, so there the distance from the borough counts.
  if (home && now && home !== now && !now.link && inside(now, point) >= END && (now.border && nested(now.border, home.border!) ? within(now.border, point) > -PAST : owners[at][1] < PAST)) home = now;
  let best: Area | null = null, margin = -Infinity;
  for (const area of areas) {
    if (home && area !== home && !area.link) continue;
    const here = inside(area, point);
    // Prefer the joining road up to its surveyed approaches. A meter of leeway avoids switching twice.
    if (area.link && area.preferred && here >= 0 && within([area.preferred], point) >= (now === area ? -1 : 0)) return area.id;
    if (here >= 0 && here > margin) { best = area; margin = here; }
  }
  if (!best) return null;
  if (!now || best === now) return best.id;
  if (best === home && !now.link) return best.id;
  const incumbent = inside(now, point);
  return incumbent >= 0 && margin - incumbent <= HYSTERESIS ? now.id : best.id;
}

/** Retain the last usable area and one warm or loading neighbor. */
export function createAreaWindow<T>({ areas, first = null, load, release, change }: {
  areas: Area[];
  /** An area that is already open. */
  first?: { id: string; value: T } | null;
  load: (id: string, signal: AbortSignal) => Promise<T>;
  release: (value: T, id: string) => void;
  change: () => void;
}) {
  const byId = new Map(areas.map((area) => [area.id, area])), failures = new Set<string>();
  const releases: Resident<T>[] = [];
  let at: Position | undefined, ahead: Position | undefined;
  let active: Resident<T> | null = first, warm: Resident<T> | null = null, pending: Pending | null = null;
  let wanted: string | null = null, disposed = false, running = false, again = false;

  const loaded = () => [...(active ? [active] : []), ...(warm ? [warm] : [])];
  const status = () => ({
    active: active?.id ?? null,
    pending: pending?.id ?? null,
    failed: wanted !== null && failures.has(wanted) ? wanted : null,
    resident: loaded().map(({ id }) => id),
  });
  let last = JSON.stringify(status());

  const prefer = (point?: Position) => (point ? mapFor(areas, active ? byId.get(active.id) : null, point) : null);

  function stop() {
    const request = pending;
    pending = null;
    request?.controller.abort();
  }

  function start(id: string) {
    const request = { id, controller: new AbortController() };
    pending = request;
    // Let updates and callbacks change their minds before opening the request.
    void Promise.resolve().then(async () => {
      if (pending !== request) return;
      let value: T;
      try {
        value = await load(id, request.controller.signal);
      } catch {
        if (pending !== request) return;
        pending = null;
        failures.add(id);
        run();
        return;
      }
      if (pending !== request) releases.push({ id, value });
      else {
        pending = null;
        warm = { id, value };
      }
      run();
    });
  }

  function reconcile() {
    const here = prefer(at);
    if (warm && warm.id === here) [active, warm] = [warm, active];
    const next = here !== null && here !== active?.id ? here : prefer(ahead);
    wanted = next !== active?.id ? next : null;
    if (pending && pending.id !== wanted) stop();
    if (wanted === null || pending || warm?.id === wanted || failures.has(wanted)) return;
    if (warm) { releases.push(warm); warm = null; }
    start(wanted);
  }

  // Abort, release and change can all call back into the controller. Reconcile from the
  // latest position once the callback returns, and notify only after the state settles.
  function run() {
    again = true;
    if (running) return;
    running = true;
    try {
      while (again) {
        again = false;
        if (!disposed) reconcile();
        for (const entry of releases.splice(0)) release(entry.value, entry.id);
        if (again || disposed) continue;
        const next = JSON.stringify(status());
        if (next !== last) { last = next; change(); }
      }
    } finally { running = false; }
  }

  return {
    update(point: Position, toward?: Position) {
      if (disposed) return;
      at = [...point];
      ahead = toward && [...toward];
      run();
    },
    current: () => active,
    loaded,
    status,
    retry() {
      if (disposed) return;
      failures.clear();
      run();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      releases.push(...loaded());
      active = warm = null;
      wanted = null;
      stop();
      run();
    },
  };
}

/** The four squares of the mask around a spot and how much each counts, as the graphics chip blends them. */
export function blendAt({ x0, z0, dx, dz, cols, rows }: ReturnType<typeof maskGrid>, x: number, z: number): [square: number, part: number][] {
  const u = (x - x0) / dx - 0.5, v = (z - z0) / dz - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  const at = (c: number, r: number) => Math.max(0, Math.min(rows - 1, r)) * cols + Math.max(0, Math.min(cols - 1, c));
  return [[at(i, j), (1 - a) * (1 - b)], [at(i + 1, j), a * (1 - b)], [at(i, j + 1), (1 - a) * b], [at(i + 1, j + 1), a * b]];
}
