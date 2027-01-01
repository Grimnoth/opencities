import * as THREE from "three";
import type { Solid } from "../pick.ts";
import type { World } from "./collide.ts";
import { type Front, frontsOf, inside, reach, SEEN, TALL } from "./fronts.ts";
import { cardOf, nowIn, openNow, readHours, type State, type Week } from "./hours.ts";
import type { Plate } from "./plates.ts";
import type { Paths } from "./streets.ts";
import { roadsOf, type Roads } from "./roads.ts";
import { COLORS, LONG, OUT, sortOf } from "../open.ts";
import { WINDOW } from "./puddles.ts";

export type Shop = { id: string; name: string; signName?: string; kind: string; at: [lat: number, lon: number]; address?: string; website?: string; hours?: string; level?: string; checked?: string };
/** `street.json`, which the builder writes for every place. */
export type ShopFile = { paths?: Paths; timeZone: string; shops: Shop[] };
/** What a shop takes of its wall: how far it reaches to each side of `x` and `z`, and how high. `low` is the lower edge of its sign where it has no window of its own. */
export type ShopSpace = { x: number; z: number; nx: number; nz: number; left: number; right: number; low?: number; high: number };
/** What someone reads after choosing a sign. */
export type ShopCard = Shop & { week: Week | null; now: State | null; /** The day there now, Monday first. */ day: number };
export type Sign = { shop: Shop; wall: Solid; x: number; y: number; z: number; /** Points away from the wall. */ nx: number; nz: number; wide: number };

const MARGIN = 0.35, COLS = 4, W = 768, H = 96, CELL = 48;
const GROUPS: [RegExp, string][] = [
  [/^(cafe|coffee|tea|bakery|pastry|ice_cream|confectionery|chocolate)$/, "#6b4128"], [/^(bar|pub|nightclub|alcohol|wine|cinema|theatre|music)$/, "#4a3570"],
  [/^(restaurant|fast_food|food_court|deli|butcher|seafood)$/, "#a8382a"], [/^(supermarket|convenience|greengrocer|pharmacy|chemist|variety_store|department_store|cannabis)$/, "#2c6a4a"],
  [/^(bank|dry_cleaning|laundry|copyshop|travel_agency|ticket|storage_rental|car_repair|car|tailor|optician|hairdresser|beauty|massage|tattoo|cosmetics)$/, "#31404c"],
];
const colorOf = (kind: string) => GROUPS.find(([r]) => r.test(kind))?.[1] ?? "#1f5273";
/** The streets that shops face where a place paves its walking streets, which are then no streets for cars: those for cars, the walking streets, and the edges of the paved squares.
 * People walk under an awning there, so a walking street counts as its middle line, without width. */
export const shopStreets = (streets: [width: number, ...line: number[]][], paths: Paths) => roadsOf([...streets, ...paths.walk.map(([, ...line]): [number, ...number[]] => [0, ...line]), ...paths.plazas.map((ring): [number, ...number[]] => [0, ...ring, ring[0], ring[1]])]);

/** A shop on another floor has no sign on the street. */
const onStreet = (s: Shop) => !s.level || s.level.split(";").some((v) => v.trim() === "0");
const lettering = (s: Shop) => s.signName ?? s.name;
const wallCell = (x: number, z: number) => `${Math.floor(x / 12)},${Math.floor(z / 12)}`;

