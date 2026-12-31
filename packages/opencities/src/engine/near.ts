import * as THREE from "three";
import { aside } from "./aside.ts";
import { caughtUp, handed, prepare } from "./prepare.ts";
import type { Part } from "./parts.ts";
import { nearFragment, nearVertex } from "./near-shaders.ts";
import { lawn, patches, patchFor } from "./lawn.ts";
import { OWN_GROUND, PAVED } from "./paved.ts";

/** What the city offers a detailed landmark: its light, and a way to put the plain shape away while the detailed one shows. */
export type Host = { scene: THREE.Scene; small: boolean; /** How high the blades of each lawn close by stand over a spot. */ turf?: Set<(x: number, z: number) => number>; skin: { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> }; swap: (index: number, detailed: boolean) => void; /** Shows a building's sections in place of its simple version, and returns how to put that back. */ sections: (index: number, parts: Part[], known: number) => () => void };
export type Spot = { index: number; name: string; /** Its own spot in the scene. */ at: THREE.Vector3; box: THREE.Box3; /** A building made of sections, which are drawn like the rest of the city. */ sections?: { get: (signal: AbortSignal) => Promise<Part[]>; triangles: number; known: number } };
/** What detail takes on the graphics chip. */
export type Cost = { triangles: number; bytes: number };
type Head = { corners: number; faces: number; low: number[]; step: number; palette: string; drawn: number; picture: number; /** It lies on the street, over the asphalt. */ paving?: boolean; /** Where each picture is on the sheet. */ spots?: number[][] };
type Shown = { spot: Spot; cost: Cost; away: () => void; own?: Own };
type Patch = { /** Whether someone walks on this lawn or near it. */ wanted: (feet: THREE.Vector3) => boolean; rank: (feet: THREE.Vector3) => number; follow: (feet: THREE.Vector3 | undefined, dt: number, left: Cost, first: boolean, overlap: boolean) => void };
type Own = { mesh: THREE.Mesh; uniforms: Record<string, THREE.IUniform>; shadow: THREE.WebGLRenderTarget; sun: THREE.Vector3; grass?: Patch };

/** Meters from a landmark where its detail starts to load, and where it is let go. */
const NEAR = 560, GONE = 1000;

/** How much detail may be open at once, on a phone and on a computer. */
export const ROOM = { small: { triangles: 140_000, bytes: 45e6 }, large: { triangles: 650_000, bytes: 250e6 } };
/** What a landmark takes before its file has said so. */
const GUESS = { small: { triangles: 45_000, bytes: 15e6 }, large: { triangles: 120_000, bytes: 50e6 } };
/** Lowest priority first. A small difference keeps the current detail, so two never keep taking each other's place. */
export function makeRoom<T extends { cost: Cost; far: number }>(open: T[], next: { cost: Cost; far: number }, most: Cost): T[] | null {
  const left = [...open].sort((a, b) => a.far - b.far), out: T[] = [], sum = (k: keyof Cost) => left.reduce((n, o) => n + o.cost[k], next.cost[k]);
  while (left.length && (sum("triangles") > most.triangles || sum("bytes") > most.bytes)) {
    if (left[left.length - 1].far <= next.far + 60) return null;
    out.push(left.pop()!);
  }
  return out;
}

/** The files are stored compressed, so they are as small on any host. */
const unpack = (r: Response) => new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();

