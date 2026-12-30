import * as THREE from "three";
import { buildCity, type SceneData } from "./build.ts";
import { type Edits, flatten, type Place } from "./data.ts";
import { type Area, inside, mapFor, within } from "./area-window.ts";
import { zeroOf } from "./sea.mjs";
import { squaresFrom, unpack } from "./pack.ts";
import { bringIn, type Rows } from "./squares.ts";
import { lookOf } from "./styles.ts";
import { drivesLeft } from "./traffic.ts";
import { prepare } from "./prepare.ts";

// Only the active map has a traveler. Unlike scenery there is no second
// copy to draw past the border while the next map is still opening.
const traveling = new WeakSet<THREE.Object3D>();
export function addTraveler(scene: THREE.Scene, ...parts: THREE.Object3D[]) {
  for (const part of parts) part.traverse((o) => traveling.add(o));
  scene.add(...parts);
}

/** A map right next to this one. */
export type Neighbor = Area & { name: string; /** How much graphics memory its shapes take, in megabytes. */ shapes?: number };
type City = Awaited<ReturnType<typeof buildCity>>;
type Eye = { x: number; z: number; angle: number; half: number };

/** Which city a spot belongs to, and usually which map draws it: the real border first, and then the map that reaches furthest past it. The first one gets what nobody covers. */
export function ownerOf(areas: Area[], at: [lat: number, lon: number]) {
  let best = 0, score = -Infinity, home = false;
  areas.forEach((a, i) => {
    const deep = inside(a, at);
    if (deep < 0) return;
    const far = a.border && !a.link ? within(a.border, at) : -1, own = far >= 0;
    if ((own && !home) || (own === home && (own ? far : deep) > score)) { best = i; score = own ? far : deep; home = own; }
  });
  return best;
}

/** Which map draws a spot. A joining road draws its own preferred stretch, as it does for whoever crosses it, so nobody travels above or below the road they see. */
export function drawerOf(areas: Area[], at: [lat: number, lon: number]) {
  const link = areas.findIndex((a) => a.link && a.preferred && inside(a, at) >= 0 && within([a.preferred], at) >= 0);
  return link >= 0 ? link : ownerOf(areas, at);
}

/** How many neighbors are drawn at once, so a phone never holds more than this one and three more. A place can have any number. */
export const MOST = 3;
/** The most graphics memory that this map and the neighbors drawn with it may take for shapes, in megabytes. */
export const ROOM = 250;
/** How much closer another neighbor must be to take the place of one that is already here, in meters, so two never keep taking turns. */
const STAY = 400;
/** How close a neighbor that takes more than the memory left must be before it comes, in meters. Someone who goes there still finds it, and nobody far away pays for it. */
const REACHED = 300;
/** How long the view must want the same neighbors before one is let go, in milliseconds, so turning around doesn't load the same maps again and again. */
const CALM = 700;
/** How far the view must be in a neighbor before that one comes first, in meters, so moving along a border changes nothing. */
const PAST = 100;

/** Which neighbors to have open: the closest ones in view. `away` is the distance to each, null where it isn't in view, or below zero where the view is in it. One that is here stays until its place is needed. `sizes` says how much memory each takes, and `room` how much is left for all of them. The closest one also comes when it is too large, but only once the view is almost there, or someone who goes there would find nothing. */
export function closest(away: (number | null)[], here: boolean[], { most = MOST, sizes = [], room = Infinity }: { most?: number; sizes?: number[]; room?: number } = {}) {
  const size = (i: number) => sizes[i] ?? 0, order: [far: number, i: number][] = away.flatMap((d, i): [number, number][] => (d === null ? [] : [[d < 0 ? d : Math.max(0, d - (here[i] ? STAY : 0)), i]])).sort((a, b) => a[0] - b[0] || Number(here[b[1]]) - Number(here[a[1]]));
  const wanted: number[] = [], leave: number[] = [];
  let used = 0;
  for (const [far, i] of order) if (wanted.length < most && (used + size(i) <= room || (!wanted.length && far <= REACHED))) { wanted.push(i); used += size(i); }
  const spare = here.flatMap((h, i) => (h && !wanted.includes(i) ? [i] : [])).sort((a, b) => (away[b] ?? Infinity) - (away[a] ?? Infinity) || 0);
  let count = wanted.length + spare.length;
  for (const i of spare) used += size(i);
  for (const i of spare) if (count > most || used > room) { leave.push(i); count--; used -= size(i); }
  return { wanted, leave };
}
/** Each map measures longitude at its own latitude. Line up the camera's
 * target in both maps, preserving its distance and angle to the traveler. */
