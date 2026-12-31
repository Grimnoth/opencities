import * as THREE from "three";
import { bloom } from "./bloom.ts";
import { pairs, rollOf } from "./facades.ts";
import { footing, type Ground } from "./hills.ts";
import type { Rows } from "./squares.ts";

/**
 * Christmas lights, for places that have a `christmas.json`. They come out at night, from the first day to the last one that the file gives: along the eaves of homes, on trees, hedges and lamp posts, and wherever the file hangs a string.
 * Which home is lit, and in which colors, is made up. Trees are lit in their own shader, in shaders.ts.
 */
export type Christmas = {
  /** The first and the last day they are on, as "11-20". */ from: string; to: string;
  by: string; sources: string[]; notes: string;
  /** Strings of bulbs that someone hung on purpose: latitude, longitude and meters above the ground at each point. `every` is how far apart the bulbs are. */
  strings?: { line: [lat: number, lon: number, up: number][]; kind: Kind; every?: number }[];
  /** Tall trees made of light, with a star on top: where, and how high in meters. */
  trees?: { at: [lat: number, lon: number]; high: number; kind: Kind }[];
  /** Everything within this many meters of a spot is lit: every tree and lamp post. */
  center?: { at: [lat: number, lon: number]; within: number };
};
const WARM = "#ffb45c", GOLD = "#ff9a2e", WHITE = "#e8f0ff", ICE = "#9fd0ff", RED = "#ff2a22", GREEN = "#1fe05a", BLUE = "#2f6bff", PURPLE = "#a64dff", PINK = "#ff4fa8";
/** The colors of a string, in turn. */
export const KINDS = { warm: [WARM], gold: [GOLD], white: [WHITE], blue: [BLUE], red: [RED], green: [GREEN], purple: [PURPLE], ice: [ICE, WHITE], candy: [RED, WHITE], holly: [RED, GREEN], multi: [RED, GREEN, BLUE, GOLD, PINK, WARM] } as const;
export type Kind = keyof typeof KINDS;
const NAMES = Object.keys(KINDS) as Kind[], ROWS = 6;
/** What people hang on their homes, the most common first. */
const HOMES: [Kind, number][] = [["warm", 0.34], ["multi", 0.25], ["white", 0.12], ["holly", 0.08], ["ice", 0.07], ["candy", 0.05], ["blue", 0.05], ["purple", 0.02], ["green", 0.02]];
const kindFor = (roll: number): Kind => { let sum = 0; for (const [k, share] of HOMES) if ((sum += share) > roll) return k; return "warm"; };

/** A string from one spot to the next: east, up and south of both ends, then which colors it has, how far apart its bulbs are, and a number that starts its pattern. */
const LONG = 9;