/** Reads a landmark's file: numbers are stored as changes from the one before, one byte plane at a time, which compresses well. */
export function readNear(file: ArrayBuffer) {
  const size = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as Head, all = new Uint8Array(file);
  const n = head.corners, m = head.faces * 3;
  if (4 + size + m * 3 + n * 15 + head.drawn * 4 + head.picture !== all.length) throw new Error("This landmark's file is cut short.");
  let at = 4 + size;
  const plane = (length: number) => all.subarray(at, (at += length));
  const triple = (length: number) => { const [a, b, c] = [plane(length), plane(length), plane(length)]; return (i: number) => a[i] | (b[i] << 8) | (c[i] << 16); };
  const index = new Uint32Array(m), back = triple(m);
  for (let i = 0, top = 0; i < m; i++) { const v = top - back(i); index[i] = v; if (v === top) top++; }
  // East, up and south from its lowest corner, then the kind of surface.
  const place = new Uint16Array(n * 4), normal = new Int8Array(n * 4), color = new Uint8Array(n * 4), picture = new Uint16Array(n * 2);
  for (const j of [0, 1, 2]) { const change = triple(n); for (let i = 0, v = 0; i < n; i++) { const z = change(i); v += (z >>> 1) ^ -(z & 1); place[i * 4 + j] = v; } }
  for (const j of [0, 1, 2]) { const p = plane(n); for (let i = 0; i < n; i++) normal[i * 4 + j] = ((p[i] << 24) >> 24) * 4; }
  const kind = plane(n), paint = plane(n), open = plane(n), colors = Array.from({ length: head.palette.length / 6 }, (_, i) => parseInt(head.palette.slice(i * 6, i * 6 + 6), 16)), spots = plane(head.drawn * 4);
  const grass = new THREE.Box3(), point = new THREE.Vector3();
  for (let i = 0, d = 0; i < n; i++) {
    const c = colors[paint[i]];
    color.set([c >> 16, (c >> 8) & 255, c & 255, open[i] * 8], i * 4);
    place[i * 4 + 3] = kind[i];
    if ((kind[i] & 15) === 14) grass.expandByPoint(point.fromArray(place, i * 4));
    if ((kind[i] & 15) === 10 || (kind[i] & 15) === 11) { picture[i * 2] = spots[d] | (spots[d + 1] << 8); picture[i * 2 + 1] = spots[d + 2] | (spots[d + 3] << 8); d += 4; }
  }
  return { head, index, place, normal, color, picture, grass, image: head.picture ? all.slice(at) : null };
}

/** The same triangles in two parts: the solid ones, and those that show a picture. The part that the file starts with stays first, because the later of two surfaces in the same spot is the one people see. */
export function apart(index: Uint32Array, place: Uint16Array) {
  const pictured = (i: number) => [index[i], index[i + 1], index[i + 2]].some((v) => { const kind = place[v * 4 + 3] & 15; return kind === 10 || kind === 11; });
  const first = pictured(0), later: number[] = [];
  for (let i = 3; i < index.length; i += 3) if (pictured(i) !== first) later.push(i);
  const split = index.length - later.length * 3, parts = [{ solid: !first, start: 0, count: split }];
  if (!later.length) return { sorted: index, parts };
  parts.push({ solid: first, start: split, count: later.length * 3 });
  if (later[0] === split) return { sorted: index, parts };
  const sorted = new Uint32Array(index.length);
  let next = 0, from = 0;
  for (const i of later) { sorted.set(index.subarray(from, i), next); next += i - from; from = i + 3; }
  sorted.set(index.subarray(from), next);
  later.forEach((i, n) => sorted.set(index.subarray(i, i + 3), split + n * 3));
  return { sorted, parts };
}

