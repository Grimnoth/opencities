import * as THREE from "three";
import { bloom } from "./bloom.ts";
import { flatten } from "./data.ts";
import { picture } from "./detail.ts";
import { FACES, type Face, facesShader } from "./faces.ts";
import { footing, type Ground } from "./hills.ts";
import { player } from "./player.ts";
import type { ShowName } from "./shows.ts";
import type { Board, Front, hung } from "./boards.ts";

type At = [lat: number, lon: number];
/** The lights of a street that is famous after dark, from a place's `lights.json`. Heights are meters above the ground, and colors are what a camera sees at night. */
export type Lights = {
  /** Walls after dark. `look` is a whole wall in floodlight, or dark glass with small lit windows (`glass`), which may also have thin lines of light up the wall (`lines`) or along each floor (`floors`). `light` only adds floodlight to a wall that is already there, such as the top of a 3D model, and keeps its windows. `crown` puts a string of bulbs around the roof. */
  washes?: { outline: At[]; base?: number; top: number; color: string; strength?: number; look?: "wall" | "lines" | "floors" | "glass" | "light"; crown?: string }[];
  /** Screens and signs, each on a wall that runs from one spot to another. */
  screens?: { from: At; to: At; low: number; high: number; colors: string[]; /** Lights only itself, for a small screen at eye level. */ quiet?: boolean }[];
  /** Single bulbs. Their color goes around in turn when there is more than one. With `flash` they are dark, and sparkle for that many minutes at the start of each hour. */
  bulbs?: { at: [lat: number, lon: number, up: number][]; colors: string[]; size: number; flash?: number }[];
  /** Streets that glow from everything beside them, with the traffic each way. */
  streets?: { line: At[]; wide: number; /** They take turns along the street. */ colors: string[]; lanes?: number }[];
  beams?: { at: At; base: number; high: number; wide: number; color: string }[];
  /** Round buildings that are one big screen, by day too. They make the `faces` in turn, or let colors flow without any. */
  balls?: { at: At; middle: number; radius: number; colors: string[]; faces?: Face[] }[];
  /** Names in lights, by day too. `board` is one picture with all of them in their own colors, with a `-small` one beside it for phones, and `cell` the part of it with this one: left, top, width and height, from 0 to 1. A name is seen from the side where `from` is on the left. */
  board?: string;
  signs?: { from: At; to: At; low: number; high: number; cell: [number, number, number, number] }[];
  /** Marquees and other sign towers along the street, built of boxes: `x` and `y` are meters along and across, `w` and `d` how wide and deep. `turn` is the compass direction its front faces. `glow` is how brightly a box shines after dark. */
  pylons?: { at: At; turn: number; boxes: { x?: number; y?: number; w: number; d: number; low: number; high: number; color: string; glow?: number }[] }[];
  /** Striped balloons with neon seams. */
  balloons?: { at: At; middle: number; radius: number; skin: string; seams: string }[];
  /** Water that mirrors the lights around it, or a pool that is lit from inside. */
  lakes?: { outline: At[]; colors: string[]; lit?: boolean }[];
  /** The glitter of a whole city: small lights along every street of the map. */
  glitter?: { colors: string[]; most: number };
  /** Screens of any shape that play moving pictures: a grid of spots, row by row, each with its height over the ground. `wide` and `high` are the screen's own size. `foot` measures every height from one spot. An `add` screen only adds light to what is behind it, after dark. With `night` too it covers what is behind it, and is gone by day. */
  panels?: { points: [lat: number, lon: number, up: number][]; cols: number; wide: number; high: number; shows: ShowName[]; hold?: number; power?: number; add?: boolean; night?: boolean; foot?: At; words?: [x: number, y: number, w: number, h: number] }[];
  /** Strings of small lights, `step` apart, each `size` wide. They chase each other in their `colors`, or show the film with the number `film` together. */
  strings?: { line: [lat: number, lon: number, up: number][]; step: number; size: number; colors: string[]; film?: number }[];
  /** Moving pictures for strings of lights, such as those on a bridge's cables. Each hangs upright over the line from `from` to `to`, between the heights `low` and `high`, and every light shows the spot where it is. */
  films?: { from: At; to: At; low: number; high: number; shows: ShowName[]; hold?: number; power?: number }[];
  /** A street under a screen: a polished floor that mirrors it. `half` is how far the floor reaches to each side, `high` the screen's height over it, `panel` the number of the screen in `panels`, and the sides are the colors of the buildings along it. */
  mall?: { from: At; to: At; half: number; high: number; panel: number; left: string[]; right: string[]; };
  /** Fountains, lit from below. */
  jets?: { at: At; high: number }[];
  /** Signs above each other on the walls of a narrow street, by day too, and its shop windows after dark. `boards.ts` draws them, and only a place that has some loads it. */
  boards?: Board[];
  fronts?: Front[];
};

const head = /* glsl */ `
  uniform float uNight; uniform float uFar; uniform float uTime; varying float vDist;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float upTo(float x, float a, float b) { return floor(x) * (b - a) + clamp(fract(x) - a, 0.0, b - a); }
  float band(float x, float a, float b, float w) { w = max(w, 0.001); return (upTo(x + w * 0.5, a, b) - upTo(x - w * 0.5, a, b)) / w; }
  // Strong light carries further through the haze than a wall does.
  float reach() { return 1.0 - smoothstep(uFar * 0.6, uFar * 1.9, vDist); }
`;
const place = /* glsl */ `vec4 mv = modelViewMatrix * vec4(p, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv;`;

const panelVertex = /* glsl */ `
  attribute vec2 aAt; varying vec2 vAt; varying float vDist;
  void main() { vAt = aAt; vec3 p = position; ${place} }
`;
const panelFragment = /* glsl */ `
  ${head}
  uniform sampler2D uPicture; uniform vec2 uSize; uniform float uPower; uniform float uAdd; uniform float uOnly; varying vec2 vAt;
  void main() {
    vec3 c = texture2D(uPicture, vAt / uSize + 0.5).rgb; float px = max(fwidth(vAt.x), fwidth(vAt.y));
    // Up close it is made of rows of tiny lights.
    vec2 dot2 = abs(fract(vAt / 0.16) - 0.5); c *= mix(1.0, 1.35 * smoothstep(0.55, 0.15, length(dot2)), 1.0 - smoothstep(0.03, 0.10, px));
    float much = uPower * mix(0.72, 1.0, uNight); gl_FragColor = uAdd > 0.5 ? vec4(c * much * uNight * reach(), 1.0) : vec4(c * much, reach() * mix(1.0, uNight, uOnly));
  }
`;
/** A string of lights turns its flat side to whoever looks, and never gets thinner than `uSmallest` pixels. `aOn` counts its lights, and says which edge this is. */
const stringVertex = /* glsl */ `
  attribute vec3 aWay; attribute vec4 aAt; attribute vec2 aOn;
  uniform float uScale; uniform float uSize; uniform float uSmallest; varying vec2 vAt; varying vec2 vWay; varying vec2 vOn; varying float vWide; varying float vDist;
  void main() {
    vAt = aAt.xy; vWay = aAt.zw; vOn = aOn; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; vWide = max(uSize, uSmallest * max(vDist, 1.0) / uScale);
    vec3 side = cross((modelViewMatrix * vec4(aWay, 0.0)).xyz, mv.xyz); mv.xyz += side / max(length(side), 0.0001) * aOn.y * vWide; gl_Position = projectionMatrix * mv;
  }
`;
const stringFragment = /* glsl */ `
  uniform float uNight; uniform float uFar; uniform float uTime; uniform float uStep; uniform float uSize; uniform float uPower;
  varying vec2 vAt; varying vec2 vWay; varying vec2 vOn; varying float vWide; varying float vDist;
  #ifdef FILM
    uniform sampler2D uPicture; uniform vec2 uPictureSize;
    /** What the film shows where this light is. From afar, where its lights run together. */
    vec3 lit(float n, float near) { return texture2D(uPicture, (vAt + vWay * (n + 0.5 - vOn.x) * uStep * near) / uPictureSize + 0.5).rgb * pow(uSize / vWide, 0.18) * (1.0 - smoothstep(uFar * 0.75, uFar, vDist)); }
  #else
    uniform vec3 uColors[MANY];
    /** Every third light dims, and then the one after it. From afar they run together. */
    vec3 lit(float n, float near) {
      vec3 c = vec3(0.0), all = vec3(0.0); int k = int(mod(n, float(MANY)) + 0.5);
      for (int i = 0; i < MANY; i++) { all += uColors[i] / float(MANY); if (i == k) c = uColors[i]; }
      return mix(all * 0.64, c * (0.64 - 0.36 * sin(uTime * 7.0 - mod(n, 3.0) * 2.0944)), near) * (1.0 - smoothstep(uFar * 0.3, uFar * 0.95, vDist));
    }
  #endif
  void main() {
    // How far apart its lights look, in half widths. Up close each is a round dot.
    float n = floor(vOn.x), px = length(vec2(dFdx(vOn.x), dFdy(vOn.x))), apart = length(vec2(dFdx(vOn.y), dFdy(vOn.y))) / max(px, 0.00001), near = 1.0 - smoothstep(0.25, 0.6, px), across = 1.0 - abs(vOn.y);
    float light = max(0.0, 1.0 - length(vec2((vOn.x - n - 0.5) * max(2.0, apart), vOn.y)));
    gl_FragColor = vec4(lit(n, near) * mix(across * across * min(2.0, 2.0 / apart), pow(light, 1.3) * 1.25, near) * uPower * uNight, 1.0);
  }
`;
/** A polished floor at night. It follows each look down to the floor and back up, to find the bit of screen or wall that it mirrors. */
const mallVertex = /* glsl */ `attribute vec2 aAt; varying vec2 vAt; varying vec3 vSpot; varying float vDist; void main() { vAt = aAt; vSpot = position; vec3 p = position; ${place} }`;
const mallFragment = /* glsl */ `
  ${head}
  uniform sampler2D uPicture; uniform vec2 uSize; uniform vec3 uLeft[12]; uniform vec3 uRight[12]; uniform vec3 uAlong; uniform float uHigh; uniform float uHalf; uniform float uLong; varying vec2 vAt; varying vec3 vSpot;
  vec3 wallAt(float x, bool left) { float k = clamp(x / uLong + 0.5, 0.0, 0.999) * 12.0; vec3 a = vec3(0.0), b = vec3(0.0); int i = int(k), j = int(min(k + 1.0, 11.0)); for (int n = 0; n < 12; n++) { if (n == i) a = left ? uLeft[n] : uRight[n]; if (n == j) b = left ? uLeft[n] : uRight[n]; } return mix(a, b, smoothstep(0.6, 1.0, fract(k))); }
  void main() {
    vec3 eye = normalize(vSpot - cameraPosition); float down = max(-eye.y, 0.02), along = dot(eye, uAlong), across = dot(eye, cross(uAlong, vec3(0.0, 1.0, 0.0))), far = uHigh / down; vec3 c;
    // A polished floor is a little rough, so what it mirrors gets softer the farther away it is.
    vec2 at = vAt + vec2(along, across + 0.012 * (hash(floor(vAt / 1.5)) - 0.5)) * far; float soft = clamp(2.2 + log2(max(far, 1.0) / uHigh) * 0.8, 1.5, 6.0), side = smoothstep(0.94, 1.08, abs(at.y) / uHalf);
    c = textureLod(uPicture, vec2(at.x, clamp(at.y, -uHalf, uHalf)) / uSize + 0.5, soft).rgb * step(abs(at.x), uSize.x * 0.5);
    { float turn = abs(across) < 0.001 ? 0.001 : across, to = max((sign(turn) * uHalf - vAt.y) / turn, 0.0), up = to * down; vec3 w = wallAt(vAt.x + along * to, turn < 0.0); c = mix(c, w * 0.55 * (0.30 + 0.70 * smoothstep(12.0, 3.0, up)) * (1.0 - smoothstep(11.0, 19.0, up)) * (0.7 + 0.6 * smoothstep(0.2, 0.5, abs(fract((vAt.x + along * to) / 3.3) - 0.5))), side); }
    float shine = 0.21 + 0.62 * pow(1.0 - down, 3.5); vec2 tile = abs(fract(vAt / 3.0) - 0.5); float seam = smoothstep(0.5, 0.488, max(tile.x, tile.y));
    // And the plain light that falls on it from above.
    vec3 fall = textureLod(uPicture, vAt / uSize + 0.5, 6.0).rgb;
    gl_FragColor = vec4((c * shine * 0.80 + fall * 0.11 + (wallAt(vAt.x, true) * smoothstep(-0.2, -1.0, vAt.y / uHalf) + wallAt(vAt.x, false) * smoothstep(0.2, 1.0, vAt.y / uHalf)) * 0.07) * mix(0.55, 1.0, seam), 1.0) * uNight * reach();
  }
`;

