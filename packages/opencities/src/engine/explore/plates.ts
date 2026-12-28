import * as THREE from "three";
import type { Solid } from "../pick.ts";
import type { World } from "./collide.ts";
import type { Style } from "./plate-styles.ts";
import { reach } from "./fronts.ts";
import type { Roads } from "./roads.ts";
import { signFragment, signVertex } from "./shops.ts";

type Road = [width: number, ...line: number[]];
type Point = { x: number; z: number };
/** One side of a street, just after a crossing. `line` leads away from the crossing. */
export type Corner = { name: string; line: Point[]; /** Half the street's own width. */ half: number; side: 1 | -1; /** Where its post stands, and which way the street leads away from there. */ post?: { x: number; z: number; dx: number; dz: number } };
export type Plate = { name: string; x: number; y: number; z: number; nx: number; nz: number; wide: number; tall: number; style: Style };

const TALL = 0.56, UP = 3.1, SEEN = 60, ALONG = 18, GO = 40, /** How far a wall may be from the edge of the street, across a wide sidewalk or a front garden. */ OFF_STREET = 13, EDGE = 0.35, BACK = 8, CELL = 40, COLS = 4, W = 512, ON_POST = 2.95, OFF = 0.7;
/** The height of one name in the shared picture. A sign on a post is longer and lower. */
const rowOf = (style: Style) => (style.post ? 100 : 168);
/** How large the letters are, as parts of the plate's height: the name, and the small line over it. */
const sizeOf = (style: Style, lines: number) => (style.small ? (lines > 1 ? [0.285, 0.19] : [0.37, 0.24]) : [lines > 1 ? 0.37 : 0.6, 0]);
/** A plate's width and height in meters. */
export function sheetOf(style: Style, name: string) {
  const all = style.lines(name), lines = style.small ? all.slice(1) : all, tall = style.tall[lines.length > 1 ? 1 : 0];
  return { tall, wide: Math.min((W / rowOf(style)) * tall, Math.max(style.small ? 0.95 : 0.6, (0.4 + Math.max(...lines.map((l) => l.length)) * sizeOf(style, lines.length)[0] * 0.56) * tall)) };
}

/** Whether a spot is outside all of these areas, whose corners are in the scene's meters. */
export function outsideOf(areas: (readonly [x: number, z: number])[][] = []) {
  const within = (ring: (readonly [x: number, z: number])[], { x, z }: Point) => ring.reduce((odd, [ax, az], i) => { const [bx, bz] = ring.at(i - 1)!; return az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !odd : odd; }, false);
  return (p: Point) => !areas.some((ring) => within(ring, p));
}