/** Swaps a landmark's plain shape for its detailed one while the view is close, one download at a time. `spots` may grow as more of the map arrives. */
export function nearby(spots: Spot[], folder: string, host: Host, wake: () => void, teach?: (object: THREE.Object3D) => void) {
  const shown = new Map<number, Shown>(), failed = new Set<number>(), eye = new THREE.Vector3(), device = host.small ? "small" : "large", costs = new Map<number, Cost>(), view = new THREE.Frustum();
  const lawns: Patch[] = [];
  const resting: ((left: Cost) => void)[] = [];
  /** Room kept for the grass while someone walks near a lawn. */
  let turf: Cost | undefined;
  /** Landmarks that gave their room to the grass, and how large each looked then. They stay out while people turn around, because loading one again stops the picture. */
  const spared = new Map<Spot, number>();
  /** Where a landmark's lawns lie. Its own box is only the plain shape's, such as one flagpole for a whole park. */
  const parks = new Map<Spot, THREE.Box3>();
  /** How large a landmark looks from someone's feet, whichever way they face. Its lawns count as 40 m, because from farther away they look much like the plain ground. */
  const looks = (s: Spot, feet: THREE.Vector3) => Math.max(s.box.getSize(size).length() / Math.max(1, s.box.distanceToPoint(feet)), 40 / Math.max(1, parks.get(s)?.distanceToPoint(feet) ?? Infinity));
  let loading: { spot: Spot; stop: AbortController } | null = null, gone = false;
  const away = (s: Spot) => s.box.distanceToPoint(eye);
  const size = new THREE.Vector3(), projection = new THREE.Matrix4(), ranks = new Map<Spot, number>();
  const corners = Array.from({ length: 8 }, () => new THREE.Vector4()), cut = new THREE.Vector4();
  const facing = new THREE.Quaternion(), sight = new THREE.Ray(eye), point = new THREE.Vector3();
  let challenger: Spot | undefined;
  const losing = new Set<Shown>();
  let deadline = 0;
  let settling: ReturnType<typeof setTimeout> | undefined;
  let deferred: { spot: Spot; data: ReturnType<typeof readNear> } | undefined;
  const reach = (s: Spot) => {
    s.box.getSize(size);
    return NEAR + Math.max(size.x, size.y, size.z) * 0.25;
  };
  /** Express projected screen size as a distance bonus for both loading and eviction. */
  const projectedRank = (box: THREE.Box3, distance: number) => {
    const hidden = distance + 2000;
    if (!view.intersectsBox(box)) return hidden;
    // Inside a loose box we may be looking straight out of it (County Hall beside
    // Westminster Bridge). Give full weight when looking at least as far as its center.
    if (box.containsPoint(eye)) {
      const center = box.getCenter(point).distanceToSquared(eye);
      const area = center && sight.intersectBox(box, point) ? Math.min(1, point.distanceToSquared(eye) / center) : 1;
      return area ? -GONE * Math.sqrt(area) : hidden;
    }
    let left = 1, right = -1, bottom = 1, top = -1;
    const include = (corner: THREE.Vector4) => {
      const x = THREE.MathUtils.clamp(corner.x / corner.w, -1, 1), y = THREE.MathUtils.clamp(corner.y / corner.w, -1, 1);
      left = Math.min(left, x); right = Math.max(right, x);
      bottom = Math.min(bottom, y); top = Math.max(top, y);
    };
    let clipped = false;
    for (let i = 0; i < 8; i++) {
      const c = corners[i].set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z, 1).applyMatrix4(projection);
      if (c.z >= -c.w) include(c);
      else clipped = true;
    }
    // Each bit changes one axis. Visit each of the twelve edges once, at z = -w in WebGL.
    if (clipped) for (let i = 0; i < 8; i++) for (let bit = 1; bit <= 4; bit *= 2) {
      if (i & bit) continue;
      const a = corners[i], b = corners[i | bit], da = a.z + a.w, db = b.z + b.w;
      if ((da < 0) !== (db < 0)) include(cut.lerpVectors(a, b, da / (da - db)));
    }
    const area = Math.max(0, right - left) * Math.max(0, top - bottom) / 4;
    // Fade in over the outer 2% of the view, so a sliver doesn't get the
    // whole visibility bonus. A thin landmark near the center still counts.
    const inward = Math.min(1 - left, 1 + right, 1 - bottom, 1 + top);
    return THREE.MathUtils.lerp(hidden, distance * 0.25 - GONE * Math.sqrt(area), THREE.MathUtils.smoothstep(inward, 0, 0.04));
  };
  const order = (s: Spot) => {
    const previous = ranks.get(s);
    if (previous !== undefined) return previous;
    const rank = projectedRank(s.box, away(s));
    ranks.set(s, rank);
    return rank;
  };

  const drop = (s: Shown) => {
    s.away();
    shown.delete(s.spot.index);
  };
  // Back off after eviction or a wasted replacement download. Either can
  // repeat when the camera sways across a ranking boundary.
  const cooling = new Map<Spot, { timer: ReturnType<typeof setTimeout>; evictedAt?: THREE.Ray }>();
  const cool = (spot: Spot, evictedAt?: THREE.Ray) => {
    clearTimeout(cooling.get(spot)?.timer);
    const timer = setTimeout(() => {
      cooling.delete(spot);
      wake();
    }, 10_000);
    cooling.set(spot, { timer, evictedAt });
  };

  const costOf = (s: Spot): Cost => costs.get(s.index) ?? (s.sections ? { triangles: s.sections.triangles, bytes: s.sections.triangles * 130 } : GUESS[device]);
  const residents = () => [...shown.values()].map((s) => ({ s, cost: s.cost, far: order(s.spot) }));
  const roomFor = (spot: Spot, open = residents()) => {
    const out = makeRoom(open, { cost: costOf(spot), far: order(spot) }, ROOM[device]);
    // Near a lawn, only `makeTurf` takes detail away, because what is in view changes with every turn.
    if (turf && out?.length) return null;
    const wait = cooling.get(spot);
    if (!out?.length || !wait) return out;
    // A real turn or move back can reclaim detail from off-screen landmarks.
    // Keep the backoff for small shifts and for downloads that never mounted.
    const from = wait.evictedAt;
    if (!from || (from.origin.distanceToSquared(eye) < 100 && from.direction.dot(sight.direction) > Math.SQRT1_2)) return null;
    return order(spot) < NEAR && out.every(({ s }) => !view.intersectsBox(s.spot.box)) ? out : null;
  };
  const choose = (camera: THREE.Camera) => {
    const candidates = spots.filter((s) => !shown.has(s.index) && !spared.has(s) && !failed.has(s.index) && away(s) < reach(s)).sort((a, b) => order(a) - order(b));
    const open = candidates.length ? residents() : [];
    let replacement: Spot | undefined, spare: Spot | undefined, unknown: Spot | undefined, evictions: typeof open | undefined;
    for (const spot of candidates) {
      const out = roomFor(spot, open);
      // Its size and its lawns are only known after a download, and can then earn it a place.
      if (!out) { if (turf && !spot.sections && !costs.has(spot.index)) unknown ??= spot; continue; }
      if (!out.length) { spare = spot; break; }
      if (!replacement) { replacement = spot; evictions = out; }
    }
    // Different-sized contenders can trade the lead. Keep the deadline while
    // at least one resident has lost to every contender since the wait began.
    for (const resident of losing) {
      if (!evictions?.some(({ s }) => s === resident)) losing.delete(resident);
    }
    const newWait = replacement && !losing.size;
    if (newWait || replacement !== challenger || (replacement && facing.angleTo(camera.quaternion) > Math.PI / 18)) {
      const now = Date.now();
      if (newWait) {
        deadline = now + 8000;
        evictions?.forEach(({ s }) => losing.add(s));
      }
      challenger = replacement;
      facing.copy(camera.quaternion);
      clearTimeout(settling);
      settling = replacement && now < deadline ? setTimeout(() => { settling = undefined; wake(); }, Math.min(350, deadline - now)) : undefined;
    }
    spare ??= unknown;
    if (deferred && deferred.spot !== replacement && deferred.spot !== spare) deferred = undefined;
    return replacement && settling === undefined ? replacement : spare;
  };

  const load = async (spot: Spot, renderer: THREE.WebGLRenderer, camera: THREE.Camera) => {
    const stop = new AbortController();
    // After the deadline, finish a winning download even if another candidate
    // overtakes it. roomFor still checks the current margin and actual cost.
    const replacement = spot === challenger;
    const committed = replacement && Date.now() >= deadline;
    const fits = () => {
      const out = roomFor(spot);
      if (!out) return false;
      // A spare load can finish out to GONE unless its real cost requires eviction.
      if (!replacement && !out.length) return away(spot) <= GONE;
      if (away(spot) >= reach(spot)) return false;
      if (!out.length) return true;
      if (!committed && (spot !== challenger || settling !== undefined)) return false;
      out.forEach(({ s }) => { drop(s); cool(s.spot, sight.clone()); });
      return true;
    };
    loading = { spot, stop };
    try {
      if (spot.sections) {
        const parts = await spot.sections.get(stop.signal);
        if (gone || stop.signal.aborted || !fits()) return;
        shown.set(spot.index, { spot, cost: costOf(spot), away: host.sections(spot.index, parts, spot.sections.known) });
        return;
      }
      let data;
      if (deferred?.spot === spot) {
        data = deferred.data;
        deferred = undefined;
      } else {
        const r = await fetch(`${folder}/${spot.name}${host.small ? "-small" : ""}.bin`, { signal: stop.signal });
        if (!r.ok) throw new Error(`${spot.name}: ${r.status}`);
        data = readNear(await unpack(r));
      }
      if (!data.grass.isEmpty()) parks.set(spot, new THREE.Box3(...[data.grass.min, data.grass.max].map((v) => v.clone().multiplyScalar(data.head.step).add(spot.at).add(new THREE.Vector3(...data.head.low))) as [THREE.Vector3, THREE.Vector3]).union(spot.box));
      const { head, index, place, normal, color, picture, image, grass } = data, g = new THREE.BufferGeometry(), blank = new THREE.DataTexture(new Uint8Array(4), 1, 1);
      let sheet: THREE.Texture = blank, bitmap: ImageBitmap | undefined;
      blank.needsUpdate = true;
      if (image) {
        bitmap = await createImageBitmap(new Blob([image], { type: "image/webp" }));
        sheet = new THREE.Texture(bitmap);
        Object.assign(sheet, { flipY: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, needsUpdate: true });
      }
      const side = host.small ? 1024 : 2048, drawn = sheet.image as { width: number; height: number };
      // Corners, pictures with their smaller copies, and the landmark's own shadow.
      costs.set(spot.index, { triangles: head.faces, bytes: index.byteLength + place.byteLength + normal.byteLength + color.byteLength + picture.byteLength + drawn.width * drawn.height * 5.4 + side * side * 5 });
      if (gone || stop.signal.aborted || !fits()) {
        // A guessed cost can fit where the real one needs an eviction. Keep one decoded
        // model off the GPU while it competes for the same wait as every other replacement.
        if (!gone && !stop.signal.aborted && !deferred) deferred = { spot, data };
        sheet.dispose(); blank.dispose(); bitmap?.close(); return;
      }
      const { sorted, parts } = apart(index, place);
      g.setIndex(new THREE.BufferAttribute(sorted, 1));
      const packed = new THREE.InterleavedBuffer(place, 4);
      g.setAttribute("position", new THREE.InterleavedBufferAttribute(packed, 3, 0));
      g.setAttribute("aKind", new THREE.InterleavedBufferAttribute(packed, 1, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(normal, 4, true));
      g.setAttribute("aColor", new THREE.BufferAttribute(color, 4, true));
      g.setAttribute("aPicture", new THREE.BufferAttribute(picture, 2, true));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(32768, 32768, 32768), 57000);
      const shadow = new THREE.WebGLRenderTarget(side, side, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(side, side, THREE.UnsignedIntType) });
      const uniforms: Record<string, THREE.IUniform> = { ...host.skin.uniforms, uSheet: { value: sheet }, uSpots: { value: Array.from({ length: 16 }, (_, i) => new THREE.Vector4(...(head.spots?.[i] ?? [0, 0, 1, 1]))) }, uOwnMap: { value: shadow.depthTexture }, uOwnView: { value: new THREE.Matrix4() }, uOwnCell: { value: 1 }, uFoot: { value: spot.at.y } };
      const look = { vertexShader: nearVertex, fragmentShader: nearFragment, side: THREE.DoubleSide, uniforms };
      // Only pictures have holes. A surface that may have some makes the graphics chip color everything hidden behind it too, so the rest gets a material without. Of the two, three.js draws the one that was made first.
      const materials = parts.map(({ solid, start, count }, i) => {
        g.addGroup(start, count, i);
        if (solid) return new THREE.ShaderMaterial({ ...look, defines: { ...host.skin.defines, SOLID: 1 } });
        return new THREE.ShaderMaterial({ ...look, defines: host.skin.defines, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
      });
      for (const m of materials) m.setValues(head.paving ? PAVED : OWN_GROUND);
      const mesh = new THREE.Mesh(g, materials);
      mesh.position.set(spot.at.x + head.low[0], spot.at.y + head.low[1], spot.at.z + head.low[2]);
      mesh.scale.setScalar(head.step);
      mesh.renderOrder = 10;
      mesh.updateMatrixWorld();
      // Keep the plain shape visible while the detailed shader compiles.
      const cancelled = () => gone || stop.signal.aborted;
      const release = () => { for (const o of new Set([g, ...materials, sheet, blank, shadow])) o.dispose(); bitmap?.close(); };
      try {
        teach?.(mesh);
        await prepare(renderer, mesh, camera, host.scene, cancelled);
        if (cancelled() || !fits()) return;
        // Its picture goes to the graphics chip on its own, not in the middle of drawing the map.
        if (sheet !== blank) {
          const chip = renderer.getContext() as WebGL2RenderingContext;
          await caughtUp(chip);
          if (cancelled() || !fits()) return;
          renderer.initTexture(sheet);
          handed(chip);
        }
        host.scene.add(mesh);
        let blades: ReturnType<typeof lawn>;
        const own: Own = { mesh, uniforms, shadow, sun: new THREE.Vector3() };
        let admitted = false;
        const tall = (x: number, z: number) => blades?.tall(x, z) ?? 0;
        const clear = () => { blades?.dispose(); blades = undefined; admitted = false; host.turf?.delete(tall); };
        if (!grass.isEmpty()) {
          grass.applyMatrix4(mesh.matrixWorld);
          const reserve = (left: Cost) => {
            if (!blades) return;
            const { cost } = blades.size;
            if (cost.triangles > left.triangles || cost.bytes > left.bytes) return clear();
            left.triangles -= cost.triangles;
            left.bytes -= cost.bytes;
            return true;
          };
          const follow: Patch["follow"] = (feet, dt, left, first, overlap) => {
            const distance = feet ? grass.distanceToPoint(feet) : Infinity;
            if (distance > 24 || uniforms.uSnow.value >= 0.8) return clear();
            const size = patchFor(host.small, left, first);
            if (!size) return clear();
            if (blades && blades.size !== size) clear();
            const close = distance <= size.radius + 1;
            if (!close && !admitted) return clear();
            if (!blades) {
              blades = lawn(index, place, normal, color, mesh.position, head.step, size, uniforms, host.skin.defines);
              if (blades) host.turf?.add(tall);
              if (!blades) { own.grass = undefined; return; }
            }
            if (overlap && close && feet) {
              blades.follow(feet, dt);
              if (!blades.hasBlades()) {
                // Keep the patch through a jump unless another lawn needs its room.
                blades.mesh.visible = false;
                if (admitted) resting.push(reserve);
                return;
              }
            } else if (blades.mesh.parent) blades.follow(close ? feet : undefined, dt);
            if (!reserve(left)) return;
            if (!admitted) {
              admitted = true;
              const patch = blades;
              const stale = () => cancelled() || blades !== patch;
              teach?.(patch.mesh);
              void prepare(renderer, patch.mesh, camera, host.scene, stale).then(() => {
                if (stale()) return;
                host.scene.add(patch.mesh);
                wake();
              }).catch((error) => {
                if (stale()) return;
                clear();
                own.grass = undefined;
                console.error(`Could not prepare grass for ${spot.name}`, error);
              });
            }
          };
          const wanted: Patch["wanted"] = (feet) => uniforms.uSnow.value < 0.8 && grass.distanceToPoint(feet) <= (turf ? 120 : 80);
          own.grass = { follow, wanted, rank(feet) {
            const distance = grass.distanceToPoint(feet);
            // Small steps along a seam shouldn't rebuild the patch on every crossing.
            return blades?.mesh.visible && distance < blades.size.radius ? distance - 2 : distance;
          } };
        }
        shown.set(spot.index, { spot, cost: costOf(spot), own, away() { clear(); host.swap(spot.index, false); host.scene.remove(mesh); release(); } });
      } finally {
        if (!mesh.parent) release();
      }
      host.swap(spot.index, true);
    } catch {
      // The plain shape stays.
      if (!stop.signal.aborted) failed.add(spot.index);
    } finally {
      if (loading?.stop === stop) {
        loading = null;
        if (replacement && !shown.has(spot.index) && !failed.has(spot.index)) cool(spot);
        if (!gone) wake();
      }
    }
  };

  /** Keeps room for the grass. Detail goes to the landmarks that look largest from someone's feet, whichever way they face. Those within 50 m may use the grass's room too. */
  const makeTurf = (feet?: THREE.Vector3) => {
    // Whether a lawn is near can't depend on what is shown, or a park would come and go: it brings the lawn that then takes its room.
    turf = feet && [...parks.values()].some((lawn) => lawn.distanceToPoint(feet) <= (turf ? 120 : 80)) ? patches.small.cost : undefined;
    if (!turf || !feet) return spared.clear();
    for (const [s, was] of spared) if (looks(s, feet) > was * 1.5) spared.delete(s);
    const all = spots.filter((s) => shown.has(s.index) || ((s.sections || costs.has(s.index)) && !spared.has(s) && !failed.has(s.index) && away(s) < reach(s)));
    const left = { ...ROOM[device] };
    const fits = (s: Spot, box = parks.get(s) ?? s.box) => {
      const { triangles, bytes } = costOf(s), kept = box.distanceToPoint(feet) > 50 ? turf! : { triangles: 0, bytes: 0 };
      if (triangles + kept.triangles > left.triangles || bytes + kept.bytes > left.bytes) return false;
      left.triangles -= triangles; left.bytes -= bytes;
      return true;
    };
    if (all.every((s) => fits(s))) return;
    Object.assign(left, ROOM[device]);
    // A small difference keeps the current detail.
    const rank = (s: Spot) => looks(s, feet) * (shown.has(s.index) ? 1.5 : 1);
    for (const s of all.sort((a, b) => rank(b) - rank(a))) {
      if (fits(s)) continue;
      spared.set(s, looks(s, feet));
      if (loading?.spot === s) { loading.stop.abort(); loading = null; }
      const open = shown.get(s.index);
      if (open) drop(open);
    }
  };

  // Every landmark's shadow shares this. Made anew for each one, its shader is built again in the middle of a walk, a pause of about 0.1 s.
  const plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });

  /** A sharp shadow of the landmark on itself. It is drawn again only when the sun moves. */
  const cast = (renderer: THREE.WebGLRenderer, spot: Spot, s: Own, sun: THREE.Vector3) => {
    const ball = spot.box.getBoundingSphere(new THREE.Sphere()), r = ball.radius * 1.03, camera = new THREE.OrthographicCamera(-r, r, r, -r, 1, r * 2 + 2), only = new THREE.Scene();
    camera.position.copy(ball.center).addScaledVector(sun, r + 1);
    camera.lookAt(ball.center);
    camera.updateMatrixWorld();
    const m = new THREE.Mesh(s.mesh.geometry, plain);
    m.position.copy(s.mesh.position); m.scale.copy(s.mesh.scale); m.frustumCulled = false;
    only.add(m);
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(s.shadow);
    renderer.clear();
    aside(renderer, () => renderer.render(only, camera));
    renderer.setRenderTarget(before);
    s.uniforms.uOwnView.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    s.uniforms.uOwnCell.value = (2 * r) / s.shadow.width;
    s.sun.copy(sun);
  };

  /** A hidden map keeps its mounted detail, not work for a view that has gone away. */
  const park = () => {
    for (const { timer } of cooling.values()) clearTimeout(timer);
    cooling.clear();
    clearTimeout(settling);
    settling = undefined;
    challenger = undefined;
    losing.clear();
    deferred = undefined;
    loading?.stop.abort();
    loading = null;
  };

  return {
    park,
    /** Looks at what is close, before each picture is drawn. */
    step(renderer: THREE.WebGLRenderer, camera: THREE.Camera, feet?: THREE.Vector3, dt = 0) {
      eye.copy(camera.position);
      camera.updateMatrixWorld();
      sight.direction.set(0, 0, -1).applyQuaternion(camera.quaternion);
      view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      ranks.clear();
      for (const s of [...shown.values()]) if (away(s.spot) > GONE) drop(s);
      makeTurf(feet);
      if (loading && away(loading.spot) > GONE) { loading.stop.abort(); loading = null; }
      // A pending replacement must keep its lead even during another download.
      if (!loading || challenger || deferred) {
        const next = choose(camera);
        if (!loading && next) void load(next, renderer, camera);
      }
      const sun = host.skin.uniforms.uSun.value as THREE.Vector3;
      // A patch uses the room that landmarks leave.
      const left = { ...ROOM[device] };
      lawns.length = 0;
      for (const { spot, own, cost } of shown.values()) {
        left.triangles -= cost.triangles;
        left.bytes -= cost.bytes;
        if (!own) continue;
        if (!own.sun.equals(sun)) cast(renderer, spot, own, sun);
        if (own.grass) lawns.push(own.grass);
      }
      // The jump margin can overlap the next lawn. Rank the original surfaces instead.
      if (feet && lawns.length > 1) lawns.sort((a, b) => a.rank(feet) - b.rank(feet));
      // A jumping walker can still own a resting patch beyond the range where one starts.
      const available = left.triangles, overlap = lawns.length > 1;
      for (const patch of lawns) patch.follow(feet, dt, left, left.triangles === available, overlap);
      for (const reserve of resting) reserve(left);
      resting.length = 0;
      lawns.length = 0;
    },
    dispose() { gone = true; park(); for (const s of [...shown.values()]) drop(s); plain.dispose(); },
  };
}