/** Finds a shop's building, and a free stretch of its wall that faces the street. Signs already up are in `taken`, and `plates` gives the street names nearby. The way it chooses is by zhou-boxuan. */
export function hang(world: World, roads: Roads, shop: Shop, [px, pz]: readonly [x: number, z: number], taken: Map<string, Sign[]>, plates?: (x: number, z: number) => Plate[]): Sign | null {
  if (!onStreet(shop)) return null;
  const cell = (v: number) => Math.floor(v / 12), around = world.near(px, pz, 22).filter((s) => !s.site), base = world.ground(px, pz), names = plates?.(px, pz) ?? [];
  const free = (s: Sign) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of taken.get(`${cell(s.x) + i},${cell(s.z) + j}`) ?? []) {
      const dx = o.x - s.x, dz = o.z - s.z, along = Math.abs(dx * s.nz - dz * s.nx), off = Math.abs(dx * s.nx + dz * s.nz);
      if (along < (o.wide + s.wide) / 2 + 0.25 && off < 1.5) return false;
      // Around a corner, two signs only need to miss each other.
      if (Math.abs(o.nx * s.nx + o.nz * s.nz) < 0.9 && Math.hypot(dx, dz) < Math.max(o.wide, s.wide) / 2 + 0.3) return false;
    }
    return !names.some((o) => o.nx * s.nx + o.nz * s.nz > 0.7 && Math.abs((o.x - s.x) * s.nx + (o.z - s.z) * s.nz) < 1.5 && Math.abs((o.x - s.x) * s.nz - (o.z - s.z) * s.nx) < (o.wide + s.wide) / 2 + 0.25);
  };
  // Rough outlines have gaps, so a sign on one could float.
  const close = around.filter((s) => !s.rough && s.low < base + 1.5 && s.high > base + 2.9).map((solid) => ({ solid, apart: inside(solid.ring, px, pz) ? 0 : Math.min(...solid.ring.map((a, i) => { const b = solid.ring[(i + 1) % solid.ring.length], dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((px - a.x) * dx + (-pz - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a.x + dx * t - px, a.y + dy * t + pz); })) })).filter((c) => c.apart < 15).sort((a, b) => a.apart - b.apart);
  const wide = Math.min(6, Math.max(2.2, 0.75 + lettering(shop).length * 0.3)), room = wide / 2 + MARGIN, options: { s: Sign; score: number }[] = [];
  // One address is often drawn as a front and a back building, so its neighbors' street walls count too.
  for (const { solid, apart } of close) {
    const { ring } = solid, turn = Math.sign(ring.reduce((sum, a, i) => { const b = ring[(i + 1) % ring.length]; return sum + a.x * b.y - b.x * a.y; }, 0)) || 1;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], dx = b.x - a.x, dz = a.y - b.y, long = Math.hypot(dx, dz);
      if (long < room * 2) continue;
      const ux = dx / long, uz = dz / long, nx = -uz * turn, nz = ux * turn, near = Math.min(long - room, Math.max(room, (px - a.x) * ux + (pz + a.y) * uz)), away = Math.hypot(a.x + ux * near - px, -a.y + uz * near - pz);
      if (away > 45) continue;
      const street = Math.min(40, Math.max(0, roads.edge(a.x + ux * near + nx * 2, -a.y + uz * near + nz * 2)));
      // The nearest free stretch, stepping out from the shop's own spot.
      for (let step = 0; step < 60; step++) {
        const t = near + (step % 2 ? 1 : -1) * Math.ceil(step / 2) * 0.7;
        if (t < room || t > long - room) continue;
        const x = a.x + ux * t, z = -a.y + uz * t, s: Sign = { shop, wall: solid, x, y: Math.min(world.ground(x + nx, z + nz) + 4.08, solid.high - 0.5), z, nx, nz, wide };
        if (!free(s)) continue;
        // A wall on a street beats a closer one on a back courtyard.
        options.push({ s, score: away + Math.abs(t - near) + street * 0.7 + (street > 14 ? 35 : 0) + (solid === close[0].solid ? 0 : 12 + apart) });
        break;
      }
    }
  }
  options.sort((a, b) => a.score - b.score);
  for (const { s } of options.slice(0, 5)) {
    // Seen from the street, the wall must really be there across the whole sign, with open air in front.
    const walls = world.near(s.x, s.z, 10).filter((w) => !w.site), low = walls.filter((w) => w.low <= s.y && w.high >= s.y), far = [0, -wide / 2, wide / 2].map((o) => {
      const x = s.x - s.nz * o, z = s.z + s.nx * o;
      return low.some((w) => inside(w.ring, x + s.nx * 3, z + s.nz * 3) || inside(w.ring, x + s.nx * 1.5, z + s.nz * 1.5)) ? 0 : reach(walls, x + s.nx * 3, s.y, z + s.nz * 3, -s.nx, -s.nz);
    });
    if (far.some((t) => t < 1 || t > 5.5 || Math.abs(t - far[0]) > 0.12)) continue;
    s.x += s.nx * (3 - far[0]); s.z += s.nz * (3 - far[0]);
    const k = wallCell(s.x, s.z), list = taken.get(k);
    if (list) list.push(s); else taken.set(k, [s]);
    return s;
  }
  return null;
}