type Turns = { /** The corners in a square of 40 m, worked out when someone comes near. London has 60,000, and nobody walks past them all. */ in: (cx: number, cz: number) => Corner[]; all: () => Corner[] };
/** Both sides of every street with a name, where it meets another one. `nameOf` gives a road's name by its place in the list, and `within` says which spots have plates. */
export function cornersOf(roads: Road[], nameOf: (road: number) => string | undefined, within: (p: Point) => boolean = () => true, bare?: RegExp, posts = false): Turns {
  // Every point of every road, by square: which road, and which of its points. Streets that meet share a point, so one square has all it needs.
  const cells = new Map<number, number[]>(), done = new Map<number, Corner[]>(), keyOf = (cx: number, cz: number) => (cx + 32768) * 65536 + cz + 32768;
  roads.forEach((r, road) => { for (let i = 1; i < r.length; i += 2) { const k = keyOf(Math.floor(r[i] / 2 / CELL), Math.floor(-r[i + 1] / 2 / CELL)), l = cells.get(k); if (l) l.push(road, i); else cells.set(k, [road, i]); } });
  const pointOf = (road: number, i: number): Point | null => (i > 0 && i < roads[road].length ? { x: roads[road][i] / 2, z: -roads[road][i + 1] / 2 } : null);
  const toward = (a: Point, b: Point) => { const long = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { dx: (b.x - a.x) / long, dz: (b.z - a.z) / long }; };
  /** The piece that starts or ends where this one does, has the same name and goes on the same way. */
  const after = (road: number, p: Point, way: { dx: number; dz: number }, name: string) => {
    const has = cells.get(keyOf(Math.floor(p.x / CELL), Math.floor(p.z / CELL))) ?? [];
    for (let n = 0; n < has.length; n += 2) {
      const r = has[n], i = has[n + 1], o = pointOf(r, i)!, step = i === 1 ? 2 : -2, q = pointOf(r, i + step);
      if (r === road || (i !== 1 && i !== roads[r].length - 2) || o.x !== p.x || o.z !== p.z || !q || nameOf(r) !== name) continue;
      const to = toward(p, q);
      if (to.dx * way.dx + to.dz * way.dz > 0.7) return { road: r, i, step };
    }
    return null;
  };
  const find = (k: number) => {
    const has = cells.get(k) ?? [], meet = new Map<string, { name?: string; road: number; i: number; step: number; dx: number; dz: number }[]>(), out: Corner[] = [];
    for (let n = 0; n < has.length; n += 2) {
      const road = has[n], i = has[n + 1], p = pointOf(road, i)!, at = `${p.x},${p.z}`, name = nameOf(road), l = meet.get(at) ?? [];
      for (const step of [-2, 2]) { const q = pointOf(road, i + step); if (q) l.push({ name, road, i, step, ...toward(p, q) }); }
      meet.set(at, l);
    }
    if (posts) {
      for (const arms of meet.values()) {
        const p = pointOf(arms[0].road, arms[0].i)!, round = arms.map((a) => ({ ...a, turn: Math.atan2(a.dz, a.dx) })).sort((a, b) => a.turn - b.turn);
        // Between two streets that are next to each other, a little off the edge of both.
        round.forEach((a, n) => {
          const b = round[(n + 1) % round.length], sine = a.dx * b.dz - a.dz * b.dx, ha = roads[a.road][0] / 2 + OFF, hb = roads[b.road][0] / 2 + OFF;
          if (sine < 0.4 || !a.name || !b.name || a.name === b.name || bare?.test(a.name) || bare?.test(b.name) || !within(p)) return;
          const x = p.x + (a.dx * hb + b.dx * ha) / sine, z = p.z + (a.dz * hb + b.dz * ha) / sine, both = [a, b].map((o): Corner => ({ name: o.name!, line: [p], half: roads[o.road][0] / 2, side: 1, post: { x, z, dx: o.dx, dz: o.dz } }));
          // A street in two halves crosses twice.
          if (!out.some((o) => Math.hypot(o.post!.x - x, o.post!.z - z) < 5)) out.push(...both);
        });
      }
      return out;
    }
    for (const arms of meet.values()) for (const { name, road, i, step, dx, dz } of arms) {
      // The same street going on, or a bend in it, isn't a corner.
      if (!name || bare?.test(name) || !arms.some((o) => o.name !== name && Math.abs(o.dx * dz - o.dz * dx) > 0.4) || !within(pointOf(road, i)!)) continue;
      const line: Point[] = [];
      // The map often cuts a street in short pieces, so go on into the next one with the same name, as far as a plate may hang.
      for (let on = { road, i, step }, long = 0; ; ) {
        for (let q = on.i + (line.length ? on.step : 0), p; (p = pointOf(on.road, q)); q += on.step) { const l = line.at(-1); if (l) long += Math.hypot(p.x - l.x, p.z - l.z); line.push(p); }
        const next = long < GO && line.length > 1 ? after(on.road, line.at(-1)!, toward(line.at(-2)!, line.at(-1)!), name) : null;
        if (!next) break;
        on = next;
      }
      for (const side of [1, -1] as const) out.push({ name, line, half: roads[road][0] / 2, side });
    }
    return out;
  };
  const get = (k: number) => { if (!done.has(k)) done.set(k, find(k)); return done.get(k)!; };
  return { in: (cx, cz) => get(keyOf(cx, cz)), all: () => [...cells.keys()].flatMap(get) };
}