const washVertex = /* glsl */ `
  attribute vec2 aAt; attribute vec3 aHigh; attribute vec3 aColor;
  varying vec2 vAt; varying vec3 vHigh; varying vec3 vColor; varying vec3 vSpot; varying float vDist;
  void main() { vAt = aAt; vHigh = aHigh; vColor = aColor; vSpot = position; vec3 p = position; ${place} }
`;
/** A whole wall in floodlight, as a camera sees it: stone that is brightest at its foot and under the roof, broad piers, a line at every few floors, and dark windows with a lamp on here and there. */
const wallFragment = /* glsl */ `
  ${head}
  varying vec2 vAt; varying vec3 vHigh; varying vec3 vColor; varying vec3 vSpot;
  /** What a look away from a wall would meet: lit towers across the street, the glow over the city, and the bright road below. */
  vec3 around(vec3 r) {
    float turn = atan(r.x, r.z) * 9.0, k = floor(turn), pick = hash(vec2(k, 3.0)), tall = 0.05 + 0.34 * pow(hash(vec2(k, 8.0)), 1.5), side = smoothstep(0.0, 0.10, fract(turn)) * smoothstep(1.0, 0.90, fract(turn));
    vec3 tone = pick < 0.40 ? vec3(1.0, 0.66, 0.26) : pick < 0.58 ? vec3(1.0, 0.24, 0.55) : pick < 0.74 ? vec3(0.42, 0.30, 1.0) : pick < 0.86 ? vec3(0.16, 0.68, 1.0) : vec3(1.0, 0.86, 0.66);
    vec3 c = vec3(0.020, 0.028, 0.070) + vec3(0.30, 0.15, 0.20) * exp(-abs(r.y) * 7.0); c += tone * side * (1.0 - smoothstep(tall - 0.02, tall, r.y)) * smoothstep(-0.30, 0.0, r.y) * (0.35 + 0.65 * step(0.4, fract(r.y * 46.0)));
    return c + mix(vec3(1.0, 0.52, 0.30), vec3(0.85, 0.30, 0.75), hash(vec2(k, 1.0))) * smoothstep(-0.02, -0.35, r.y) * 0.55;
  }
  /** Dark glass: small windows, some of them lit, and lines of light along its floors or up its walls. */
  vec3 glassWall(float tall, float px, float py) {
    float id = floor(tall * 2.0 + 0.5), col = vAt.x / 3.0, row = vAt.y / 3.4; vec2 cell = floor(vec2(col, row)); float near = 1.0 - smoothstep(0.35, 1.0, max(px / 3.0, py / 3.4)), busy = 0.24 + 0.30 * hash(vec2(floor(row / 3.0), id)), mood = hash(vec2(id, 2.0)), luck = hash(cell + id);
    float pane = band(col, 0.14, 0.86, px / 3.0) * band(row, 0.24, 0.80, py / 3.4);
    vec3 room = mix(vec3(1.0, 0.72, 0.42), mix(vec3(0.86, 0.92, 1.0), vec3(0.62, 0.48, 1.0), mood), step(0.42 + 0.35 * mood, hash(cell + 4.0))) * (0.22 + 0.95 * pow(hash(cell + 9.0), 1.6)), c = mix(vec3(0.014, 0.018, 0.042), vColor * 0.12, 0.4) * (0.6 + 0.8 * vAt.y / tall);
    c += pane * mix(mix(vec3(1.0, 0.76, 0.5), vec3(0.8, 0.72, 1.0), 0.5 * mood) * busy * 1.05, room * step(1.0 - busy, luck), near);
    // Each pane leans a tiny bit its own way, so what it mirrors breaks up like in a real front.
    vec3 n = normalize(cross(dFdx(vSpot), dFdy(vSpot))), eye = normalize(vSpot - cameraPosition); if (dot(n, eye) > 0.0) n = -n; vec2 lean = near * 0.05 * (vec2(hash(cell + 21.0), hash(cell + 34.0)) - 0.5); n = normalize(n + vec3(lean.x, lean.y, -lean.x)); float edge = 0.20 + 0.80 * pow(1.0 - abs(dot(n, eye)), 3.0);
    c += around(reflect(eye, n)) * edge * 1.30 * (0.35 + 0.65 * band(col, 0.06, 0.94, px / 3.0) * band(row, 0.08, 0.92, py / 3.4)) * (1.0 - 0.7 * pane * near * step(1.0 - busy, luck));
    if (vHigh.z < 1.5) c += vColor * (1.7 * band(vAt.x / 13.0, 0.0, 0.05, px / 13.0) + 0.5 * exp((vAt.y - tall) / 3.5)); else if (vHigh.z < 2.5) c += vColor * (1.35 * band(row / 2.0, 0.0, 0.055, py / 6.8) + 0.4 * exp((vAt.y - tall) / 4.0)); else c += vColor * 0.16 * exp((vAt.y - tall) / 6.0);
    return c;
  }
  void main() {
    float tall = vHigh.x, px = fwidth(vAt.x), py = fwidth(vAt.y), col = vAt.x / 2.5, row = vAt.y / 3.1;
    if (vHigh.z > 0.5) { gl_FragColor = vec4(glassWall(tall, px, py) * vHigh.y + mix(vColor, vec3(1.0, 0.45, 0.75), 0.6) * 0.16 * exp(-vAt.y / 8.0), uNight * reach()); return; }
    float pier = band(vAt.x / 17.5, 0.0, 0.13, px / 17.5), frieze = smoothstep(tall - 5.2, tall - 4.8, vAt.y), course = band(vAt.y / 26.4, 0.0, 0.03, py / 26.4);
    float pane = band(col, 0.27, 0.73, px / 2.5) * band(row, 0.14, 0.84, py / 3.1) * (1.0 - pier) * (1.0 - frieze) * smoothstep(4.0, 4.6, vAt.y);
    // Each lamp at the foot throws a cone up its own pier.
    float across = 0.5 + 0.5 * cos((vAt.x / 17.5 - 0.065) * 6.2832), up = exp(-vAt.y / max(12.0, tall * 0.40)), cone = mix(across * across, 0.75, smoothstep(0.0, 0.5, vAt.y / tall));
    float flood = 0.36 + 1.08 * up * (0.35 + 0.65 * cone) + 0.62 * exp((vAt.y - tall) / max(5.0, tall * 0.10)) * (0.55 + 0.45 * across);
    vec3 stone = vColor * flood * (1.0 + 0.22 * pier + 0.30 * course) * (0.95 + 0.05 * sin(vAt.x * 1.7) * sin(vAt.y * 2.3));
    // Shade beside each pier and under each line gives the wall some depth.
    stone *= 1.0 - 0.32 * band(vAt.x / 17.5, 0.13, 0.165, px / 17.5) - 0.2 * band(vAt.y / 26.4, 0.965, 1.0, py / 26.4);
    vec2 cell = floor(vec2(col, row)); float luck = hash(cell + floor(tall * 2.0 + 0.5)), near = 1.0 - smoothstep(0.35, 1.0, max(px / 2.5, py / 3.1));
    vec3 room = mix(vec3(1.0, 0.66, 0.33), vec3(1.0, 0.86, 0.66), hash(cell + 3.0)) * (0.35 + 0.65 * hash(cell + 9.0)), glass = vec3(0.012, 0.014, 0.026) + vColor * 0.055 + mix(vec3(0.13, 0.09, 0.05), room * step(0.80, luck), near);
    vec3 c = mix(stone, glass, pane) * vHigh.y;
    // The street's own light climbs the first floors.
    c += mix(vColor, vec3(1.0, 0.45, 0.75), 0.45) * 0.42 * exp(-vAt.y / 8.0);
    gl_FragColor = vec4(c, uNight * reach());
  }
`;
/** Floodlight on a wall that is already there: brightest at its foot, where the lamps stand. */
const floodFragment = /* glsl */ `
  ${head}
  varying vec2 vAt; varying vec3 vHigh; varying vec3 vColor;
  void main() { float up = vAt.y / vHigh.x; gl_FragColor = vec4(vColor * vHigh.y * (0.30 + 0.70 * exp(-up * 2.6)) * uNight * reach(), 1.0); }
`;
/** The air around a lit building glows, brightest near its walls and foot. */
const auraVertex = /* glsl */ `
  attribute vec2 aAt; attribute vec2 aSize; attribute vec3 aColor; varying vec2 vAt; varying vec3 vColor; varying float vDist;
  void main() {
    vAt = aAt; vColor = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    // As wide as the picture plane asks for, and upright.
    vec3 up = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    mv.xyz += vec3(1.0, 0.0, 0.0) * aAt.x * aSize.x + up * aAt.y * aSize.y;
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }
`;
const auraFragment = /* glsl */ `
  ${head}
  varying vec2 vAt; varying vec3 vColor;
  void main() { float a = max(0.0, 1.0 - length(vAt)); gl_FragColor = vec4(vColor * a * a * (1.15 - 0.5 * vAt.y) * uNight * reach(), 1.0); }
`;

