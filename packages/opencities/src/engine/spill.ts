import * as THREE from "three";
import { aside } from "./aside.ts";

/**
 * Light from lit windows on whatever is in front of them. Nobody could afford a lamp for each window, so the light is drawn once, from straight above, into two small pictures:
 * a sharp one around the middle of the view, where each shop window has its own pool, and a wide one for the view from the air.
 * The ground, the walls across the street, trees and cars each look up their spot there. The pictures are drawn again only after dark, when the view has moved on or a building changed.
 */

/** Which rooms have a light on. The walls and the light in front of them share this, so a pool always lies under a lit window. Needs `hash`. */
export const rooms = /* glsl */ `
  /** Taller buildings have a higher ground floor. The rest divides into whole floors under the parapet: x is the height of the ground floor, y the span of the others, z how many there are. */
  vec3 floorsOf(float tall) {
    float base = tall > 12.0 ? 4.6 : 0.0, span = max(2.6, tall - base - (tall > 7.0 ? 1.2 : 0.3));
    return vec3(base, span, max(1.0, floor(span / 3.5 + 0.5)));
  }
  /** Some buildings are busier than others. */
  float busyOf(float seed) { return 0.12 + 0.4 * hash(vec3(seed, 3.3, 7.7)); }
  /** One room, or one patch of rooms from farther away, by its column and floor. Some floors are empty. */
  float litRoom(vec2 room, float seed, float busy) {
    float share = busy * (hash(vec3(room.y, seed, 1.1)) > 0.3 ? 1.25 : 0.4);
    return step(1.0 - share, hash(vec3(room.yx, seed + 3.0))) * (0.55 + 0.45 * hash(vec3(room, seed)));
  }
  /** One shop window or lobby, two bays wide. */
  float litShop(float bay, float seed) { return 0.3 + 0.6 * hash(vec3(floor(bay * 0.5), seed, 2.0)); }
  vec3 lampColor(float seed) { float warm = hash(vec3(seed, 2.9, 5.1)); return mix(vec3(1.0, 0.72, 0.40), vec3(0.86, 0.90, 0.92), warm * warm); }
`;

/** What a surface needs to look up the light on it. Comes after `fog`, which has uNight. */
export const spill = /* glsl */ `
  uniform sampler2D uSpillNear; uniform sampler2D uSpillFar; uniform vec4 uSpillNearAt; uniform vec4 uSpillFarAt; // the middle of each picture, half its width, and how much it counts
  float spillShare = 0.0; // how much of the light on the last spot comes from the pictures
  /** Light from windows that falls on a spot, seen from above. */
  vec3 spilled(vec2 p) {
    spillShare = 0.0;
    if (uNight < 0.02 || uSpillFarAt.w <= 0.0) return vec3(0.0);
    vec2 a = (p - uSpillNearAt.xy) / uSpillNearAt.z, b = (p - uSpillFarAt.xy) / uSpillFarAt.z;
    float near = uSpillNearAt.w * (1.0 - smoothstep(0.78, 0.97, max(abs(a.x), abs(a.y)))), far = uSpillFarAt.w * (1.0 - smoothstep(0.75, 0.98, max(abs(b.x), abs(b.y))));
    spillShare = mix(far, 1.0, near);
    vec3 c = vec3(0.0);
    if (near < 1.0 && far > 0.0) c = textureLod(uSpillFar, b * 0.5 + 0.5, 0.0).rgb * far;
    if (near > 0.0) c = mix(c, textureLod(uSpillNear, a * 0.5 + 0.5, 0.0).rgb, near);
    return c * uNight * 3.0;
  }
  /** The even glow of street lamps, right after 'spilled': faint where the pictures have a pool for each lamp, and all of it beyond them, so a city has no bright middle. */
  vec3 lampGlow(vec3 faint, vec3 whole) { return mix(whole, faint, spillShare) * uNight; }
  /** The same on something upright that faces n, by how far up it is: the light in front of it, fainter higher up. */
  vec3 spilledOn(vec3 at, vec3 n, float up) { return spilled(at.xz + n.xz * 2.0) * exp(-max(up, 0.0) / 8.0) * mix(0.62, 1.0, max(n.y, 0.0)); }
`;

const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
blank.needsUpdate = true;
/** Every material of a city shares these. Until the first night they are empty and count for nothing. */
export const spillUniforms = () => ({ uSpillNear: { value: blank as THREE.Texture }, uSpillFar: { value: blank as THREE.Texture }, uSpillNearAt: { value: new THREE.Vector4(0, 0, 1, 0) }, uSpillFarAt: { value: new THREE.Vector4(0, 0, 1, 0) } });