/** The strip of bare wall over the shopfronts, or over the first row of windows that is high enough. It follows the floors that `shaders.ts` draws, so every plate on a building is on one line. */
export function stripOf({ low, high }: Pick<Solid, "low" | "high">, ground: number) {
  const tall = high - low, base = tall > 12 ? 4.6 : 0, span = Math.max(2.6, tall - base - (tall > 7 ? 1.2 : 0.3)), floor = span / Math.max(1, Math.floor(span / 3.5 + 0.5));
  let y = base ? low + 4.1 : low + floor * 1.04;
  for (let n = 1; y < ground + 2.4; n++) y = low + base + floor * (n + 0.04);
  return Math.min(y, high - TALL / 2 - 0.15);
}

/** The sign on its post, or null where the post would stand in a street or a building. */
export function onPost(world: World, net: Roads, { name, post }: Corner, style: Style): Plate | null {
  const { x, z, dx, dz } = post!, { wide, tall } = sheetOf(style, name), ground = world.ground(x, z), far = wide / 2 + 0.05;
  if (net.edge(x, z) < 0.3 || world.floor(x, ground + 0.5, z) > ground + 0.45 || world.push({ x, y: ground, z }, 0.1, 2)) return null;
  return { name, x: x + dx * far, y: ground + ON_POST, z: z + dz * far, nx: -dz, nz: dx, wide, tall, style };
}

/** A place for the plate on the first flat wall after a crossing, the same short way from the building's corner each time, or null. */
export function mount(world: World, { name, line, half, side }: Corner, style: Style): Plate | null {
  const { wide, tall } = sheetOf(style, name), room = wide / 2 + EDGE, [first] = line, walls = world.near(first.x, first.z, 45).filter((s) => !s.rough && !s.open && !s.site);
  const long = line.slice(1).map((p, i) => Math.hypot(p.x - line[i].x, p.z - line[i].z)), all = long.reduce((sum, l) => sum + l, 0);
  const at = (t: number, on?: Solid): { plate: Plate; solid: Solid } | null => {
    let i = 0, left = t;
    while (i < long.length - 1 && left > long[i]) left -= long[i++];
    const a = line[i], b = line[i + 1], dx = (b.x - a.x) / (long[i] || 1), dz = (b.z - a.z) / (long[i] || 1), nx = -dz * side, nz = dx * side, x = a.x + dx * left, z = a.z + dz * left, ground = world.ground(x + nx * half, z + nz * half);
    let solid: Solid | undefined, mid = half + OFF_STREET;
    for (const s of walls) { const far = reach([s], x, ground + UP, z, nx, nz); if (far < mid) { mid = far; solid = s; } }
    if (!solid || mid < 1 || (on && solid !== on)) return null;
    const y = stripOf(solid, ground), across = [-room, -room / 2, room / 2, room].map((o) => reach(walls, x + dx * o, y, z + dz * o, nx, nz)), lean = (across[3] - across[0]) / (2 * room);
    if (!(Math.abs(lean) < 0.5) || across.some((far, k) => !(Math.abs(far - mid - lean * [-room, -room / 2, room / 2, room][k]) < 0.05))) return null;
    // Along the wall itself, which may not run quite like the street.
    const size = Math.hypot(1, lean), ux = (dx + nx * lean) / size, uz = (dz + nz * lean) / size;
    return { solid, plate: { name, x: x + nx * mid, y, z: z + nz * mid, nx: uz * side, nz: -ux * side, wide, tall, style } };
  };
  for (let t = 0; t < Math.min(all, ALONG + half); t += 0.4) {
    const found = at(t);
    if (!found) continue;
    // Back to the building's corner, in large steps and then small ones, so both plates there are as close to it. It can be a little before the crossing. A wall that just goes on has no corner to go to.
    let back = 0, best = found.plate;
    for (const step of [0.4, 0.05]) for (;;) {
      // Further before it, the wall is on the other street.
      if (t - back - step < -3) break;
      const closer = at(t - back - step, found.solid);
      if (!closer) break;
      back += step; best = closer.plate;
      if (back > BACK) return found.plate;
    }
    return best;
  }
  return null;
}