/** A wide road after rain: dark asphalt that draws every sign and lamp out into a long soft streak toward whoever looks. */
const roadFragment = /* glsl */ `
  ${head}
  varying vec2 vAt; varying vec3 vSpot;
  float soft3(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y); }
  void main() {
    vec3 eye = normalize(vSpot - cameraPosition); float down = max(-eye.y, 0.03), px = fwidth(vAt.x) + fwidth(vAt.y);
    // Where the mirrored look meets the lit fronts on either side.
    vec2 far = vSpot.xz + eye.xz / down * 14.0; float a = soft3(far * 0.045), b = soft3(far.yx * 0.031 + 7.0), wet = 0.55 + 0.45 * soft3(vAt * vec2(0.05, 0.22)), fine = pow(soft3(far * 0.21 + 3.0), 3.0);
    vec3 tone = mix(mix(vec3(1.0, 0.50, 0.16), vec3(1.0, 0.16, 0.52), smoothstep(0.35, 0.65, a)), mix(vec3(0.25, 0.30, 1.0), vec3(1.0, 0.78, 0.45), smoothstep(0.4, 0.7, a)), smoothstep(0.45, 0.62, b));
    float edge = smoothstep(0.25, 1.0, abs(vAt.y) / 21.0), graze = 0.35 + 0.65 * pow(1.0 - down, 2.0);
    vec3 c = vec3(0.018, 0.017, 0.026) + tone * wet * graze * (0.075 + 0.17 * edge + 0.55 * fine);
    // Lane lines, as long as they are wide enough to see.
    float lane = abs(fract(abs(vAt.y) / 3.6) - 0.5) * 3.6; c += vec3(0.42, 0.40, 0.36) * smoothstep(1.62, 1.70, lane) * step(0.62, fract(vAt.x / 12.0)) * (1.0 - smoothstep(0.15, 0.6, px)) * step(abs(vAt.y), 18.5);
    gl_FragColor = vec4(c, 0.93 * uNight * reach() * smoothstep(21.0, 19.5, abs(vAt.y)));
  }
`;

const signVertex = /* glsl */ `
  attribute vec2 aAt; attribute vec3 aColor; varying vec2 vAt; varying vec3 vColor; varying float vDist;
  void main() { vAt = aAt; vColor = aColor; vec3 p = position; ${place} }
`;
const signFragment = /* glsl */ `
  ${head}
  uniform sampler2D uBoard; varying vec2 vAt; varying vec3 vColor;
  void main() {
    vec4 c = texture2D(uBoard, vAt), soft = texture2D(uBoard, vAt, 4.0);
    // Lit letters by night, with a little of their own light around them, and painted ones by day.
    float a = smoothstep(0.25, 0.62, c.a), halo = soft.a * soft.a; vec3 letter = c.rgb / max(c.a, 0.02), air = soft.rgb / max(soft.a, 0.02);
    gl_FragColor = vec4(mix(letter * 0.86, mix(air, letter * 1.22, a), uNight), mix(a, max(a, halo * 0.5), uNight) * reach());
  }
`;

/** Sign towers: plain painted boxes by day, and by night as bright as each of them glows. */
const boxVertex = /* glsl */ `
  attribute vec4 aColor; varying vec4 vPaint; varying vec3 vOut; varying float vDist;
  void main() { vPaint = aColor; vOut = normal; vec3 p = position; ${place} }
`;
const boxFragment = /* glsl */ `
  ${head}
  uniform vec3 uSun; uniform vec3 uBeam; uniform vec3 uShade; varying vec4 vPaint; varying vec3 vOut;
  void main() { vec3 light = uShade * (0.56 + 0.12 * vOut.y) + uBeam * max(dot(vOut, uSun), 0.0) * 0.62; gl_FragColor = vec4(vPaint.rgb * mix(light, light + vPaint.w * 0.36, uNight), reach()); }
`;
const balloonFragment = /* glsl */ `
  ${head}
  uniform vec3 uSun; uniform vec3 uBeam; uniform vec3 uShade; uniform vec3 uSkin; uniform vec3 uSeams; varying vec3 vOn;
  void main() {
    float a = atan(vOn.z, vOn.x) / 6.2832 * 16.0, w = fwidth(a), seam = band(a + 0.5, 0.44, 0.56, min(w, 0.5)), v = asin(clamp(vOn.y, -1.0, 1.0)), fw = fwidth(v);
    float ring = 0.0; for (int i = 0; i < 5; i++) { float at = i == 0 ? 0.52 : i == 1 ? 0.60 : i == 2 ? -0.42 : i == 3 ? -0.50 : -1.05; ring = max(ring, 1.0 - smoothstep(0.018, 0.018 + fw, abs(v - at))); }
    vec3 light = uShade * (0.6 + 0.12 * vOn.y) + uBeam * max(dot(vOn, uSun), 0.0) * 0.62; float neonLine = max(seam, ring);
    vec3 day = mix(uSkin, uSeams, neonLine) * light, night = uSkin * (0.55 + 0.35 * vOn.y) + uSeams * neonLine * 1.35;
    gl_FragColor = vec4(mix(day, night, uNight), reach());
  }
`;

/** Light trails: what a second of traffic leaves on a photo, white toward whoever looks and red away. */
const trailVertex = /* glsl */ `
  attribute vec3 aAt; attribute vec3 aWay; varying vec3 vAt; varying vec3 vTint; varying float vDist;
  void main() { vAt = aAt; vec3 p = position; float facing = dot(normalize(cameraPosition - p), aWay); vTint = mix(vec3(1.0, 0.06, 0.035), vec3(1.0, 0.90, 0.70), smoothstep(-0.15, 0.15, facing)); ${place} }
`;
const trailFragment = /* glsl */ `
  ${head}
  varying vec3 vAt; varying vec3 vTint;
  float soft1(float x, float s) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(vec2(i, s)), hash(vec2(i + 1.0, s)), f); }
  void main() {
    float s = vAt.x - uTime * (9.0 + 2.0 * fract(vAt.z * 0.37)), flow = pow(soft1(s / 34.0, vAt.z), 2.2) * 1.5 + 0.55 * pow(soft1(s / 9.0, vAt.z + 5.0), 3.0) + 0.10;
    gl_FragColor = vec4(vTint * flow * pow(max(0.0, 1.0 - abs(vAt.y)), 1.5) * uNight * reach() * 0.78, 1.0);
  }
`;

/** Still water at night: every light on the far shore becomes a long trembling streak that points at whoever looks. */
const lakeVertex = /* glsl */ `attribute vec3 aColor; attribute vec3 aNext; attribute float aLit; varying vec3 vSpot; varying vec3 vColor; varying vec3 vNext; varying float vLit; varying float vDist; void main() { vSpot = position; vColor = aColor; vNext = aNext; vLit = aLit; vec3 p = position; ${place} }`;
const lakeFragment = /* glsl */ `
  ${head}
  varying vec3 vSpot; varying vec3 vColor; varying vec3 vNext; varying float vLit;
  float soft2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y); }
  void main() {
    vec2 to = vSpot.xz - cameraPosition.xz; float turn = atan(to.x, to.y), away = length(to); vec3 c;
    if (vLit > 0.5) c = mix(vColor, vNext, soft2(vSpot.xz * 0.5 + uTime * 0.4)) * (0.50 + 0.30 * soft2(vSpot.xz * 1.3 - uTime * 0.6));
    else {
      float ripple = (soft2(vSpot.xz * vec2(0.5, 0.5) + uTime * 0.55) - 0.5) * 0.030 + (soft2(vSpot.xz * 1.9 - uTime * 0.9) - 0.5) * 0.012, x = (turn + ripple) * 46.0, streak = pow(soft2(vec2(x, 3.0)), 3.0), fine = pow(soft2(vec2(x * 3.1, 8.0)), 4.0);
      float low = clamp(1.0 - normalize(cameraPosition - vSpot).y, 0.0, 1.0);
      c = (mix(vColor, vNext, smoothstep(0.35, 0.65, soft2(vec2(x * 0.45, 1.0)))) * streak * 0.62 + vec3(1.0, 0.85, 0.6) * fine * 0.34 * max(vColor.r, max(vColor.g, vColor.b))) * (0.35 + 0.65 * low) * (0.65 + 0.7 * soft2(vec2(x * 0.3, away * 0.16 - uTime * 0.5)));
    }
    gl_FragColor = vec4(c * uNight * reach(), 1.0);
  }
`;