export function neighborX(x: number, offset: number, here: number, there: number) {
  return (x - offset) * Math.cos(there * Math.PI / 180) / Math.cos(here * Math.PI / 180);
}

/** Sample the border on lines of longitude and latitude shared by both views,
 * about 40 meters apart. Keep the old texture budget on very large maps. */
export function maskGrid([lat, lon]: [number, number], boxes: { x: number; z: number; reach: number }[]) {
  const wide = 111320 * Math.cos(lat * Math.PI / 180);
  const left = Math.min(...boxes.map((b) => b.x - b.reach)), right = Math.max(...boxes.map((b) => b.x + b.reach));
  const top = Math.min(...boxes.map((b) => b.z - b.reach)), bottom = Math.max(...boxes.map((b) => b.z + b.reach));
  if (!(left < right && top < bottom)) throw new Error("Invalid neighbor bounds");
  for (let cells = 2500; cells >= 1; cells /= 2) {
    const dx = wide / cells, dz = 111320 / cells;
    const x0 = (Math.floor((lon + left / wide) * cells) - lon * cells) * dx;
    const z0 = (Math.floor((top / 111320 - lat) * cells) + lat * cells) * dz;
    const cols = Math.ceil((right - x0) / dx), rows = Math.ceil((bottom - z0) / dz);
    if (cols * rows <= 512 * 512 && Math.max(cols, rows) <= 1024) return { x0, z0, dx, dz, cols, rows };
  }
  throw new Error("Invalid neighbor bounds");
}
const UNCUT = /* glsl */ `
  uniform sampler2D uCutMap; uniform vec4 uCutBox, uCutMine; uniform mat4 uCutView; uniform vec3 uCutEye; uniform vec2 uCutSize; uniform float uCutOn;
  void cutOut() {
    if (uCutOn < 0.5) return;
    vec4 far = uCutView * vec4(gl_FragCoord.xy / uCutSize * 2.0 - 1.0, gl_FragCoord.z * 2.0 - 1.0, 1.0);
    vec2 at = (uCutEye.xz + far.xz / far.w - uCutBox.xy) / uCutBox.zw;
    vec3 who = at.x < 0.0 || at.y < 0.0 || at.x > 1.0 || at.y > 1.0 ? vec3(0.0) : texture2D(uCutMap, at).rgb;
    // Keep the 0.35-cell overlap that covers cracks. While roaming, give
    // half to each map so the same roads and towers survive a handoff.
    float overlap = uCutOn > 1.5 ? 0.175 : 0.0;
    if (uCutMine.a > 0.5 ? max(who.r, max(who.g, who.b)) > 0.85 - overlap : dot(who, uCutMine.rgb) <= 0.5 - overlap) discard;
  }
`;