const stringVertex = /* glsl */ `
  attribute vec3 aFrom; attribute vec3 aTo; attribute vec3 aHow;
  uniform vec2 uView; uniform float uFar;
  varying vec2 vAt; varying float vLong; flat varying vec3 vHow; varying float vPx; varying float vFade; varying float vSize;
  void main() {
    vec4 a = modelViewMatrix * vec4(aFrom, 1.0), b = modelViewMatrix * vec4(aTo, 1.0);
    vec4 p = projectionMatrix * a, q = projectionMatrix * b;
    float t = position.x * 0.5 + 0.5, far = max(1.0, -mix(a.z, b.z, t));
    vLong = distance(aFrom, aTo); vHow = aHow;
    // Behind the eye there is nothing to draw.
    if (a.z > -0.3 || b.z > -0.3) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec2 along = (q.xy / q.w - p.xy / p.w) * uView; along = length(along) > 0.001 ? normalize(along) : vec2(1.0, 0.0);
    // A bulb and its glow are small beside someone, larger from the air, and never thinner than two pixels.
    float meter = projectionMatrix[1][1] * uView.y / far, wide; vSize = mix(0.055, 0.27, smoothstep(5.0, 110.0, far)); wide = max(vSize * meter, 1.35);
    vPx = 1.0 / meter;
    vec4 at = mix(p, q, t);
    vec2 side = vec2(-along.y, along.x) * position.y * wide + along * position.x * wide;
    at.xy += side / uView * at.w;
    at.z -= 0.00004 * at.w;
    vAt = vec2(t * vLong + position.x * wide / meter, position.y);
    // Farther than its own width can show, a string is drawn too wide, so it gives less light. Otherwise thousands of them add up to a white band at the horizon.
    // Seen from low down, rows and rows of them stand behind each other.
    float steep = abs(cameraPosition.y - aFrom.y) / far, stack = mix(1.0, mix(0.16, 1.0, smoothstep(0.06, 0.42, steep)), smoothstep(700.0, 2400.0, far));
    vFade = (1.0 - smoothstep(uFar * 0.7, uFar * 1.9, far)) * stack * mix(0.40 * exp(-far / 1500.0) + 0.045, 1.0, clamp(vSize * meter / wide * 1.15, 0.0, 1.0));
    gl_Position = at;
  }
`;
const palette = /* glsl */ `
  uniform sampler2D uHues;
  vec3 hue(float kind, float i) { return texture2D(uHues, vec2((mod(i, 6.0) + 0.5) / 6.0, (kind + 0.5) / ${NAMES.length}.0)).rgb; }
  float spark(float n) { return fract(sin(n * 12.9898 + 4.1) * 43758.5453); }
`;
const stringFragment = /* glsl */ `
  ${palette}
  uniform float uFestive; uniform float uTime;
  varying vec2 vAt; varying float vLong; flat varying vec3 vHow; varying float vPx; varying float vFade; varying float vSize;
  void main() {
    float step0 = vHow.y, i = floor(vAt.x / step0), one = i + vHow.z, x = (fract(vAt.x / step0) - 0.5) * step0;
    // From far away single bulbs run together into a line.
    float near = 1.0 - smoothstep(step0 * 0.22, step0 * 0.6, vPx), wire = exp(-vAt.y * vAt.y * 3.0);
    vec3 color = hue(vHow.x, one), all = (hue(vHow.x, one * 0.5) + hue(vHow.x, one + 1.0) + hue(vHow.x, one + 2.0)) / 3.0;
    all = mix(all, color, 0.8);
    float d = length(vec2(x / max(vSize, vPx * 1.35), vAt.y)), glow = exp(-d * d * 5.5), core = smoothstep(0.42, 0.12, d), thread = near * smoothstep(0.16, 0.0, abs(vAt.y)) * smoothstep(0.03, 0.012, vPx) * 0.05;
    float blink = 0.80 + 0.20 * sin(uTime * (1.2 + 2.0 * spark(one)) + spark(one + 3.0) * 40.0);
    vec3 c = mix(all * wire * 0.9, (color * glow * 1.9 + (color * 0.55 + 0.45) * core * 1.15) * blink, near);
    gl_FragColor = vec4((c + thread) * uFestive * vFade, 1.0);
  }
`;
const glowVertex = /* glsl */ `
  attribute vec3 aLook;
  uniform float uScale; uniform float uFar; uniform float uDusk; varying float vMuch; flat varying vec2 vKind;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = max(1.0, -mv.z);
    vKind = aLook.xy; vMuch = (1.0 - smoothstep(uFar * 0.6, uFar * 1.8, d)) * smoothstep(4.0, 30.0, d) * mix(0.06, 1.0, exp(-d / 1000.0));
    gl_PointSize = clamp(aLook.z * uScale / d, 0.0, 420.0);
    gl_Position = projectionMatrix * mv; gl_Position.z -= 0.0004 * gl_Position.w;
  }
`;
const glowFragment = /* glsl */ `
  ${palette}
  uniform float uFestive; varying float vMuch; flat varying vec2 vKind;
  void main() {
    vec2 p = gl_PointCoord - 0.5; float d = length(p) * 2.0, r = length(vec2(p.x, p.y * 1.5)) * 2.0;
    vec3 c = hue(vKind.x, floor(vKind.y * 6.0));
    gl_FragColor = vec4(c * pow(max(0.0, 1.0 - r), 1.7) * 0.34 * uFestive * vMuch, 1.0);
  }
`;
/** A snowflake or a star of light on a lamp post, drawn on a point. */
const flakeVertex = /* glsl */ `
  attribute vec3 aLook;
  uniform float uScale; uniform float uFar; varying float vMuch; flat varying vec3 vLook; varying float vPx;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = max(1.0, -mv.z), px = aLook.z * uScale / d;
    vLook = aLook; vPx = px; vMuch = 1.0 - smoothstep(uFar * 0.35, uFar, d);
    gl_PointSize = clamp(px, 2.5, 300.0);
    gl_Position = projectionMatrix * mv;
  }
`;
const flakeFragment = /* glsl */ `
  ${palette}
  uniform float uFestive; uniform float uTime; varying float vMuch; flat varying vec3 vLook; varying float vPx;
  void main() {
    vec2 p = (gl_PointCoord - 0.5) * 2.0; float r = length(p), glow = pow(max(0.0, 1.0 - r), 2.0) * 0.45, line = 0.0;
    if (vPx > 9.0) {
      float turn = 1.0471976, a = atan(p.y, p.x) + 0.5235988, k = mod(a, turn) - turn * 0.5; vec2 q = vec2(cos(k), sin(k)) * r; q.y = abs(q.y);
      float w = max(0.035, 1.6 / vPx);
      line = smoothstep(w, w * 0.4, q.y) * step(q.x, 0.86);
      for (int i = 0; i < 3; i++) { float at = 0.28 + 0.2 * float(i), len = 0.26 - 0.05 * float(i); vec2 b = q - vec2(at, 0.0); float along = dot(b, vec2(0.5, 0.866)), off = abs(dot(b, vec2(-0.866, 0.5))); line = max(line, smoothstep(w, w * 0.4, off) * step(0.0, along) * step(along, len)); }
    } else glow = pow(max(0.0, 1.0 - r), 1.2) * 0.9;
    vec3 c = hue(vLook.x, vLook.y);
    gl_FragColor = vec4((c * glow + (c * 0.5 + 0.5) * line) * uFestive * vMuch * (0.86 + 0.14 * sin(uTime * 1.7 + vLook.y * 9.0)), 1.0);
  }
`;