const screenVertex = /* glsl */ `
  attribute vec2 aAt; attribute vec3 aSize; attribute vec3 aColor; attribute vec3 aNext;
  varying vec2 vAt; varying vec3 vSize; varying vec3 vColor; varying vec3 vNext; varying float vDist;
  void main() { vAt = aAt; vSize = aSize; vColor = aColor; vNext = aNext; vec3 p = position; ${place} }
`;
/** Moving shapes and colors, and never words or anybody's sign. */
const screenFragment = /* glsl */ `
  ${head}
  varying vec2 vAt; varying vec3 vSize; varying vec3 vColor; varying vec3 vNext;
  vec3 slide(float n, vec2 uv, float seed) {
    float a = hash(vec2(n, seed)), b = hash(vec2(seed, n + 3.0)), tilt = (b - 0.5) * 1.6;
    vec3 one = a < 0.5 ? vColor : vNext, two = a < 0.5 ? vNext : vColor;
    vec3 c = mix(one, two, smoothstep(0.15, 0.95, uv.y + tilt * (uv.x - 0.5) + 0.18 * sin(uTime * 0.7 + seed * 9.0)));
    // Something bright that drifts, and bars where a sign would have its words.
    vec2 m = vec2(0.3 + 0.4 * a + 0.12 * sin(uTime * 0.5 + seed * 20.0), 0.6);
    c = mix(c, vec3(1.0, 0.97, 0.92), 0.85 * (1.0 - smoothstep(0.1, 0.34, length((uv - m) * vec2(min(vSize.x / vSize.y, 2.5), 1.0)))) * step(0.35, b));
    float bars = band(uv.y * 9.0, 0.25, 0.75, fwidth(uv.y * 9.0)) * step(uv.y, 0.34) * step(0.1, uv.y) * step(0.12, uv.x) * step(uv.x, 0.45 + 0.45 * hash(vec2(floor(uv.y * 9.0), n)));
    return mix(c, vec3(1.0), bars * 0.32);
  }
  void main() {
    float seed = vSize.z, every = 4.0 + 5.0 * seed, t = uTime / every + seed * 11.0, n = floor(t), wipe = smoothstep(0.0, 0.09, fract(t) - vAt.x * 0.05);
    vec3 c = mix(slide(n - 1.0, vAt, seed), slide(n, vAt, seed), wipe);
    vec2 edge = min(vAt, 1.0 - vAt) * vSize.xy;
    c *= 0.25 + 0.75 * smoothstep(0.15, 0.5, min(edge.x, edge.y));
    gl_FragColor = vec4(c * 1.12, uNight * reach());
  }
`;

const pointVertex = /* glsl */ `
  attribute vec3 aColor; attribute vec3 aNext; attribute vec2 aSize;
  uniform float uScale; uniform float uTime; uniform float uFar; uniform float uSmallest; uniform float uCarry;
  varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vColor = mix(aColor, aNext, 0.5 + 0.5 * sin(uTime * 0.6 - aSize.y * 6.2832)) * (1.0 - smoothstep(uFar * 0.6 * uCarry, uFar * 1.9 * uCarry, -mv.z));
    #ifdef FLASH
      // Each goes off by itself, about once a second, and fades at once.
      float turn = uTime * 2.4 + aSize.y * 57.0, part = fract(turn); vColor *= step(0.6, fract(sin(floor(turn) * 12.9898 + aSize.y * 78.233) * 43758.5453)) * smoothstep(0.0, 0.08, part) * smoothstep(0.7, 0.1, part);
    #endif
    gl_PointSize = clamp(aSize.x * uScale / -mv.z, uSmallest, 420.0);
    gl_Position = projectionMatrix * mv;
  }
`;
const pointFragment = /* glsl */ `
  uniform float uNight; uniform float uLevel; uniform float uSoft; varying vec3 vColor;
  void main() { float a = pow(max(0.0, 1.0 - length(gl_PointCoord - 0.5) * 2.0), uSoft); gl_FragColor = vec4(vColor * a * uLevel * uNight, 1.0); }
`;

/** Light on the ground: the street itself, and a pool under each screen. */
const poolVertex = /* glsl */ `
  attribute vec2 aAt; attribute vec3 aColor; varying vec2 vAt; varying vec3 vColor; varying float vDist;
  void main() { vAt = aAt; vColor = aColor; vec3 p = position; ${place} }
`;
const poolFragment = /* glsl */ `
  ${head}
  varying vec2 vAt; varying vec3 vColor;
  void main() { float a = max(0.0, 1.0 - dot(vAt, vAt)); gl_FragColor = vec4(vColor * a * a * uNight * reach(), 1.0); }
`;

/** Traffic: each car follows the street's line, which the graphics chip reads from a small picture. */
const trafficVertex = /* glsl */ `
  attribute vec3 aCar; uniform sampler2D uLine; uniform vec3 uStreet; uniform float uTime; uniform float uScale; uniform float uFar; varying vec3 vColor;
  vec3 at(float i) { return texelFetch(uLine, ivec2(int(clamp(i, 0.0, uStreet.x - 1.0)), 0), 0).xyz; }
  void main() {
    float way = aCar.y < 0.0 ? -1.0 : 1.0, s = fract(aCar.x + way * uTime * aCar.z / uStreet.y) * (uStreet.x - 1.0), i = floor(s);
    vec3 a = at(i), b = at(i + 1.0), d = normalize(b - a), p = mix(a, b, fract(s));
    p += vec3(-d.z, 0.0, d.x) * aCar.y; p.y += 0.9;
    // White toward whoever looks, and red away from them.
    float facing = dot(normalize(cameraPosition - p), d) * way;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vColor = mix(vec3(0.95, 0.10, 0.05), vec3(1.0, 0.94, 0.80), smoothstep(-0.12, 0.12, facing)) * (1.0 - smoothstep(uFar * 0.5, uFar * 1.5, -mv.z));
    gl_PointSize = clamp(4.4 * uScale / -mv.z, 1.6, 34.0);
    gl_Position = projectionMatrix * mv;
  }
`;

const beamFragment = /* glsl */ `
  ${head}
  varying vec2 vAt; varying vec3 vColor;
  void main() { gl_FragColor = vec4(vColor * pow(1.0 - vAt.y, 1.6) * uNight, 1.0); }
`;

const ballVertex = /* glsl */ `
  varying vec3 vOn; varying float vDist;
  void main() { vOn = normal; vec3 p = position; ${place} }
`;
const ballFragment = /* glsl */ `
  ${head}
  uniform vec3 uColors[4]; uniform vec3 uMiddle; uniform float uFaces[12]; uniform float uMany; varying vec3 vOn;
  ${facesShader}
  vec3 flow() {
    float t = uTime * 0.12; vec3 q = vOn * 2.1;
    for (int i = 0; i < 3; i++) q += 0.75 * sin(q.yzx * 1.7 + vec3(t, t * 1.3, -t) + float(i) * 1.9);
    float k = 0.5 + 0.5 * sin(q.x + q.y), m = 0.5 + 0.5 * sin(q.z * 1.4 + t * 2.0);
    return mix(mix(uColors[0], uColors[1], k), mix(uColors[2], uColors[3], k), smoothstep(0.35, 0.75, m));
  }
  void main() {
    vec3 c;
    if (uMany < 0.5) c = flow();
    else {
      // The face looks at whoever looks at it, so it is whole from every side of town.
      vec3 to = cameraPosition - uMiddle; float flatWay = length(to.xz), tilt = clamp(atan(to.y, flatWay), -0.1, 0.62);
      vec3 ahead = normalize(vec3(to.x / flatWay * cos(tilt), sin(tilt), to.z / flatWay * cos(tilt))), right = normalize(vec3(ahead.z, 0.0, -ahead.x)), up = cross(ahead, right);
      vec2 p = vec2(dot(vOn, right), dot(vOn, up));
      const float EVERY = 8.0; float turn = uTime / EVERY, n = mod(floor(turn), uMany), s = fract(turn), k = clamp((s - 0.93) / 0.07 * 1.7 - 0.7 * length(p - vec2(0.0, 0.2)), 0.0, 1.0);
      // One face pops into the next from the middle outward.
      bool next = k > 0.02; int which = int(next ? mod(n + 1.0, uMany) : n); float f = 0.0; for (int i = 0; i < 12; i++) if (i == which) f = uFaces[i];
      c = face(f, p, next ? (s - 1.0) * EVERY + 0.02 : s * EVERY + 0.02);
      c = mix(c, vec3(1.0), smoothstep(0.0, 0.05, k) * (1.0 - smoothstep(0.05, 0.35, k)) * 0.85);
      c *= 1.0 - 0.30 * smoothstep(0.80, 1.0, length(p));
    }
    // By day it is a screen in the sun: a little paler.
    gl_FragColor = vec4(mix(mix(c, vec3(0.62), 0.12) * 0.95, c * 1.02, uNight), reach());
  }
`;