/** Draws the cities next to this one in the same picture, so a map has no end where another one begins. Each spot is drawn by one city only. */
export function besides({ place, low, renderer, base, get, rest, gone, eye, wake, credit, sky, clock }: {
  /** The open map's own, so lights that cross from one map to the next move as one. */
  clock: City["clock"];
  sky: City["pictures"]["uniforms"];
  place: Place & { beside: Neighbor[]; shapes?: number };
  /** How high the lowest ground is above the sea. */
  low: number;
  renderer: THREE.WebGLRenderer;
  base: string;
  get: <T>(url: string, fallback?: T) => Promise<T>;
  rest: () => Promise<void>;
  gone: () => boolean;
  eye: () => Eye;
  wake: () => void;
  credit: (sources: Place["sources"]) => void;
}) {
  const near = place.beside, areas: Area[] = [{ id: place.id, center: place.center, reach: place.reach, border: place.border, link: place.link, preferred: place.preferred }, ...near];
  const wide = 111320 * Math.cos((place.center[0] * Math.PI) / 180), flat = flatten(place.center);
  const latLon = (x: number, z: number): [number, number] => [place.center[0] - z / 111320, place.center[1] + x / wide];
  const boxes = near.map((a) => { const [x, y] = flat(a.center); return { x: x / 2, z: -y / 2, reach: a.reach }; });
  const { x0, z0, dx, dz, cols, rows } = maskGrid(place.center, boxes);
  const whose = new Uint8Array(cols * rows);
  const owned = near.map(() => new THREE.Box3());
  const shared = {
    uCutMap: { value: null as THREE.Texture | null }, uCutBox: { value: new THREE.Vector4(x0, z0, cols * dx, rows * dz) },
    uCutView: { value: new THREE.Matrix4() }, uCutEye: { value: new THREE.Vector3() }, uCutSize: { value: new THREE.Vector2(1, 1) }, uCutOn: { value: 0 },
  };
  type Open = { /** Which of the mask's colors is its own. */ slot: number; own: { value: THREE.Vector4 }; city: City; x: number; z: number; y: number; stop: () => void };
  const open: (Open | null)[] = near.map(() => null), asked = near.map(() => 0), tries = near.map(() => 0), mine = { value: new THREE.Vector4(0, 0, 0, 1) };
  const seen = new WeakSet<THREE.Material>();
  /** Every surface learns to leave out what another city draws. */
  const teach = (scene: THREE.Object3D, own: typeof mine) => scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!m || traveling.has(o)) return;
    for (const material of [m].flat()) {
      if (seen.has(material)) continue;
      seen.add(material);
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, shared, { uCutMine: own });
        shader.fragmentShader = shader.fragmentShader.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, `${UNCUT}\nvoid main() { cutOut();`);
      };
      material.customProgramCacheKey = () => "cut";
      material.needsUpdate = true;
    }
  });
  let street = false, closed = false, ready = false, help = false, time: Parameters<City["setTime"]>[0] | null = null, weather: Parameters<City["setWeather"]> = [null], bloom: boolean | null = null;
  let calm = { key: "", since: 0 }, again: ReturnType<typeof setTimeout> | undefined;
  const over = () => closed || gone();
  const sizes = near.map((a) => a.shapes ?? 0), room = ROOM - (place.shapes ?? 0);
  /** The neighbor that draws a spot and everything close to it, or -1. */
  const around = (x: number, z: number) => {
    const [who, ...others] = [[0, 0], [PAST, 0], [-PAST, 0], [0, PAST], [0, -PAST]].map(([a, b]) => {
      const i = Math.floor((x + a - x0) / dx), j = Math.floor((z + b - z0) / dz);
      return i < 0 || j < 0 || i >= cols || j >= rows ? 0 : whose[j * cols + i];
    });
    return others.every((o) => o === who) ? who - 1 : -1;
  };
  /** Whether a neighbor can come now, next to those that are here or on their way. */
  const fits = (i: number) => { const others = near.flatMap((_, k) => (open[k] || asked[k] ? [k] : [])); return !others.length || (others.length < MOST && others.reduce((sum, k) => sum + sizes[k], sizes[i]) <= room); };

  /** Works out who draws what, a few rows at a time. */
  const map = (async () => {
    let since = performance.now();
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const x = x0 + (i + 0.5) * dx, z = z0 + (j + 0.5) * dz, who = drawerOf(areas, latLon(x, z));
        if (who) { whose[j * cols + i] = who; owned[who - 1].expandByPoint(new THREE.Vector3(x, 0, z)); }
      }
      if (performance.now() - since > 6) { await rest(); if (over()) return; since = performance.now(); }
    }
    const t = new THREE.DataTexture(new Uint8Array(cols * rows * 4), cols, rows);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    shared.uCutMap.value = t;
    for (const b of owned) if (!b.isEmpty()) b.max.y = 150;
    ready = true;
    wake();
  });

  const load = async (i: number) => {
    const area = near[i], folder = `${base}/${area.id}`, { x, z } = boxes[i], quit = () => over() || open[i] !== null;
    const theirPlace = await get<Place>(`${folder}/place.json`), plan = theirPlace.squares;
    if (!plan) throw new Error(`${area.id} has no squares.`);
    const large = theirPlace.files ?? folder, files = `${large}/squares/${plan.made}`, data = unpack(await get<SceneData>(`${files}/${plan.packed ? "base-packed" : "base"}.json`));
    const square = squaresFrom(plan.spots, (name) => get<Rows>(`${files}/${name}.json`));
    await rest();
    if (quit()) return;
    const from = (a: [number, number]): [number, number] => { const [e, n] = flatten(theirPlace.center)(a); return [e / 2, n / 2]; }, { near: close, mid } = theirPlace.photoSpots ?? {};
    const looked = [close, mid, theirPlace.view?.at, theirPlace.walk?.at].flatMap((a) => (a ? [from(a)] : [])).map(([e, n]): [number, number] => [e, -n]);
    const city = await buildCity(data, lookOf(theirPlace), { base: large, photos: theirPlace.photos, spots: { ...(close && { near: from(close) }), ...(mid && { mid: from(mid) }) }, ...(theirPlace.photoSpots && looked.length && { focus: looked }), style: theirPlace.style, country: theirPlace.id.split("/")[0], left: drivesLeft(theirPlace.id), ...(theirPlace.lit && { lights: theirPlace.center, again: wake }), ...(theirPlace.merry && { christmas: theirPlace.center }), ...(theirPlace.clock && { hours: `${folder}/hours.json` }), blossoms: theirPlace.blossoms, first: true, stream: plan.stream === true }, rest);
    if (quit()) return city.dispose();
    let shown = false;
    const coming = bringIn({
      spots: plan.spots, first: city.first(), gone: over,
      load: async (key) => { for (let n = 0; ; n++) try { return await square(key); } catch (e) { if (n > 1 || over()) throw e; await new Promise((r) => setTimeout(r, 1500)); } },
      steps: (spot, rows) => plan.stream ? [() => { city.mountSquare(spot, rows, shown); if (shown) wake(); }] : [...city.square(spot, rows, shown), () => { if (shown) wake(); }],
      small: (rows, small) => [...city.small(rows, small, shown), () => { if (shown) wake(); }],
      eye: () => { const e = eye(); return { ...e, x: e.x - x, z: e.z - z }; },
    });
    await coming.opening;
    if (quit()) { coming.stop(); return city.dispose(); }
    city.setHelp(help); if (time) city.setTime(time); city.setWeather(...weather); city.setBloom(bloom);
    for (let n = 0; n < 3; n++) city.settle(1);
    await city.load(renderer, wake, rest);
    if (quit()) { coming.stop(); return city.dispose(); }
    shown = true;
    const slot = Array.from({ length: MOST }, (_, s) => s).find((s) => !open.some((o) => o?.slot === s)) ?? 0, own = { value: new THREE.Vector4(Number(slot === 0), Number(slot === 1), Number(slot === 2), 0) };
    Object.assign(city.sky.material.uniforms, sky);
    teach(city.scene, own);
    // The programs are ready before the first picture that needs them.
    await prepare(renderer, city.scene, new THREE.PerspectiveCamera(), null, quit);
    if (quit()) { coming.stop(); return city.dispose(); }
    city.clock.value = clock.value;
    open[i] = { slot, own, city, x, z, y: zeroOf(data.hills, theirPlace) - low, stop: coming.stop };
    credit(theirPlace.sources);
    void coming.whole.then(() => { if (!over() && open[i]?.city === city) { city.shade(); wake(); } });
    wake();
  };
  /** Opens the map of a neighbor, once. After a failure it waits before it tries again, and one that waited for its room can come. */
  const want = (i: number) => {
    if (over() || asked[i] || open[i] || performance.now() < tries[i]) return;
    asked[i] = 1;
    load(i).catch(() => { tries[i] = performance.now() + 10_000; }).finally(() => { asked[i] = 0; if (!over()) wake(); });
  };
  const frustum = new THREE.Frustum(), view = new THREE.Matrix4(), shifted = new THREE.PerspectiveCamera(), turned = new THREE.Matrix4();
  const each = (f: (o: Open) => void) => { for (const o of open) if (o) f(o); };
  const close = (i: number) => { const o = open[i]; if (!o) return; o.stop(); o.city.dispose(); open[i] = null; };
  const drop = (keep?: string) => open.forEach((_, i) => { if (near[i].id !== keep) close(i); });

  return {
    start: map,
    near,
    traffic(id: string) { return open[near.findIndex((a) => a.id === id)]?.city.trafficState; },
    resumeTraffic(id: string, previous: City["trafficState"]) {
      open[near.findIndex((a) => a.id === id)]?.city.resumeTraffic(previous);
    },
    /** The neighbor a spot belongs to, or null where it is this city's own. */
    owner(x: number, z: number) { const who = ownerOf(areas, latLon(x, z)); return who ? near[who - 1] : null; },
    /** Whether someone who roams to a spot is still on this map there. */
    keeps: (x: number, z: number) => mapFor(areas, areas[0], latLon(x, z)) === place.id,
    /** How far a spot is inside what the neighbors cover, or null where this map ends. */
    covers: (x: number, z: number) => boxes.some((b) => Math.max(Math.abs(x - b.x), Math.abs(z - b.z)) <= b.reach),
    /** The nearest spot on a neighbor's map. */
    clamp(x: number, z: number): [number, number][] { return boxes.map((b) => [Math.max(b.x - b.reach, Math.min(b.x + b.reach, x)), Math.max(b.z - b.reach, Math.min(b.z + b.reach, z))]); },
    /** The ground of whichever city is there. */
    ground(x: number, z: number) {
      const who = drawerOf(areas, latLon(x, z)), o = who ? open[who - 1] : null;
      return o ? o.city.ground(x - o.x, z - o.z) + o.y : null;
    },
    /** Loads the closest neighbors in view, and lets go of others when their place is needed. */
    look(camera: THREE.PerspectiveCamera, at: THREE.Vector3, far: number) {
      if (!ready) return;
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const inside = around(at.x, at.z);
      const away = owned.map((b, i) => { if (b.isEmpty() || (!open[i] && performance.now() < tries[i])) return null; if (i === inside) return -1; const d = b.distanceToPoint(at); return d < far && frustum.intersectsBox(b) ? d : null; });
      const { wanted, leave } = closest(away, open.map((o, i) => !!o || !!asked[i]), { sizes, room });
      // One that is still on its way can't be let go, so its place is free a little later.
      const key = wanted.slice().sort((a, b) => a - b).join(), now = performance.now();
      if (key !== calm.key) calm = { key, since: now };
      if (leave.length) { if (now - calm.since >= CALM) leave.forEach(close); else { clearTimeout(again); again = setTimeout(wake, CALM); } }
      for (const i of wanted) if (!open[i] && !asked[i] && fits(i)) want(i);
    },
    /** Whether every neighbor in view is there. */
    settled: () => ready && !asked.some(Boolean),
    teach: (scene: THREE.Object3D) => teach(scene, mine),
    step(settle: number, dt: number, roaming = false) {
      street = roaming;
      each(({ city }) => { city.close(street); city.settle(settle); city.update(dt); });
    },
    /** Draws this city and the ones next to it. */
    render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, look: THREE.Vector3, distance: number, far: number, scale: number, trafficUrl?: string) {
      teach(scene, mine);
      if (!ready || !open.some(Boolean)) return renderer.render(scene, camera);
      turned.extractRotation(camera.matrixWorld);
      shared.uCutView.value.multiplyMatrices(turned, camera.projectionMatrixInverse);
      shared.uCutEye.value.copy(camera.position);
      renderer.getDrawingBufferSize(shared.uCutSize.value);
      // A neighbor that is still on its way leaves its part to this city.
      mine.value.set(0, 0, 0, 1);
      shared.uCutOn.value = street ? 2 : 1;
      cutFor();
      renderer.render(scene, camera);
      renderer.autoClear = false;
      open.forEach((o, i) => {
        if (!o) return;
        teach(o.city.scene, o.own);
        o.city.far.value = far; o.city.scale.value = scale;
        shifted.copy(camera, false);
        const x = neighborX(look.x, o.x, place.center[0], near[i].center[0]);
        shifted.position.set(camera.position.x - look.x + x, camera.position.y - o.y, camera.position.z - o.z);
        shifted.updateMatrixWorld();
        o.city.follow(shifted.position, new THREE.Vector3(x, look.y - o.y, look.z - o.z), distance);
        o.city.showTraffic(shifted, trafficUrl);
        renderer.clearStencil();
        o.city.breathe(sky);
        o.city.before(renderer);
        renderer.render(o.city.scene, shifted);
      });
      renderer.autoClear = true;
      shared.uCutOn.value = 0;
      each(({ city }) => city.play(renderer));
    },
    setHelp(on: boolean) { help = on; each(({ city }) => city.setHelp(on)); },
    setTime(t: Parameters<City["setTime"]>[0]) { time = t; each(({ city }) => city.setTime(t)); },
    setBloom(on: boolean | null) { bloom = on; each(({ city }) => city.setBloom(on)); },
    setWeather(...w: Parameters<City["setWeather"]>) { weather = w; each(({ city }) => city.setWeather(...w)); },
    restore() { each(({ city }) => city.restore(renderer, wake)); },
    /** Keep just the other side of the crossing warm, including the view looking back. */
    park(keep?: string) {
      drop(keep);
      const i = near.findIndex((a) => a.id === keep);
      if (i >= 0 && open.filter((o, k) => o || asked[k]).length < MOST) want(i);
    },
    dispose() { closed = true; clearTimeout(again); drop(); shared.uCutMap.value?.dispose(); },
  };

  /** Leaves out only the neighbors that are here, each in its own color. */
  function cutFor() {
    const t = shared.uCutMap.value as THREE.DataTexture, key = open.map((o) => o?.slot ?? "-").join();
    if (t.userData.key === key) return;
    t.userData.key = key;
    const d = t.image.data as Uint8Array;
    d.fill(0);
    whose.forEach((who, i) => { const o = who ? open[who - 1] : null; if (o) d[i * 4 + o.slot] = 255; });
    t.needsUpdate = true;
  }
}