type Shared = Record<"uFestive" | "uFar" | "uTime" | "uScale", THREE.IUniform<number>>;

/** `squares` gives what stands on each square of the map, and `posts` the street lamps: east, up, south and the street's width. */
export function festive(plan: Christmas, center: readonly [number, number], ground: Ground, shared: Shared, city: { squares: () => Iterable<Rows>; posts: readonly (readonly [number, number, number, number])[]; roads: readonly number[][]; small: boolean }) {
  const group = new THREE.Group(), own: { dispose(): void }[] = [], view = { value: new THREE.Vector2(1, 1) }, lens = bloom(true);
  group.visible = false;
  // One row of colors for each kind.
  const hues = new Uint8Array(NAMES.length * ROWS * 4);
  NAMES.forEach((name, j) => { for (let i = 0; i < ROWS; i++) { const c = new THREE.Color(KINDS[name][i % KINDS[name].length]); hues.set([c.r * 255, c.g * 255, c.b * 255, 255], (j * ROWS + i) * 4); } });
  const sheet = new THREE.DataTexture(hues, ROWS, NAMES.length); sheet.needsUpdate = true; own.push(sheet);
  const uniforms = { ...shared, uView: view, uHues: { value: sheet } }, additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const stringInk = new THREE.ShaderMaterial({ ...additive, uniforms, vertexShader: stringVertex, fragmentShader: stringFragment }), glowInk = new THREE.ShaderMaterial({ ...additive, uniforms, vertexShader: glowVertex, fragmentShader: glowFragment }), flakeInk = new THREE.ShaderMaterial({ ...additive, uniforms, vertexShader: flakeVertex, fragmentShader: flakeFragment });
  own.push(stringInk, glowInk, flakeInk);
  const quad = new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3), order = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1);

  /** What hangs on one part of the map. Each part shows as soon as it is ready. */
  type Cell = { strings: number[]; glows: number[]; looks: number[]; box: THREE.Box3 };
  const fresh = (): Cell => ({ strings: [], glows: [], looks: [], box: new THREE.Box3() }), point = new THREE.Vector3();
  let cell = fresh();
  const hang = (a: readonly [number, number, number], b: readonly [number, number, number], kind: Kind, every: number, from = 0) => { cell.strings.push(...a, ...b, NAMES.indexOf(kind), every, from); cell.box.expandByPoint(point.set(...a)).expandByPoint(point.set(...b)); };
  const shine = (x: number, y: number, z: number, kind: Kind, wide: number, which = 0) => { cell.glows.push(x, y, z); cell.looks.push(NAMES.indexOf(kind), which, wide); cell.box.expandByPoint(point.set(x, y, z)); };
  const show = () => {
    const c = cell; cell = fresh(); if (c.box.isEmpty()) return;
    const sphere = c.box.getBoundingSphere(new THREE.Sphere()); sphere.radius += 20;
    if (c.strings.length) {
      const data = new THREE.InstancedInterleavedBuffer(new Float32Array(c.strings), LONG), g = new THREE.InstancedBufferGeometry(); g.setIndex(order); g.setAttribute("position", quad);
      g.setAttribute("aFrom", new THREE.InterleavedBufferAttribute(data, 3, 0)); g.setAttribute("aTo", new THREE.InterleavedBufferAttribute(data, 3, 3)); g.setAttribute("aHow", new THREE.InterleavedBufferAttribute(data, 3, 6)); g.instanceCount = c.strings.length / LONG; g.boundingSphere = sphere; own.push(g);
      const m = new THREE.Mesh(g, stringInk); m.renderOrder = 23; m.userData.at = sphere.center; group.add(m);
    }
    if (c.glows.length) { const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(c.glows, 3)); g.setAttribute("aLook", new THREE.Float32BufferAttribute(c.looks, 3)); g.boundingSphere = sphere; own.push(g); const p = new THREE.Points(g, glowInk); p.renderOrder = 22; p.userData.at = sphere.center; group.add(p); }
  };

  /** Lights along the top of a building's walls. Homes choose their own colors, shops are warm, and a few towers wear a crown. */
  const dress = (ring: THREE.Vector2[], eaves: number, foot: number, index: number, home: boolean) => {
    const roll = rollOf(index, 61); if (roll > (home ? 0.9 : 0.72)) return;
    const kind = home ? kindFor(rollOf(index, 62)) : (["warm", "warm", "white", "holly", "multi"] as const)[Math.floor(rollOf(index, 62) * 5)], y = foot + eaves + 0.02, every = home ? 0.42 : 0.7, start = Math.floor(rollOf(index, 63) * 60);
    let along = start, x = 0, z = 0; const n = ring.length;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % n], len = a.distanceTo(b); x += a.x / n; z -= a.y / n;
      if (len < 0.7) return;
      const o = [(b.y - a.y) / len * 0.12, -(b.x - a.x) / len * 0.12];
      hang([a.x + o[0], y, -(a.y + o[1])], [b.x + o[0], y, -(b.y + o[1])], kind, every, along); along += Math.round(len / every);
    });
    const around = Math.sqrt(Math.abs(THREE.ShapeUtils.area(ring)));
    shine(x, foot + eaves * 0.45, z, kind, Math.min(60, around * 2.3 + 7), rollOf(index, 64));
  };
  /** A tall building: lights along its roofline, a second line below, and often down its corners. */
  const crown = (ring: THREE.Vector2[], top: number, base: number, index: number) => {
    const roll = rollOf(index, 71); if (roll > 0.86) return;
    const kind = (["warm", "white", "holly", "candy", "red", "green", "ice", "multi", "gold"] as const)[Math.floor(rollOf(index, 72) * 9)], every = 0.9, n = ring.length, lines = roll < 0.5 ? [0, 3.4] : [0];
    let x = 0, z = 0;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % n], before = ring[(i + n - 1) % n], len = a.distanceTo(b); x += a.x / n; z -= a.y / n; if (len < 0.8) return;
      const ox = ((b.y - a.y) / len) * 0.2, oy = (-(b.x - a.x) / len) * 0.2;
      for (const down of lines) hang([a.x + ox, top - down, -(a.y + oy)], [b.x + ox, top - down, -(b.y + oy)], kind, every, i * 3);
      // Only real corners, not the many short sides of a curve.
      const p = a.clone().sub(before), q = b.clone().sub(a), sharp = Math.abs(p.cross(q)) / (p.length() * q.length() || 1);
      if (roll < 0.4 && sharp > 0.5 && len > 6 && p.length() > 6) for (let y = base; y < top - 1; y += 24) hang([a.x + ox, y, -(a.y + oy)], [a.x + ox, Math.min(top, y + 24), -(a.y + oy)], kind, every, i);
    });
    shine(x, top, z, kind, Math.min(90, Math.sqrt(Math.abs(THREE.ShapeUtils.area(ring))) * 2.2), rollOf(index, 73));
  };
  const steps: (() => void)[] = [];
  let begun = false;
  const seen = new THREE.Vector3();
  const stars: number[] = [], starLooks: number[] = [];
  const plot = () => {
    // The blocks around the view come first.
    const whereOf = (r: Rows) => { const q = r.b[0]?.slice(3, 5) ?? r.t[0]?.slice(10, 12) ?? [0, 0]; return Math.hypot((q[0] as number) / 2 - seen.x, -(q[1] as number) / 2 - seen.z); };
    for (const rows of [...city.squares()].sort((a, b) => whereOf(a) - whereOf(b))) {
      // A phone has less memory, so it hangs only what is around the view.
      if (city.small && whereOf(rows) > 2600) continue;
      const list = rows.b;
      for (let from = 0; from < list.length; from += 400) steps.push(() => { for (const [n, , height, ...flat] of list.slice(from, from + 400)) { const ring = pairs(flat), under = footing(ground, ring), h = height / 2 + under.rise; if (h < 26) dress(ring, h, under.foot, n, h < 9); else crown(ring, under.foot + h, under.foot + 5, n); } });
      const homes = new Map<number, Rows["t"]>(); for (const p of rows.t) { const g = homes.get(p[8]); if (g) g.push(p); else homes.set(p[8], [p]); }
      const all = [...homes];
      for (let from = 0; from < all.length; from += 250) steps.push(() => {
        for (const [number, parts] of all.slice(from, from + 250)) {
          // Nobody hangs lights on a lone hut without windows.
          if (parts[0][5] === 3) continue;
          const rings = parts.map((p) => pairs(p.slice(10) as number[])), under = footing(ground, rings.flat()), main = parts.length > 1 ? 1 : 0;
          parts.forEach((p, i) => {
            if (i < main) return;
            const ring = rings[i], eaves = (p[0] - p[3]) / 2 + under.rise;
            dress(ring, eaves, under.foot, number, true);
            // The slopes of a gable, on every third home.
            if (p[2] === 3 && rollOf(number, 61) < 0.62) {
              const long = [0, 1, 2, 3].map((k) => ring[k].distanceTo(ring[(k + 1) % 4])), e = long[0] < long[1] ? 0 : 1, kind = kindFor(rollOf(number, 62)), top = p[0] / 2 + under.rise + under.foot, y = eaves + under.foot;
              for (const k of [e, e + 2]) { const a = ring[k % 4], b = ring[(k + 1) % 4], m = a.clone().lerp(b, 0.5); hang([a.x, y, -a.y], [m.x, top, -m.y], kind, 0.42); hang([m.x, top, -m.y], [b.x, y, -b.y], kind, 0.42); }
            }
          });
        }
      });
      // Buildings that the map knows in sections wear their lights on the highest one.
      const whole = new Map<number, Rows["p"]>(); for (const p of rows.p) { const g = whole.get(p[8]); if (g) g.push(p); else whole.set(p[8], [p]); }
      steps.push(() => { for (const [number, parts] of whole) {
        const under = footing(ground, parts.filter((p) => !p[1]).flatMap((p) => pairs(p.slice(10) as number[])).concat(pairs(parts[0].slice(10) as number[])));
        for (const p of [...parts].sort((a, b) => b[0] - a[0]).slice(0, 3)) { const ring = pairs(p.slice(10) as number[]), top = (p[0] - p[3]) / 2 + under.rise; if (Math.abs(THREE.ShapeUtils.area(ring)) < 60) continue; if (top < 26) dress(ring, top, under.foot, number, top < 9); else crown(ring, under.foot + top, under.foot + (p[1] ? p[1] / 2 : 5), number); }
      } });
      steps.push(show);
    }
    // Garlands hang across the streets in the middle of town, with a star in the middle of each.
    if (plan.center) steps.push(() => {
      const [cx, cz] = spot(plan.center!.at), reach = plan.center!.within; let nth = 0;
      for (const [wide, ...flat] of city.roads) {
        if (wide < 7) continue;
        const line = pairs(flat); let next = 22;
        for (let i = 0; i + 1 < line.length; i++) {
          const a = line[i], b = line[i + 1], long = a.distanceTo(b); if (long < 0.5) continue; const d = b.clone().sub(a).divideScalar(long);
          for (; next < long; next += 46) {
            const m = a.clone().addScaledVector(d, next); if (Math.hypot(m.x - cx, -m.y - cz) > reach) continue;
            const half = wide * 0.5 + 3.5, kind = (["warm", "white", "holly", "gold"] as const)[nth++ % 4], foot = ground(m.x, -m.y), at = (k: number) => { const u = k / 8, v = (u - 0.5) * 2; return [m.x - d.y * half * v, foot + 8.2 + 1.5 * v * v, -(m.y + d.x * half * v)] as const; };
            for (let k = 0; k < 8; k++) hang(at(k), at(k + 1), kind, 0.36, k * 5);
            stars.push(m.x, foot + 7.7, -m.y); starLooks.push(NAMES.indexOf(kind === "holly" ? "red" : kind === "warm" ? "gold" : kind), nth % 6, 3.4);
          }
          next -= long;
        }
      }
      show();
    });
    // Snowflakes and stars on the lamp posts of main streets, and of every street near the middle of town.
    const from = plan.center && spot(plan.center.at), flakes = stars, looks = starLooks;
    steps.push(() => {
      city.posts.forEach(([x, y, z, wide], i) => {
        const near = from && Math.hypot(x - from[0], z - from[1]) < plan.center!.within; if (!near && wide < 11 && i % 3) return;
        const kind = near ? (["white", "warm", "ice", "red"] as const)[i % 4] : (["warm", "white", "red", "green", "blue"] as const)[i % 5];
        flakes.push(x, y - 2.2, z); looks.push(NAMES.indexOf(kind), i % 6, near ? 2.6 : 2.1);
        if (near) shine(x, y - 5, z, kind, 16);
      });
      const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(flakes, 3)); g.setAttribute("aLook", new THREE.Float32BufferAttribute(looks, 3)); own.push(g);
      const p = new THREE.Points(g, flakeInk); p.frustumCulled = false; p.renderOrder = 24; group.add(p);
    });
    for (const s of plan.strings ?? []) steps.push(() => {
      const line = s.line.map(([lat, lon, up]) => { const [x, z] = spot([lat, lon]); return [x, ground(x, z) + up, z] as const; }); let along = 0;
      for (let i = 0; i + 1 < line.length; i++) { hang(line[i], line[i + 1], s.kind, s.every ?? 0.45, along); along += Math.round(Math.hypot(...[0, 1, 2].map((k) => line[i + 1][k] - line[i][k])) / (s.every ?? 0.45)); }
      // A long string lights the snow under it. Small figures and lanterns don't, or many of them together burn out.
      let run = 0; for (let i = 0; i + 1 < line.length; i++) run += Math.hypot(...[0, 1, 2].map((k) => line[i + 1][k] - line[i][k]));
      const m = line[line.length >> 1]; if (run > 7) shine(m[0], m[1] * 0.5 + ground(m[0], m[2]) * 0.5, m[2], s.kind, 11);
    });
    for (const t of plan.trees ?? []) steps.push(() => {
      const [x, z] = spot(t.at), foot = ground(x, z), H = t.high, R = H * 0.27, turns = Math.round(H * 1.1), parts = turns * 14, at = (i: number) => { const u = i / parts, r = R * (1 - u) + 0.1, a = u * turns * Math.PI * 2; return [x + r * Math.cos(a), foot + H * (0.06 + 0.92 * u), z + r * Math.sin(a)] as const; };
      for (let i = 0; i < parts; i++) hang(at(i), at(i + 1), t.kind, 0.42, i * 3);
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; hang([x + R * Math.cos(a), foot + H * 0.05, z + R * Math.sin(a)], [x, foot + H, z], t.kind === "warm" ? "gold" : "warm", 0.6, k); }
      for (let k = 0; k < 5; k++) { const p = (j: number, r: number) => { const a = Math.PI / 2 + (j / 10) * Math.PI * 2; return [x + r * Math.cos(a), foot + H * 1.05 + r * Math.sin(a), z] as const; }, r = H * 0.055; hang(p(k * 2, r), p(k * 2 + 4, r), "gold", 0.16); }
      shine(x, foot + H * 0.4, z, t.kind, H * 2.4); shine(x, foot + H * 1.05, z, "gold", H * 0.6);
    });
    steps.push(show);
  };
  const wide = 111320 * Math.cos((center[0] * Math.PI) / 180), spot = ([lat, lon]: readonly [number, number]): [number, number] => [(lon - center[1]) * wide, -(lat - center[0]) * 111320];
  const size = new THREE.Vector2();
  return {
    group,
    /** How much is lit, from 0 to 1. It hangs the lights the first time, a few milliseconds at a time. */
    glow(much: number) {
      if (much > 0.01 && !begun) { begun = true; plot(); }
      for (const end = performance.now() + 9; steps.length && performance.now() < end;) steps.shift()!();
      group.visible = much > 0.01;
    },
    ready: () => begun && !steps.length,
    /** Far squares are left out on a phone. */
    follow(eye: THREE.Vector3, target = eye) { if (!begun) seen.copy(target); if (city.small) for (const o of group.children) if (o.userData.at) o.visible = eye.distanceTo(o.userData.at) < 2600; },
    before(renderer: THREE.WebGLRenderer) { renderer.getDrawingBufferSize(size); view.value.copy(size).multiplyScalar(0.5); },
    finish(renderer: THREE.WebGLRenderer) { const much = shared.uFestive.value; if (much > 0.02 && lens.ready(renderer)) lens.over(renderer, much); },
    dispose() { for (const o of own) o.dispose(); lens.dispose(); group.removeFromParent(); },
  };
}
