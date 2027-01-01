import { fog, sunlight, water } from "./shaders.ts";

/** What the stone, the water and the drops of a splash pool share. uRipple: how the water leans east and south near whoever wades, its foam, and how it bundles light. uPatch: that square's west and north edge, one over its size, and whether it is on. */
const stirred = /* glsl */ `
  uniform float uStorm; uniform float uTime; uniform vec3 uSky;
  ${water}
  uniform sampler2D uRipple; uniform vec4 uPatch;
  vec4 stir(vec2 p) {
    vec2 q = (p - uPatch.xy) * uPatch.z, e = abs(q - 0.5);
    return uPatch.w < 0.5 || max(e.x, e.y) > 0.5 ? vec4(0.0) : texture2D(uRipple, q) * (1.0 - smoothstep(0.42, 0.5, max(e.x, e.y)));
  }
  /** The small waves that wind and pumps keep up everywhere. px: how much water one point of the picture covers. */
  vec2 calm(vec2 p, float px) {
    p += 0.35 * vec2(eddy(p * 0.7 + uTime * 0.13), eddy(p * 0.7 + 40.0 - uTime * 0.11));
    vec2 t = lean(p, vec2(0.83, 0.56), 1.45, 0.020, px) + lean(p, vec2(-0.45, 0.89), 0.92, 0.020, px) + lean(p, vec2(0.97, -0.24), 0.57, 0.018, px);
    t += 0.09 * (vec2(eddy(p * 3.1 + uTime * 0.7), eddy(p * 3.1 + 60.0 - uTime * 0.6)) - 0.5) * (1.0 - smoothstep(0.1, 0.4, px * 3.1));
    return t * (1.0 + 1.5 * uStorm);
  }
`;