/** Two triangles, as sideways and up. */
const CORNERS = [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]];

export const signVertex = /* glsl */ `
  attribute vec2 aAt; attribute vec3 aOut; varying vec2 vAt; varying vec3 vOut; varying float vOpen; varying float vAway; varying float vDist;
  #ifdef SHOP
  attribute float aOpen;
  #else
  const float aOpen = 1.0; // street plates are never closed
  #endif
  void main() { vAt = aAt; vOut = aOut; vOpen = aOpen; vAway = distance(cameraPosition, position); vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
/** `seen` is how far away a sign can be, and `glow` how bright it is after dark. */
export const signFragment = (seen: number, glow: number) => /* glsl */ `
  uniform sampler2D uSheet; uniform vec3 uSun, uBeam, uShade, uHorizon; uniform float uNight, uStorm, uFar; varying vec2 vAt; varying vec3 vOut; varying float vOpen; varying float vAway; varying float vDist;
  void main() {
    // Far signs thin out dot by dot, so the skyline stays clean.
    if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < smoothstep(${(seen * 0.72).toFixed(1)}, ${(seen - 3).toFixed(1)}, vAway)) discard;
    vec4 ink = texture2D(uSheet, vAt);
    vec3 c = ink.rgb;
    float glow = ${glow.toFixed(2)};
    #ifdef STREET_NAMES
      if (vAt.x < 0.0) { c = vec3(0.58, 0.61, 0.62); glow = 0.0; }
      else if (ink.a < 0.45) discard;
    #endif
    vec3 lit = c * (uShade * 0.74 + uBeam * 0.36 * max(dot(vOut, uSun), 0.0) * (1.0 - uStorm * 0.75));
    // After dark a sign is bright while its shop is open, dark while it is closed, and in between when nobody knows.
    lit = mix(lit, c * mix(0.2, 1.12, vOpen) + 0.03 * vOpen, uNight * glow);
    gl_FragColor = vec4(mix(lit, uHorizon, smoothstep(uFar * 0.32, uFar * 1.25, vDist)), 1.0);
  }`;

/** The window under a sign, lit from inside while the shop is open and dark while it is closed, and its light on the pavement. Nothing is drawn by day, or where nobody knows the hours. */
const paneVertex = /* glsl */ `
  attribute vec2 aAt; attribute float aOpen; attribute vec3 aGlow; varying vec2 vAt; varying float vOpen; varying vec3 vGlow; varying float vAway; varying float vDist;
  void main() { vAt = aAt; vOpen = aOpen; vGlow = aGlow; vAway = distance(cameraPosition, position); vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
const paneFragment = /* glsl */ `
  uniform vec3 uHorizon; uniform float uNight, uFar; varying vec2 vAt; varying float vOpen; varying vec3 vGlow; varying float vAway; varying float vDist;
  void main() {
    if (abs(vOpen - 0.5) < 0.25 || uNight < 0.02) discard;
    float seen = uNight * (1.0 - smoothstep(${(SEEN * 0.72).toFixed(1)}, ${(SEEN - 3).toFixed(1)}, vAway)), x = vAt.x / 1.5, w = fwidth(x);
    // On the pavement, how far out from the wall is written as 2 to 3.
    if (vAt.y > 1.5) {
      float side = 1.0 - vAt.x * vAt.x, far = 3.0 - vAt.y;
      if (vOpen < 0.75) discard;
      gl_FragColor = vec4(vGlow, seen * side * side * far * far * 0.6); return;
    }
    // Meters along the window and up it: posts every meter and a half, a frame around it, and ceiling lights above a darker floor.
    float post = smoothstep(0.03 + w, 0.03, abs(fract(x + 0.5) - 0.5)), up = vAt.y;
    vec3 inside = mix(vec3(0.62, 0.40, 0.20), vec3(1.0, 0.80, 0.52), smoothstep(0.0, 1.0, up)) * (0.85 + 0.15 * sin(floor(x) * 5.1));
    vec3 c = mix(vec3(0.035, 0.04, 0.05), inside, vOpen) * (1.0 - 0.75 * post) * (1.0 - 0.6 * step(up, 0.05));
    gl_FragColor = vec4(mix(c, uHorizon, smoothstep(uFar * 0.32, uFar * 1.25, vDist)), seen * 0.94);
  }`;

const cellOf = (x: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
const put = <T>(lists: Map<string, T[]>, k: string, v: T) => { const l = lists.get(k); if (l) l.push(v); else lists.set(k, [v]); };
/** Sorts a place's shops by where they are, some at a time. All of a large city's at once would freeze a phone. */
export async function sortShops(file: ShopFile, spot: (at: [number, number]) => readonly [x: number, z: number], rest?: () => Promise<void>) {
  const cells = new Map<string, Shop[]>();
  for (const [i, s] of file.shops.entries()) {
    if (rest && i && i % 1500 === 0) await rest();
    if (onStreet(s)) put(cells, cellOf(...spot(s.at)), s);
  }
  return cells;
}

/** Signs over the shop doors. They go up as someone comes near, and share one picture. */
export function shopsOf(scene: THREE.Scene, world: World, roads: Roads, file: ShopFile, spot: (at: [number, number]) => readonly [x: number, z: number], uniforms: Record<string, THREE.IUniform>, small: boolean, plates?: (x: number, z: number) => Plate[], /** The businesses whose names already hang on an upper floor, from lights.json, which can arrive later. They get no sign on the street. */ upstairs: () => ReadonlySet<string> | null = () => null, /** The shops from `sortShops`, when there was time to sort them ahead. */ sorted?: Map<string, Shop[]>, /** The place's own colors for awnings. */ cloths?: string[]) {
  const slots = small ? 48 : 96, rows = slots / COLS, taken = new Map<string, Sign[]>(), up = new Map<string, Sign[]>();
  const waiting = sorted ?? new Map<string, Shop[]>(), waitForWall = (shop: Shop) => put(waiting, cellOf(...spot(shop.at)), shop);
  if (!sorted) for (const s of file.shops) if (onStreet(s)) waitForWall(s);
  let revision = 0;
  const shown: (Sign | null)[] = Array(slots).fill(null), weeks = new Map<Shop, Week | null>();
  const sheet = new THREE.DataTexture(new Uint8Array(COLS * W * rows * H * 4), COLS * W, rows * H), strip = Object.assign(document.createElement("canvas"), { width: W, height: H }), pen = strip.getContext("2d")!, page = new THREE.CanvasTexture(strip);
  Object.assign(sheet, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  page.flipY = false;
  const stride = 30;
  const at = new Float32Array(slots * stride * 3), uv = new Float32Array(slots * stride * 2), out = new Float32Array(slots * stride * 3), open = new Float32Array(slots * stride), g = new THREE.BufferGeometry();
  for (const [name, a, n] of [["position", at, 3], ["aAt", uv, 2], ["aOut", out, 3], ["aOpen", open, 1]] as const) g.setAttribute(name, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ defines: { SHOP: 1 }, vertexShader: signVertex, fragmentShader: signFragment(SEEN, 0.85), uniforms: { ...uniforms, uSheet: { value: sheet } }, side: THREE.DoubleSide }));
  mesh.frustumCulled = false; mesh.renderOrder = 12;
  scene.add(mesh);
  const paneAt = new Float32Array(slots * 36), paneUv = new Float32Array(slots * 24), paneOpen = new Float32Array(slots * 12), paneGlow = new Float32Array(slots * 36), glass = new THREE.BufferGeometry();
  for (const [name, a, n] of [["position", paneAt, 3], ["aAt", paneUv, 2], ["aOpen", paneOpen, 1], ["aGlow", paneGlow, 3]] as const) glass.setAttribute(name, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
  const panes = new THREE.Mesh(glass, new THREE.ShaderMaterial({ vertexShader: paneVertex, fragmentShader: paneFragment, uniforms, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide }));
  panes.frustumCulled = false; panes.renderOrder = 13;
  scene.add(panes);
  const weekOf = (shop: Shop) => { let week = weeks.get(shop); if (week === undefined) weeks.set(shop, (week = readHours(shop.hours))); return week; };
  /** The time there, asked again every few seconds. */
  let clock = nowIn(file.timeZone), asked = performance.now();
  /** 1 while it is open, 0 while it is closed, and a half when its hours aren't known. */
  const tell = (k: number) => { const week = shown[k] && weekOf(shown[k].shop), on = week ? Number(openNow(week, clock).open) : 0.5; if (open[k * stride] === on && paneOpen[k * 12] === on) return false; open.fill(on, k * stride, (k + 1) * stride); paneOpen.fill(on, k * 12, (k + 1) * 12); fronts.light(k); return true; };
  /** The plain lit window, only for a shop whose wall has no room for one with a room behind it. */
  const plain = (k: number, wanted: boolean) => {
    const s = shown[k];
    paneAt.fill(0, k * 36, k * 36 + 18);
    if (wanted && s) {
      const { x, y, z, nx, nz, wide } = s, foot = world.ground(x + nx, z + nz) + 0.35, head = Math.max(foot + 0.5, y - TALL / 2 - 0.12), half = wide / 2 - 0.1;
      CORNERS.forEach(([a, b], i) => { paneAt.set([x + nz * a * half + nx * 0.05, b ? head : foot, z - nx * a * half + nz * 0.05], (k * 12 + i) * 3); paneUv.set([(a + 1) * half, b], (k * 12 + i) * 2); });
    }
    glass.attributes.position.needsUpdate = true; glass.attributes.aAt.needsUpdate = true;
  };
  /** What each shop takes of its wall. It stays known when the sign goes out of sight. */
  const spaces = new Map<Sign, ShopSpace>();
  let known: ShopSpace[] | undefined;
  const take = (s: Sign, front: Front | null) => {
    const half = s.wide / 2, next: ShopSpace = { x: s.x, z: s.z, nx: s.nx, nz: s.nz, left: Math.min(-half, front?.left ?? 0), right: Math.max(half, front?.right ?? 0), low: front ? undefined : s.y - TALL / 2, high: s.y + TALL / 2 }, was = spaces.get(s);
    if (was && Math.abs(was.left - next.left) + Math.abs(was.right - next.right) < 0.05 && was.low === next.low) return;
    spaces.set(s, next); known = undefined;
  };
  const fronts = frontsOf(scene, world, roads, uniforms, small, shown, taken, colorOf, plates, (k) => open[k * stride], (k, front) => { plain(k, !front); if (shown[k]) take(shown[k], front); }, cloths);
  let lastX = Infinity, lastZ = 0, wanted: Sign[] = [], todo: Shop[] = [], fresh = false;
  let lastWalls: Solid[] | undefined, mounted = new Set<Solid>(), above: ReadonlySet<string> | null = null;

  /** Forget signs whose walls have streamed out, or whose names hang on an upper floor, including their reserved space on the wall. */
  const forget = (stays: (s: Sign) => boolean) => {
    for (const [k, signs] of up) {
      const live = signs.filter((s) => {
        if (stays(s)) return true;
        waitForWall(s.shop);
        if (spaces.delete(s)) known = undefined;
        const place = wallCell(s.x, s.z), others = taken.get(place)!.filter((o) => o !== s);
        if (others.length) taken.set(place, others); else taken.delete(place);
        fronts.changed(s);
        return false;
      });
      if (live.length) up.set(k, live); else up.delete(k);
    }
    let removed = false;
    for (const [i, s] of shown.entries()) if (s && !stays(s)) {
      shown[i] = null;
      fronts.clear(i);
      at.fill(0, i * stride * 3, (i + 1) * stride * 3); paneAt.fill(0, i * 36, (i + 1) * 36);
      removed = true;
    }
    return removed;
  };

  const width = (s: Sign) => (s.wide / TALL) * H;
  const paint = (renderer: THREE.WebGLRenderer, s: Sign, k: number) => {
    const { shop } = s, w = width(s), room = w - 40, font = (n: number) => (pen.font = `600 ${n}px "Avenir Next", Avenir, "Segoe UI", system-ui, sans-serif`), long = (t: string) => pen.measureText(t).width;
    pen.fillStyle = colorOf(shop.kind); pen.fillRect(0, 0, W, H);
    pen.strokeStyle = "rgba(255,255,255,.3)"; pen.lineWidth = 3; pen.strokeRect(6, 6, w - 12, H - 12);
    let size = 52, text = lettering(shop);
    while (size > 28 && (font(size), long(text) > room)) size -= 2;
    font(size);
    while (text.length > 3 && long(text) > room) text = `${text.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
    pen.fillStyle = "#fffaf0"; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillText(text, w / 2, H / 2 + 3);
    page.needsUpdate = true;
    renderer.initTexture(sheet);
    renderer.copyTextureToTexture(page, sheet, null, new THREE.Vector2((k % COLS) * W, Math.floor(k / COLS) * H));
  };
  const build = (s: Sign, k: number) => {
    const { shop, x, y, z, nx, nz, wide } = s;
    const u0 = (k % COLS) / COLS, v0 = Math.floor(k / COLS) / rows, u1 = u0 + width(s) / (COLS * W), v1 = v0 + 1 / rows, rx = nz, rz = -nx, h = TALL / 2, edge = [u0 + 2 / (COLS * W), v0 + 2 / (rows * H)];
    // From the street, the left end is where the text starts.
    const p = (along: number, high: number, off: number) => [x + rx * along * (wide / 2) + nx * off, y + high * h, z + rz * along * (wide / 2) + nz * off];
    const sides: [number[], number[], number[]][] = [[[-1, -1], [1, -1], [0, -1, 0]], [[-1, 1], [1, 1], [0, 1, 0]], [[-1, -1], [-1, 1], [-rx, 0, -rz]], [[1, -1], [1, 1], [rx, 0, rz]]];
    const faces: [number[][], number[][], number[]][] = [[[p(-1, -1, 0.14), p(1, -1, 0.14), p(1, 1, 0.14), p(-1, 1, 0.14)], [[u0, v1], [u1, v1], [u1, v0], [u0, v0]], [nx, 0, nz]], ...sides.map(([a, b, n]): [number[][], number[][], number[]] => [[p(a[0], a[1], 0), p(b[0], b[1], 0), p(b[0], b[1], 0.14), p(a[0], a[1], 0.14)], [edge, edge, edge, edge], n])];
    faces.forEach(([c, t, n], f) => [0, 1, 2, 0, 2, 3].forEach((q, i) => { const o = k * stride + f * 6 + i; at.set(c[q], o * 3); uv.set(t[q], o * 2); out.set(n, o * 3); }));
    // Its light on the pavement. The window itself comes once it is known what fits on the wall.
    plain(k, false);
    CORNERS.forEach(([a, b], i) => {
      const at = k * 12 + 6 + i, px = x + rx * a * LONG + nx * b * OUT, pz = z + rz * a * LONG + nz * b * OUT;
      paneAt.set([px, world.ground(px + nx * 0.3, pz + nz * 0.3) + 0.1, pz], at * 3); paneUv.set([a, 2 + b], at * 2); paneGlow.set(COLORS[sortOf(shop.kind)], at * 3);
    });
  };

  return {
    /** The windows actually lit at street level, without their names. */
    lights() {
      return shown.flatMap((s, i) => s && open[i * stride] === 1 ? [{
        x: s.x + s.nx * 0.1, y: world.ground(s.x + s.nx, s.z + s.nz) + 1.8, z: s.z + s.nz * 0.1,
        width: Math.min(4, s.wide / 2), color: new THREE.Color().setRGB(...COLORS[sortOf(s.shop.kind)] as [number, number, number]), counts: WINDOW,
      }] : []);
    },
    /** Keeps the nearest signs up as someone moves. A little work each frame, so nothing stutters. */
    follow(renderer: THREE.WebGLRenderer, x: number, z: number, solids?: Solid[]) {
      let wallsChanged = false, removed = false, moot = false;
      if (solids && solids !== lastWalls) {
        lastWalls = solids;
        const next = new Set(solids);
        wallsChanged = next.size !== mounted.size || solids.some((s) => !mounted.has(s));
        if (wallsChanged) { mounted = next; removed = forget((s) => next.has(s.wall)); }
      }
      const hung = upstairs();
      if (hung !== above) { above = hung; moot = true; if (forget((s) => !hung?.has(s.shop.id))) removed = true; }
      const moved = Math.hypot(x - lastX, z - lastZ) > 6;
      if (moved || wallsChanged) {
        lastX = x; lastZ = z;
        const n = Math.ceil((SEEN + 30) / CELL), cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), cells: [number, string][] = [];
        for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (waiting.has(`${cx + i},${cz + j}`)) cells.push([Math.hypot(i, j), `${cx + i},${cz + j}`]);
        for (const [, k] of cells.sort((a, b) => a[0] - b[0])) { todo.push(...waiting.get(k)!); waiting.delete(k); }
      }
      const until = performance.now() + 2.5;
      while (todo.length && performance.now() < until) {
        const shop = todo.shift()!;
        if (above?.has(shop.id)) continue;
        const s = hang(world, roads, shop, spot(shop.at), taken, plates);
        if (s) { put(up, cellOf(s.x, s.z), s); fronts.changed(s); fresh = true; }
        else if (solids) waitForWall(shop);
      }
      if (moved || wallsChanged || moot || (fresh && !todo.length) || (fresh && !wanted.length)) {
        fresh = false;
        const near: [number, Sign][] = [], n = Math.ceil(SEEN / CELL), cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
        for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const s of up.get(`${cx + i},${cz + j}`) ?? []) { const d = Math.hypot(s.x - x, s.z - z); if (d < SEEN + 6) near.push([d, s]); }
        wanted = near.sort((a, b) => a[0] - b[0]).slice(0, slots).map(([, s]) => s);
      }
      const keep = new Set(wanted), has = new Set(shown);
      let changed = 0;
      for (const s of wanted) {
        if (has.has(s)) continue;
        const k = shown.findIndex((o) => !o || !keep.has(o));
        if (k < 0 || changed >= 3) break;
        shown[k] = s; changed++;
        fronts.replace(k);
        paint(renderer, s, k); build(s, k); tell(k);
      }
      if (performance.now() - asked > 5000) {
        asked = performance.now();
        const now = nowIn(file.timeZone);
        if (now[1] !== clock[1] || now[0] !== clock[0]) { clock = now; shown.forEach((_, k) => { if (tell(k)) changed++; }); }
      }
      if (changed || removed) revision++;
      if (changed || removed) for (const a of [...Object.values(g.attributes), ...Object.values(glass.attributes)]) (a as THREE.BufferAttribute).needsUpdate = true;
      fronts.follow(!todo.length);
    },
    /** The shop whose sign a ray meets first, unless a wall is in front of it. */
    under({ origin: o, direction: d }: THREE.Ray, blocked: (far: number) => boolean): ShopCard | null {
      let best: Sign | null = null, near = SEEN;
      for (const s of shown) {
        if (!s) continue;
        const facing = d.x * s.nx + d.z * s.nz, t = ((s.x + s.nx * 0.14 - o.x) * s.nx + (s.z + s.nz * 0.14 - o.z) * s.nz) / facing;
        // A little larger than it looks, so it is easy to tap.
        if (facing > -0.02 || t < 0 || t > near || Math.abs(o.y + d.y * t - s.y) > TALL / 2 + 0.2 + t * 0.006 || Math.abs((o.x + d.x * t - s.x) * s.nz - (o.z + d.z * t - s.z) * s.nx) > s.wide / 2 + 0.1) continue;
        best = s; near = t;
      }
      if (!best || blocked(near - 0.5)) return null;
      const { shop } = best;
      return cardOf(shop, file.timeZone, weekOf(shop));
    },
    /** How many signs are up, for tests. */
    revision: () => revision,
    /** The wall that shops take, so that no house front covers them. The same list until something changes. */
    spaces: () => (known ??= [...spaces.values()]),
    up: () => shown.filter((s): s is Sign => Boolean(s)),
    count: () => shown.filter(Boolean).length,
    dispose() { fronts.dispose(); mesh.removeFromParent(); panes.removeFromParent(); g.dispose(); glass.dispose(); panes.material.dispose(); mesh.material.dispose(); sheet.dispose(); page.dispose(); },
  };
}