/** How high street lamps hang, and how far their light reaches on the ground, in meters. */
export const LAMP = 8;
const POOL = 9;

/** Folds each wall down onto the ground in front of it, as a strip that is as bright as its lowest windows. Roofs are black and lie above, so a wall between two houses gives no light. */
const stripVertex = /* glsl */ `
  attribute vec2 aWall; attribute vec4 aTurn; attribute vec2 aLow;
  uniform vec4 uAt; uniform float uWide; // the middle and half the width of the picture, then the width of a strip
  varying float vBay; flat varying vec3 vAbout;
  void main() {
    float both = floor(aTurn.w * 32767.0 + 0.5), facade = both - floor(both / 8.0) * 8.0;
    vec3 p = position;
    vBay = aWall.x; vAbout = vec3(aLow.x, facade, aLow.y);
    if (aWall.y < 0.0) vAbout.y = 9.0;
    else {
      // A section that starts higher up folds to nothing.
      p.xz += normalize(aTurn.xz + 1e-6) * uWide * clamp(aWall.y / 3.0, 0.0, 1.0);
      p.y -= aWall.y - 0.5;
    }
    gl_Position = vec4((p.xz - uAt.xy) / uAt.z, clamp(-p.y / 9000.0, -1.0, 1.0), 1.0);
  }
`;
const stripFragment = /* glsl */ `
  uniform float uShare; uniform float uHours;
  varying float vBay; flat varying vec3 vAbout;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  ${rooms}
  void main() {
    float seed = vAbout.x, facade = vAbout.y;
    // Plain walls, and roofs, which only hide what lies under them.
    if (facade > 3.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    vec3 floors = floorsOf(vAbout.z);
    float busy = busyOf(seed), blur = smoothstep(0.4, 1.0, fwidth(vBay)), glass = facade < 0.5 ? 0.3 : facade < 1.5 ? 0.9 : 0.55, sum = 0.0;
    if (floors.x > 0.0) sum = mix(litShop(vBay, seed), 0.6, blur) * (1.0 - 0.6 * uHours);
    // Higher windows light the street less.
    for (int i = 0; i < 3; i++) {
      if (float(i) >= floors.z) break;
      float up = (floors.x + (float(i) + 0.5) * floors.y / floors.z) / 4.5;
      sum += mix(litRoom(vec2(floor(vBay), float(i)), seed, busy), busy * 0.75, blur) * glass * 1.5 / (1.0 + up * up);
    }
    vec3 color = lampColor(seed);
    // On stone and asphalt lamplight looks deeper than the lamp itself.
    gl_FragColor = vec4(color * color * min(sum, 1.0) * uShare, 1.0);
  }
`;
/** The pool of light under each street lamp. A roof above it hides it, like any other light. */
const poolVertex = /* glsl */ `
  uniform vec4 uAt; uniform float uSize;
  void main() {
    vec2 at = (position.xz - uAt.xy) / uAt.z;
    // A lamp that is put away hangs far below the ground.
    gl_Position = position.y < -800.0 || max(abs(at.x), abs(at.y)) > 1.0 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(at, clamp(-(position.y - ${LAMP}.0) / 9000.0, -1.0, 1.0), 1.0);
    gl_PointSize = uSize;
  }
`;
const poolFragment = /* glsl */ `
  uniform float uShare;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - d * d);
    gl_FragColor = vec4(vec3(0.62, 0.36, 0.15) * a * a * uShare, 1.0);
  }
`;
const blurVertex = `varying vec2 vAt; void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
/** A soft edge in one direction. Each look between two points takes both, so half as many are enough. */
const blurFragment = /* glsl */ `
  uniform sampler2D uFrom; uniform vec2 uStep; uniform float uSoft; uniform float uMuch; varying vec2 vAt;
  void main() {
    vec3 sum = texture2D(uFrom, vAt).rgb; float all = 1.0;
    for (int i = 0; i < 14; i++) {
      float a = float(i) * 2.0 + 1.0;
      if (a > uSoft * 2.6) break;
      float p = exp(-a * a / (2.0 * uSoft * uSoft)), q = exp(-(a + 1.0) * (a + 1.0) / (2.0 * uSoft * uSoft)), both = p + q;
      vec2 off = uStep * (a + q / both);
      sum += (texture2D(uFrom, vAt + off).rgb + texture2D(uFrom, vAt - off).rgb) * both; all += both * 2.0;
    }
    gl_FragColor = vec4(sum / all * uMuch, 1.0);
  }