/** Floors, edges, seats and steps. aAbout: meters along and across the pool, and what it is, as in pools.ts. aPaint: its color. aDeep: how deep it lies under water, in meters. */
export const stoneVertex = /* glsl */ `
  attribute vec3 aAbout; attribute vec3 aPaint; attribute float aDeep;
  varying vec3 vPos; varying vec3 vN; varying vec3 vAbout; varying vec3 vPaint; varying float vDeep; varying float vDist;
  void main() {
    vPos = position; vN = normal; vAbout = aAbout; vPaint = aPaint; vDeep = aDeep;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
export const stoneFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  ${stirred}
  varying vec3 vPos; varying vec3 vN; varying vec3 vAbout; varying vec3 vPaint; varying float vDeep; varying float vDist;
  float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  /** How much of a point of the picture is joint, w wide, between slabs of this size. */
  float joints(vec2 p, vec2 size, float w, vec2 px) { vec2 q = abs(fract(p / size) - 0.5) * size, f = max(px, 0.004), at = smoothstep(size * 0.5 - w - f, size * 0.5 - w + f, q); return max(at.x, at.y) * clamp(w * 2.0 / max(f.x, f.y), 0.0, 1.0); }
  /** Light that waves bundle into a moving net on the floor. */
  float net(vec2 p) {
    p += 0.25 * vec2(eddy(p * 1.3 + uTime * 0.3), eddy(p * 1.3 + 31.0 - uTime * 0.27));
    float a = 1.0 - abs(eddy(p * 2.3 + uTime * vec2(0.42, 0.31)) * 2.0 - 1.0), b = 1.0 - abs(eddy(p * 3.4 + 17.0 - uTime * vec2(0.37, 0.45)) * 2.0 - 1.0);
    return a * a * a * a * 0.7 + b * b * b * b * b * 0.6 - 0.33;
  }
  void main() {
    vec3 n = normalize(vN), c = vPaint; vec2 at = vAbout.xy, px = fwidth(at); float kind = vAbout.z, wide = max(px.x, px.y), near = 1.0 - smoothstep(40.0, 160.0, vDist), under = step(0.001, vDeep), stars = 0.0;
    vec4 move = vec4(0.0);
    if (under > 0.5) {
      move = stir(vPos.xz);
      // Water bends the light, so the floor seems to sway.
      vec2 tip = (calm(vPos.xz, wide) + move.xy) * near;
      at += tip * (0.35 * min(vDeep, 0.5) + 0.02);
    }
    if (kind < 0.5) {
      // Cut stone: long slabs, each a little different.
      vec2 size = vec2(1.2, 0.6), cell = floor(at / size);
      c *= 1.0 + (dice(cell) - 0.5) * 0.10 * near;
      c *= 1.0 - 0.42 * joints(at, size, 0.006, px);
      c *= 1.0 + (eddy(at * 23.0) - 0.5) * 0.10 * near;
    } else if (kind < 1.5) {
      // Dark granite, with pale bands that run across it at an angle.
      vec2 size = vec2(1.2, 0.6), cell = vec2(floor(at.x / size.x + 0.5 * mod(floor(at.y / size.y), 2.0)), floor(at.y / size.y));
      c *= 1.0 + (dice(cell) - 0.5) * 0.30 * near;
      float slant = at.x * 0.55 + at.y, row = floor(slant / 5.6), on = abs(fract(slant / 5.6) - 0.5) * 5.6, f = max(fwidth(slant), 0.01), cut = step(0.32, dice(vec2(row, floor((at.x - at.y * 0.55) / 9.0))));
      c = mix(c, vec3(0.66, 0.65, 0.62), (1.0 - smoothstep(0.42 - f, 0.42 + f, on)) * cut * 0.75);
      c *= 1.0 - 0.45 * joints(vec2(at.x + 0.6 * mod(floor(at.y / size.y), 2.0), at.y), size, 0.006, px);
      c *= 1.0 + (eddy(at * 31.0) - 0.5) * 0.16 * near;
      // Small lamps in the floor.
      vec2 grid = floor(at / 1.7), spot = grid + 0.2 + 0.6 * vec2(dice(grid), dice(grid + 7.0)), to = (at / 1.7 - spot) * 1.7;
      float lamp = 0.03 + wide * 0.8;
      stars = step(0.35, dice(grid + 3.0)) * (exp(-dot(to, to) / (lamp * lamp)) * clamp(0.0042 / (lamp * lamp), 0.0, 1.0) * 1.7 + 0.10 * exp(-dot(to, to) / 0.09) * near) * (0.75 + 0.25 * sin(uTime * 1.3 + 40.0 * dice(grid + 5.0)));
    } else if (kind < 2.5) { vec2 size = vec2(0.15); c *= 1.0 + (dice(floor(at / size)) - 0.5) * 0.12 * near; c = mix(c, vec3(0.86, 0.92, 0.92), 0.6 * joints(at, size, 0.004, px)); }
    else if (kind < 3.5) { vec2 g = at * 14.0, i = floor(g); vec2 o = fract(g) - 0.5 - 0.25 * vec2(dice(i) - 0.5, dice(i + 9.0) - 0.5); c *= mix(1.0, (0.7 + 0.6 * dice(i + 3.0)) * (1.0 - 0.6 * smoothstep(0.30, 0.5, length(o))), near); }
    // Boards of wood, side by side.
    else if (kind < 4.5) { float w = 0.14, i = floor(at.y / w); c *= 1.0 + (dice(vec2(i, floor(at.x / 3.0 + dice(vec2(i, 2.0))))) - 0.5) * 0.22 * near; c *= 1.0 - 0.5 * joints(at, vec2(3.0, w), 0.006, px); }
    // Grass on a bank.
    else c *= 1.0 + near * (0.34 * (eddy(vPos.xz * 3.1) - 0.5) + 0.26 * (eddy(vPos.xz * 13.0) - 0.5) + 0.22 * (eddy(vPos.xz * 41.0 + vPos.y * 60.0) - 0.5) * (1.0 - smoothstep(0.01, 0.05, wide)));
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.75 * max(n.y, 0.0) * (1.0 - under));
    c *= 1.0 - 0.22 * uStorm * (1.0 - under);
    float sun = 1.0;
    #ifdef PHOTO
    sun = reached(vPos + vec3(0.0, 0.6, 0.0), n);
    #endif
    c *= mix(1.0, clamp(dot(n, uSun) / uSun.y, 0.35, 1.4), 0.7 * (1.0 - uStorm * 0.6));
    if (under > 0.5) {
      c *= 0.66 * mix(vec3(1.0), vec3(0.62, 0.90, 0.98), 1.0 - exp(-1.6 * vDeep));
      float bright = net(vPos.xz) * 0.8 * (1.0 - smoothstep(0.05, 0.3, wide)) - clamp(move.w * 1.1, -1.6, 0.8);
      c *= 1.0 + bright * sun * (1.0 - uStorm) * (1.0 - 0.85 * uDark);
    }
    c = mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - uStorm * 0.8) * (1.0 - sun)) * uGround;
    c += uNight * stars * vec3(0.72, 0.88, 1.0);
    gl_FragColor = vec4(haze(c, vDist, vPos), 1.0);
  }
`;