/** Plates with the street's name, on the walls at each corner. Only the nearest are up, and they share one picture. */
export function platesOf(scene: THREE.Scene, world: World, roads: Road[], nameOf: (road: number) => string | undefined, within: (p: Point) => boolean, styleAt: (p: Point) => Style, style: Style, net: Roads, uniforms: Record<string, THREE.IUniform>, small: boolean) {
  const H = rowOf(style), slots = (small ? 16 : 32) * (style.post ? 2 : 1), sides = style.post ? 2 : 1, each = sides * 6, rows = slots / COLS, turns = cornersOf(roads, nameOf, within, style.bare, style.post), found = new Map<Corner, Plate | null>();
  let before = new Map<Corner, Plate | null>();
  const sheet = new THREE.DataTexture(new Uint8Array(COLS * W * rows * H * 4), COLS * W, rows * H), strip = Object.assign(document.createElement("canvas"), { width: W, height: H }), pen = strip.getContext("2d")!, page = new THREE.CanvasTexture(strip);
  Object.assign(sheet, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  page.flipY = false;
  const at = new Float32Array(slots * each * 3), uv = new Float32Array(slots * each * 2), out = new Float32Array(slots * each * 3), g = new THREE.BufferGeometry();
  for (const [name, a, n] of [["position", at, 3], ["aAt", uv, 2], ["aOut", out, 3]] as const) g.setAttribute(name, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
  // Enamel has no light of its own, so after dark it only catches some from the street.
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: signVertex, fragmentShader: signFragment(SEEN, 0.4), uniforms: { ...uniforms, uSheet: { value: sheet } }, side: THREE.DoubleSide }));
  mesh.frustumCulled = false; mesh.renderOrder = 12;
  scene.add(mesh);
  const shown: (Plate | null)[] = Array(slots).fill(null);
  let lastX = Infinity, lastZ = 0, lastWalls: Solid[] | undefined, todo: Corner[] = [], around: Corner[] = [], settled = true;

  const placed = (c: Corner) => {
    if (!found.has(c)) { const own = styleAt(c.line[0]), p = c.post ? onPost(world, net, c, own) : mount(world, c, own), old = before.get(c); found.set(c, p && old && Math.hypot(p.x - old.x, p.y - old.y, p.z - old.z) < 0.01 ? old : p); }
    return found.get(c)!;
  };
  const near = (x: number, z: number, n: number) => { const out: Corner[] = [], cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) out.push(...turns.in(cx + i, cz + j)); return out; };

  const paint = (renderer: THREE.WebGLRenderer, { name, wide, tall, style }: Plate, k: number) => {
    const w = (wide / tall) * H, all = style.lines(name), [kind, lines] = style.small ? [all[0], all.slice(1)] : ["", all], [large, little] = sizeOf(style, lines.length), font = (n: number) => (pen.font = style.font.replace("$", String(n)));
    pen.fillStyle = style.colors[0][0]; pen.fillRect(0, 0, W, H);
    for (const [color, inset] of style.colors.slice(1)) { const o = Math.round(inset * H); pen.fillStyle = color; pen.fillRect(o, o, w - o * 2, H - o * 2); }
    pen.fillStyle = style.ink; pen.textAlign = style.left ? "left" : "center"; pen.textBaseline = "middle";
    const x = style.left ? 0.15 * H : w / 2, middles = lines.length > 1 ? (kind ? [0.5, 0.79] : [0.32, 0.71]) : [kind ? 0.64 : 0.52];
    let size = Math.round(large * H);
    while (size > 20 && (font(size), Math.max(...lines.map((l) => pen.measureText(l).width)) > w - 0.31 * H)) size -= 2;
    const end = style.raised?.exec(lines[0])?.[1];
    if (end) {
      // The ending is small, and its top is as high as the name's.
      const name = lines[0].slice(0, -end.length), low = size * 0.62;
      pen.textAlign = "left"; pen.textBaseline = "alphabetic";
      font(size); const long = pen.measureText(name.trimEnd()).width + size * 0.2;
      font(low); const from = (w - long - pen.measureText(end).width) / 2, foot = H * 0.5 + size * 0.36;
      pen.fillText(end, from + long, foot - (size - low) * 0.72);
      font(size); pen.fillText(name.trimEnd(), from, foot);
    } else { font(size); lines.forEach((l, i) => pen.fillText(l, x, H * middles[i])); }
    if (kind) { font(Math.round(little * H)); pen.fillText(kind, x, H * (lines.length > 1 ? 0.235 : 0.3)); }
    page.needsUpdate = true;
    renderer.initTexture(sheet);
    renderer.copyTextureToTexture(page, sheet, null, new THREE.Vector2((k % COLS) * W, Math.floor(k / COLS) * H));
  };
  const build = ({ x, y, z, nx, nz, wide, tall }: Plate, k: number) => {
    const u0 = (k % COLS) / COLS, v0 = Math.floor(k / COLS) / rows, u1 = u0 + ((wide / tall) * H) / (COLS * W), v1 = v0 + 1 / rows;
    // From the street, the left end is where the text starts.
    const t = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
    for (let s = 0; s < sides; s++) {
      const fx = s ? -nx : nx, fz = s ? -nz : nz, off = sides > 1 ? 0.012 : 0.05, p = (along: number, high: number) => [x + (fz * along * wide) / 2 + fx * off, y + (high * tall) / 2, z - (fx * along * wide) / 2 + fz * off], c = [p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)];
      [0, 1, 2, 0, 2, 3].forEach((q, i) => { const o = k * each + s * 6 + i; at.set(c[q], o * 3); uv.set(t[q], o * 2); out.set([fx, 0, fz], o * 3); });
    }
  };

  return {
    /** The plates near a spot, whether they are up yet or not, so that shop signs leave them room. */
    around: (x: number, z: number) => style.post ? [] : near(x, z, 1).map(placed).filter((p): p is Plate => Boolean(p)),
    /** The posts that signs hang on, as far as `far`. */
    posts: (x: number, z: number, far: number) => near(x, z, Math.ceil(far / CELL)).filter((c, i) => c.post && i % 2 === 0 && Math.hypot(c.post.x - x, c.post.z - z) < far && placed(c)).map((c) => c.post!),
    /** Keeps the nearest plates up as someone moves. A little work each frame, so nothing stutters. `solids` are the walls when they come and go. */
    follow(renderer: THREE.WebGLRenderer, x: number, z: number, solids?: Solid[]) {
      const walls = solids !== lastWalls;
      // Most walls are the same after others arrive, so a plate that didn't move isn't painted again.
      if (walls) { lastWalls = solids; before = new Map([...before, ...found]); found.clear(); }
      if (walls || Math.hypot(x - lastX, z - lastZ) > 6) {
        lastX = x; lastZ = z; settled = false;
        around = near(x, z, Math.ceil((SEEN + ALONG) / CELL));
        const far = (c: Corner) => Math.hypot(c.line[0].x - x, c.line[0].z - z);
        todo = around.filter((c) => !found.has(c)).sort((a, b) => far(a) - far(b));
      }
      if (settled) return;
      const until = performance.now() + 2;
      while (todo.length && performance.now() < until) placed(todo.shift()!);
      if (todo.length) return;
      const wanted: Plate[] = [], away = (p: Plate) => Math.hypot(p.x - x, p.z - z);
      for (const p of around.map((c) => found.get(c)).filter((p): p is Plate => Boolean(p) && away(p!) < SEEN + 6).sort((a, b) => away(a) - away(b))) {
        if (wanted.length === slots) break;
        // Short blocks and split crossings would repeat a name, and two plates never share a spot.
        if (p.style.post || !wanted.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < (o.name === p.name && o.nx * p.nx + o.nz * p.nz > 0.5 ? 8 : (o.wide + p.wide) / 2 + 0.1))) wanted.push(p);
      }
      const keep = new Set(wanted), has = new Set(shown);
      let changed = 0;
      for (const [k, p] of shown.entries()) if (p && !keep.has(p)) { shown[k] = null; at.fill(0, k * each * 3, (k + 1) * each * 3); changed++; }
      let painted = 0;
      for (const p of wanted) {
        if (has.has(p)) continue;
        if (painted >= 3) break;
        const k = shown.indexOf(null);
        shown[k] = p; paint(renderer, p, k); build(p, k);
        painted++; changed++;
      }
      settled = painted < 3;
      if (changed) for (const a of Object.values(g.attributes)) (a as THREE.BufferAttribute).needsUpdate = true;
    },
    /** The plates that are up, for tests. */
    up: () => shown.filter((p): p is Plate => Boolean(p)),
    dispose() { mesh.removeFromParent(); g.dispose(); mesh.material.dispose(); sheet.dispose(); page.dispose(); },
  };
}