`;

/** How wide the strip of light in front of a wall is before it is softened, in meters. */
const STRIP = 2.5;
/** How soft the light is, in meters, and how much of each there is: a bright pool by the wall, and a faint glow across the street. */
const SOFT = [[1.7, 1.1], [7, 1.15]] as const;
/** How many triangles are drawn in one frame, so a wide picture never holds up the view. */
const EACH = 400_000, EACH_SMALL = 120_000;
/** How long to wait before a changed building is drawn again, in milliseconds. */
const CALM = 400;

/** A building, or a square of them. */
export type Block = { solid: { geometry: THREE.BufferGeometry }; box: THREE.Box3 };
/** Which blocks give light to a square around a spot. */
export const within = <T extends Block>(blocks: Iterable<T>, x: number, z: number, half: number): T[] => Array.from(blocks).filter(({ box }) => box.max.x > x - half && box.min.x < x + half && box.max.z > z - half && box.min.z < z + half);
/** Whether a picture has to be drawn again: the view moved on by `slack`, or a building changed. */
export const stale = (drawn: { x: number; z: number; version: number } | null, x: number, z: number, version: number, slack: number) => !drawn || drawn.version !== version || Math.max(Math.abs(drawn.x - x), Math.abs(drawn.z - z)) > slack;

type Picture = { size: number; half: number; slack: number; map: "uSpillNear" | "uSpillFar"; at: "uSpillNearAt" | "uSpillFarAt"; drawn: { x: number; z: number; version: number } | null; since: number; job: { x: number; z: number; version: number; fresh: boolean; left: Block[] } | null; targets: THREE.WebGLRenderTarget[] };

export function buildSpill(uniforms: ReturnType<typeof spillUniforms>, uHours: THREE.IUniform<number>, small: boolean, blocks: () => Iterable<Block>, again: () => void, /** Where the street lamps hang. */ lamps?: THREE.BufferGeometry) {
  const pictures: Picture[] = [
    { size: 512, half: 160, slack: 30, map: "uSpillNear", at: "uSpillNearAt", drawn: null, since: 0, job: null, targets: [] },
    { size: small ? 512 : 1024, half: small ? 1100 : 1800, slack: small ? 220 : 360, map: "uSpillFar", at: "uSpillFarAt", drawn: null, since: 0, job: null, targets: [] },
  ];
  const strips = new THREE.ShaderMaterial({ vertexShader: stripVertex, fragmentShader: stripFragment, uniforms: { uAt: { value: new THREE.Vector4() }, uWide: { value: STRIP }, uShare: { value: 1 }, uHours }, side: THREE.DoubleSide });
  const pools = new THREE.ShaderMaterial({ vertexShader: poolVertex, fragmentShader: poolFragment, uniforms: { uAt: strips.uniforms.uAt, uSize: { value: 1 }, uShare: { value: 1 } }, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const lit = lamps && new THREE.Points(lamps, pools);
  if (lit) lit.frustumCulled = false;
  const blurOf = (add: boolean) => new THREE.ShaderMaterial({ vertexShader: blurVertex, fragmentShader: blurFragment, uniforms: { uFrom: { value: null as THREE.Texture | null }, uStep: { value: new THREE.Vector2() }, uSoft: { value: 1 }, uMuch: { value: 1 } }, depthTest: false, depthWrite: false, ...(add && { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }) });
  const soften = blurOf(false), add = blurOf(true);
  const quad = new THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), soften), eye = new THREE.Camera(), black = new THREE.Color(0), was = new THREE.Color();
  quad.frustumCulled = false;
  let version = 0, warm = 0, hours = 0, closed = false;
  const targetOf = (size: number, depthBuffer: boolean) => new THREE.WebGLRenderTarget(size, size, { depthBuffer, generateMipmaps: false });
  /** Asks the graphics chip for the shaders ahead of time, so nobody waits for them. */
  const ready = (renderer: THREE.WebGLRenderer) => {
    if (warm) return warm > 1;
    warm = 1;
    const before = renderer.getRenderTarget(), tiny = targetOf(1, false), only = new THREE.Scene();
    for (const m of [strips, soften, add]) only.add(new THREE.Mesh(quad.geometry, m));
    if (lit) only.add(new THREE.Points(quad.geometry, pools));
    renderer.setRenderTarget(tiny);
    renderer.compileAsync(only, eye).catch(() => {}).then(() => { warm = 2; tiny.dispose(); if (!closed) again(); });
    renderer.setRenderTarget(before);
    return false;
  };
  /** Draws what this frame has room for. The city keeps the last picture until the new one is whole. */
  const work = (renderer: THREE.WebGLRenderer, p: Picture) => {
    const job = p.job!, texel = (2 * p.half) / p.size, standing = new Set(blocks());
    const [raw, half, whole] = p.targets, only = new THREE.Scene();
    const wide = Math.max(STRIP, texel * 1.3);
    strips.uniforms.uAt.value.set(job.x, job.z, p.half, 0); strips.uniforms.uWide.value = wide; strips.uniforms.uShare.value = STRIP / wide;
    for (let room = small ? EACH_SMALL : EACH; job.left.length && room > 0;) {
      const block = job.left.pop()!;
      // It may have been taken down since the last frame.
      if (!standing.has(block)) continue;
      const m = new THREE.Mesh(block.solid.geometry, strips);
      m.frustumCulled = false;
      only.add(m);
      room -= (block.solid.geometry.index?.count ?? 0) / 3;
    }
    renderer.setRenderTarget(raw);
    renderer.render(only, eye);
    if (job.left.length) return;
    if (lit) {
      // A pool smaller than a few cells would flicker, so it is drawn wider and fainter.
      const size = Math.max(3, (2 * POOL) / texel);
      pools.uniforms.uSize.value = size; pools.uniforms.uShare.value = ((2 * POOL) / texel / size) ** 2;
      renderer.render(lit, eye);
    }
    const pass = (m: THREE.ShaderMaterial, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, x: number, y: number, soft: number, much: number) => {
      m.uniforms.uFrom.value = from.texture; m.uniforms.uStep.value.set(x / p.size, y / p.size); m.uniforms.uSoft.value = soft; m.uniforms.uMuch.value = much;
      quad.material = m;
      renderer.setRenderTarget(to);
      renderer.render(quad, eye);
    };
    SOFT.forEach(([soft, much], i) => {
      const cells = Math.max(0.6, soft / texel);
      pass(soften, raw, half, 1, 0, cells, 1);
      pass(i ? add : soften, half, whole, 0, 1, cells, much);
    });
    uniforms[p.map].value = whole.texture;
    uniforms[p.at].value.set(job.x, job.z, p.half, uniforms[p.at].value.w);
    p.drawn = { x: job.x, z: job.z, version: job.version };
    p.since = performance.now();
    p.job = null;
    // Only the finished picture stays in memory. three.js makes the others again when they are next drawn on.
    raw.dispose(); half.dispose();
  };
  return {
    /** A building went up or came down. */
    changed() { version++; },
    /** Before a picture of the city: brings the light around the middle of the view up to date. */
    before(renderer: THREE.WebGLRenderer, night: number, x: number, z: number, distance: number) {
      if (night < 0.02 || closed || !ready(renderer)) return;
      // Made-up shop light steps back once the real opening hours are known.
      if (Math.abs(uHours.value - hours) > 0.2) { hours = uHours.value; version++; }
      const close = 1 - THREE.MathUtils.smoothstep(distance, 350, 600), wide = 1 - THREE.MathUtils.smoothstep(distance, 1500, 3500);
      let busy = false;
      for (const p of pictures) {
        const wanted = p.map === "uSpillFar" ? wide : close;
        if (wanted > 0 && !p.job && stale(p.drawn, x, z, version, p.slack)) {
          const moved = stale(p.drawn, x, z, p.drawn?.version ?? -1, p.slack);
          if (moved || performance.now() - p.since > CALM) {
            // Whole cells, so the light doesn't crawl when the picture moves along.
            const cell = (2 * p.half) / p.size, at = [Math.round(x / cell) * cell, Math.round(z / cell) * cell];
            p.job = { x: at[0], z: at[1], version, fresh: true, left: within(blocks(), at[0], at[1], p.half + 40) };
            if (!p.targets.length) p.targets = [targetOf(p.size, true), targetOf(p.size, false), targetOf(p.size, false)];
          }
          busy = true;
        }
        if (wanted <= 0) p.job = null;
        if (p.job) {
          const target = renderer.getRenderTarget(), auto = renderer.autoClear, alpha = renderer.getClearAlpha();
          renderer.getClearColor(was);
          renderer.autoClear = false;
          renderer.setClearColor(black, 1);
          if (p.job.fresh) { p.job.fresh = false; renderer.setRenderTarget(p.targets[0]); renderer.clear(); }
          aside(renderer, () => work(renderer, p));
          renderer.setRenderTarget(target);
          renderer.setClearColor(was, alpha);
          renderer.autoClear = auto;
          busy = true;
        }
        uniforms[p.at].value.w = p.drawn ? wanted : 0;
      }
      if (busy) again();
    },
    dispose() { closed = true; for (const p of pictures) { for (const t of p.targets) t.dispose(); uniforms[p.map].value = blank; uniforms[p.at].value.w = 0; } for (const m of [strips, pools, soften, add]) m.dispose(); quad.geometry.dispose(); },
  };
}