/** The top of the water: the sky in it, the sun on it, and foam. What lies under it shows through. */
export const waterVertex = /* glsl */ `
  varying vec3 vPos; varying float vDist;
  void main() { vPos = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }
`;
export const waterFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  ${stirred}
  varying vec3 vPos; varying float vDist;
  void main() {
    vec3 eye = normalize(cameraPosition - vPos); float px = length(fwidth(vPos.xz)) * 0.7;
    vec4 move = stir(vPos.xz);
    vec2 tip = calm(vPos.xz, px) + move.xy;
    vec3 n = normalize(vec3(-tip.x, 1.0, -tip.y)), r = reflect(-eye, n); r.y = abs(r.y);
    vec3 sky = mix(mix(uHorizon, uMid, smoothstep(0.0, 0.3, r.y)), uSky, smoothstep(0.25, 0.8, r.y) * (1.0 - uStorm));
    if (uAir > 0.0) sky = mix(sky, film(domeAt(r).rgb * 0.74), 0.84 * uAir);
    float open = 1.0;
    #ifdef PHOTO
    open = reached(vPos + vec3(0.0, 0.6, 0.0), vec3(0.0, 1.0, 0.0));
    #endif
    float edge = 1.0 - max(dot(n, eye), 0.0), much = 0.05 + 0.80 * edge * edge * edge * edge;
    float glint = pow(max(dot(r, uDisc), 0.0), mix(520.0, 90.0, smoothstep(0.02, 0.6, px))) * mix(1.6, 0.2, smoothstep(0.02, 0.6, px)) * open * (1.0 - uStorm);
    if (glint > 0.002 && uAir > 0.0) glint *= mix(1.0, sqrt(clamp(domeAt(uDisc).a, 0.0, 1.0)), uAir);
    // Foam breaks up into bubbles as it fades.
    float bubbles = eddy(vPos.xz * 26.0 + uTime * 0.9) * 0.6 + eddy(vPos.xz * 61.0 - uTime * 0.7) * 0.4, foam = smoothstep(1.02 - move.z, 1.35 - move.z, bubbles) * min(1.0, move.z * 2.4);
    float alpha = clamp(much + 0.05 + foam * 0.85, 0.0, 1.0);
    vec3 c = sky * (much + 0.03) + vec3(0.90, 0.95, 0.98) * uGround * foam * 0.8;
    gl_FragColor = vec4(haze(c / alpha, vDist, vPos) * alpha + uGlare * glint, alpha);
  }