const jetVertex = /* glsl */ `
  attribute vec2 aAt; attribute vec2 aJet; uniform float uTime; varying vec2 vAt; varying float vDist;
  void main() {
    vAt = aAt;
    // They dance together, in waves that run along the line, and rest in between.
    float wave = 0.5 + 0.5 * sin(uTime * 1.1 - aJet.y * 9.0), show = 0.35 + 0.65 * smoothstep(-0.3, 0.6, sin(uTime * 0.17));
    vec3 p = position; p.y += aAt.y * aJet.x * (0.3 + 0.7 * wave * wave) * show;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    mv.x += aAt.x * (0.35 + 1.6 * aAt.y * (1.15 - aAt.y));
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }
`;
const jetFragment = /* glsl */ `
  ${head}
  varying vec2 vAt;
  void main() { gl_FragColor = vec4(vec3(1.0, 0.98, 0.93) * (1.0 - vAt.x * vAt.x) * mix(1.0, 0.25, vAt.y) * smoothstep(1.0, 0.8, vAt.y) * uNight * reach(), 1.0); }
`;

const rgb = (c: string) => new THREE.Color(c).toArray() as [number, number, number];
/** The same number for the same spot every time. */
const roll = (n: number) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };

/** Cuts triangles until no side is longer than 16 meters, so a wide sheet can follow the ground instead of hanging over it. A very large one gets larger pieces, and there are never more than 8,000. */
export function draped(tris: THREE.Vector2[][]) {
  const most = Math.max(16, Math.sqrt(tris.reduce((sum, t) => sum + Math.abs(THREE.ShapeUtils.area(t)), 0) / 1000));
  const todo = [...tris], done: THREE.Vector2[][] = [];
  for (let tri = todo.pop(); tri; tri = todo.pop()) {
    const long = tri.map((p, i) => p.distanceTo(tri![(i + 1) % 3])), i = long.indexOf(Math.max(...long)), a = tri[i], b = tri[(i + 1) % 3], c = tri[(i + 2) % 3];
    if (long[i] <= most || done.length + todo.length >= 8000) { done.push(tri); continue; }
    const middle = a.clone().lerp(b, 0.5); todo.push([a, middle, c], [middle, b, c]);
  }
  return done;
}