`;

/** Jets, falling water and drops. A jet is thrown up and falls, so it needs no list of positions: only where it starts, how fast and which way. */
export const sprayVertex = /* glsl */ `
  uniform float uTime;
  attribute vec3 aShape;
  attribute vec4 aFrom; attribute vec4 aWay;
  #ifdef JETS
  attribute float aLit;
  #endif
  varying vec3 vPos; varying float vDist; varying vec4 vLook; varying vec2 vShow;
  float dice(float p) { return fract(sin(p * 91.3458) * 47453.5453); }
  void main() {
    vec3 at, way; float size, tall, alpha = 1.0;
    #ifdef JETS
    // aFrom: where it starts, and for how many seconds it flies. aWay: how fast it starts, and how much of its way is free.
    float total = aFrom.w, seed = aShape.z, t;
    if (seed < 0.5) t = aShape.x * total;
    else { t = fract(uTime / total + dice(seed)) * total; alpha = 0.85; }
    at = aFrom.xyz + aWay.xyz * t; at.y -= 4.9 * t * t;
    way = aWay.xyz - vec3(0.0, 9.8 * t, 0.0);
    float done = t / total;
    if (seed > 0.5) at += (vec3(dice(seed + 1.0), dice(seed + 2.0), dice(seed + 3.0)) - 0.5) * (0.05 + 0.34 * done) * min(1.0, total);
    else at += 0.02 * done * vec3(sin(uTime * 9.0 + done * 21.0), 0.0, cos(uTime * 8.0 + done * 17.0));
    size = seed < 0.5 ? mix(0.018, 0.055, done) : 0.012 + 0.014 * dice(seed + 4.0);
    tall = seed < 0.5 ? 0.0 : size * 2.4;
    if (done > aWay.w) alpha = 0.0;
    vLook = vec4(aShape.y, seed < 0.5 ? done * total * 5.0 : 2.0 * aShape.x - 1.0, seed < 0.5 ? 0.0 : 1.0, aLit);
    float along = seed < 0.5 ? 0.0 : 2.0 * aShape.x - 1.0;
    #else
    // aFrom: where the drop is, and its size. aWay: how fast it goes, and how bright it is after dark.
    at = aFrom.xyz; way = aWay.xyz; size = aFrom.w; tall = size * (1.0 + min(length(way), 6.0) * 0.45);
    float along = 2.0 * aShape.x - 1.0;
    if (size <= 0.0) alpha = 0.0;
    vLook = vec4(aShape.y, along, 1.0, aWay.w);
    #endif
    vec3 to = at - cameraPosition; float far = length(to);
    vec3 up = normalize(way + vec3(0.0001, 0.0002, 0.0)), side = cross(up, to / far); side = length(side) > 0.05 ? normalize(side) : vec3(1.0, 0.0, 0.0);
    // Never thinner than a point of the picture, but fainter instead.
    float least = far * 0.0009, w = max(size, least); alpha *= clamp(size / least, 0.35, 1.0);
    at += side * aShape.y * w + up * along * max(tall, w);
    vPos = at; vLook.x = aShape.y;
    vec4 mv = modelViewMatrix * vec4(at, 1.0);
    vDist = -mv.z;
    gl_Position = alpha <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
    vShow = vec2(alpha, vLook.w);
  }
`;
export const sprayFragment = /* glsl */ `
  ${fog}
  uniform float uTime; uniform float uStorm;
  varying vec3 vPos; varying float vDist; varying vec4 vLook; varying vec2 vShow;
  float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + 1.0), f.x), f.y); }
  void main() {
    float much = vShow.x, lit = vShow.y, a;
    if (vLook.z > 0.5) { a = 1.0 - smoothstep(0.35, 1.0, length(vLook.xy)); a *= 0.8; }
    else {
      // The jet starts as clear water and tears into drops on its way.
      float late = smoothstep(0.8, 5.0, vLook.y), run = soft(vec2(vLook.x * 2.0 + 5.0, vLook.y * 5.0 - uTime * 22.0));
      a = (1.0 - vLook.x * vLook.x) * mix(0.62, smoothstep(0.25, 0.75, run) * 0.75, late);
    }
    vec3 way = normalize(vPos - cameraPosition);
    // Drops glow when the sun is behind them.
    float behind = pow(max(dot(way, uDisc), 0.0), 6.0) * (1.0 - uStorm);
    vec3 c = vec3(0.84, 0.90, 0.95) * uGround * (0.92 + 0.5 * behind) + uNight * lit * vec3(0.34, 0.44, 0.52);
    a *= much; if (a < 0.01) discard;
    gl_FragColor = vec4(haze(c, vDist, vPos), a);
  }
`;
/** Water that falls over a step. aAbout: meters along the step, how far down from 0 to 1, and how far it falls in meters. */
export const fallVertexShader = /* glsl */ `
  attribute vec3 aAbout; varying vec3 vPos; varying vec3 vAbout; varying float vDist;
  void main() { vPos = position; vAbout = aAbout; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }
`;
export const fallFragmentShader = /* glsl */ `
  ${fog}
  uniform float uTime; varying vec3 vPos; varying vec3 vAbout; varying float vDist;
  float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + 1.0), f.x), f.y); }
  void main() {
    float down = vAbout.y * vAbout.z, t = uTime * 2.2, thin = soft(vec2(vAbout.x * 9.0, down * 1.6 - t)) * 0.6 + soft(vec2(vAbout.x * 27.0, down * 3.0 - t * 1.3)) * 0.4;
    float white = smoothstep(0.35, 0.8, thin + vAbout.y * 0.35), a = mix(0.30, 0.88, white) * (0.75 + 0.25 * vAbout.y);
    vec3 c = mix(vec3(0.42, 0.50, 0.54), vec3(0.90, 0.95, 0.98), white) * uGround;
    gl_FragColor = vec4(haze(c, vDist, vPos), a);
  }
`;