export function neon(lights: Lights, center: At, ground: Ground, shared: Record<"uNight" | "uFar" | "uTime" | "uScale", THREE.IUniform<number>>, small: boolean, /** Where the place's files are. */ base = "", /** The map's streets, for the glitter, and the daylight, for what stands there by day too. */ city: { roads?: number[][]; hung?: typeof hung; storm?: THREE.IUniform<number>; sun?: Record<"uSun" | "uBeam" | "uShade", THREE.IUniform<THREE.Vector3 | THREE.Color>> } = {}, /** Builds a little at a time, and shows each part once the graphics chip is ready for it, so the page never stops. */ slowly = false, /** Asks for a new picture. A map that stands still draws one only when something changed. */ again: () => void = () => {}) {
  const group = new THREE.Group(), always = new Set<THREE.Object3D>(), flat = flatten(center), to = (p: At) => { const [x, y] = flat(p); return new THREE.Vector2(x / 2, y / 2); };
  let near = false;
  const own: { dispose(): void }[] = [], level = { value: 1 }, halo = { value: 0.16 }, additive = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const;
  /** What shows only at the start of each hour, and for how many minutes. */
  const hourly = new Map<THREE.Object3D, number>(), due = (o: THREE.Object3D) => { const minutes = hourly.get(o); return minutes === undefined || (Date.now() / 60_000) % 60 < minutes; };
  /** What still waits for the graphics chip. */
  const waiting = new Set<THREE.Object3D>(), asked = new Set<THREE.Object3D>();
  const add = (o: THREE.Object3D) => { group.add(o); if (slowly) { o.visible = false; waiting.add(o); } };
  /** Puts up one layer from lists of numbers. */
  const layer = (vertexShader: string, fragmentShader: string, lists: Record<string, [number[], number]>, more: THREE.ShaderMaterialParameters = {}, points = false) => {
    const geometry = new THREE.BufferGeometry();
    for (const [name, [list, size]] of Object.entries(lists)) geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, ...additive, ...more, uniforms: { ...shared, ...more.uniforms } });
    const made = points ? new THREE.Points(geometry, material) : new THREE.Mesh(geometry, material);
    made.frustumCulled = false; made.renderOrder = 21;
    own.push(geometry, material); add(made);
    return made;
  };
  const under = (p: THREE.Vector2) => ground(p.x, -p.y);

  /** One of the place's own pictures. It stays black until it arrives. */
  const pictureOf = (file: string) => { const t = new THREE.Texture(); t.anisotropy = 4; own.push(t); picture(`${base}/${file}`).then((p) => { t.image = p.image; t.flipY = p.flipY; t.needsUpdate = true; again(); }).catch(() => {}); return t; };

  // Bulbs, and a soft glow around each screen.
  const bulb = { position: [[], 3], aColor: [[], 3], aNext: [[], 3], aSize: [[], 2] } as Record<string, [number[], number]>, glow = structuredClone(bulb);
  const shine = (to: typeof bulb, x: number, y: number, z: number, color: number[], next: number[], size: number, phase = 0) => { to.position[0].push(x, y, z); to.aColor[0].push(...color); to.aNext[0].push(...next); to.aSize[0].push(size, phase); };

  const daylight = city.sun ?? { uSun: { value: new THREE.Vector3(0, 1, 0) }, uBeam: { value: new THREE.Vector3(1, 1, 1) }, uShade: { value: new THREE.Vector3(1, 1, 1) } };
  const board = lights.board ? pictureOf(small ? lights.board.replace(".webp", "-small.webp") : lights.board) : new THREE.Texture();

  const screenings = player(board, shared.uTime, again), shownOn: ReturnType<typeof screenings.add>[] = [];
  own.push(screenings);
  const signs = city.hung?.(lights.boards ?? [], lights.fronts ?? [], { to, ground, rgb, head, place, daylight, own, small, layer, storm: city.storm ?? { value: 0 } });
  /** What shows by day too: the names, the round screens, the marquees and a covered street. */
  function* day() {
  const hanging = signs?.day();
  if (hanging) { always.add(hanging); yield; }
  for (const b of lights.balls ?? []) {
    const p = to(b.at), geometry = new THREE.SphereGeometry(b.radius, 64, 40), middle = new THREE.Vector3(p.x, under(p) + b.middle, -p.y), faces = (b.faces ?? []).slice(0, 12);
    geometry.translate(middle.x, middle.y, middle.z);
    const material = new THREE.ShaderMaterial({ vertexShader: ballVertex, fragmentShader: ballFragment, transparent: true, depthWrite: false, uniforms: { ...shared, uMiddle: { value: middle }, uMany: { value: faces.length }, uFaces: { value: Array.from({ length: 12 }, (_, i) => Math.max(0, FACES.indexOf(faces[i]))) }, uColors: { value: [0, 1, 2, 3].map((i) => new THREE.Color(b.colors[i % b.colors.length])) } } });
    const ball = new THREE.Mesh(geometry, material);
    ball.renderOrder = 20; own.push(geometry, material); add(ball); always.add(ball);
  }

  const box = { position: [[], 3], normal: [[], 3], aColor: [[], 4] } as Record<string, [number[], number]>;
  for (const { at, turn, boxes } of lights.pylons ?? []) {
    const p = to(at), foot = under(p), a = (turn * Math.PI) / 180, ahead = [Math.sin(a), Math.cos(a)], side = [-Math.cos(a), Math.sin(a)];
    for (const { x = 0, y = 0, w, d, low, high, color, glow = 0 } of boxes) {
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const u = x + (i * w) / 2, v = y + (j * d) / 2; return [p.x + side[0] * u + ahead[0] * v, p.y + side[1] * u + ahead[1] * v]; }), tint = rgb(color);
      const put = (q: number[], up: number, n: number[]) => { box.position[0].push(q[0], foot + up, -q[1]); box.normal[0].push(n[0], n[1], n[2]); box.aColor[0].push(...tint, glow); };
      c.forEach((m, i) => { const n = c[(i + 1) % 4], l = Math.hypot(n[0] - m[0], n[1] - m[1]) || 1; let o = [(n[1] - m[1]) / l, 0, (n[0] - m[0]) / l]; const mid = [(m[0] + n[0]) / 2 - (c[0][0] + c[2][0]) / 2, (m[1] + n[1]) / 2 - (c[0][1] + c[2][1]) / 2]; if (o[0] * mid[0] - o[2] * mid[1] < 0) o = o.map((q) => -q); for (const [q, up] of [[m, low], [n, low], [n, high], [m, low], [n, high], [m, high]] as const) put(q, up, o); });
      for (const i of [0, 1, 2, 0, 2, 3]) put(c[i], high, [0, 1, 0]);
    }
  }
  if (box.position[0].length) { const made = layer(boxVertex, boxFragment, box, { blending: THREE.NormalBlending, depthWrite: true, side: THREE.DoubleSide, uniforms: daylight }); made.renderOrder = 16; always.add(made); }
  for (const b of lights.balloons ?? []) {
    const p = to(b.at), geometry = new THREE.SphereGeometry(b.radius, 48, 32), material = new THREE.ShaderMaterial({ vertexShader: ballVertex, fragmentShader: balloonFragment, transparent: true, uniforms: { ...shared, ...daylight, uSkin: { value: new THREE.Color(b.skin) }, uSeams: { value: new THREE.Color(b.seams) } } });
    geometry.translate(p.x, under(p) + b.middle, -p.y);
    const made = new THREE.Mesh(geometry, material); made.renderOrder = 16; own.push(geometry, material); add(made); always.add(made);
  }

  yield;
  if (lights.board && lights.signs?.length) {
    const sign = { position: [[], 3], aAt: [[], 2], aColor: [[], 3] } as Record<string, [number[], number]>;
    for (const s of lights.signs) {
      const a = to(s.from), b = to(s.to), foot = (under(a) + under(b)) / 2, [x, y, w, h] = s.cell;
      for (const [p, up, u, v] of [[a, s.low, 0, 1], [b, s.low, 1, 1], [b, s.high, 1, 0], [a, s.low, 0, 1], [b, s.high, 1, 0], [a, s.high, 0, 0]] as const) { sign.position[0].push(p.x, foot + up, -p.y); sign.aAt[0].push(x + u * w, 1 - (y + v * h)); sign.aColor[0].push(1, 1, 1); }
    }
    const names = layer(signVertex, signFragment, sign, { blending: THREE.NormalBlending, uniforms: { uBoard: { value: board } } });
    names.renderOrder = 24; always.add(names);
  }

  yield;
  // Screens of any shape. They play by day too.
  for (const p of lights.panels ?? []) {
    const play = screenings.add({ shows: p.shows, wide: p.wide, high: p.high, hold: p.hold ?? 14, words: p.words }, small);
    shownOn.push(play);
    const rows = p.points.length / p.cols, foot = p.foot && under(to(p.foot)), spots = p.points.map(([lat, lon, up]) => { const q = to([lat, lon]); return [q.x, (foot ?? under(q)) + up, -q.y]; }), g = { position: [[], 3], aAt: [[], 2] } as Record<string, [number[], number]>;
    for (let j = 0; j + 1 < rows; j++) for (let i = 0; i + 1 < p.cols; i++) for (const [k, l] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { g.position[0].push(...spots[(j + l) * p.cols + i + k]); g.aAt[0].push(((i + k) / (p.cols - 1) - 0.5) * p.wide, ((j + l) / (rows - 1) - 0.5) * p.high); }
    const made = layer(panelVertex, panelFragment, g, { side: THREE.DoubleSide, ...(p.add && !p.night ? {} : { blending: THREE.NormalBlending, depthWrite: true }), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { uPicture: { value: play.texture }, uSize: { value: new THREE.Vector2(p.wide, p.high) }, uPower: { value: p.power ?? 1 }, uAdd: { value: p.add && !p.night ? 1 : 0 }, uOnly: { value: p.night ? 1 : 0 } } });
    made.frustumCulled = true; made.onBeforeRender = play.saw;
    made.renderOrder = p.add && !p.night ? 22 : 18; if (!p.add) always.add(made);
  }
  yield;
  if (lights.mall && lights.panels?.[lights.mall.panel]) {
    const m = lights.mall, p = lights.panels[m.panel], a = to(m.from), b = to(m.to), long = a.distanceTo(b), d = b.clone().sub(a).divideScalar(long), g = { position: [[], 3], aAt: [[], 2] } as Record<string, [number[], number]>, LONG = Math.ceil(long / 6), WIDE = 6;
    for (let i = 0; i < LONG; i++) for (let j = 0; j < WIDE; j++) for (const [k, l] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const u = ((i + k) / LONG) * long, v = (((j + l) / WIDE) * 2 - 1) * m.half, x = a.x + d.x * u + d.y * v, y = a.y + d.y * u - d.x * v; g.position[0].push(x, ground(x, -y) + 0.12, -y); g.aAt[0].push(u - long / 2, v); }
    const fill = (l: string[]) => ({ value: Array.from({ length: 12 }, (_, i) => new THREE.Vector3(...rgb(l[Math.min(l.length - 1, Math.floor((i / 12) * l.length))]))) }), screenOf = { uPicture: { value: shownOn[m.panel].texture }, uSize: { value: new THREE.Vector2(p.wide, p.high) } };
    layer(mallVertex, mallFragment, g, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { ...screenOf, uLeft: fill(m.left), uRight: fill(m.right), uAlong: { value: new THREE.Vector3(d.x, 0, -d.y) }, uHigh: { value: m.high }, uHalf: { value: m.half }, uLong: { value: long } } }).renderOrder = 19;
  }
  }
  /** Everything else, which waits until someone wants to see the night. */
  function* dark() {
  if (signs) { signs.dark(); yield; }
  const wash = { position: [[], 3], aAt: [[], 2], aHigh: [[], 3], aColor: [[], 3] } as Record<string, [number[], number]>;
  const flood = structuredClone(wash);
  for (const w of lights.washes ?? []) { yield;
    let ring = w.outline.map(to); const wall = w.look === "light" ? flood : wash;
    if (THREE.ShapeUtils.area(ring) < 0) ring = ring.reverse();
    const { foot, rise } = footing(ground, ring), low = foot + (w.base ? w.base + rise : 0), top = foot + rise + w.top, color = rgb(w.color), about = [top - low, w.strength ?? 1, { wall: 0, lines: 1, floors: 2, glass: 3, light: 0 }[w.look ?? "wall"]], crown = w.crown && rgb(w.crown);
    let along = 0, next = 0;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], long = a.distanceTo(b);
      if (long < 0.05) return;
      // Just outside the wall, so it never fights with it.
      const out = [((b.y - a.y) / long) * 0.35, (-(b.x - a.x) / long) * 0.35];
      for (const [p, y, u] of [[a, low, along], [b, low, along + long], [b, top, along + long], [a, low, along], [b, top, along + long], [a, top, along]] as const) {
        wall.position[0].push(p.x + out[0], y, -(p.y + out[1])); wall.aAt[0].push(u, y - low); wall.aHigh[0].push(...about); wall.aColor[0].push(...color);
      }
      if (crown) for (const step = small ? 4 : 1.2; next < along + long; next += step) { const p = a.clone().lerp(b, Math.max(0, next - along) / long); shine(bulb, p.x + out[0], top + 0.4, -(p.y + out[1]), crown.map((q) => q * 0.5), crown.map((q) => q * 0.5), 0.8); }
      along += long;
    });
  }
  if (wash.position[0].length) layer(washVertex, wallFragment, wash, { blending: THREE.NormalBlending, depthWrite: true }).renderOrder = 17;
  if (flood.position[0].length) layer(washVertex, floodFragment, flood).renderOrder = 17;
  yield;

  // The glow of each lit building: in the air around it, over its roof, and on the ground at its foot.
  const aura = { position: [[], 3], aAt: [[], 2], aSize: [[], 2], aColor: [[], 3] } as Record<string, [number[], number]>, pool = { position: [[], 3], aAt: [[], 2], aColor: [[], 3] } as Record<string, [number[], number]>;
  for (const w of lights.washes ?? []) { yield;
    let ring = w.outline.map(to);
    if (THREE.ShapeUtils.area(ring) < 0) ring = ring.reverse();
    const { foot, rise } = footing(ground, ring), low = foot + (w.base ? w.base + rise : 0), top = foot + rise + w.top, high = top - low, power = (w.strength ?? 1) * (w.look === "glass" ? 0 : w.look && w.look !== "wall" ? 0.6 : 1), tint = rgb(w.color).map((v) => v * power);
    const [x0, x1, y0, y1] = ring.reduce(([a, b, c, d], p) => [Math.min(a, p.x), Math.max(b, p.x), Math.min(c, p.y), Math.max(d, p.y)], [1e9, -1e9, 1e9, -1e9]), half = Math.min(90, Math.hypot(x1 - x0, y1 - y0) / 2);
    if (!power) continue;
    if (high > 9) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      aura.position[0].push((x0 + x1) / 2, low + high * 0.45, -(y0 + y1) / 2); aura.aAt[0].push(u, v); aura.aSize[0].push(half * 1.25 + Math.min(24, half), high * 0.62 + Math.min(30, half * 1.5)); aura.aColor[0].push(...tint.map((q) => q * 0.32));
    }
    for (const tri of THREE.ShapeUtils.triangulateShape(ring, [])) for (const i of tri) { pool.position[0].push(ring[i].x, top + 0.35, -ring[i].y); pool.aAt[0].push(0, 0); pool.aColor[0].push(...tint.map((q) => q * 0.07)); }
    if (!w.base || w.base < 3) {
      const OUT = 32;
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length], long = a.distanceTo(b);
        if (long < 2) return;
        const n = [(b.y - a.y) / long, -(b.x - a.x) / long], steps = Math.max(1, Math.ceil(long / 30));
        for (let s = 0; s < steps; s++) for (const [k, l] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
          const p = a.clone().lerp(b, (s + k) / steps), x = p.x + n[0] * l * OUT, y = p.y + n[1] * l * OUT;
          pool.position[0].push(x, ground(x, -y) + 0.55, -y); pool.aAt[0].push(0, l); pool.aColor[0].push(...tint.map((q) => q * 0.46));
        }
      });
    }
  }
  // Lit haze hangs over a busy street, so the far end stands back from the near one.
  if (lights.glitter) for (const { line } of lights.streets ?? []) { const path = line.map(to); let since = 0; path.forEach((p, i) => { since += i ? p.distanceTo(path[i - 1]) : 0; if (i && since < 95) return; since = 0; const c = rgb(["#ff9a5a", "#a05cff", "#ff5fa8", "#ffb45a", "#5a7dff"][Math.floor(roll(i + 0.3) * 5)]), off = (roll(i + 0.7) - 0.5) * 120; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { aura.position[0].push(p.x + off, under(p) + 34, -p.y); aura.aAt[0].push(u, v); aura.aSize[0].push(190, 92); aura.aColor[0].push(...c.map((q) => q * 0.085)); } }); }
  if (aura.position[0].length) layer(auraVertex, auraFragment, aura).renderOrder = 23;
  yield;

  const screen = { position: [[], 3], aAt: [[], 2], aSize: [[], 3], aColor: [[], 3], aNext: [[], 3] } as Record<string, [number[], number]>;
  for (const [n, s] of (lights.screens ?? []).entries()) {
    yield;
    const a = to(s.from), b = to(s.to), long = a.distanceTo(b), foot = (under(a) + under(b)) / 2, low = foot + s.low, top = foot + s.high, seed = roll(n + 1), one = rgb(s.colors[0]), two = rgb(s.colors[1 % s.colors.length]);
    for (const [p, y, u, v] of [[a, low, 0, 0], [b, low, 1, 0], [b, top, 1, 1], [a, low, 0, 0], [b, top, 1, 1], [a, top, 0, 1]] as const) {
      screen.position[0].push(p.x, y, -p.y); screen.aAt[0].push(u, v); screen.aSize[0].push(long, top - low, seed); screen.aColor[0].push(...one); screen.aNext[0].push(...two);
    }
    const m = a.clone().add(b).divideScalar(2), out = new THREE.Vector2(b.y - a.y, a.x - b.x).divideScalar(long), wide = Math.max(long, top - low), mixed = one.map((v, i) => (v + two[i]) / 2);
    if (s.quiet) continue;
    shine(glow, m.x + out.x * 3, (low + top) / 2, -(m.y + out.y * 3), one, two, wide * 1.8, seed);
    // The pavement in front of it.
    const half = 9 + wide * 0.75, c = m.clone().addScaledVector(out, half * 0.55), CELLS = 3;
    for (let i = 0; i < CELLS; i++) for (let j = 0; j < CELLS; j++) for (const [k, l] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const u = ((i + k) / CELLS) * 2 - 1, v = ((j + l) / CELLS) * 2 - 1, x = c.x + u * half, y = c.y + v * half;
      pool.position[0].push(x, ground(x, -y) + 0.6, -y); pool.aAt[0].push(u, v); pool.aColor[0].push(...mixed.map((q) => q * 0.20));
    }
  }
  if (screen.position[0].length) layer(screenVertex, screenFragment, screen, { blending: THREE.NormalBlending }).renderOrder = 22;
  yield;

  for (const { line, wide, colors, lanes = 3 } of lights.streets ?? []) {
    const path = line.map(to), tints = colors.map(rgb), sides = path.map((p, i) => { const d = (path[i + 1] ?? p).clone().sub(path[i - 1] ?? p).normalize(); return new THREE.Vector2(-d.y, d.x); });
    const ACROSS = 6;
    for (let i = 0; i + 1 < path.length; i++) for (let j = 0; j < ACROSS; j++) for (const [k, l] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const v = ((j + l) / ACROSS) * 2 - 1, p = path[i + k].clone().addScaledVector(sides[i + k], (v * wide) / 2), bright = 0.75 + 0.5 * roll(i + k + 0.5), tint = tints[Math.floor(roll((i + k) * 1.3 + 0.2) * tints.length)];
      pool.position[0].push(p.x, under(p) + 0.5, -p.y); pool.aAt[0].push(0, v); pool.aColor[0].push(...tint.map((q) => q * bright));
    }
    // Evenly spaced along the way, for the traffic to follow.
    const lengths = [0]; for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1] + path[i].distanceTo(path[i - 1]));
    const total = lengths[lengths.length - 1], STEPS = 512, data = new Float32Array(STEPS * 4);
    for (let i = 0, n = 0; i < STEPS; i++) {
      const s = (i / (STEPS - 1)) * total;
      while (n < path.length - 2 && lengths[n + 1] < s) n++;
      const p = path[n].clone().lerp(path[n + 1], (s - lengths[n]) / (lengths[n + 1] - lengths[n] || 1));
      data.set([p.x, under(p), -p.y, 0], i * 4);
    }
    const picture = new THREE.DataTexture(data, STEPS, 1, THREE.RGBAFormat, THREE.FloatType);
    picture.needsUpdate = true; own.push(picture);
    const cars: number[] = [], apart = small ? 30 : 13;
    for (const way of [1, -1]) for (let lane = 0; lane < lanes; lane++) for (let i = 0; i * apart < total; i++) { const luck = roll(i * 7 + lane * 31 + way * 3); if (luck > 0.3) cars.push(((i + luck * 1.6) * apart / total) % 1, way * (6 + lane * 3.6 + roll(i * 3 + lane) * 0.9), 7 + lane * 2.2); }
    const traffic = layer(trafficVertex, pointFragment, { position: [new Array(cars.length).fill(0), 3], aCar: [cars, 3] }, { uniforms: { uLine: { value: picture }, uStreet: { value: new THREE.Vector3(STEPS, total, 0) }, uLevel: level, uSoft: { value: 1.1 } } }, true);
    traffic.name = "traffic";
    const trail = { position: [[], 3], aAt: [[], 3], aWay: [[], 3] } as Record<string, [number[], number]>;
    for (const way of [1, -1]) for (let lane = 0; lane < lanes * 2; lane++) {
      const off = -way * (4.8 + lane * 1.85), half = 0.42, seed = lane * 3 + way + 7;
      for (let i = 0; i + 1 < path.length; i++) for (const [k, l] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) {
        const p = path[i + k].clone().addScaledVector(sides[i + k], off + l * half), d = path[Math.min(path.length - 1, i + 1)].clone().sub(path[i]).normalize().multiplyScalar(way);
        trail.position[0].push(p.x, under(p) + 1.0, -p.y); trail.aAt[0].push((way > 0 ? lengths[i + k] : total - lengths[i + k]), l, seed); trail.aWay[0].push(d.x, 0, -d.y);
      }
    }
    const road = { position: [[], 3], aAt: [[], 2] } as Record<string, [number[], number]>;
    for (let i = 0; i + 1 < path.length; i++) for (const [k, l] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) { const p = path[i + k].clone().addScaledVector(sides[i + k], l * 21); road.position[0].push(p.x, under(path[i + k]) + 0.7, -p.y); road.aAt[0].push(lengths[i + k], l * 21); }
    const asphalt = layer(mallVertex, roadFragment, road, { side: THREE.DoubleSide, blending: THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); asphalt.name = "traffic"; asphalt.renderOrder = 18;
    const streaks = layer(trailVertex, trailFragment, trail, { side: THREE.DoubleSide }); streaks.name = "traffic"; streaks.renderOrder = 20;
  }
  if (pool.position[0].length) layer(poolVertex, poolFragment, pool, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }).renderOrder = 19;
  yield;

  const sparks = new Map<number, typeof bulb>();
  for (const { flash } of lights.bulbs ?? []) if (flash && !sparks.has(flash)) { const none = structuredClone(bulb); for (const k of Object.keys(none)) none[k][0].length = 0; sparks.set(flash, none); }
  for (const { at, colors, size, flash } of lights.bulbs ?? []) at.forEach(([lat, lon, up], i) => {
    const p = to([lat, lon]), n = (i / at.length) * colors.length, k = Math.floor(n);
    shine(flash ? sparks.get(flash)! : bulb, p.x, under(p) + up, -p.y, rgb(colors[k % colors.length]), rgb(colors[(k + 1) % colors.length]), size, flash ? roll(i + 0.5) : (i / at.length) * 2);
  });
  for (const [minutes, some] of sparks) hourly.set(layer(pointVertex, pointFragment, some, { defines: { FLASH: 1 }, uniforms: { uLevel: { value: 1.6 }, uSoft: { value: 1.2 }, uSmallest: { value: 2.2 }, uCarry: { value: 2 } } }, true), minutes);
  if (bulb.position[0].length) layer(pointVertex, pointFragment, bulb, { uniforms: { uLevel: level, uSoft: { value: 1.2 }, uSmallest: { value: 1.7 }, uCarry: { value: 1 } } }, true);
  if (glow.position[0].length) layer(pointVertex, pointFragment, glow, { uniforms: { uLevel: halo, uSoft: { value: 2.2 }, uSmallest: { value: 1 }, uCarry: { value: 1 } } }, true);
  yield;

  const beam = { position: [[], 3], aAt: [[], 2], aColor: [[], 3] } as Record<string, [number[], number]>;
  for (const b of lights.beams ?? []) {
    const p = to(b.at), foot = under(p) + b.base, SIDES = 12, tint = rgb(b.color).map((v) => v * 0.13);
    // Shells inside each other, so it is brightest in the middle and has no hard edge.
    for (const k of [1, 0.8, 0.6, 0.42, 0.26, 0.12]) for (let i = 0; i < SIDES; i++) for (const [j, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const a = ((i + j) / SIDES) * Math.PI * 2, r = b.wide * k * (0.5 + v * 1.6);
      beam.position[0].push(p.x + r * Math.cos(a), foot + v * b.high, -p.y + r * Math.sin(a)); beam.aAt[0].push(0, v); beam.aColor[0].push(...tint);
    }
  }
  if (beam.position[0].length) layer(poolVertex, beamFragment, beam);
  yield;

  const lake = { position: [[], 3], aColor: [[], 3], aNext: [[], 3], aLit: [[], 1] } as Record<string, [number[], number]>;
  for (const l of lights.lakes ?? []) { yield;
    const ring = l.outline.map(to), one = rgb(l.colors[0]), two = rgb(l.colors[1 % l.colors.length]), tris = THREE.ShapeUtils.triangulateShape(ring, []).map((tri) => tri.map((i) => ring[i]));
    for (const p of (l.lit ? tris : draped(tris)).flat()) { lake.position[0].push(p.x, under(p) + (l.lit ? 0.5 : 0.4), -p.y); lake.aColor[0].push(...one); lake.aNext[0].push(...two); lake.aLit[0].push(l.lit ? 1 : 0); }
  }
  if (lake.position[0].length) layer(lakeVertex, lakeFragment, lake, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }).renderOrder = 19;
  yield;

  if (lights.glitter && city.roads) {
    const dust = structuredClone(bulb); for (const k of Object.keys(dust)) dust[k][0].length = 0;
    const most = small ? lights.glitter.most / 5 : lights.glitter.most, hues = lights.glitter.colors.map(rgb), long = city.roads.map(([, ...l]) => { let n = 0; for (let i = 0; i + 3 < l.length; i += 2) n += Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]); return n / 2; }), all = long.reduce((a, b) => a + b, 0), apart = Math.max(9, all / most);
    let left = 0, k = 0;
    for (const [, ...l] of city.roads) { yield; for (let i = 0; i + 3 < l.length; i += 2) {
      const [ax, ay, bx, by] = [l[i] / 2, l[i + 1] / 2, l[i + 2] / 2, l[i + 3] / 2], d = Math.hypot(bx - ax, by - ay);
      for (; left < d; left += apart * (0.4 + 1.2 * roll(++k))) { const t = left / d, off = (roll(k + 0.3) - 0.5) * 2, wide = off * Math.abs(off) * 46, x = ax + (bx - ax) * t - ((by - ay) / d) * wide, y = ay + (by - ay) * t + ((bx - ax) / d) * wide, luck = roll(k + 0.7), c = hues[Math.floor(luck * luck * hues.length)], dim = 0.35 + 0.65 * roll(k + 0.11); shine(dust, x, ground(x, -y) + 2.5 + 6 * roll(k + 0.5), -y, c.map((q) => q * dim), c.map((q) => q * dim * (0.55 + 0.45 * roll(k + 0.9))), 2.1, luck * 9); }
      left -= d;
    } }
    layer(pointVertex, pointFragment, dust, { uniforms: { uLevel: { value: 1.5 }, uSoft: { value: 0.8 }, uSmallest: { value: 1.9 }, uCarry: { value: 2.6 } } }, true);
  }
  yield;

  // The clutter of a busy street: shop fronts, small signs and lamps, thickest at its edges.
  if (lights.glitter) {
    const glints = structuredClone(bulb); for (const k of Object.keys(glints)) glints[k][0].length = 0;
    const hues = ["#ffb866", "#ffd9a0", "#fff1dc", "#ffa348", "#ff5fc8", "#b45cff", "#4f7dff", "#38e0ff", "#ff4a3d", "#ffd23f"].map(rgb);
    const wet = (lights.lakes ?? []).filter((l) => !l.lit).map((l) => l.outline.map(to)), inside = (ring: THREE.Vector2[], x: number, y: number) => ring.reduce((odd, a, i) => { const b = ring[(i + 1) % ring.length]; return a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x ? !odd : odd; }, false);
    // Only near something that is lit, so an empty lot stays dark.
    const lively = new Set<string>(), spots = [...(lights.washes ?? []).filter((w) => !w.base && w.look !== "glass").flatMap((w) => w.outline), ...(lights.screens ?? []).map((s) => s.from)];
    for (const at of spots) { const p = to(at), i = Math.floor(p.x / 45), j = Math.floor(p.y / 45); for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) lively.add(`${i + u},${j + v}`); }
    let k = 0;
    for (const { line, wide } of lights.streets ?? []) { const path = line.map(to); for (let i = 0; i + 1 < path.length; i++) { yield; const a = path[i], b = path[i + 1], d = a.distanceTo(b) || 1; for (let m = Math.round(d * (small ? 0.5 : 2.2)); m > 0; m--) {
      k += 1; const t = roll(k), far = roll(k + 0.2), off = (roll(k + 0.4) < 0.5 ? -1 : 1) * (wide * 0.34 + 150 * far * far), x = a.x + (b.x - a.x) * t - ((b.y - a.y) / d) * off, y = a.y + (b.y - a.y) * t + ((b.x - a.x) / d) * off, luck = roll(k + 0.6), c = hues[Math.floor(luck ** 1.35 * hues.length)], dim = 0.4 + 0.6 * roll(k + 0.8);
      if (!lively.has(`${Math.floor(x / 45)},${Math.floor(y / 45)}`) || wet.some((ring) => inside(ring, x, y))) continue;
      shine(glints, x, ground(x, -y) + 1.5 + 11 * roll(k + 0.5) ** 2, -y, c.map((q) => q * dim), c.map((q) => q * dim * (0.4 + 0.6 * roll(k + 0.9))), 1.1 + 2.6 * roll(k + 0.13) ** 3, luck * 9);
    } } }
    if (k) layer(pointVertex, pointFragment, glints, { uniforms: { uLevel: { value: 1.2 }, uSoft: { value: 1 }, uSmallest: { value: 1.6 }, uCarry: { value: 1.4 } } }, true);
    // The glow of a whole city on the haze above the horizon.
    const sky = new THREE.SphereGeometry(30_000, 48, 24), haze = new THREE.ShaderMaterial({ ...additive, side: THREE.BackSide, uniforms: shared, vertexShader: `varying vec3 vWay; void main() { vec3 p = position + cameraPosition; vWay = position; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`, fragmentShader: `uniform float uNight; varying vec3 vWay; void main() { float h = normalize(vWay).y; gl_FragColor = vec4((vec3(0.21, 0.115, 0.055) * exp(-max(h + 0.02, 0.0) * 26.0) + vec3(0.024, 0.014, 0.044) * exp(-max(h, 0.0) * 6.0)) * smoothstep(-0.30, -0.12, h) * uNight, 1.0); }` }), dome = new THREE.Mesh(sky, haze);
    dome.frustumCulled = false; dome.renderOrder = 15; own.push(sky, haze); add(dome);
  }
  yield;

  // Strings that show the same film, or chase in the same colors, are one layer.
  const strings = new Map<string, NonNullable<Lights["strings"]>>();
  for (const l of lights.strings ?? []) { const same = JSON.stringify([l.film ?? l.colors, l.step, l.size]); strings.set(same, [...(strings.get(same) ?? []), l]); }
  for (const list of strings.values()) {
    yield;
    const { step, size, colors, film } = list[0], f = film === undefined ? undefined : lights.films?.[film], a = f && to(f.from), way = f && to(f.to).sub(a!), long = way?.length() ?? 1, high = f ? f.high - f.low : 1, g = { position: [[], 3], aWay: [[], 3], aAt: [[], 4], aOn: [[], 2] } as Record<string, [number[], number]>;
    way?.divideScalar(long);
    for (const { line } of list) {
      let n = 0;
      const spots = line.map(([lat, lon, up]) => { const p = to([lat, lon]); return { on: new THREE.Vector3(p.x, under(p) + up, -p.y), at: f ? [p.clone().sub(a!).dot(way!) - long / 2, up - f.low - high / 2] : [0, 0] }; });
      for (let i = 0; i + 1 < spots.length; i++) {
        const [p, q] = [spots[i], spots[i + 1]], d = q.on.clone().sub(p.on), far = d.length() || 1, many = Math.max(1, Math.round(far / step));
        for (const [k, side] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) { const m = k ? q : p; g.position[0].push(...m.on.toArray()); g.aWay[0].push(d.x / far, d.y / far, d.z / far); g.aAt[0].push(m.at[0], m.at[1], (q.at[0] - p.at[0]) / far, (q.at[1] - p.at[1]) / far); g.aOn[0].push(n + k * many, side); }
        n += many;
      }
    }
    const play = f && screenings.add({ shows: f.shows, wide: long, high, hold: f.hold ?? 14 }, small), look: Record<string, THREE.IUniform> = play ? { uPicture: { value: play.texture }, uPictureSize: { value: new THREE.Vector2(long, high) }, uSmallest: { value: 2.4 }, uPower: { value: f.power ?? 1 } } : { uColors: { value: colors.map((c) => new THREE.Vector3(...rgb(c))) }, uSmallest: { value: 0.7 }, uPower: { value: 1 } };
    const made = layer(stringVertex, stringFragment, g, { side: THREE.DoubleSide, defines: play ? { FILM: 1 } : { MANY: colors.length }, uniforms: { uStep: { value: step }, uSize: { value: size / 2 }, ...look } });
    made.frustumCulled = true; if (play) made.onBeforeRender = play.saw;
  }
  const jet = { position: [[], 3], aAt: [[], 2], aJet: [[], 2] } as Record<string, [number[], number]>, all = lights.jets ?? [];
  all.forEach(({ at, high }, i) => {
    const p = to(at), y = under(p) + 0.5;
    for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { jet.position[0].push(p.x, y, -p.y); jet.aAt[0].push(u, v); jet.aJet[0].push(high, i / all.length); }
  });
  if (all.length) layer(jetVertex, jetFragment, jet, { side: THREE.DoubleSide });
  }

  const lens = bloom(false, again);
  own.push(lens);
  const jobs = [day(), dark()], eye = new THREE.PerspectiveCamera();
  let lit = shared.uNight.value > 0.02, gone = false;
  if (!slowly) for (const j of jobs) while (!j.next().done);
  const seen = (o: THREE.Object3D) => !waiting.has(o) && (always.has(o) || lit) && due(o) && !(near && o.name === "traffic");
  return {
    group,
    /** Finishes a picture that was just drawn, the way a camera would see it, and gets the next part ready. `glow` is false when the Christmas lights already did the first. */
    finish(renderer: THREE.WebGLRenderer, glow = true) {
      if (glow && lights.glitter && shared.uNight.value > 0.02 && lens.ready(renderer)) lens.over(renderer, shared.uNight.value);
      screenings.play(renderer);
      // A few at once, because the graphics chip works on them side by side.
      for (const next of waiting) {
        if (asked.size >= 4) break;
        if (asked.has(next)) continue;
        asked.add(next);
        renderer.compileAsync(next, eye, group.parent as THREE.Scene).catch(() => {}).then(() => { if (gone) return; asked.delete(next); waiting.delete(next); next.visible = seen(next); again(); });
        break;
      }
      if (asked.size < Math.min(4, waiting.size)) again();
    },
    /** By day only the names and the big round screens show. Call it for every picture: it also builds what is still missing, a few milliseconds at a time. */
    night(on: boolean) {
      lit = on;
      for (const o of group.children) o.visible = seen(o);
      const until = performance.now() + 5;
      while (jobs.length && (jobs.length > 1 || on) && performance.now() < until) if (jobs[0].next().done) jobs.shift();
      if (jobs.length && (jobs.length > 1 || on)) again();
    },
    /** From the street, real cars drive by, and a glow the size of a house would fill the view. */
    close(on: boolean) { near = on; halo.value = on ? 0.08 : 0.16; for (const o of group.children) o.visible = seen(o); },
    dispose() { gone = true; group.removeFromParent(); for (const o of own) o.dispose(); },
  };
}
