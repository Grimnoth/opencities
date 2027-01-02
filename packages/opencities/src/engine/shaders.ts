import { rooms, spill } from "./spill.ts";
import { concrete } from "./concrete.ts";
import { mirror } from "./mirror.ts";
import { PHOTO_ATLAS_GRID, PHOTO_PAD, PHOTO_SIZE } from "./scenery-format.mjs";
import { dome, horizon } from "./sky.ts";
import { FOUR_LANES } from "./traffic.ts";
import { tunneled } from "./tunnel-light.ts";
import { BOX, MELT, WIND } from "./weather.ts";

/** Late afternoon light, shared by every city. */
export const LIGHT = { sky: "#4a80b4", mid: "#9dbfd6", horizon: "#ecdcc6", storm: "#a3abb4", water: "#3d6278", sand: "#e0d3b5" };
/** Where the sun is: east, up, south. Shadows on the ground use the same direction. */
export const SUN = [-0.62, 0.6, 0.5] as const;

/** The kinds of rock that can be drawn: sheer `granite` walls, rounded granite `domes`, volcanic `tuff`, level `beds` of sandstone, `karst`, which is pitted limestone, and `caldera`, the cut edge of a volcano: lava, red cinder and pale ash in layers. */
export type Stone = "granite" | "domes" | "tuff" | "beds" | "karst" | "caldera";
/** The number each kind has in the shader, its color where the style gives none, and how level ground may be and still show it, as the upward part of its slope: all of it below the first, none above the second. */
export const STONES: Record<Stone, { kind: number; color: string; shows: [number, number] }> = {
  granite: { kind: 1, color: "#c6c1b6", shows: [0.72, 0.9] },
  domes: { kind: 2, color: "#c9c4ba", shows: [0.78, 0.95] },
  tuff: { kind: 3, color: "#a08a6c", shows: [0.8, 0.95] },
  beds: { kind: 4, color: "#a39b8d", shows: [0.68, 0.85] },
  karst: { kind: 5, color: "#b9b3a6", shows: [0.7, 0.88] },
  caldera: { kind: 6, color: "#6d5549", shows: [0.9, 0.985] },
};

/** How common each thing is on small houses, from 0 to 1. */
export type HomeShares = { /** Iron over the windows. */ bars: number; /** A gate for a car. */ gates: number; /** A porch, where there is room. */ porches: number };
/** Small houses up close, for someone who walks. A `town` on the same map can have shares of its own. */
export type Homes = HomeShares & { coping: string[]; iron: string[]; doors: string[]; town?: HomeShares & { at: [lat: number, lon: number]; reach: number } };
/** Streets up close: the paint of the curbs of main streets, grass on the strip between two roadways, lamps with two arms on that strip, and the colors of shop awnings. */
export type StreetLook = { curb?: string; median?: string; twinLamps?: boolean; awnings?: string[] };
export type Look = { homes?: Homes; street?: StreetLook; /** Bushes under 3 m are low brown and olive cushions, as on dry Aegean hills. */ scrub?: boolean; front?: { bay: number; inset: number; sill: number; frame: number; brick: number; balconies?: boolean }; walls: string[]; roofs: string[]; ground: string; road: string; green: string; /** The country beyond an inland map's edge. */ wild?: string; /** The color of rivers, lakes and the sea, for brown or green water. Without it, they are blue, with the waves of the sea. */ water?: string; /** Colors of pitched tile roofs, where small buildings usually have them. */ tiles?: string[]; /** How many of those small buildings have one, from 0 to 1. Without it, 0.85. The rest are flat. */ pitched?: number; /** Water tanks on flat roofs, and how many roofs have one, from 0 to 1. */ tanks?: { colors: string[]; share: number }; /** With `tiles`, gives low houses single slopes, gables and peaks at their own pitch, in these colors. */ clay?: string[]; /** Pines and firs instead of trees with round crowns. */ conifers?: boolean; /** Country roads: no sidewalks, crossings, street lamps or traffic lights. */ country?: boolean; /** Roads of bare concrete slabs instead of asphalt, with grass right up to them: no sidewalks, crosswalks, lane lines or traffic lights. */ concrete?: boolean; /** From this height in meters, wall colors fade toward stone and concrete, because towers are rarely brick. Without it, 40. */ brickTo?: number; /** How common glass fronts are, where 1 is typical and 0.5 is half as many. */ glass?: number; /** How much of the aerial photo shows on streets and roofs, where 1 is all of it. In narrow streets a photo mostly shows leaning buildings. Parks always show it. */ photo?: number; /** On a hilly map, streets and parks within this many meters of the center are painted in a second, sharper picture. It takes 22 MB of graphics memory. */ close?: number; /** Above this many meters over the map's zero, the ground shows all of the photo. For a mountain beside a town whose photo is from a satellite, too coarse for its streets. */ open?: number; /** The color of bare cliffs in high mountains, where snow in the photo stays white on them. Without it, cliffs are pale granite. */ rock?: string; /** What the bare rock is, so it is drawn with the right marks. Without it, cliffs look like old weathered granite. The color still comes from `rock`. */ stone?: Stone; /** How far the air is clear in a park, or in a city in the mountains, in meters, where 11,000 is typical. Thin mountain air is clearer. */ clear?: number; /** The far edge of the country around a park fades into the sky, for a map seen from high up in clear air. */ fades?: boolean };

/** The time of day. See light.ts. */
const day = /* glsl */ `
  uniform vec3 uSun; uniform vec3 uDisc; uniform vec3 uBeam; uniform vec3 uShade; uniform vec3 uGround; uniform vec3 uGlare; uniform float uDark; uniform float uNight;
`;

export const fog = /* glsl */ `
  ${day}
  uniform vec3 uHorizon; uniform vec3 uMid;
  uniform float uFar;
  uniform float uSnow; uniform float uRain;
  /** x: the height where rain turns to snow. y: how much rain falls. z: how stormy the air is. */
  uniform vec3 uFrost;
  /** How much fresh snow lies at a height: everywhere while it snows, and only up in the cold while it rains. */
  float frostAt(float y) { return max(uSnow, uFrost.y * smoothstep(uFrost.x - ${MELT}.0, uFrost.x + ${MELT}.0, y)); }
  ${horizon}
  ${tunneled}
  /** Puts the air in front of a color. d: how deep it lies in the picture, at: where it is. Everything outdoors ends with this, so it also gives shade a cooler and sunlight a warmer tone. After Jetpack City, see DATA-LICENSE.md. */
  vec3 haze(vec3 c, float d, vec3 at) {
    // In a tunnel. What works out its own light there says OWN_LIGHT, and the rest is taken to lie flat, like the marks on a road.
    #if defined(TUNNELED) && !defined(OWN_LIGHT)
    vec4 inside = tunnelAt(at, vec3(0.0, 1.0, 0.0));
    if (inside.a < 1.0) c = c * inside.a + c / mix(1.0, 0.35, uNight) * inside.rgb;
    #endif
    float g = dot(c, vec3(0.3, 0.59, 0.11)), day = 1.0 - uNight;
    c = mix(c, c * c * (3.0 - 2.0 * c), 0.22 * day * step(g, 1.0));
    c *= mix(vec3(1.0), mix(vec3(0.95, 1.0, 1.05), vec3(1.03, 1.0, 0.95), smoothstep(0.08, 0.6, g)), day * (0.3 + 0.7 * uAir));
    vec3 way = at - cameraPosition; float t = max(length(way), 0.001); way /= t;
    // Air is thickest near the ground, so towers rise out of it. This is the mean along the line of sight.
    float a = max(cameraPosition.y, 0.0) / 140.0, b = max(at.y, 0.0) / 140.0, low = abs(b - a) < 0.01 ? exp(-a) : (exp(-a) - exp(-b)) / (b - a);
    // In a storm it is as thick high up, where it is cloud.
    low = mix(low, 1.0, uFrost.z);
    float much = mix(1.7, 1.2, min(uNight * 4.0, 1.0)) * max(t / uFar - 0.2, 0.0) * (0.45 + 0.9 * low);
    // Blue light is scattered most, so far things turn blue first.
    vec3 through = exp(-much * vec3(0.86, 1.0, 1.2)), air = airAt(way);
    vec3 blue = mix(air, uMid, 0.6 * exp(-much) * uAir * (1.0 - 0.7 * max(dot(way, uDisc), 0.0)));
    return mix(c * through + blue * (1.0 - through), air, smoothstep(uFar * 0.5, uFar * 1.25, d));
  }
  ${spill}
`;

/** The real ground from above, sharpest near the center, or wherever the sharper photos were taken. Used only where a city has photos. */
export const photo = /* glsl */ `
  #ifdef PHOTO
  uniform sampler2D uPhotoNear; uniform sampler2D uPhotoMid; uniform sampler2D uPhotoFar; uniform float uPhoto; uniform float uTown; uniform float uOpen; uniform vec3 uWidth; uniform vec2 uNearAt; uniform vec2 uMidAt;
  #ifdef STREAMED_SCENERY
    uniform sampler2D uPhotoAtlas; uniform sampler2D uPhotoLookup; uniform vec3 uPhotoGrid; uniform float uPhotoLookupSize;
    vec3 photoAt(sampler2D base, vec2 uv, float grid, float band) {
      vec2 point = vec2(uv.x, 1.0 - uv.y) * grid;
      vec2 cell = floor(point);
      if (min(cell.x, cell.y) >= 0.0 && max(cell.x, cell.y) < grid) {
        vec2 address = (cell + vec2(0.5, band * uPhotoLookupSize + 0.5)) / vec2(uPhotoLookupSize, 3.0 * uPhotoLookupSize);
        float slot = floor(texture2D(uPhotoLookup, address).r * 255.0 + 0.5) - 1.0;
        if (slot >= 0.0) {
          const float columns = ${PHOTO_ATLAS_GRID}.0, stride = ${PHOTO_SIZE + PHOTO_PAD * 2}.0;
          vec2 start = vec2(mod(slot, columns), floor(slot / columns)) * stride + ${PHOTO_PAD}.0;
          return texture2D(uPhotoAtlas, (start + fract(point) * ${PHOTO_SIZE}.0) / (columns * stride)).rgb;
        }
      }
      return texture2D(base, uv).rgb;
    }
  #endif
  #ifdef TILED
  // On the shared map each tile has one photo: its west and north edge, then how wide and deep it is.
  uniform sampler2D uPhotoTile; uniform vec4 uTile;
  vec2 onTile(vec2 at) { return vec2((at.x - uTile.x) / uTile.z, 1.0 - (at.y - uTile.y) / uTile.w); }
  vec3 fromAbove(vec2 at) { return texture2D(uPhotoTile, onTile(at)).rgb; }
  #else
  vec3 fromAbove(vec2 at) {
    vec2 to = vec2(at.x, -at.y);
    vec2 mid = to - uMidAt, near = to - uNearAt;
    float outMid = max(abs(mid.x), abs(mid.y)), outNear = max(abs(near.x), abs(near.y));
    #ifdef STREAMED_SCENERY
    vec3 c = photoAt(uPhotoFar, to / (2.0 * uWidth.z) + 0.5, uPhotoGrid.z, 2.0);
    c = mix(c, photoAt(uPhotoMid, mid / (2.0 * uWidth.y) + 0.5, uPhotoGrid.y, 1.0), 1.0 - smoothstep(0.86 * uWidth.y, 0.993 * uWidth.y, outMid));
    return mix(c, photoAt(uPhotoNear, near / (2.0 * uWidth.x) + 0.5, uPhotoGrid.x, 0.0), 1.0 - smoothstep(0.833 * uWidth.x, 0.992 * uWidth.x, outNear));
    #else
    vec3 c = texture2D(uPhotoFar, to / (2.0 * uWidth.z) + 0.5).rgb;
    c = mix(c, texture2D(uPhotoMid, mid / (2.0 * uWidth.y) + 0.5).rgb, 1.0 - smoothstep(0.86 * uWidth.y, 0.993 * uWidth.y, outMid));
    return mix(c, texture2D(uPhotoNear, near / (2.0 * uWidth.x) + 0.5).rgb, 1.0 - smoothstep(0.833 * uWidth.x, 0.992 * uWidth.x, outNear));
    #endif
  }
  #endif
  /** From 0 where the photo is sharp enough to show an ordinary street, to 1 where a street is a pixel or two wide in it and only smears. */
  float smeared(vec2 at) {
    #ifdef TILED
    float grain = uTile.z / float(textureSize(uPhotoTile, 0).x);
    #else
    vec2 to = vec2(at.x, -at.y), mid = abs(to - uMidAt), near = abs(to - uNearAt);
    // Meters in one pixel of each photo.
    #ifdef STREAMED_SCENERY
    vec3 each = 2.0 * uWidth / (uPhotoGrid * ${PHOTO_SIZE}.0);
    #else
    vec3 each = 2.0 * uWidth / vec3(textureSize(uPhotoNear, 0).x, textureSize(uPhotoMid, 0).x, textureSize(uPhotoFar, 0).x);
    #endif
    float grain = mix(each.z, each.y, 1.0 - smoothstep(0.86 * uWidth.y, 0.993 * uWidth.y, max(mid.x, mid.y)));
    grain = mix(grain, each.x, 1.0 - smoothstep(0.833 * uWidth.x, 0.992 * uWidth.x, max(near.x, near.y)));
    #endif
    return smoothstep(1.6, 3.2, grain);
  }
  #endif
`;
/** Light from the sky on something that faces n: warm from the side of the sun, blue from the other. An overcast sky lights every side alike. Comes after `fog`. */
export const skylight = /* glsl */ `
  vec3 skylight(vec3 n) {
    vec2 sunny = uDisc.xz / max(length(uDisc.xz), 0.001);
    return mix(vec3(0.46, 0.51, 0.60), vec3(0.62, 0.67, 0.75), 0.5 + 0.5 * n.y) * mix(vec3(1.0), mix(vec3(0.90, 0.96, 1.05), vec3(1.10, 1.03, 0.95), 0.5 + 0.5 * dot(n.xz, sunny)), (1.0 - uNight) * uAir);
  }
`;
/** Whether the sun reaches a spot, or another building is in the way. */
export const sunlight = /* glsl */ `
  #ifdef PHOTO
  uniform sampler2D uSunMap; uniform mat4 uSunView; uniform float uShaded;
  #ifdef HILLS
  // On slopes, shadows can't be flattened onto the ground, so a second, wider map carries them to the edge of the city.
  uniform sampler2D uWideMap; uniform mat4 uWideView;
  float wide(vec3 p) {
    vec3 s = (uWideView * vec4(p, 1.0)).xyz * 0.5 + 0.5;
    if (max(abs(s.x - 0.5), abs(s.y - 0.5)) > 0.495) return 1.0;
    vec2 size = vec2(textureSize(uWideMap, 0)), at = s.xy * size - 0.5, f = fract(at);
    float open = 0.0;
    for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) open += (i == 0 ? 1.0 - f.x : f.x) * (j == 0 ? 1.0 - f.y : f.y) * step(s.z - 0.0002, texture2D(uWideMap, (floor(at) + 0.5 + vec2(float(i), float(j))) / size).r);
    return open;
  }
  #endif
  float reached(vec3 p, vec3 n) {
    vec3 s = (uSunView * vec4(p + n * 1.6, 1.0)).xyz * 0.5 + 0.5;
    float edge = max(abs(s.x - 0.5), abs(s.y - 0.5));
    #ifdef HILLS
    if (uShaded < 0.5) return 1.0;
    float past = edge > 0.42 ? wide(p + n * 1.6) : 1.0;
    if (edge > 0.495) return past;
    #else
    float past = 1.0;
    if (uShaded < 0.5 || edge > 0.495) return 1.0;
    #endif
    float open = 0.0;
    // The outer samples count by how far the spot sits into its cell, so an edge is a smooth line instead of steps.
    vec2 size = vec2(textureSize(uSunMap, 0)), at = s.xy * size - 0.5, f = fract(at);
    for (int i = -1; i <= 2; i++) for (int j = -1; j <= 2; j++) open += (i == -1 ? 1.0 - f.x : i == 2 ? f.x : 1.0) * (j == -1 ? 1.0 - f.y : j == 2 ? f.y : 1.0) * step(s.z - 0.0002, texture2D(uSunMap, (floor(at) + 0.5 + vec2(float(i), float(j))) / size).r);
    return mix(open / 9.0, past, smoothstep(0.42, 0.495, edge));
  }
  #endif
`;

/** How much farther away the back of a wall counts, as a share of its distance: 1 cm at 10 m. Enough for the depth of the picture to tell two walls apart, and less than what hangs on the outside of a wall. */
export const BEHIND = 0.001;
/** How much farther away a building can count by its own number, so two that lie in the same place never tie. It stays well below `BEHIND`, and only ever moves a building back, so what hangs on its walls stays in front. */
export const APART = 0.0004;
export const buildingVertex = /* glsl */ `
  attribute vec2 aWall; // window bays along the wall, meters up (up is -1 on roofs)
  attribute vec4 aTurn; attribute vec2 aLow; // normal, knowledge and use packed with facade, then seed and height
  #ifdef PAINT
  attribute vec4 aPaint; flat varying vec3 vPaint; // its real color, or below 0 when nobody recorded one, which the fourth number of aPaint says
  #ifdef SURFACES
  uniform bool uPainted;
  #endif
  #endif
  varying vec2 vWall; flat varying vec4 vBuild; varying vec3 vNormal2; varying vec3 vPos; varying float vDist;
  #ifdef ROOMS
  varying vec2 vRoomOffset;
  #endif
  void main() {
    vWall = aWall; vPos = position;
    #ifdef ROOMS
    // Keep neighboring pixels precise even on walls miles from the map center.
    vRoomOffset = position.xz - cameraPosition.xz;
    #endif
    float both = floor(aTurn.w * 32767.0 + 0.5), known = floor(both / 8.0);
    vBuild = vec4(aLow.x, known, both - known * 8.0, aLow.y); vNormal2 = aTurn.xyz;
    #ifdef PAINT
    vPaint = aPaint.a > 0.5 ? aPaint.rgb : vec3(-1.0);
    #ifdef SURFACES
    if (!uPainted) vPaint = vec3(-1.0);
    #endif
    #endif
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
    #ifndef MODEL
    // Two walls or roofs in exactly the same place would flicker, so each building counts as a little farther away, by its own number. Where two buildings touch, the back of one wall lies on the front of the other. A wall seen from behind counts as farther still, so the front wins.
    float late = ${APART} * fract(aLow.x * 0.6180339);
    if (aWall.y >= 0.0 && dot(mat3(modelViewMatrix) * aTurn.xyz, mv.xyz) > 0.0) late += ${BEHIND};
    gl_Position.z -= late * projectionMatrix[3][2];
    #endif
  }
`;

/** Facades. The map doesn't say which one a real building has, so each is picked by height. */
export const FACADE = { punched: 0, glass: 1, ribbon: 2, piers: 3, plant: 4, plain: 5, lit: 6, flood: 7 } as const;

export const buildingFragment = /* glsl */ `
  #ifdef MODEL
  #define ROOF 0.25
  #else
  #define ROOF 0.9
  #endif
  #define OWN_LIGHT
  ${fog}
  ${photo}
  ${sunlight}
  ${skylight}
  uniform vec3 uTone[4]; uniform float uHelp; uniform float uShow; uniform vec3 uWalls[6]; uniform vec3 uRoofs[6]; uniform float uStorm; uniform float uHours; uniform vec3 uSky; uniform vec3 uFaced; // where houses have real fronts: the middle, and how far they reach
  ${mirror}
  // The shared map draws many places at once, so it has no style of its own.
  #ifdef TILED
  #define uDistrict (-1.0)
  #else
  uniform float uDistrict;
  #endif
  varying vec2 vWall; flat varying vec4 vBuild; varying vec3 vNormal2; varying vec3 vPos; varying float vDist;
  #ifdef ROOMS
  varying vec2 vRoomOffset;
  #endif
  uniform float uBrick; uniform vec4 uFront; // inset, sill, frame contrast, brick threshold
  #ifdef SURFACES
  ${concrete}
  // Project onto the face in meters, not window bays. The second axis runs up the roof slope.
  vec2 surface(vec3 n, bool roof, float tall, vec3 paint, vec3 dx, vec3 dy, vec3 eye, float sun) {
    bool tiles = roof && abs(n.y) < 0.99;
    bool brick = !roof && tall < 40.0 && paint.r > uFront.w * paint.b && paint.r < 0.7;
    bool concrete = roof || tall > 40.0 || paint.r < 1.1 * paint.b;
    vec2 size = tiles ? vec2(2.0) : brick ? vec2(1.2, 0.825) : concrete ? vec2(3.0, 2.1) : vec2(2.0);
    vec3 across = roof && !tiles ? vec3(1.0, 0.0, 0.0) : normalize(vec3(n.z, 0.0, -n.x));
    mat2x3 axes = mat2x3(across / size.x, cross(n, across) / size.y);
    vec2 uv = vPos * axes, du = dx * axes, dv = dy * axes;
    vec4 sampleHere = textureGrad(uSurfaces, uv, du, dv);
    float grain = (tiles ? sampleHere.a : brick ? sampleHere.r : concrete ? sampleHere.b : sampleHere.g) - 128.0 / 255.0;
    float light = 0.0;
    if (vDist < 85.0 && sun > 0.0 && uNight < 1.0) {
      // Estimate relief along the sun with one nearby sample at the same mip level.
      vec4 sampleSun = textureGrad(uSurfaces, uv + 0.025 * (uSun * axes), du, dv);
      float toward = (tiles ? sampleSun.a : brick ? sampleSun.r : concrete ? sampleSun.b : sampleSun.g) - 128.0 / 255.0;
      float depth = tiles ? 0.65 : brick ? 0.55 : concrete ? 0.28 : 0.18;
      float slope = clamp((grain - toward) * depth, -0.16, 0.16);
      // Tile catches a tighter highlight than rough masonry. Dark joints stay matte.
      float shine = tiles ? 0.09 : brick ? 0.012 : concrete ? 0.025 : 0.04;
      float glint = pow(max(dot(reflect(-eye, n), uSun), 0.0), tiles ? 16.0 : 4.0);
      light = (slope + shine * glint * (1.0 + 2.0 * grain)) * sun * (1.0 - uNight) * (1.0 - smoothstep(25.0, 85.0, vDist));
    }
    return vec2(grain, light);
  }
  #endif
  #ifdef PAINT
  flat varying vec3 vPaint;
  #endif
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  ${rooms}
  // Soft, uneven patches from 0 to 1, about one to a unit.
  float cloud(vec2 p) {
    vec2 i = floor(p), f = p - i;
    f *= f * (3.0 - 2.0 * f);
    return mix(mix(hash(vec3(i, 7.0)), hash(vec3(i + vec2(1.0, 0.0), 7.0)), f.x), mix(hash(vec3(i + vec2(0.0, 1.0), 7.0)), hash(vec3(i + 1.0, 7.0)), f.x), f.y);
  }
  // How much of a pixel this wide falls between a and b in each repeat. Far away it settles on the average, so walls never shimmer.
  float upTo(float x, float a, float b) { return floor(x) * (b - a) + clamp(fract(x) - a, 0.0, b - a); }
  // Two neighboring bands share both pixel endpoints and the center cut.
  vec2 adjacent(float x, float split, float end, float w) {
    w=max(w,.001);
    vec2 p=x+vec2(-.5,.5)*w;
    vec2 lo=min(fract(p),vec2(split));
    vec2 hi=clamp(fract(p)-split,0.,end-split);
    return ((floor(p.y)-floor(p.x))*vec2(split,end-split)+vec2(lo.y-lo.x,hi.y-hi.x))/w;
  }
  float band(float x, float a, float b, float w) { w = max(w, 0.001); return (upTo(x + w * 0.5, a, b) - upTo(x - w * 0.5, a, b)) / w; }
  #ifdef ROOMS
  /** Where the view enters a box, or far away when it misses. top is 1 when it enters from above. */
  float enterBox(vec3 o, vec3 d, vec3 lo, vec3 hi, out float top) {
    vec3 t0 = (lo - o) / d, t1 = (hi - o) / d, tn = min(t0, t1), tf = max(t0, t1);
    float a = max(max(tn.x, tn.y), tn.z), b = min(min(tf.x, tf.y), tf.z);
    top = step(max(tn.x, tn.z), tn.y);
    return a <= b && a > 0.0 ? a : 1e9;
  }
  /**
   * A made-up room behind a window, found by following the view into a box: its far wall, its sides, floor and ceiling, and one piece of furniture. Nobody knows what is in a real room, so all of it is made up, and a home shows little more than curtains, a sofa and a lamp.
   * p is where the view meets the glass and d its direction, in meters across, up and into the room. size is the room's width, height and depth, and opening the window's sides as shares of its width.
   * use is 1 an office, 2 a home and 3 a hotel room, and 4 more is the lobby on the ground floor of each. r picks among rooms.
   * Gives the room's color, and in light how bright it is by day, and how bright with its lamps on.
   */
  vec3 roomAt(vec2 p, vec3 d, vec3 size, vec2 opening, float use, float r, out vec2 light) {
    bool lobby = use > 4.5;
    float kind = lobby ? use - 4.0 : use;
    bool office = kind < 1.5, home = kind > 1.5 && kind < 2.5, hotel = kind > 2.5;
    // Curtains, drawn to the sides or right across, in homes and hotel rooms.
    if (!lobby && !office) {
      float u = p.x / size.x, wide = opening.y - opening.x, drawn = home ? mix(0.1, 0.3, fract(r * 9.7)) : 0.16;
      bool across = home && fract(r * 13.1) > 0.6;
      if (across || u < opening.x + drawn * wide || u > opening.y - drawn * wide) {
        vec3 cloth = home ? mix(vec3(0.86, 0.81, 0.71), vec3(0.62, 0.58, 0.64), fract(r * 4.7)) : vec3(0.84, 0.80, 0.72);
        // Cloth catches less daylight than the glass in front of it suggests, and glows softly when the lamp behind it is on.
        light = vec2(0.36, across ? 0.7 : 0.35);
        return cloth * (0.95 + 0.05 * sin(p.x * 23.0));
      }
    }
    vec3 o = vec3(p, 0.0);
    d = vec3(abs(d.x) < 1e-4 ? 1e-4 : d.x, abs(d.y) < 1e-4 ? 1e-4 : d.y, max(d.z, 0.05));
    float tx = (d.x > 0.0 ? size.x - o.x : o.x) / abs(d.x), ty = (d.y > 0.0 ? size.y - o.y : o.y) / abs(d.y), tz = size.z / d.z;
    float t = min(min(tx, ty), tz);
    vec3 q = o + d * t;
    bool back = tz <= t, side = !back && tx <= t, below = !back && !side && d.y < 0.0, over = !back && !side && !below;
    vec3 wall = lobby ? (hotel ? vec3(0.78, 0.68, 0.55) : vec3(0.74, 0.71, 0.65)) : office ? mix(vec3(0.80, 0.80, 0.78), vec3(0.63, 0.68, 0.71), step(0.72, r)) : home ? mix(vec3(0.86, 0.80, 0.69), vec3(0.76, 0.80, 0.77), fract(r * 7.0)) : vec3(0.80, 0.74, 0.64);
    vec3 ground = lobby ? vec3(0.60, 0.58, 0.54) : office ? vec3(0.30, 0.32, 0.35) : home ? vec3(0.47, 0.33, 0.21) : vec3(0.42, 0.27, 0.22);
    vec3 c = back ? wall * 0.94 : side ? wall : below ? ground : vec3(0.88, 0.87, 0.85);
    float glow = 0.75;
    // Ceiling panels in offices and lobbies, and stone tiles on a lobby's floor.
    if (over && (office || lobby)) {
      vec2 g = fract(q.xz / vec2(2.4, 1.8));
      float panel = step(0.3, g.x) * step(g.x, 0.7) * step(0.35, g.y) * step(g.y, 0.65);
      c = mix(c, vec3(0.96), panel);
      glow += (hotel ? 1.5 : 3.0) * panel;
    }
    if (below && lobby) c *= 0.93 + 0.07 * mod(floor(q.x / 1.2) + floor(q.z / 1.2), 2.0);
    // A warm lamp in homes and hotel rooms, and its light on what is around it.
    if (home || hotel) {
      vec3 lamp = home ? vec3(mix(0.5, size.x - 0.5, fract(r * 3.1)), 1.4, size.z - 0.05) : vec3(size.x * 0.12, 1.0, size.z - 0.05);
      vec3 off = q - lamp;
      glow += 1.8 * exp(-dot(off, off) * 1.4);
    }
    // What hangs on the far wall: a door in some offices, a picture in homes, a headboard in hotel rooms, letterboxes in the lobby of a block of flats.
    if (back && !lobby) {
      if (office && r > 0.5 && q.x > 0.3 && q.x < 1.2 && q.y < 2.1) c = vec3(0.46, 0.37, 0.28);
      if (home && abs(q.x - size.x * 0.5) < 0.5 && abs(q.y - 1.5) < 0.32) c = mix(c, mix(vec3(0.55, 0.62, 0.70), vec3(0.78, 0.62, 0.45), fract(r * 2.3)), 0.6);
      if (hotel && abs(q.x - size.x * 0.5) < size.x * 0.32 && q.y < 1.3) c = vec3(0.36, 0.26, 0.19);
    }
    if (back && lobby && home && q.y > 0.8 && q.y < 1.8 && abs(q.x - size.x * 0.5) < size.x * 0.3) c = vec3(0.55, 0.55, 0.52) * (0.85 + 0.15 * step(0.08, fract(q.x / 0.35)) * step(0.1, fract(q.y / 0.25)));
    float shade = mix(0.55, 0.22, q.z / size.z);
    float edge = back ? min(min(q.x, size.x - q.x), min(q.y, size.y - q.y)) : side ? min(min(q.y, size.y - q.y), size.z - q.z) : min(min(q.x, size.x - q.x), size.z - q.z);
    shade *= 0.75 + 0.25 * smoothstep(0.0, 0.5, edge);
    // One piece of furniture: desks with a screen, a sofa, a bed, or a reception desk.
    float hit = t, top = 0.0, up = 0.0, h;
    vec3 thing = c;
    float thingGlow = glow;
    if (office && !lobby && r > 0.2) {
      h = enterBox(o, d, vec3(0.3, 0.0, 1.2), vec3(size.x - 0.3, 0.74, 2.0), top);
      if (h < hit) { hit = h; up = top; thing = mix(vec3(0.33), vec3(0.62, 0.58, 0.52), top); thingGlow = 0.75; }
      h = enterBox(o, d, vec3(size.x * 0.5 - 0.28, 0.76, 1.5), vec3(size.x * 0.5 + 0.28, 1.12, 1.56), top);
      if (h < hit) { hit = h; up = 1.0; thing = vec3(0.08, 0.10, 0.13); thingGlow = 6.0; }
    } else if (home && !lobby && size.x > 2.2) {
      vec3 fabric = mix(vec3(0.42, 0.45, 0.50), vec3(0.56, 0.42, 0.33), fract(r * 5.3));
      h = enterBox(o, d, vec3(0.5, 0.0, size.z - 0.95), vec3(size.x - 0.5, 0.45, size.z - 0.1), top);
      if (h < hit) { hit = h; up = top; thing = fabric; thingGlow = glow; }
      h = enterBox(o, d, vec3(0.5, 0.0, size.z - 0.35), vec3(size.x - 0.5, 0.88, size.z - 0.1), top);
      if (h < hit) { hit = h; up = top; thing = fabric * 0.9; thingGlow = glow; }
    } else if (hotel && !lobby) {
      h = enterBox(o, d, vec3(size.x * 0.18, 0.0, size.z - 2.1), vec3(size.x * 0.82, 0.55, size.z - 0.05), top);
      if (h < hit) { hit = h; up = top; thing = mix(vec3(0.58, 0.50, 0.44), vec3(0.88, 0.87, 0.84), top); thingGlow = glow; }
    } else if (lobby && !home) {
      // The same reception desk as a hotel's shop front in explore/rooms.ts: stone, a wooden top, and a line of light under it.
      h = enterBox(o, d, vec3(size.x * 0.25, 0.0, size.z - 3.0), vec3(size.x * 0.75, 1.12, size.z - 2.3), top);
      if (h < hit) {
        float y = o.y + d.y * h;
        hit = h; up = top; thingGlow = 0.9;
        thing = top > 0.5 || y > 1.05 ? vec3(0.46, 0.33, 0.22) : y > 0.99 ? vec3(1.0, 0.72, 0.4) : (fract(r * 3.7) < 0.5 ? vec3(0.52, 0.47, 0.40) : vec3(0.12, 0.105, 0.10)) * (0.6 + 0.4 * y);
        if (top < 0.5 && y > 0.99 && y <= 1.05) thingGlow = 4.0;
      }
    }
    if (hit < t) {
      q = o + d * hit;
      light = vec2(mix(0.55, 0.22, q.z / size.z) * (up > 0.5 ? 1.0 : 0.72), thingGlow);
      return thing;
    }
    light = vec2(shade, glow);
    return c;
  }
  #endif
  // Soft uneven patches, one to a unit.
  float mottle(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(vec3(i, 1.0)), hash(vec3(i + vec2(1.0, 0.0), 1.0)), f.x), mix(hash(vec3(i + vec2(0.0, 1.0), 1.0)), hash(vec3(i + 1.0, 1.0)), f.x), f.y); }
  void main() {
    // How much is known and what the building is used for share a number, four apart. See buildingGeometry.
    float seed = vBuild.x, use = floor(vBuild.y / 4.0 + 0.01), kind = vBuild.y - 4.0 * use, facade = vBuild.z, tall = vBuild.w;
    vec3 n = normalize(vNormal2), eye = normalize(cameraPosition - vPos);
    bool roof = vWall.y < 0.0;
    // The back of a parapet, seen across the roof.
    bool inner = !roof && dot(n, eye) < 0.0;
    if (inner) n = -n;
    // The dirt, rubble and steel of a building site, see YARD in models.ts.
    bool yard = roof && vWall.x < -1.5;
    float sun = max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75), open = 1.0;
    #ifdef PHOTO
    if (sun > 0.0) { open = reached(vPos, n); sun *= open; }
    #endif
    float pick = hash(vec3(seed, 1.7, 4.2));
    vec3 paint = roof ? uRoofs[0] : uWalls[0];
    if (roof) { for (int i = 1; i < 6; i++) if (pick * 6.0 >= float(i)) paint = uRoofs[i]; }
    else { for (int i = 1; i < 6; i++) if (pick * 6.0 >= float(i)) paint = uWalls[i]; }
    paint *= 0.93 + 0.14 * hash(vec3(seed, 8.1, 2.6));
    // Towers and glass fronts have roofs of gravel, concrete and metal, whatever the low roofs around them are painted.
    if (roof) paint = mix(paint, vec3(dot(paint, vec3(0.3, 0.59, 0.11))), (abs(facade - 1.0) < 0.5 ? 1.0 : smoothstep(45.0, 80.0, tall)) * 0.8);
    // Towers are mostly stone, concrete and metal, rarely brick.
    if (!roof) paint = mix(paint, vec3(1.03, 1.0, 0.95) * (dot(paint, vec3(0.3, 0.59, 0.11)) * 0.7 + 0.2), smoothstep(uBrick, uBrick * 1.875, tall) * 0.8);
    if (facade > 3.5 && facade < 4.5) paint = vec3(0.60, 0.61, 0.62) * (0.85 + 0.3 * pick);
    bool known = false;
    #ifdef PAINT
    known = vPaint.x >= 0.0;
    // Recorded colors are often stronger than the real thing.
    if (known) paint = mix(vPaint, vec3(dot(vPaint, vec3(0.3, 0.59, 0.11))), 0.25);
    #endif

    vec3 glass = vec3(0.0);
    float pane = 0.0, lamp = 0.0, gloss = 0.0;
    // The light of the rooms behind the windows, and how much it takes the place of the plain lit window.
    vec3 roomGlow = vec3(0.0);
    float roomy = 0.0;
    vec3 seen = vec3(0.0);
    #ifdef SURFACES
    // Kind 3 includes contributed sections in the same mesh as ordinary buildings.
    vec3 dx = dFdx(vPos), dy = dFdy(vPos);
    float grain = 1.0, relief = 0.0;
    if (uSurfacesReady && vDist < 220.0 && kind < 2.5 && facade < 3.5 && (roof || facade < 0.5 || facade > 1.5)) {
      float strength = 1.0 - smoothstep(45.0, 220.0, vDist);
      vec2 material = surface(n, roof, tall, paint, dx, dy, eye, sun);
      grain += strength * material.x;
      relief = material.y;
    }
    if (!roof) paint *= grain;
    #endif
    float wallHeight = vWall.y;
    if (roof) {
      float pictured = 0.0;
      #ifdef PHOTO
      // Low roofs show the real one. Photos lean on tall buildings, so those keep a typical roof.
      if (!known && facade < 3.5 && n.y > ROOF) {
        pictured = uPhoto * (1.0 - smoothstep(26.0, 48.0, tall));
        paint = mix(paint, fromAbove(vPos.xz), pictured * uTown * 0.92);
      }
      #endif
      if (!known && uDistrict>=0.0 && facade<3.5){
        vec3 zinc=uDistrict==2.0?vec3(.36,.45,.56):uDistrict==3.0?vec3(.32,.36,.40):vec3(.53,.50,.46);

        bool euro=uDistrict>1.5;
        float course=dot(vPos.xz,pick>.5?vec2(.91,.41):vec2(-.41,.91))/(euro?.75:2.4);
        float blur=fwidth(course);
        float roofSeam=band(course,.0,.055,blur)-band(course,.055,.125,blur);
        float fade=1.0-smoothstep(.3,1.0,blur);
        // Only for roofs that the photo doesn't show, so real colors stay.
        paint=mix(paint,zinc*(.70+.56*pick),(euro?.75:.33)*(1.0-pictured));
        paint*=1.0+.45*roofSeam*fade;
        if(!euro)paint*=1.0-.11*band(vPos.z*.33,0.,.06,fwidth(vPos.z*.33))*fade;
      }
      #ifndef MODEL
      // A flat roof is coated in strips, and wears down to the concrete where people walk and water stands. A photo already shows that.
      if (!known && kind < 2.5 && facade < 3.5 && n.y > 0.99 && vDist < 900.0) {
        vec2 at = pick > 0.5 ? vPos.xz : mat2(0.8, 0.6, -0.6, 0.8) * vPos.xz;
        float size = max(fwidth(at.x), fwidth(at.y)), shown = (1.0 - pictured) * (1.0 - smoothstep(500.0, 900.0, vDist));
        float strip = at.x / 1.8, fine = 1.0 - smoothstep(0.35, 1.1, size);
        paint *= 1.0 + shown * fine * (0.09 * (hash(vec3(floor(strip), seed, 3.1)) - 0.5) - 0.1 * band(strip, 0.0, 0.05, fwidth(strip)));
        float worn = 0.62 * cloud(at * 0.21 + seed) + 0.38 * mix(cloud(at * 0.9 + seed), 0.5, smoothstep(0.5, 1.5, size));
        paint = mix(paint, vec3(0.52, 0.51, 0.47), shown * smoothstep(0.58, 0.74, worn) * (0.1 + 0.35 * hash(vec3(seed, 5.5, 1.3))));
        paint *= 1.0 - 0.13 * shown * smoothstep(0.57, 0.75, 1.0 - worn);
      }
      #endif
      // Weathering, which fades before it could shimmer.
      float close = 1.0 - smoothstep(500.0, 1800.0, vDist);
      paint *= 1.0 + close * (facade > 2.5 && facade < 3.5 ? 0.0 : 0.045) * sin(vPos.x * 0.31 + 2.0 * sin(vPos.z * 0.17 + seed)) * sin(vPos.z * 0.27 + seed);
      #ifndef MODEL
      // A pitched roof is laid in rows of tiles up its slope, or in long sheets when it is pale metal, with a ridge along the top and a gutter at its foot. Each fades before it could shimmer.
      float below = vWall.x, above = -1.0 - vWall.y;
      if (below + above > 0.7 && n.y > 0.5 && n.y < 0.975 && tall < 30.0) {
        float lean = sqrt(1.0 - n.y * n.y), across = dot(vPos.xz, normalize(vec2(-n.z, n.x)));
        vec2 at = vec2(across, above / lean), px = fwidth(at);
        float size = max(px.x, px.y);
        if (min(paint.r, min(paint.g, paint.b)) > 0.5) {
          paint *= 1.03 - 0.2 * band(at.x / 0.9, 0.0, 0.12, px.x / 0.9);
          #ifdef SURFACES
          grain = 1.0;
          relief = 0.0;
          #endif
        }
        else {
          float row = at.y / 0.36, line = at.x / 0.3 + 0.5 * mod(floor(row), 2.0), one = hash(vec3(floor(line), floor(row), seed)), some = hash(vec3(floor(at.x / 1.5), floor(at.y / 1.08), seed));
          paint *= 1.07 - 0.26 * band(row, 0.0, 0.27, px.y / 0.36);
          paint *= 1.0 - 0.16 * band(line, 0.0, 0.16, px.x / 0.3) * (1.0 - smoothstep(0.08, 0.2, size));
          paint *= 1.0 + 0.17 * (one - 0.5) * (1.0 - smoothstep(0.1, 0.3, size)) + 0.09 * (some - 0.5) * (1.0 - smoothstep(0.4, 1.1, size));
        }
        float edge = max(px.y, 0.03), shown = 1.0 - smoothstep(0.5, 1.6, size);
        paint *= 1.0 + 0.22 * shown * (1.0 - smoothstep(0.24, 0.24 + edge, below / lean)) - 0.16 * shown * smoothstep(0.24, 0.24 + edge, below / lean) * (1.0 - smoothstep(0.34, 0.34 + edge * 1.5, below / lean));
        paint = mix(paint, vec3(0.42, 0.43, 0.44), 0.75 * shown * (1.0 - smoothstep(0.13, 0.13 + edge, at.y)));
      }
      #endif
      // The underside of the eaves.
      if (dot(n, eye) < 0.0) {
        paint *= 0.55;
        #ifdef SURFACES
        relief = 0.0;
        #endif
      }
      #ifdef SURFACES
      else paint *= grain;
      #endif
      if (yard) {
        // People and trucks churn the snow on a building site, so mud shows in patches and a few wheel tracks, and it slides off steep heaps.
        vec2 at = vPos.xz, way = at + 3.0 * sin(at.yx * 0.06 + seed);
        float worn = smoothstep(0.42, 0.78, 0.62 * mottle(at / 9.0) + 0.38 * mottle(at / 2.6 + 7.0)), w = fwidth(way.x) / 17.0;
        float ruts = (band(way.x / 17.0, 0.30, 0.335, w) + band(way.x / 17.0, 0.42, 0.455, w)) * (0.35 + 0.65 * mottle(at / 4.0 + 31.0));
        float cover = 0.86 * (1.0 - 0.7 * max(worn, 0.8 * ruts)) * smoothstep(0.3, 0.95, n.y);
        paint = mix(paint, mix(paint * 0.62, vec3(0.90, 0.92, 0.95), cover), frostAt(vPos.y));
      } else paint = mix(paint, vec3(1.14, 1.13, 1.12), frostAt(vPos.y) * 0.92);
    } else if (facade > 3.5 || inner) {
      float w = fwidth(vWall.y / 0.6);
      // Only a generated deck has use 5 (suspended) or 6 (grounded).
      if (use > 4.5) {
        #ifdef SURFACES
        if (uSurfacesReady && vDist < CAST_END) {
          vec3 span = abs(dx) + abs(dy);
          vec2 p = onFace(vPos, vNormal2);
          paint = castFace(paint, p, p, max(span.x, max(span.y, span.z)), castWeight(vDist),
                           use > 5.5 ? vWall.y - 20.0 : 10.0, vWall.x, vNormal2.y < -0.5);
        }
        #endif
        wallHeight = tall;
      }
      if (inner) paint *= 0.9;
      else if (facade < 4.5) paint *= 1.0 - 0.3 * band(vWall.y / 0.6, 0.0, 0.45, w);
      else if (tall < 0.0) {
        // A lime-washed cube, see parts.ts. Few and small openings, a door in some of the lowest rooms, and often a base of dark lava stone where the ground falls away.
        float ground = mod(-tall, 1000.0) * 0.1, high = floor(-tall / 1000.0) * 0.1, up = vWall.y - ground, floors = max(1.0, floor(high / 3.0 + 0.5)), storey = high / floors;
        storey = max(storey, 1.0);
        float wy = max(fwidth(vWall.y), 0.001);
        // A wall without any height over the ground is all stone.
        if (pick < 0.55 || high < 0.05) {
          float row = floor(vWall.y / 0.28), rough = mix(0.5, hash(vec3(floor(vWall.x * 7.0 + hash(vec3(row, seed, 1.0))), row, seed)), 1.0 - smoothstep(0.1, 0.35, wy));
          paint = mix(paint, mix(vec3(0.27, 0.23, 0.20), vec3(0.37, 0.30, 0.25), min(1.0, pick / 0.55)) * (0.78 + 0.44 * rough), 1.0 - smoothstep(-0.35 - wy, -0.35 + wy, up));
        }
        vec2 at = vec2(vWall.x, up / storey), px = fwidth(at), cell = floor(at);
        float dice = hash(vec3(cell, seed)), odd = hash(vec3(cell.yx, seed + 4.0)), door = cell.y < 0.5 ? step(dice, 0.2) : 0.0, any = max(door, step(dice, 0.66)), small = (1.0 - door) * step(0.52, dice);
        float wide = mix(mix(0.34, 0.4, door), 0.2, small), low = mix(mix(0.32, 0.0, door), 0.5, small), top = mix(0.72, 0.68, small);
        vec2 half2 = vec2(0.5 * wide, 0.0);
        float one = any * band(at.x, 0.5 - half2.x, 0.5 + half2.x, px.x) * band(at.y, low, top, px.y), far = smoothstep(0.4, 1.1, max(px.x, px.y));
        // Within reach of the real fronts, those take over.
        float open2 = smoothstep(-1.0, 1.0, distance(vPos.xz, uFaced.xy) - uFaced.z) * step(0.0, up) * step(cell.y, floors - 0.5);
        pane = mix(one, 0.11, far) * open2;
        vec3 wood = pick < 0.3 ? vec3(0.03, 0.11, 0.35) : pick < 0.5 ? vec3(0.12, 0.28, 0.42) : pick < 0.75 ? vec3(0.15, 0.05, 0.02) : vec3(0.05, 0.16, 0.11);
        glass = mix(mix(vec3(0.03, 0.035, 0.045), wood, max(door, step(0.82, odd))), vec3(0.05, 0.055, 0.07), far);
        lamp = mix(step(0.35, odd) * (0.7 + 0.5 * dice), 0.6, far);
      }
    } else {
      vec3 storeys = floorsOf(tall);
      float base = storeys.x, top = tall > 7.0 ? 1.2 : 0.3, span = storeys.y, floors = storeys.z;
      vec2 at = vec2(vWall.x, (vWall.y - base) / span * floors);
      vec2 px = fwidth(at);
      float near = 1.0 - smoothstep(0.35, 0.9, max(px.x, px.y));
      #ifdef ROOMS
      // Rooms behind the windows, only up close, where a window is many pixels wide. Landmarks and contributed buildings keep their own look.
      float roomFar = (1.0 - smoothstep(110.0, 170.0, vDist)) * (1.0 - smoothstep(0.05, 0.12, max(px.x, px.y))) * step(kind, 2.5);
      // Where the map doesn't say, towers and glass fronts are mostly offices, and smaller buildings with separate windows mostly homes.
      float useHere = use;
      if (useHere < 0.5) { float roll = hash(vec3(seed, 6.1, 3.7)); useHere = facade > 0.5 || tall > 40.0 ? (roll < 0.86 ? 1.0 : roll < 0.95 ? 3.0 : 2.0) : (roll < 0.72 ? 2.0 : roll < 0.9 ? 1.0 : 3.0); }
      if (useHere > 3.5) roomFar = 0.0;
      // How wide a bay is in meters, and the view in the room's own directions: across in the way the bays count, up, and in.
      vec3 side = normalize(vec3(-n.z, 0.0, n.x));
      vec2 ga = vec2(dFdx(dot(vRoomOffset, side.xz)), dFdy(dot(vRoomOffset, side.xz))), gw = vec2(dFdx(vWall.x), dFdy(vWall.x));
      float bayM = clamp(length(ga) / max(length(gw), 1e-5), 1.0, 9.0);
      vec3 view = vec3(dot(-eye, side) * (dot(ga, gw) < 0.0 ? -1.0 : 1.0), -eye.y, dot(eye, n));
      #endif
      vec4 hole = facade < 0.5 ? vec4(0.27, 0.73, 0.28, 0.80) : facade < 1.5 ? vec4(0.035, 0.965, 0.0, 1.0) : facade < 2.5 ? vec4(0.02, 0.98, 0.36, 0.86) : vec4(0.2, 0.8, 0.0, 1.0);
      float body = smoothstep(-0.02, 0.02, at.y) * (1.0 - smoothstep(floors - 0.02, floors + 0.02, at.y));
      // The style's own wall colors come first, so the depth around each window takes them too.
      vec3 limestone=vec3(.89,.825,.70);
      if(!known && uDistrict>=0.0){
        if(uDistrict==2.0) paint=mix(paint,limestone,.53);
        if(uDistrict==3.0) paint=mix(paint,pick<.32?vec3(.58,.32,.23):limestone,.58);
        if(uDistrict==1.0 && tall<49.0) paint=mix(paint,vec3(.64,.32,.215),.46);
      }
      // How much of each window is left for the style to draw. Separate windows already have their own frame, sill and depth.
      float plainWindow = 1.0;
      #if defined(SURFACES) || defined(TILED)
      bool separate = kind < 2.5 && facade < 0.5 && tall < 40.0;
      float local = 1.0 - smoothstep(24.0, 40.0, tall);
      if (separate) {
        plainWindow = 1.0 - local;
        float inset = uFront.x + (pick - 0.5) * 0.06;
        hole = mix(hole, vec4(inset, 1.0 - inset, uFront.y, 0.82), local);
      }
      #endif
      pane = band(at.x, hole.x, hole.y, px.x) * band(at.y, hole.z, hole.w, px.y) * body;

      // Behind the reflection, glass is dark and a little colored.
      float tint = hash(vec3(seed, 5.3, 9.4));
      glass = tint < 0.35 ? vec3(0.21, 0.29, 0.36) : tint < 0.6 ? vec3(0.23, 0.30, 0.31) : tint < 0.8 ? vec3(0.17, 0.20, 0.24) : vec3(0.34, 0.44, 0.52);
      if (known && facade > 0.5 && facade < 1.5) glass = mix(glass, paint * vec3(0.56, 0.64, 0.70), 0.75);
      vec2 cell = floor(at);
      float odd = hash(vec3(cell, seed));
      // It mirrors the sky and the street, most at a glancing angle. No two panes hang quite straight, so each shows its own piece.
      bool front = facade > 0.5 && facade < 1.5;
      float graze = pow(1.0 - max(dot(n, eye), 0.0), 4.0);
      vec3 over2 = vec3(-n.z, 0.0, n.x), lean = vec3(odd - 0.5, hash(vec3(cell, seed + 1.0)) - 0.5, 0.0) * (front ? 0.014 : 0.03);
      lean.xy += (fract(at) - 0.5) * (front ? 0.01 : 0.02);
      vec3 out2 = reflect(-eye, normalize(n + (over2 * lean.x + vec3(0.0, lean.y, 0.0)) * near));
      // The search for buildings is the dear part, so it stops where windows get too small to show them: sooner for ordinary windows.
      float traced = 0.0;
      #ifdef MIRROR
      if (pane > 0.02) traced = 1.0 - (front ? smoothstep(400.0, 700.0, vDist) : smoothstep(150.0, 300.0, vDist));
      if (traced > 0.0) seen = mirrored(vPos + n * 0.5, out2, vPos.y - vWall.y, 1.0 - smoothstep(180.0, 450.0, vDist));
      #endif
      if (traced < 1.0) seen = mix(out2.y > 0.0 ? skyIn(out2) : streetIn(out2), seen, traced);
      // Coated glass keeps the reds for itself, less so when the light itself is red.
      if (front) seen *= mix(vec3(1.0), vec3(0.80, 0.96, 1.12), 0.8 * uAir * smoothstep(0.1, 0.4, uDisc.y));
      gloss = (front ? 0.5 : 0.3) + (front ? 0.45 : 0.5) * graze + (odd - 0.5) * 0.1 * near;
      seen += uGlare * vec3(1.0, 0.965, 0.933) * pow(max(dot(reflect(-eye, n), normalize(uDisc * vec3(1.0, 0.8333, 1.0))), 0.0), 10.0) * 0.35 * (1.0 - uStorm);
      // The slab edge behind the glass, at every floor.
      if (facade > 0.5 && facade < 1.5) glass *= 1.0 - 0.3 * band(at.y, 0.0, 0.24, px.y);
      if (facade > 2.5) glass = mix(glass, paint * 0.62, band(at.y, 0.0, 0.32, px.y));
      // Blinds drawn in some windows, and a lamp on in a few.
      vec2 within = fract(at);
      #ifdef ROOMS
      if (roomFar > 0.0 && pane > 0.001) {
        // An office spans a few bays, so its floor looks open.
        float group = useHere < 1.5 ? (front ? 4.0 : 2.0) : 1.0, r = hash(vec3(floor(at.x / group), cell.y, seed + 9.0)), floorM = span / floors;
        vec2 lit2;
        vec3 room = roomAt(vec2(fract(at.x / group) * group * bayM, within.y * floorM), view, vec3(group * bayM, floorM, useHere < 1.5 ? 7.0 + 3.0 * fract(r * 5.0) : useHere < 2.5 ? 4.5 : 5.5), group > 1.5 ? vec2(0.0, 1.0) : hole.xy, useHere, r, lit2);
        glass = mix(glass, room * lit2.x, roomFar);
        gloss *= 1.0 - 0.25 * roomFar;
        roomy = roomFar;
        // The same rooms are lit as without them, so the light on the street still lies under a lit window.
        if (uNight > 0.0) roomGlow = room * lit2.y * litRoom(cell, seed, busyOf(seed));
      }
      #endif
      if (hash(vec3(cell.yx, seed + 6.0)) > 0.72) glass = mix(glass, vec3(0.70, 0.68, 0.63), near * (facade > 0.5 && facade < 1.5 ? 0.2 : 0.45) * smoothstep(0.5, 0.54, within.y));
      if (hash(vec3(cell.yx, seed + 3.0)) > 0.982) glass = mix(glass, vec3(0.93, 0.80, 0.60), near * 0.6);
      // After dark, some buildings are busier than others, and some floors are empty. Further away, windows join into larger patches, so a tower always sparkles instead of blurring.
      if (uNight > 0.0) {
        float busy = busyOf(seed), lod = max(0.0, log2(max(px.x, px.y) * 2.2)), step0 = floor(lod);
        for (int i = 0; i < 2; i++) {
          float one = litRoom(floor(at / exp2(step0 + float(i))), seed, busy);
          lamp += (i == 0 ? 1.0 - fract(lod) : fract(lod)) * mix(busy * 0.45, one, 1.0 / (1.0 + 0.3 * (step0 + float(i))));
        }
      }
      // Keep the simple edge shadow where the inset is too small to resolve.
      vec3 unshaded = glass;
      if (facade < 0.5 || facade > 1.5) glass *= 1.0 - near * 0.45 * max(smoothstep(hole.w - 0.13, hole.w, within.y) * step(hole.w, 0.95), 1.0 - smoothstep(hole.x, hole.x + 0.09, within.x));
      // A sill or slab line catches the light under each row.
      if (facade < 0.5 || (facade > 1.5 && facade < 2.5)) {
        float sill = band(at.y, hole.z - 0.09, hole.z, px.y);
        #if defined(SURFACES) || defined(TILED)
        // Narrow trim disappears before it can shimmer. Keep the original floor line in the distance.
        if (separate && vDist < 180.0) {
          float detail = local * body * (1.0 - smoothstep(0.025, 0.12, max(px.x, px.y))) * (1.0 - smoothstep(90.0, 180.0, vDist));
          if (detail > 0.0 && pane > 0.0 && uNight < 1.0) {
            // Trace through the opening to the glass, stopping short of the next bay at grazing angles.
            vec3 across = vec3(n.z, 0.0, -n.x);
            vec2 view = vec2(dot(eye, across), eye.y);
            vec2 shift = 0.05 * view / max(0.32, dot(n, eye));
            vec2 back = within - shift;
            vec2 edge = min(back - hole.xz, hole.yw - back);
            vec2 width = max(px * 0.5, vec2(0.001));
            vec2 reveal = (1.0 - smoothstep(-width, width, edge)) * smoothstep(vec2(0.0), width, abs(shift));
            float jamb = 0.43 + 0.38 * sun * max(0.0, sign(view.x) * dot(across, uSun));
            float ledgeLight = view.y > 0.0 ? 0.72 + 0.35 * sun : 0.34;
            vec3 inset = unshaded * (0.68 + 0.32 * smoothstep(0.0, 0.065, min(edge.x, edge.y)));
            inset = mix(inset, paint * jamb, reveal.x);
            inset = mix(inset, paint * ledgeLight, reveal.y);
            glass = mix(glass, inset, detail * (1.0 - uNight));
            gloss *= 1.0 - max(reveal.x, reveal.y) * detail * (1.0 - uNight);
          }
          float rim = 0.022 + 0.014 * pick;
          float surround = band(at.x, hole.x - rim, hole.y + rim, px.x) * band(at.y, hole.z - rim, hole.w + rim, px.y);
          paint *= 1.0 + detail * uFront.z * surround;
          float ledge = band(at.x, hole.x - 0.06, hole.y + 0.06, px.x);
          sill *= mix(1.0, 1.8 * ledge, detail);
          #ifdef SURFACES
          if (uSurfacesReady && uNight < 1.0) paint *= 1.0 - 0.14 * detail * ledge * (1.0 - uNight) * band(at.y, hole.z - 0.13, hole.z - 0.09, px.y);
          #endif
        }
        #endif
        paint *= 1.0 + 0.12 * sill - 0.10 * band(at.y, 0.0, 0.06, px.y);
      }
      if (facade > 0.5 && facade < 1.5) paint = mix(paint, vec3(0.55, 0.60, 0.64), known ? 0.2 : 0.75);

      if(!known && uDistrict>=0.0){
        float crisp=1.0-smoothstep(280.0,940.0,vDist);
        vec2 revealPair=adjacent(at.x,.155,.24,px.x);
        float pier=revealPair.x, reveal=revealPair.y;
        float cornice=band(at.y,.82,.99,px.y);
        float sill=band(at.y,.18,.255,px.y);
        vec3 bronze=vec3(.54,.36,.22);
        if(uDistrict==0.0 && tall>38.0){
          glass=mix(glass,vec3(.145,.265,.34),.34);
          paint=mix(paint,pick>.45?bronze:vec3(.68,.73,.74),.43);
        }
        float vert=uDistrict==0.0?1.0:.36;
        float trim=crisp*body, bay=trim*plainWindow;
        paint*=1.0+bay*(.31*pier-.42*reveal-.34*cornice+.25*sill);
        pane*=1.0-bay*vert*pier;
        glass*=1.0-bay*(.4*reveal+.26*cornice);

        float crown=smoothstep(tall-5.0,tall-4.0,vWall.y);

        float grouping=band(at.y/3.,.91,1.,px.y/3.);
        if(uDistrict<1.5 && tall>38.){
          // Group unpainted office bays into vertical stone piers, curtain wall, or bronze ribbons.
          float stoneTower=step(.64,pick), bronzeTower=1.-step(.29,pick);
          float blue=1.-stoneTower-bronzeTower;
          float upper=smoothstep(0.,tall,vWall.y);
          vec2 jamb=adjacent(at.x/3.,.135+.085*stoneTower,.195+.085*stoneTower,px.x/3.);
          float fin=jamb.x, shadow=jamb.y;
          float ribbon=band(at.y,.01,.26,px.y);
          float frame=max(fin*(1.-.76*bronzeTower),max(grouping*(.52+.48*bronzeTower),ribbon*(.27+.73*bronzeTower)));
          vec3 metal=vec3(.48,.57,.61)*blue+vec3(.445,.345,.265)*bronzeTower+limestone*stoneTower;
          vec3 sky=mix(vec3(.055,.116,.155),vec3(.39,.69,.83),upper);
          sky=mix(sky,mix(vec3(.063,.077,.09),vec3(.445,.47,.49),upper),bronzeTower);
          float edge=band(at.y/3.,.88,.92,px.y/3.);
          float strength=.889*trim;
          paint=mix(paint,metal*(.83+.28*fin+.21*edge-.41*shadow),strength);
          pane*=1.-strength*frame;
          glass=mix(glass,sky,.61*strength);
          glass*=1.-strength*(.34*shadow+.27*grouping+.15*ribbon);
          float attic=smoothstep(tall-10.,tall-8.,vWall.y);
          float louver=band(at.y*3.,.18,.66,px.y*3.);
          float crownBand=attic*trim;
          glass=mix(glass,vec3(.12,.16,.19)*(.72+.48*louver),crownBand*.84);
          pane*=1.-crownBand*max(.4*stoneTower,.85*fin);
          paint=mix(paint,metal,crownBand);
        }else{
          float pilaster=band(at.x/3.,.0,.095,px.x/3.);
          float ledge=band(at.y,.86,.965,px.y);
          paint*=1.+trim*(.26*ledge*plainWindow-.52*grouping+.21*pilaster);
          if(uDistrict==1.)paint=mix(paint,vec3(.61,.29,.19),.3*trim);
          if(uDistrict==2.)glass=mix(glass,vec3(.14,.20,.23),.35*trim);
          if(uDistrict==3.)paint=mix(paint,vec3(.82,.77,.68),.42*pilaster*trim);
        }
        paint=mix(paint,uDistrict==2.0?vec3(.31,.37,.45):limestone,.56*crown*crisp);
      }
      // Shopfronts and lobbies along the street.
      if (base > 0.0 && vWall.y < base) {
        float w = fwidth(vWall.y), shop = band(vWall.x * 0.5, 0.06, 0.94, px.x * 0.5) * smoothstep(0.5 - w, 0.5 + w, vWall.y) * (1.0 - smoothstep(3.6 - w, 3.6 + w, vWall.y));
        pane = shop; gloss *= 0.5;
        glass = mix(vec3(0.17, 0.20, 0.23), vec3(0.80, 0.66, 0.46), 0.42 * hash(vec3(floor(vWall.x * 0.5), seed, 2.0)) * near);
        // Where the hours of real shops are known, this made-up light steps back, so the open ones stand out.
        lamp = litShop(vWall.x, seed) * (1.0 - 0.6 * uHours);
        #ifdef ROOMS
        roomy = 0.0;
        if (roomFar > 0.0) {
          float r = hash(vec3(floor(vWall.x * 0.5), seed, 4.4));
          vec2 lit2;
          vec3 room = roomAt(vec2(fract(vWall.x * 0.5) * 2.0 * bayM, vWall.y), view, vec3(2.0 * bayM, base, 9.0), vec2(0.06, 0.94), 4.0 + useHere, r, lit2);
          glass = mix(glass, room * lit2.x, roomFar);
          roomy = roomFar;
          roomGlow = room * lit2.y * lamp;
        }
        #endif
      }
      // A cap along the top, with its shadow just below.
      float w = fwidth(vWall.y), cap = smoothstep(tall - top - w, tall - top + w, vWall.y);
      paint *= 1.0 + 0.10 * cap;
      paint *= 1.0 - 0.16 * smoothstep(tall - top - 0.7 - w, tall - top - 0.1, vWall.y) * (1.0 - cap);
    }

    // The "needs help" view tints each building by how much is known about it.
    vec3 tone = uTone[0];
    for (int i = 1; i < 4; i++) if (kind > float(i) - 0.5) tone = uTone[i];
    paint = mix(paint, tone, uHelp * (roof ? 0.8 : 0.6)); glass = mix(glass, tone, uHelp * 0.35);

    vec3 ambient = uShade * skylight(n);
    vec3 light = ambient + uBeam * sun * 0.7;
    vec3 lit = mix(paint * light, mix(glass * (0.72 * uShade + 0.34 * light), seen, gloss * (1.0 - uHelp * 0.35)), pane);
    #ifdef SURFACES
    lit += uBeam * relief * (1.0 - pane) * (1.0 - uHelp) * (roof ? 1.0 - frostAt(vPos.y) : 1.0);
    #endif
    // Ceiling lights are brighter than the floor beneath them.
    lamp *= 0.72 + 0.4 * smoothstep(0.0, 1.0, fract(max(vWall.y, 0.0) / 3.5));
    vec3 lamps = lampColor(seed) * mix(vec3(lamp), roomGlow, roomy) * pane * uNight;
    // Walls darken near the street, where less sky reaches them.
    #ifdef HILLS
    float over = roof || (facade > 3.5 && facade < 4.5) ? tall : wallHeight;
    #else
    float over = vPos.y;
    #endif
    lit *= mix(0.72, 1.0, smoothstep(0.0, 14.0, over));
    // Snow in a yard lies in the same light as the snow on the ground around it, see terrainFragment.
    if (yard) lit = mix(lit, mix(paint * mix(1.0, clamp(dot(n, uSun) / uSun.y, 0.45, 1.4), 0.55 * (1.0 - uStorm * 0.6)), vec3(0.13, 0.16, 0.24), uDark * (1.0 - uStorm * 0.8) * (1.0 - open)) * uGround, frostAt(vPos.y));
    // Sunny streets throw warm light back up the walls.
    if (!roof) lit += paint * uBeam * vec3(0.12, 0.10, 0.07) * exp(-max(over, 0.0) / 24.0) * (1.0 - pane) * (1.0 - uNight) * (1.0 - uStorm);
    // Street lamps wash the lowest floors, and the windows across the street light them.
    if (!roof) { vec3 near = spilledOn(vPos, n, over); lit += paint * (lampGlow(vec3(0.41, 0.27, 0.14), vec3(0.55, 0.36, 0.19)) * exp(-max(over, 0.0) / 7.0) + near) * (1.0 - pane); }
    // Floodlights on the crowns of some tall towers.
    if (!roof && tall > 90.0 && pick > 0.5) lit += mix(vec3(1.0, 0.84, 0.62), vec3(0.80, 0.88, 1.0), step(0.8, pick)) * (0.25 + paint) * uNight * 0.55 * smoothstep(tall - 16.0, tall, vWall.y);
    // A landmark whose whole frame is lit after dark, in the same light as its detailed version.
    float night = uNight;
    #ifdef TUNNELED
    vec4 inside = tunnelAt(vPos, n);
    lit = lit * inside.a + paint * inside.rgb;
    night = max(night, 1.0 - inside.a);
    #endif
    if (facade > 6.5) lit = mix(lit, paint * vec3(0.98, 1.0, 1.03) * (roof ? 0.36 : 0.58 + 0.34 * abs(n.x * 0.8 + n.z * 0.6)) * (0.86 + 0.24 * exp(-max(over, 0.0) / 16.0)), night);
    else if (facade > 5.5) lit = mix(lit, mix(paint, vec3(1.0, 0.76, 0.46), 0.42) * (0.78 + 0.37 * abs(n.x * 0.8 + n.z * 0.6)), night);
    gl_FragColor = vec4(haze(lit, vDist, vPos) + lamps * (1.0 - smoothstep(uFar * 0.5, uFar * 1.6, vDist)), uShow);
  }
`;

export const flatVertex = /* glsl */ `
  varying vec3 vPos; varying float vDist;
  void main() {
    vPos = (modelMatrix * vec4(position, 1.0)).xyz;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

// Water, seen from anywhere: ripples up close, the sky on them, and the sun's glints. The sea and the rivers painted on the ground share this, so they match.
// Comes after `fog`, which has the light, the air and the drawn sky, and needs uSky, uStorm and uTime. FEW_WAVES is for phones, and RIVER for water that only ripples.
export const water = /* glsl */ `
  /** How far away the last of the waves are gone, in meters. */
  const float STILL = 2600.0;
  float eddy(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(12.9898, 78.233)), dot(i + vec2(1.0, 0.0), vec2(12.9898, 78.233)), dot(i + vec2(0.0, 1.0), vec2(12.9898, 78.233)), dot(i + 1.0, vec2(12.9898, 78.233)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
  vec4 domeAt(vec3 d) { return textureLod(uDome, vec2(atan(d.z, d.x) * 0.15915494 + 0.5, sqrt(asin(clamp(d.y, 0.0, 1.0)) * 0.63661977)), 0.0); }
  /** How far one train of waves leans here. way: where it runs, crest: from crest to crest in meters. It fades before it is too small for the picture, or it would flicker. */
  vec2 lean(vec2 p, vec2 way, float crest, float much, float px) {
    float k = 6.2832 / crest;
    return way * cos(dot(p, way) * k - uTime * sqrt(9.8 * k) * 0.55) * much * (1.0 - smoothstep(0.06, 0.24, px / crest));
  }
  /** c: the water's own color in the light there, px: how much water one point of the picture covers, open: whether the sun reaches it. */
  vec3 rippled(vec3 c, vec3 at, float far, float px, float open) {
    vec3 eye = normalize(cameraPosition - at);
    // Far off, only the color of the air is left on it, so the waves aren't worked out there.
    float low = 1.0 - clamp(eye.y, 0.0, 1.0), off = smoothstep(900.0, STILL, far);
    vec3 plain = off > 0.0 ? mix(c, airAt(-eye), 0.55 * low * low * low * low) : c;
    if (off >= 1.0) return plain;
    // Wind roughens some of the water and leaves the rest calm. It also bends the waves, so they never line up in rows.
    float wind = eddy(at.xz / 90.0 + uTime * 0.012) * 0.65 + eddy(at.xz / 31.0 - uTime * 0.02) * 0.35;
    vec2 tip = vec2(0.0);
    // Each group of waves is left out once its longest one has faded, see lean. Phones draw fewer.
    if (px < 0.24 * 17.0) {
      vec2 p = at.xz + 22.0 * vec2(eddy(at.xz / 53.0 + 5.0), eddy(at.xz / 53.0 + 90.0)) + 7.0 * vec2(eddy(at.xz / 17.0), eddy(at.xz / 17.0 + 40.0));
      tip = lean(p, vec2(0.83, 0.56), 17.0, 0.016, px) + lean(p, vec2(-0.16, 0.99), 8.7, 0.026, px) + lean(p, vec2(0.98, -0.19), 6.1, 0.040, px);
      #ifndef FEW_WAVES
      tip += lean(p, vec2(-0.62, 0.78), 12.3, 0.018, px);
      #endif
      // A river has hardly any long waves in rows.
      #ifdef RIVER
      tip *= 0.3;
      #endif
      if (px < 0.24 * 3.3) {
        #ifndef FEW_WAVES
        p += 1.2 * vec2(eddy(at.xz / 3.7 + 9.0), eddy(at.xz / 3.7 + 70.0));
        tip += lean(p, vec2(-0.77, 0.64), 1.7, 0.050, px);
        #endif
        tip += lean(p, vec2(0.45, 0.89), 3.3, 0.046, px) + lean(p, vec2(0.66, -0.75), 0.9, 0.050, px);
      }
      tip *= mix(0.35, 1.5, smoothstep(0.25, 0.75, wind));
      // Under rain clouds no glints hide where the waves cross, and they read as a crosshatch. So they calm down there, and small uneven ripples without any direction take their place. A river has some of those on any day.
      #ifdef RIVER
      float calm = max(uStorm, 0.5);
      #else
      float calm = uStorm;
      #endif
      if (calm > 0.01) {
        vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * at.xz;
        vec2 dimple = 0.10 * (vec2(eddy(q / 2.9 + uTime * 0.21), eddy(q / 2.9 + 60.0 - uTime * 0.17)) - 0.5) * (1.0 - smoothstep(0.12, 0.4, px / 2.9));
        #ifndef FEW_WAVES
        dimple += 0.10 * (vec2(eddy(at.xz / 1.1 + 20.0 - uTime * 0.5), eddy(at.xz / 1.1 + 80.0 + uTime * 0.6)) - 0.5) * (1.0 - smoothstep(0.12, 0.4, px / 1.1));
        #endif
        tip = mix(tip, 0.22 * tip + dimple, calm);
      }
    }
    vec3 n = normalize(vec3(-tip.x, 1.0, -tip.y)), r = reflect(-eye, n);
    r.y = abs(r.y);
    // Sides that lean toward the light are brighter. This is what shows from above, where water mirrors little.
    c *= 1.0 + 2.2 * dot(n.xz, normalize(uDisc.xz)) + 0.22 * (wind - 0.5);
    vec3 sky = mix(mix(uHorizon, uMid, smoothstep(0.0, 0.3, r.y)), uSky, smoothstep(0.25, 0.8, r.y) * (1.0 - uStorm));
    if (uAir > 0.0) sky = mix(sky, film(domeAt(r).rgb * 0.74), 0.84 * uAir);
    // Water mirrors more the flatter someone looks at it. Rough water far away never becomes a full mirror.
    float edge = 1.0 - max(dot(n, eye), 0.0), much = 0.03 + 0.72 * edge * edge * edge * edge * edge;
    vec3 near = mix(c, sky, much * mix(1.0, 0.75, wind));
    float glint = pow(max(dot(r, uDisc), 0.0), mix(420.0, 60.0, smoothstep(0.05, 2.0, px))) * mix(0.9, 0.25, smoothstep(0.05, 2.0, px)) * open * (1.0 - uStorm);
    // The drawn sky also holds how much sun its clouds let through, as flare.ts reads it.
    if (glint > 0.002 && uAir > 0.0) glint *= mix(1.0, sqrt(clamp(domeAt(uDisc).a, 0.0, 1.0)), uAir);
    return mix(near + uGlare * glint, plain, off);
  }
`;

/** Sand in its own color, with the light and dark of the photo: footpaths, shade and the wet edge. */
const sand = /* glsl */ `
  vec3 sandy(vec3 color, vec3 real) { return color * clamp(0.62 + 0.6 * dot(real, vec3(0.3, 0.5, 0.2)), 0.7, 1.04); }
`;

/** Wild grass in the color that its rain gives it, with the light and dark of the photo: bushes, rocks and paths in it. */
export const strawy = /* glsl */ `
  vec3 strawy(vec3 color, vec3 real) { return color * clamp(0.5 + 1.1 * dot(real, vec3(0.3, 0.5, 0.2)), 0.55, 1.15); }
`;

/** Rain on the ground as seen from farther off: everything a little darker, and streets most, with the sky on them when they are seen from low down. A steep one sheds the water, so it shines less. */
export const rained = /* glsl */ `
  vec3 rained(vec3 c, float street, float up, vec3 at, float far) {
    float rain = uRain * (1.0 - frostAt(at.y));
    if (rain < 0.01) return c;
    float low = 1.0 - clamp(normalize(cameraPosition - at).y, 0.0, 1.0);
    c *= 1.0 - rain * mix(0.2, 0.34, street);
    return mix(c, uHorizon * 0.8, rain * street * 0.6 * low * low * low * low * low * smoothstep(0.985, 1.0, up));
  }
`;

export const flatFragment = /* glsl */ `
  ${fog}
  uniform float uStorm; uniform float uTime; uniform vec3 uSky;
  ${water}
  ${photo}
  #ifdef LEVEL
  ${sunlight}
  #endif
  ${rained}
  uniform vec3 uColor; uniform float uWater; uniform float uLamp;
  varying vec3 vPos; varying float vDist;
  #ifdef SHORE
  uniform sampler2D uPaint; uniform float uHalf; uniform vec3 uSandColor;
  #endif
  ${sand}
  void main() {
    // Before anything is left out, because a point's neighbors must still be there to compare with.
    float px = length(fwidth(vPos.xz));
    // From below, such as the floor of a dry dock or the tracks in a cutting, this layer would hide the sky.
    if (cameraPosition.y < vPos.y) discard;
    vec3 c = uColor;
    #ifdef SHORE
    // Where the picture on the hills has a beach. Its edge fades into the empty sea, which is taken out.
    float beach = 0.0;
    if (uWater < 0.5) {
      vec4 plain = texture2D(uPaint, vec2(vPos.x, -vPos.z) / (2.0 * uHalf) + 0.5);
      if (plain.a >= 0.1) beach = 1.0 - smoothstep(0.05, 0.15, distance(plain.rgb / plain.a, uSandColor));
    }
    #endif
    if (uWater > 0.5) {
      float open = 1.0;
      #ifdef LEVEL
      // Shade only dims the sun's glint, so it isn't worked out where the water is too far off to have one.
      if (vDist < STILL) open = reached(vPos, vec3(0.0, 1.0, 0.0));
      #endif
      c = rippled(c * uGround, vPos, vDist, px, open);
    }
    #ifdef PHOTO
    if (uWater < 0.5) {
      float seen = uPhoto * (1.0 - smoothstep(0.89 * uWidth.z, 0.992 * uWidth.z, max(abs(vPos.x), abs(vPos.z))));
      vec3 real = fromAbove(vPos.xz);
      // Fine grain up close, where the photo runs out of detail.
      float grain = fract(sin(dot(floor(vPos.xz * 2.5), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      real *= 1.0 + 0.07 * grain * (1.0 - smoothstep(150.0, 420.0, vDist));
      #ifdef SAND
      real = sandy(uColor, real);
      #endif
      float worn = uColor.g > uColor.r * 1.05 ? 1.0 : uTown;
      #ifdef SHORE
      c = mix(c, uSandColor, beach);
      real = mix(real, sandy(uSandColor, real), beach);
      worn = mix(worn, 1.0, beach);
      #endif
      // As on the slopes: a street that the photo only smears keeps its own color.
      if (uLamp > 0.5) worn *= 1.0 - 0.75 * smeared(vPos.xz);
      c = mix(c, real, seen * worn);
    }
    #endif
    if (uWater < 0.5) {
      c = mix(c, vec3(0.90, 0.92, 0.95), frostAt(vPos.y) * 0.8);
      #ifdef LEVEL
      // The same shade as on the slopes beside it.
      c = mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - uStorm * 0.8) * (1.0 - reached(vPos, vec3(0.0, 1.0, 0.0))));
      #endif
      vec3 own = c;
      c *= uGround;
      c = rained(c, uLamp, 1.0, vPos, vDist);
      vec3 pool = spilled(vPos.xz);
      c += uLamp * lampGlow(vec3(0.14, 0.08, 0.033), vec3(0.30, 0.17, 0.07)) + own * pool;
    } else {
      // Broad, faint variation, so open ground doesn't look like one sheet of paper.
      c *= 1.0 + 0.045 * sin(vPos.x * 0.021 + 1.3 * sin(vPos.z * 0.013)) * sin(vPos.z * 0.027 + sin(vPos.x * 0.017));
    }
    #ifdef EDGE
    c = mix(c, airAt(normalize(vPos - cameraPosition)), smoothstep(EDGE * 0.68, EDGE * 0.98, max(abs(vPos.x), abs(vPos.z))));
    #endif
    gl_FragColor = vec4(haze(c, vDist, vPos), 1.0);
  }
`;

/** Hills: the photo, or the map's own colors before it arrives, lit by slope and shaded by the buildings on them. */
export const terrainVertex = /* glsl */ `
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist;
  void main() {
    vPos = position; vNormal2 = normal;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const pitMask = /* glsl */ `
  #ifdef PITS
  uniform vec4 uPit[PITS], uPitBox[PIT_BOXES]; uniform int uPitEnd[PIT_BOXES];
  void cutPits(vec2 p) {
    for (int b = 0; b < PIT_BOXES; b++) {
      vec4 box = uPitBox[b];
      if (p.x < box.x || p.y < box.y || p.x > box.z || p.y > box.w) continue;
      bool open = false;
      for (int i = b > 0 ? uPitEnd[b - 1] : 0; i < uPitEnd[b]; i++) {
        vec4 s = uPit[i];
        if ((s.y > p.y) != (s.w > p.y) && p.x < (s.z - s.x) * (p.y - s.y) / (s.w - s.y) + s.x) open = !open;
      }
      if (open) discard;
    }
  }
  #endif`;

export const grass = /* glsl */ `
  float dots(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  #ifdef GRAINS
  // One look at a small picture of random numbers, see grains.ts, is far quicker than working out four of them, above all on a phone.
  uniform highp sampler2D uGrains;
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); return texture2D(uGrains, (i + f * f * (3.0 - 2.0 * f) + 0.5) / GRAINS).r; }
  #else
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dots(i), dots(i + vec2(1.0, 0.0)), f.x), mix(dots(i + vec2(0.0, 1.0)), dots(i + vec2(1.0, 1.0)), f.x), f.y); }
  #endif
  float rough(vec2 p) { return soft(p) * 0.5 + soft(p * 2.1 + 5.0) * 0.27 + soft(p * 4.3 + 11.0) * 0.15 + soft(p * 8.9 + 17.0) * 0.08; }
  float grassDetail(vec2 p, float d) {
    return (0.55 * (rough(p * 3.0) - 0.5) + 0.3 * (rough(p * 0.7) - 0.5)) * (1.0 - smoothstep(20.0, 160.0, d));
  }
`;

/** Bare rock up close and from afar. All of it is made up from noise. Only its color, its kind and where it stands are real. It needs the noise in the grass part. */
const stones = /* glsl */ `
  #ifdef STONE
  // Dry scrub on tuff is browner and paler than woods.
  #if STONE == 3
  #define WARMS vec3(1.06, 1.0, 1.18)
  #else
  #define WARMS vec3(1.0)
  #endif
  /** Upright cracks a set distance from each other. Each wanders a little, stops and starts again, and none runs in a loop. */
  float joints(vec2 p, float apart, float tall, float wide) {
    float x = p.x / apart + 0.55 * (soft(vec2(p.x / (apart * 2.5), p.y / tall)) - 0.5) + 0.12 * (soft(vec2(p.x / apart, p.y / (tall * 0.16)) + 5.0) - 0.5), one = floor(x);
    float at = 0.2 + 0.6 * dots(vec2(one, 3.0)), there = smoothstep(0.42, 0.55, soft(vec2(one * 7.3, p.y / tall + 20.0 * dots(vec2(one, 9.0)))));
    return there * (1.0 - smoothstep(0.0, wide, abs(fract(x) - at)));
  }
  /** Rock seen from the side, at a spot along the slope and up it, as a color to multiply the rock's own by. \`px\` is how many meters a pixel covers, so finer marks than that are left out before they flicker. */
  vec3 stone(vec2 p, float px) {
    vec2 q = p + 22.0 * (vec2(soft(p / 90.0), soft(p / 90.0 + 40.0)) - 0.5);
    float fine = 1.0 - smoothstep(0.8, 5.0, px), mid = 1.0 - smoothstep(4.0, 22.0, px), grit = fine > 0.0 ? (rough(q / vec2(3.0, 4.0)) - 0.5) * fine : 0.0;
    #if STONE == 1
    // A sheer wall: pale, with gold patches, long cracks, and dark streaks below the rim.
    vec3 c = mix(vec3(0.95, 0.97, 0.99), vec3(1.08, 1.02, 0.92), smoothstep(0.42, 0.72, rough(q / vec2(130.0, 210.0))));
    c *= 0.84 + 0.36 * rough(q / vec2(48.0, 75.0) + 7.0);
    c *= mix(1.0, 0.62, smoothstep(0.60, 0.80, soft(q / vec2(9.0, 260.0) + 31.0)) * smoothstep(0.35, 0.65, soft(q / vec2(95.0, 180.0) + 3.0)));
    c *= 1.0 - 0.34 * mid * joints(p, 74.0, 230.0, 0.03) - 0.26 * fine * joints(p + 400.0, 23.0, 90.0, 0.05);
    return c * (1.0 + 0.5 * grit);
    #elif STONE == 2
    // A dome: smooth sheets like the skin of an onion, with narrow gray streaks that rain left all the way down.
    vec3 c = mix(vec3(0.95, 0.97, 1.0), vec3(1.09, 1.03, 0.94), rough(q / vec2(85.0, 110.0)));
    c *= 0.90 + 0.22 * rough(q / vec2(30.0, 44.0) + 7.0);
    c *= 1.0 - 0.38 * mid * smoothstep(0.52, 0.78, soft(vec2(q.x / 6.0, q.y / 190.0) + 31.0)) * smoothstep(0.3, 0.7, soft(q / vec2(60.0, 140.0)));
    c *= 1.0 - 0.30 * mid * joints(p, 60.0, 110.0, 0.028);
    return c * (1.0 + 0.36 * grit);
    #elif STONE == 3
    // Hardened ash: thin tilted layers, cut by rills that run straight down.
    float up = q.y + 0.16 * q.x;
    vec3 c = mix(vec3(0.90, 0.92, 0.94), vec3(1.08, 1.02, 0.94), rough(q / vec2(70.0, 46.0)));
    c *= 1.0 + 0.34 * mid * (soft(vec2(q.x / 120.0, up / 5.5)) - 0.5) + 0.34 * fine * (soft(vec2(q.x / 40.0, up / 1.4) + 5.0) - 0.5);
    float rill = abs(soft(vec2(q.x / 13.0, q.y / 170.0) + 17.0) - 0.5) * 2.0;
    c *= 1.0 - 0.36 * mid * (1.0 - smoothstep(0.0, 0.34, rill));
    return c * (1.0 + 0.7 * grit);
    #elif STONE == 4
    // Sandstone laid down flat: ledges with a line of shade under each, and upright joints that break them into blocks.
    float bend = p.y + 5.0 * (soft(p / 160.0) - 0.5), bed = soft(vec2(p.x / 700.0, bend / 15.0)), thin = soft(vec2(p.x / 260.0, bend / 4.2) + 9.0);
    vec3 c = mix(vec3(0.93, 0.96, 0.99), vec3(1.10, 1.02, 0.90), soft(vec2(p.x / 420.0, bend / 34.0) + 3.0));
    c *= 0.84 + 0.34 * bed;
    c *= 1.0 - 0.42 * mid * (1.0 - smoothstep(0.0, 0.10, abs(bed - 0.5)));
    c *= 1.0 - 0.30 * fine * (1.0 - smoothstep(0.0, 0.13, abs(thin - 0.5)));
    c *= 1.0 - 0.24 * mid * smoothstep(0.62, 0.80, soft(vec2(q.x / 10.0, q.y / 55.0) + 23.0));
    return c * (1.0 + 0.5 * grit);
    #elif STONE == 6
    // The cut edge of a volcano. Every eruption left a layer: gray lava that stands out in crags, red cinder, and pale ash that crumbles. Gullies cut through all of them and spill rubble.
    float bend = p.y + 26.0 * (soft(p / vec2(420.0, 300.0)) - 0.5) + 7.0 * (rough(p / 38.0) - 0.5), kind = soft(vec2(p.x / 900.0, bend / 21.0) + 3.0), thin = soft(vec2(p.x / 240.0, bend / 5.0) + 9.0);
    float lava = smoothstep(0.52, 0.62, kind), ash = 1.0 - smoothstep(0.26, 0.36, kind);
    vec3 c = mix(vec3(1.00, 0.95, 0.89), vec3(1.16, 0.90, 0.78), smoothstep(0.45, 0.75, soft(p / vec2(260.0, 40.0) + 13.0)));
    c = mix(c, vec3(1.42, 1.38, 1.28), 0.8 * ash);
    c = mix(c, vec3(0.62, 0.64, 0.68), 0.9 * lava);
    c *= 1.0 + 0.30 * mid * (thin - 0.5) * (1.0 - 0.6 * lava);
    // Shade under each shelf of lava.
    c *= 1.0 - 0.40 * mid * smoothstep(0.44, 0.52, kind) * (1.0 - smoothstep(0.52, 0.60, kind));
    // Crags: the side toward the light is bright and the other dark.
    vec2 f = q / mix(vec2(34.0, 44.0), vec2(17.0, 21.0), lava), g = q / 5.5;
    c *= 1.0 + mid * (0.7 + 0.8 * lava) * (rough(f) - rough(f + vec2(0.16, -0.2))) * 3.0 + fine * (rough(g) - rough(g + vec2(0.2, -0.25))) * 1.6;
    float gully = abs(soft(vec2(q.x / 46.0, q.y / 330.0) + 17.0) - 0.5) * 2.0;
    c *= 1.0 - 0.42 * mid * (1.0 - smoothstep(0.02, 0.26, gully)) + 0.10 * mid * smoothstep(0.26, 0.40, gully) * (1.0 - smoothstep(0.40, 0.6, gully));
    return c * (1.0 + 0.6 * grit);
    #elif STONE == 5
    // Limestone: white where it broke, gray where it weathered, with ochre and black drips and dark hollows.
    vec3 c = mix(vec3(0.72, 0.74, 0.76), vec3(1.22, 1.18, 1.08), smoothstep(0.34, 0.66, rough(q / vec2(42.0, 70.0))));
    c = mix(c, vec3(1.18, 0.88, 0.60), 0.6 * smoothstep(0.56, 0.74, soft(q / vec2(15.0, 95.0) + 11.0)) * smoothstep(0.4, 0.7, soft(q / 80.0)));
    c *= 1.0 - 0.5 * mid * smoothstep(0.56, 0.78, soft(q / vec2(7.0, 90.0) + 31.0));
    c *= 1.0 - 0.4 * mid * smoothstep(0.68, 0.86, soft(q / vec2(16.0, 11.0) + 51.0));
    return c * (1.0 + 0.7 * grit);
    #endif
  }
  /** The same on a slope that faces any way. */
  vec3 stoneOn(vec3 at, vec3 n, float px) {
    vec2 side = abs(n.xz) / max(0.001, abs(n.x) + abs(n.z));
    side = smoothstep(0.25, 0.75, side); side /= side.x + side.y;
    vec3 c = vec3(0.0);
    if (side.x > 0.01) c += side.x * stone(at.zy, px);
    if (side.y > 0.01) c += side.y * stone(at.xy, px);
    return c;
  }
  #endif
  #ifdef CANOPY
  /** Treetops on a wooded slope, seen from too far away for trees of their own: round crowns, bright on the side of the sun, with dark gaps. */
  float crowns(vec2 p, vec2 sun) {
    vec2 i = floor(p), f = fract(p), h = step(0.5, f) * 2.0 - 1.0;
    float best = 9.0; vec2 from = vec2(0.0);
    for (int k = 0; k < 4; k++) {
      vec2 cell = vec2(float(k == 1 || k == 3) * h.x, float(k > 1) * h.y), to = cell + 0.25 + 0.5 * vec2(dots(i + cell), dots(i + cell + 7.0)) - f;
      float away = dot(to, to);
      if (away < best) { best = away; from = to; }
    }
    return clamp(1.22 - 1.5 * best - 0.75 * dot(from, sun), 0.35, 1.6);
  }
  #endif
`;

export const terrainFragment = /* glsl */ `
  ${fog}
  uniform float uStorm; uniform float uTime; uniform vec3 uSky;
  ${water}
  ${photo}
  ${sunlight}
  #ifdef TUNNELS
  uniform vec4 uEntry[TUNNELS], uExit[TUNNELS];
  #endif
  ${pitMask}
  #ifdef CLOSE
  uniform sampler2D uPaintClose; uniform vec3 uWalkColor;
  #endif
  uniform sampler2D uPaint; uniform vec3 uWaterColor; uniform vec3 uRoadColor; uniform vec3 uGroundColor; uniform float uHalf;
  #ifdef STONE
  uniform sampler2D uSheer;
  #endif
  ${rained}
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist;
  #ifdef ROCK
  uniform vec3 uRock;
  #endif
  #ifdef SAND
  uniform vec3 uSandColor;
  ${sand}
  #endif
  #ifdef BARE
  uniform sampler2D uBeyond; uniform float uSeen; uniform float uBeyondHalf;
  #endif
  #ifdef STRAW
  uniform vec3 uWildColor; uniform sampler2D uStraw;
  ${strawy}
  #endif
  #ifdef CLIFFS
  ${grass}
  ${stones}
  #ifndef STONE
  /** Granite seen from the side, at a spot along the wall and up it: broad stains, streaks that water left, and ledges. */
  float granite(vec2 p, float d) {
    // Bent a little everywhere, so no line is ever straight.
    vec2 q = p + 26.0 * (vec2(rough(p / 90.0), rough(p / 90.0 + 40.0)) - 0.5);
    float broad = rough(q / vec2(150.0, 230.0)), streak = rough(q / vec2(17.0, 330.0) + 31.0), slab = rough(q / vec2(60.0, 38.0) + 3.0);
    float near = 1.0 - smoothstep(500.0, 2600.0, d), fine = rough(q / vec2(5.0, 11.0)) - 0.5;
    return 0.66 + 0.56 * broad - 0.30 * smoothstep(0.52, 0.72, streak) * smoothstep(0.35, 0.6, broad) + 0.26 * (slab - 0.5) + 0.34 * fine * near;
  }
  #endif
  #endif
  #ifndef COUNTRY
  // How much of a street there is in a color that mixes it with the ground beside it. A mix with anything else is none.
  float pavedOn(vec3 ground, vec3 plain) {
    vec3 across = uRoadColor - ground;
    float part = clamp(dot(plain - ground, across) / dot(across, across), 0.0, 1.0);
    return smoothstep(0.08, 0.4, part) * (1.0 - smoothstep(0.04, 0.09, distance(plain, ground + across * part) / max(part, 0.08)));
  }
  #endif
  void main() {
    // Before anything is left out, because a point's neighbors must still be there to compare with.
    float px = length(fwidth(vPos.xz));
    #ifdef STONE
    vec3 lean = cross(dFdx(vPos), dFdy(vPos));
    #endif
    #ifdef LEVEL
    // The flat layers show here, which are sharper than this picture.
    if (vPos.y < 0.03) discard;
    #endif
    #ifdef TUNNELS
    for (int i = 0; i < TUNNELS; i++) {
      vec4 a = uEntry[i], b = uExit[i];
      vec2 axis = b.xy - a.xy, p = vPos.xz - a.xy;
      float len = length(axis), t = dot(p, axis) / (len * len);
      float height = vPos.y - mix(a.z, b.z, t);
      if (t * len > -b.w && (t - 1.0) * len < b.w &&
          abs(dot(p, vec2(axis.y, -axis.x))) < a.w * len && height > -1.0 && height < CLEARANCE) discard;
    }
    #endif
    #ifdef PITS
    cutPits(vPos.xz);
    #endif
    #ifdef TILED
    vec2 spot = onTile(vPos.xz);
    #else
    vec2 spot = vec2(vPos.x, -vPos.z) / (2.0 * uHalf) + 0.5;
    #endif
    vec4 plain = texture2D(uPaint, spot);
    #ifdef CLOSE
    // The middle of the city has a sharper picture of its own.
    if (max(abs(vPos.x), abs(vPos.z)) < CLOSE - 2.0) plain = texture2D(uPaintClose, vec2(vPos.x, -vPos.z) / (2.0 * CLOSE) + 0.5);
    #endif
    #ifdef STONE
    // The map's shore can run a little inside a sea cliff, which left a hole in the rock. The water lies level, so what stands over it right beside the land is still the cliff, and is drawn as rock in the land's color. Below a low shore the coarse heights run on into the sea as well, and there is no rock. See sheer.ts.
    float rim = 0.0;
    if (plain.a < 0.5 && vPos.y > 0.05 && (vPos.y > 1.5 || abs(lean.y) < 0.82 * length(lean)) && texture2D(uSheer, vPos.xz / (2.0 * uHalf) + 0.5).r > 0.96) {
      vec4 land = textureLod(uPaint, spot, log2(60.0 * float(textureSize(uPaint, 0).x) / (2.0 * uHalf)));
      if (land.a > 0.04) { plain = vec4(land.rgb / land.a, 1.0); rim = 1.0; }
    }
    #endif
    if (plain.a < 0.5) discard;
    #ifdef SAND
    // Along the shore the picture fades into the empty sea, which darkens it, so that part is taken out first. See paintFlat.
    plain.rgb /= plain.a;
    #endif
    vec3 n = normalize(vNormal2), c = plain.rgb;
    #ifdef BARE
    // No photo from a plane. The map's own colors stand in for it, and on green slopes the satellite's picture of the country around, where there is one.
    vec3 real = plain.rgb, sky = texture2D(uBeyond, vec2(vPos.x, -vPos.z) / (2.0 * uBeyondHalf) + 0.5).rgb;
    float verdant = smoothstep(1.03, 1.12, plain.g / max(max(plain.r, plain.b), 0.001)) * (1.0 - smoothstep(0.978, 0.996, n.y));
    #ifdef COUNTRY
    // In a park the open ground wears the satellite's colors too, level or not.
    verdant = max(verdant, uSeen);
    #endif
    real = mix(real, sky, 0.75 * verdant * uSeen);
    #else
    vec3 real = fromAbove(vPos.xz);
    #endif
    float grain = fract(sin(dot(floor(vPos.xz * 2.5), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    #ifdef SAND
    // Beaches are painted in one color too. Wet sand in a photo can look as green as a lawn, so it keeps only the light and dark.
    float beach = 1.0 - smoothstep(0.05, 0.15, distance(plain.rgb, uSandColor));
    #ifdef STONE
    #if STONE == 6
    // Narrow beaches lie at the foot of these cliffs. The heights are too coarse to show them level, so where the ground is steep it is the cliff. The photo's black sea also reaches over the shore.
    beach *= smoothstep(0.80, 0.93, n.y);
    real = max(real, uRock * 0.4);
    #endif
    #endif
    real = mix(real, sandy(uSandColor, real), beach);
    #endif
    #ifdef STRAW
    // A photo is put together from several seasons, so wild grass doesn't take its color from it.
    // Where it grows is a coarse picture of its own, so it ends softly. Along the edge, bright ground turns to grass first and dark bushes last.
    float straw = texture2D(uStraw, vec2(vPos.x, -vPos.z) / (2.0 * uHalf) + 0.5).r;
    straw = smoothstep(0.12, 0.7, straw + 0.5 * (dot(real, vec3(0.3, 0.5, 0.2)) - 0.35) * (1.0 - straw));
    real = mix(real, strawy(uWildColor, real), straw);
    #endif
    #ifndef CLIFFS
    real *= 1.0 + 0.07 * grain * (1.0 - smoothstep(150.0, 420.0, vDist));
    #else
    float wild = 1.0;
    #ifndef COUNTRY
    // In a city, only what is green in the photo.
    wild = smoothstep(0.98, 1.12, real.g / max(max(real.r, real.b), 0.001));
    #endif
    #ifdef SNOWY
    // Snow is smooth, and stays on walls where the photo shows it.
    float white = smoothstep(0.34, 0.62, min(real.r, real.g));
    // Sunlit snow keeps some room below pure white, so its shape shows.
    real *= 1.0 - 0.13 * white;
    vec3 snowy = real;
    wild = 1.0 - 0.85 * white;
    #endif
    #ifdef STRAW
    wild = max(wild, straw);
    #endif
    #ifdef SAND
    // No grass grows on a beach.
    wild *= 1.0 - beach;
    #endif
    // Blades and clumps of grass, close up.
    if (vDist < 160.0 && wild > 0.0) real *= 1.0 + wild * grassDetail(vPos.xz, vDist);
    // A photo from above is only a smear on a wall, so steep rock is drawn, in the color the photo has around it.
    float steep = n.y;
    #ifndef COUNTRY
    // City ground is coarser, so the foot of a rock face is broken up, or it would follow the triangles.
    #if defined(STONE) && defined(BARE)
    // Where a satellite looked, it knows better than the slope: under trees there is no rock. Nor is there on level ground.
    float naked = 1.0 - smoothstep(0.99, 1.09, sky.g / max(max(sky.r, sky.b), 0.001)), level = smoothstep(0.978, 0.996, n.y);
    if (level < 1.0 && verdant * uSeen * (1.0 - naked) < 1.0)
    #endif
    steep += 0.34 * (rough(vPos.xz / 14.0) - 0.5);
    #endif
    float wall = 1.0 - smoothstep(0.42, 0.66, steep);
    #ifdef SAND
    // The ground drops steeply into the sea, and that edge of a beach is sand, not rock.
    wall *= 1.0 - beach;
    #endif
    // Brush, stones and grass, where the photo runs out of detail.
    if (vDist < 3200.0 && wild > 0.0) real *= 1.0 + wild * (0.42 * (rough(vPos.xz / 3.5) - 0.5) + 0.34 * (rough(vPos.xz / 16.0 + 9.0) - 0.5)) * (1.0 - smoothstep(700.0, 3200.0, vDist));
    #ifdef STONE
    // Where the slope is gentler and the photo shows nothing growing, its own colors stay, and only the marks are drawn on them.
    // Nearly black ground, such as fresh lava, has no color to tell leaves by: one step of green in a photo would already count.
    float leafy = smoothstep(1.02, 1.13, real.g / max(max(real.r, real.b), 0.001)) * smoothstep(0.04, 0.09, real.g), stony = (1.0 - smoothstep(SHOWS.x, SHOWS.y, steep));
    #ifdef SAND
    stony *= 1.0 - beach;
    #endif
    // A photo's own shade on a steep slope is dark and blue. The light here already shades it, so give back the color.
    float light = dot(real, vec3(0.3, 0.6, 0.1)), cold = (1.0 - smoothstep(0.93, 0.992, n.y)) * smoothstep(-0.25, 0.10, (real.b - real.r) / max(light, 0.01)) * (1.0 - smoothstep(0.45, 0.75, light));
    real = mix(real, light * vec3(1.12, 1.16, 0.62) * WARMS, cold * 0.9);
    #ifdef BARE
    // Without a photo to say where rock is bare, it is the steepest ground.
    wall = 1.0 - smoothstep(SHOWS.x - 0.10, SHOWS.y - 0.12, steep);
    #ifdef COUNTRY
    float naked = 1.0 - smoothstep(0.99, 1.09, sky.g / max(max(sky.r, sky.b), 0.001));
    #else
    stony *= 1.0 - level;
    #endif
    // Where a satellite looked, a steep slope under trees stays green, and one without leaves is rock, even if it is gentler.
    wall = max(wall * mix(1.0, naked, verdant * uSeen), 0.9 * naked * verdant * uSeen * (1.0 - smoothstep(0.93, 0.975, n.y)));
    #endif
    // The edge of a wall is ragged.
    if (wall > 0.0 && wall < 1.0) wall = smoothstep(0.0, 1.0, wall + (rough(vPos.xz / 21.0 + vPos.y / 33.0) - 0.5) * 1.3 * smoothstep(0.0, 0.3, wall) * (1.0 - smoothstep(0.8, 1.0, wall)));
    #if STONE == 6
    // Lime-washed yards and stairs are no rock.
    float washed = smoothstep(0.42, 0.62, dot(real, vec3(0.3, 0.6, 0.1)));
    stony *= 1.0 - washed;
    // From space a slope is only a smear, so most of its light and dark comes from the rock that is drawn.
    real = mix(real, uRock * (0.75 + 0.9 * dot(real, vec3(0.3, 0.6, 0.1))), 0.62 * stony * (1.0 - leafy));
    // Dry ground between the bushes: dust, gravel, and loose stones that catch the light.
    if (vDist < 420.0) {
      float close = 1.0 - smoothstep(120.0, 420.0, vDist), hand = (1.0 - smoothstep(0.04, 0.3, px)) * (1.0 - washed);
      real *= 1.0 + close * (1.0 - leafy) * (1.0 - 0.7 * washed) * (0.5 * (rough(vPos.xz / 9.0) - 0.5) + 0.55 * (rough(vPos.xz / 1.7 + 4.0) - 0.5));
      float lump = rough(vPos.xz * 1.6 + 31.0), beside = rough((vPos.xz - uSun.xz * 0.12) * 1.6 + 31.0);
      real *= 1.0 + hand * clamp(2.6 * (lump - beside), -0.35, 0.35) + 0.22 * hand * smoothstep(0.62, 0.72, lump);
    }
    #endif
    wall = max(wall, rim);
    // Under leaves none of the marks show, and they are the slowest part of the ground.
    if (max(stony * (1.0 - leafy), wall) > 0.004) {
      vec3 marks = stoneOn(vPos, n, px);
      real *= mix(vec3(1.0), marks, stony * (1.0 - leafy) * (1.0 - wall));
      #ifdef BARE
      vec3 bare = uRock * marks;
      #else
      vec3 bare = mix(uRock, texture2D(uPhotoFar, vec2(vPos.x, -vPos.z) / (2.0 * uWidth.z) + 0.5, 4.0).rgb, 0.22) * marks;
      #endif
      real = mix(real, bare, wall * 0.94);
    }
    #ifdef CANOPY
    // Woods on a slope. Meadows are brighter.
    float woods = leafy * (1.0 - wall) * (1.0 - smoothstep(0.10, 0.22, real.g)) * smoothstep(90.0, 320.0, vDist) * (1.0 - smoothstep(1.6, 4.5, px));
    if (woods > 0.0) real *= mix(1.0, crowns(vPos.xz / 7.5, uSun.xz), woods);
    #endif
    #else
    if (wall > 0.0) {
      vec3 around = texture2D(uPhotoFar, vec2(vPos.x, -vPos.z) / (2.0 * uWidth.z) + 0.5, 4.0).rgb;
      vec2 side = abs(n.xz) / max(0.001, abs(n.x) + abs(n.z));
      float rock = granite(vPos.zy, vDist) * side.x + granite(vPos.xy, vDist) * side.y;
      #ifdef ROCK
      real = mix(real, mix(mix(uRock, real, 0.45) * rock, snowy * (0.86 + 0.14 * rock), white), wall * 0.9);
      #else
      real = mix(real, mix(vec3(0.74, 0.71, 0.66), around, 0.3) * rock, wall * 0.9);
      #endif
    }
    #endif
    #endif
    // Rivers and lakes are painted in one color, which tells them apart. A photo of one is often murky, so it keeps only some of it.
    float dry = smoothstep(0.02, 0.07, distance(plain.rgb, uWaterColor));
    #ifdef CLIFFS
    // Water on a wall is a waterfall, which is drawn on its own.
    dry = max(dry, wall);
    #endif
    #ifdef BARE
    #ifdef STONE
    // Only hillsides change. Streets, water and level ground stay as they are painted.
    c = mix(c, real, max(verdant, stony) * dry * smoothstep(0.02, 0.07, distance(plain.rgb, uRoadColor)));
    #endif
    #else
    float town = mix(uTown, 1.0, dry * smoothstep(uOpen, uOpen + 60.0, vPos.y));
    #ifdef STONE
    // No streets lie on a green slope, so it shows the photo too.
    town = mix(town, 1.0, dry * leafy * (1.0 - smoothstep(0.975, 0.993, n.y)));
    #endif
    #ifdef CLOSE
    // Asphalt and sidewalks keep their own color, or shade and parked cars in the photo hide where one ends.
    town *= 1.0 - 0.6 * (1.0 - smoothstep(0.02, 0.07, min(distance(plain.rgb, uRoadColor), distance(plain.rgb, uWalkColor))));
    #endif
    #ifndef COUNTRY
    // Where the photo is too coarse to show a street, the map's own street stays, or the houses would stand on bare ground.
    // A street is only a pixel or two wide in this picture, so one that is mixed with the ground beside it counts too. The edge of a lawn is a mix as well, but of another color.
    float paved = pavedOn(uGroundColor, plain.rgb);
    #ifdef STRAW
    // Wild grass is painted in a color of its own, and trails run through it.
    paved = max(paved, pavedOn(uWildColor, plain.rgb));
    #endif
    town *= 1.0 - 0.75 * max(paved, 1.0 - smoothstep(0.04, 0.11, distance(plain.rgb, uRoadColor))) * smeared(vPos.xz);
    #endif
    c = mix(c, mix(mix(real, uWaterColor, 0.6), real, dry), uPhoto * mix(town, 0.4 + 0.6 * town, max(1.0 - dry, smoothstep(1.02, 1.12, plain.g / max(plain.r, 0.001)))));
    #endif
    // Snow settles on land, and little of it holds on a rock face.
    float settled = frostAt(vPos.y) * dry;
    #ifdef CLIFFS
    settled *= 1.0 - 0.7 * wall;
    #endif
    #ifdef FESTIVE
    // Plowed streets show through, yards and lawns keep a trace of what lies under the snow, and drifts give it some shape.
    float plowed = 1.0 - smoothstep(0.015, 0.06, distance(plain.rgb, uRoadColor)), under = dot(c, vec3(0.3, 0.59, 0.11));
    float drift = sin(vPos.x * 0.083 + 2.0 * sin(vPos.z * 0.041)) * sin(vPos.z * 0.071 + sin(vPos.x * 0.053)) * 0.5 + 0.5;
    vec3 white2 = vec3(0.90, 0.925, 0.965) * (0.93 + 0.07 * drift) * mix(0.86, 1.02, smoothstep(0.12, 0.6, under));
    c = mix(c, mix(white2, vec3(0.36, 0.37, 0.40), plowed * 0.72), settled * 0.93);
    #else
    c = mix(c, vec3(0.90, 0.92, 0.95), settled * 0.8);
    #endif
    // Slopes that face the sun are brighter, which is what makes a hill look like one.
    float facing = dot(n, uSun) / uSun.y;
    c *= mix(1.0, clamp(facing, 0.45, 1.4), 0.55 * (1.0 - uStorm * 0.6));
    float open = reached(vPos, n);
    vec3 own = c;
    vec3 shade = vec3(0.13, 0.16, 0.24);
    #ifdef STONE
    // A mountain's own shade covers a whole side of it, so it keeps the color of its rock and woods.
    shade = mix(c * vec3(0.50, 0.55, 0.64) + vec3(0.010, 0.012, 0.016), shade, smoothstep(0.93, 0.99, n.y));
    #endif
    c = mix(c, shade, uDark * (1.0 - uStorm * 0.8) * (1.0 - open)) * uGround;
    float street = 1.0 - smoothstep(0.015, 0.05, distance(plain.rgb, uRoadColor));
    c = mix(dry < 1.0 ? rippled(c, vPos, vDist, px, open) : c, rained(c, street, n.y, vPos, vDist), dry);
    #ifndef COUNTRY
    vec3 pool = spilled(vPos.xz);
    c += street * lampGlow(vec3(0.14, 0.08, 0.033), vec3(0.30, 0.17, 0.07)) + own * pool * dry;
    #endif
    gl_FragColor = vec4(haze(c, vDist, vPos), 1.0);
  }
`;

/** The country beyond a mountain map's edge, seen only from far away. */
export const beyondFragment = /* glsl */ `
  ${fog}
  uniform sampler2D uBeyond; uniform float uSeen; uniform vec3 uWild; uniform float uHalf; uniform float uStorm;
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist;
  #ifdef STONE
  uniform vec3 uRock;
  ${grass}
  ${stones}
  #endif
  void main() {
    #ifdef SHORE
    if (vPos.y < SHORE) discard;
    #endif
    vec3 c = mix(uWild, texture2D(uBeyond, vec2(vPos.x, -vPos.z) / (2.0 * uHalf) + 0.5).rgb, uSeen);
    #ifdef STONE
    // These heights are too coarse for a wall, so bare rock shows on gentler slopes than on the map itself.
    vec3 lie = normalize(vNormal2);
    float px = length(fwidth(vPos.xz)), leafy = smoothstep(1.02, 1.13, c.g / max(max(c.r, c.b), 0.001)), stony = (1.0 - smoothstep(SHOWS.x + 0.04, SHOWS.y + 0.03, lie.y)) * (1.0 - leafy) * uSeen;
    // The layers of a caldera end with it. The mountain behind can be another rock, so it keeps its photo.
    #if STONE != 6
    if (stony > 0.0) c = mix(c, mix(c, uRock, 0.35) * stoneOn(vPos, lie, px), stony);
    #endif
    #ifdef CANOPY
    float woods = leafy * uSeen * (1.0 - smoothstep(0.10, 0.22, c.g)) * (1.0 - smoothstep(2.5, 9.0, px));
    if (woods > 0.0) c *= mix(1.0, crowns(vPos.xz / 9.0, uSun.xz), woods);
    #endif
    #endif
    c = mix(c, vec3(0.90, 0.92, 0.95), frostAt(vPos.y) * 0.8 * (0.3 + 0.7 * smoothstep(0.42, 0.66, normalize(vNormal2).y)));
    c *= mix(1.0, clamp(dot(normalize(vNormal2), uSun) / uSun.y, 0.45, 1.4), 0.55 * (1.0 - uStorm * 0.6)) * uGround;
    #ifdef EDGE
    // In clear air the far edge would show, so it fades into the sky.
    c = mix(c, airAt(normalize(vPos - cameraPosition)), smoothstep(EDGE * 0.68, EDGE * 0.98, max(abs(vPos.x), abs(vPos.z))));
    #endif
    gl_FragColor = vec4(haze(c, vDist, vPos), 1.0);
  }
`;

export const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

export const skyFragment = /* glsl */ `
  ${day}
  uniform vec3 uSky; uniform vec3 uMid; uniform vec3 uHorizon; uniform float uStorm;
  ${horizon}
  ${dome}
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float up = d.y;
    vec3 c = mix(uHorizon, mix(uMid, uHorizon * 0.88, uStorm), smoothstep(-0.01, 0.12, up));
    c = mix(c, mix(uSky, uHorizon * 0.68, uStorm), smoothstep(0.08, 0.4, up));
    vec3 gradient = c;
    float sun = clamp(dot(d, uDisc), 0.0, 1.0);
    c += uGlare * (pow(sun, 60.0) * 0.35 + pow(sun, 6.0) * 0.12) * (1.0 - uStorm);
    // The moon, and stars that thin out toward the city's glow.
    float dusk = smoothstep(0.6, 1.0, uNight) * (1.0 - uStorm);
    vec3 stars = vec3(0.0);
    if (dusk > 0.0) {
      vec3 at = vDir * 170.0, cell = floor(at);
      float star = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      stars = vec3(0.85, 0.9, 1.0) * step(0.9965, star) * (star - 0.9965) * 285.0 * (1.0 - smoothstep(0.1, 0.45, length(fract(at) - 0.5))) * smoothstep(0.05, 0.4, up) * dusk;
      c = withMoon(c + stars, c, d, dusk);
    }
    if (uAir > 0.) {
      vec3 air = mix(airAt(d), drawnSky(d, gradient, stars, sun, dusk), smoothstep(.0, .055, up));
      c = mix(c, air, uAir);
    }
    // A little noise hides the bands a slow gradient would show.
    c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0;
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Round soft lights: cars and ballpark floodlights. */
export const lightVertex = /* glsl */ `
  attribute vec3 aColor; attribute float aSize;
  uniform float uScale; uniform float uFade;
  varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vColor = aColor * (1.0 - smoothstep(uFade * 0.25, uFade, -mv.z));
    gl_PointSize = clamp(aSize * uScale / -mv.z, 1.5, 260.0);
    gl_Position = projectionMatrix * mv;
  }
`;

export const lightFragment = /* glsl */ `
  uniform float uLevel;
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = pow(max(0.0, 1.0 - d), 2.2);
    gl_FragColor = vec4(vColor * uLevel, a * uLevel);
  }
`;

/**
 * Rain or snow in a box around the view. Whatever leaves on one side comes in on the other, so the box can go anywhere and a drop still falls past whoever moves.
 * `position` runs from 0 to 1 across the box. uMoved is how far the box has moved past the drops, and uFrom the middle of its floor.
 */
export const fallVertex = /* glsl */ `
  attribute float aEnd;
  uniform float uTime; uniform float uLength; uniform float uDrift; uniform float uScale; uniform float uSize; uniform float uRound;
  uniform vec3 uMoved; uniform vec3 uFrom; uniform vec3 uFrost; uniform float uSnow;
  varying float vMuch;
  void main() {
    vec3 at = fract(position - uMoved), p = (at - vec3(0.5, 0.0, 0.5)) * vec3(${BOX.wide}.0, ${BOX.high}.0, ${BOX.wide}.0);
    p.x += sin(uTime * 0.6 + position.z * ${BOX.wide}.0) * uDrift;
    // The upper end of a streak is where the drop just was, and the wind comes from there.
    p += aEnd * uLength * vec3(-${WIND}, 1.0, 0.0);
    p = uFrom + p * uSize;
    // It falls as snow where it is cold, and as rain below.
    float cold = smoothstep(uFrost.x - ${MELT}.0, uFrost.x + ${MELT}.0, p.y);
    vec2 side = abs(at.xz - 0.5);
    vMuch = (uRound > 0.5 ? max(uSnow, uFrost.y * cold) : 1.0 - cold) * (1.0 - smoothstep(0.42, 0.5, max(side.x, side.y)));
    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(2.0 * uScale / -mv.z, 1.5, 6.0);
    gl_Position = projectionMatrix * mv;
    if (vMuch <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

export const fallFragment = /* glsl */ `
  uniform float uLevel; uniform float uRound; uniform float uNight; uniform vec3 uHorizon;
  varying float vMuch;
  void main() {
    if (uRound > 0.5 && length(gl_PointCoord - 0.5) > 0.5) discard;
    // Drops only show the light around them, so after dark they are barely brighter than the sky.
    vec3 dark = uHorizon * mix(2.0, 3.4, uRound) + 0.05;
    gl_FragColor = vec4(mix(vec3(0.88, 0.93, 1.0), dark, uNight), uLevel * vMuch * mix(1.0, 0.8, uNight));
  }
`;

/** Every building flattened onto the ground along the sun's direction. */
export const shadowVertex = /* glsl */ `
  uniform vec3 uSun;
  varying float vDist;
  void main() {
    vec3 p = position;
    p.xz -= uSun.xz / uSun.y * p.y;
    p.y = 0.0;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

/**
 * A tree: where it stands, how tall it is with 100 added for each step down the list in tree-shapes.mjs, and a number that varies its shape and color.
 * From far away every tree shares one simple crown, which shaped pulls into its outline, so a street of mixed trees is still drawn in one go.
 */
const tree = /* glsl */ `
  attribute vec4 aTree;
  attribute float aLeaf;
  attribute vec3 aGround; // the ground's height there, and its slope east and south
  uniform float uGrown;
  float shapeOf() { return floor(aTree.z / 100.0); }
  // The same seed picks a ponderosa, cedar, fir or young fir in every draw.
  float coniferForm() {
    #ifdef CONIFERS
    if (shapeOf() != 0.0) return -1.0;
    #else
    if (shapeOf() != 2.0) return -1.0;
    #endif
    return floor(fract(aTree.w * 19.0) * 4.0);
  }
  // Move a whole whorl by its attachment, not each needle by its height.
  vec3 whorl(vec3 p, float root, float form) {
    float t = clamp((root - 0.12) / 0.88, 0.0, 1.0);
    float lift = (fract(aTree.w * 31.3) - 0.5) * 0.08;
    if (form == 0.0) {
      lift += 0.30 + 0.31 * t;
      p.xz *= 0.79 + t * (1.85 + 0.6 * t);
    } else if (form == 1.0) {
      lift += 0.025;
      p.xz *= 0.77 + 0.12 * t;
    } else if (form == 2.0) {
      lift += 0.12;
    } else {
      lift = -0.087 + 0.32 * lift;
      p.xz *= 1.11 - 0.16 * t;
    }
    p.y = clamp(p.y + lift * (1.0 - root), 0.01, 1.0);
    return p;
  }
  vec3 shaped(vec3 p) {
    float shape = shapeOf(), up = clamp((p.y - 0.25) / 0.74, 0.02, 1.0);
    // A named cone in a mixed street shares the distant round mesh. The usual
    // conifer already has its own much smaller mesh and needs no conversion.
    if (shape == 2.0) {
      if (aLeaf < 0.5) return vec3(p.x * 0.72, p.y * 1.25, p.z * 0.72);
      return vec3(p.x, 0.1 + 0.9 * up, p.z) * vec2(min(0.95, 0.27 * sqrt((1.0 - up) / up)), 1.0).xyx;
    }
    if (shape < 1.5 || p.y < 0.24) return p;
    if (shape < 3.5) return vec3(p.x * 0.72, 0.86 + (p.y - 0.62) * 0.3, p.z * 0.72);
    if (shape < 4.5) return vec3(p.x * 0.3, 0.06 + 0.94 * up, p.z * 0.3);
    if (shape < 5.5) return vec3(p.x * 0.64, 0.26 + 0.74 * up, p.z * 0.64);
    if (shape < 6.5) return vec3(p.x * 1.12, 0.38 + 0.62 * up, p.z * 1.12);
    if (shape < 7.5) return vec3(p.x * 0.78, 0.17 + 0.83 * up, p.z * 0.78);
    if (shape < 8.5) return vec3(p.x * 1.3, 0.6 + 0.4 * up, p.z * 1.3);
    if (shape < 9.5) return vec3(p.x * 0.85, 0.54 + 0.46 * up, p.z * 0.85);
    if (shape < 10.5) return vec3(p.x, 0.26 + 0.73 * up, p.z);
    if (shape > 16.5) {
      if (shape < 17.5) return vec3(p.x * 1.02, 0.2 + 0.8 * up, p.z * 1.02);
      if (shape < 18.5) return vec3(p.x * 1.1, 0.4 + 0.6 * up, p.z * 1.1);
      if (shape < 19.5) return vec3(p.x * 1.12, 0.28 + 0.71 * up, p.z * 1.12);
      if (shape < 20.5) return vec3(p.x * 0.95, 0.25 + 0.74 * up, p.z * 0.95);
      if (shape < 21.5) return vec3(p.x * 1.08, 0.45 + 0.54 * up, p.z * 1.08);
      return vec3(p.x * 1.3, 0.6 + 0.4 * up, p.z * 1.3);
    }
    if (shape > 14.5) return vec3(p.x * 1.35, 0.44 + 0.46 * up, p.z * 1.35);
    if (aLeaf < 0.5) return vec3(p.x, shape < 11.5 ? 0.74 : shape < 12.5 ? 0.91 : 0.6, p.z);
    if (shape < 11.5) return vec3(p.x * 2.65, 0.58 + 0.42 * up * up, p.z * 2.65);
    if (shape < 12.5) return vec3(p.x * 1.12, 0.76 + 0.24 * up * up, p.z * 1.12);
    if (shape < 13.5) return vec3(p.x * 2.0, 0.26 + 0.74 * up, p.z * 2.0);
    return vec3(p.x * 2.38, 0.23 + 0.77 * up * up, p.z * 2.38);
  }
  // No two round trees grow alike, and most have no known species. Each gets its own width, and more of its crown low like an egg or high like a vase.
  vec3 habit(vec3 p) {
    if (shapeOf() > 1.5 || coniferForm() >= 0.0) return p;
    // The foot of the trunk stays as wide as things.ts takes it to be.
    p.xz *= mix(1.0, mix(0.74, 1.26, fract(aTree.w * 23.7)) * (1.0 + mix(-1.0, 1.0, fract(aTree.w * 57.1)) * (p.y - 0.62)), smoothstep(0.1, 0.3, p.y));
    return p;
  }
  vec3 stand(vec3 p, out mat2 turn) {
    float a = aTree.w * 43.0, wide = 0.85 + 0.4 * fract(aTree.w * 17.3);
    p = habit(p);
    turn = mat2(cos(a), sin(a), -sin(a), cos(a));
    if (coniferForm() >= 0.0) p.x += (fract(aTree.w * 7.1) - 0.5) * 0.09 * p.y;
    p.xz = turn * p.xz * wide;
    if (shapeOf() == 13.0 && p.y < 0.01) p.y += dot(aGround.yz, p.xz);
    #ifdef CUSHIONS
    // A bush under 3 m is a low cushion on the ground, without a trunk that shows.
    float low = 1.0 - smoothstep(2.6, 3.2, aTree.z - 100.0 * shapeOf());
    p = mix(p, vec3(p.x * 1.7, (p.y - 0.34) * 1.15, p.z * 1.7), low);
    #endif
    return p * (aTree.z - 100.0 * shapeOf()) * uGrown + vec3(aTree.x, aGround.x, aTree.y);
  }
`;

export const treeTop = /* glsl */ `
  ${tree}
  uniform vec4 uWalker;
  flat varying float vTwigs;
  flat varying float vForm;
  #ifdef SCRUB
  uniform float uOpen; uniform vec3 uSun;
  flat varying vec2 vScrub; // how far it is a bush on an open slope, or 2 for a low cushion, and how much sun that slope gets
  #endif
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist; varying float vLeaf; varying float vUp; varying float vSeed; varying float vShape;
  void plant(vec3 p, vec3 offset, vec3 direction, float leaf) {
    mat2 turn;
    vPos = stand(p, turn);
    vPos += vec3(turn * offset.xz, offset.y).xzy * uGrown;
    vTwigs = uWalker.w > 0.0 ? smoothstep(0.0, min(14.0, uWalker.w * 0.22), uWalker.w - distance(uWalker.xyz, vec3(aTree.x, aGround.x, aTree.y))) : 0.0;
    vNormal2 = direction; vNormal2.xz = turn * direction.xz;
    vLeaf = leaf; vUp = p.y; vShape = shapeOf(); vSeed = fract(aTree.w * 91.7); vForm = coniferForm();
    #ifdef SCRUB
    vScrub = vec2((1.0 - smoothstep(7.0, 9.0, aTree.z - 100.0 * shapeOf())) * smoothstep(uOpen - 15.0, uOpen + 15.0, aGround.x), clamp(dot(normalize(vec3(-aGround.y, 1.0, -aGround.z)), uSun) / uSun.y, 0.2, 1.3));
    #ifdef CUSHIONS
    if (aTree.z - 100.0 * shapeOf() < 3.0) vScrub.x = 2.0;
    #endif
    #endif
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

export const treeVertex = /* glsl */ `
  ${treeTop}
  uniform float uSimple;
  varying float vSpray;
  void main() {
    vec3 p = uSimple > 0.5 ? shaped(position) : position;
    float form = coniferForm();
    vSpray = 0.0;
    if (form >= 0.0 && aLeaf > 0.5) {
      vSpray = smoothstep(0.16, 0.27, length(p.xz) / max(0.14, 1.0 - p.y));
      p = whorl(p, p.y, form);
    }
    plant(p, vec3(0.0), normal, aLeaf);
  }
`;

export const foliage = /* glsl */ `
  float leafShade(float clump, float close) { return 1.0 + close * (clump - 0.5) * 0.75; }
  vec3 leafSnow(vec3 c, float up, float clump, float y) {
    return mix(c, vec3(0.93, 0.95, 0.98), frostAt(y) * smoothstep(-0.1, 0.6, up + (clump - 0.5) * 0.6) * 0.85);
  }
`;

export const treeLight = /* glsl */ `
  ${fog}
  ${sunlight}
  flat varying float vTwigs;
  flat varying float vForm;
  float treeGrain() { return fract(52.982 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); }
  bool twigsHere() { return vTwigs > 0.0 && treeGrain() < vTwigs; }
  uniform float uStorm; uniform float uBloom;
  #ifdef TWIGS
  float flowering = 0.0; // how much of this spray is in flower, which leaves.ts sets first
  #endif
  #ifdef FESTIVE
  uniform float uFestive; uniform float uTime; uniform vec3 uMiddle;
  #endif
  varying vec3 vPos; varying vec3 vNormal2; varying float vDist; varying float vLeaf; varying float vUp; varying float vSeed; varying float vShape;
  #ifndef TWIGS
  varying float vSpray;
  #endif
  #ifdef SCRUB
  flat varying vec2 vScrub;
  #endif
  bool is(float shape) { return abs(vShape - shape) < 0.5; }
  bool blooms() { return (vShape > 14.5 && vShape < 16.5) || is(22.0) || is(23.0); } // cherries, jacarandas and ipês
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  ${foliage}
  vec3 treeColor(vec3 tint, float through, vec3 n) {
    vec3 eye = normalize(cameraPosition - vPos);
    bool needles = vForm >= 0.0;
    vec3 scale = needles ? vec3(1.7, 3.8, 1.7) : vec3(1.5);
    if (vForm == 0.0 && vLeaf < 0.5) scale = vec3(5.2, 2.1, 5.2);
    float close = 1.0 - smoothstep(350.0, 1100.0, vDist), clump = noise(vPos * scale);
    // A cherry in flower. The flowers sit in small sprays with gaps between them, so the sky and the branches show through.
    #ifdef TWIGS
    float bloom = flowering;
    #else
    float bloom = blooms() ? uBloom : 0.0;
    #endif
    float spray = bloom > 0.0 ? noise(vPos * 2.1 + 3.0) * 0.55 + noise(vPos * 5.3) * 0.45 : 0.0;
    #ifndef TWIGS
    // Close enough to tell one bunch of leaves from the next, a crown is rough: light catches the bunches and shade fills the gaps. Each size of bunch fades out before it is smaller than a pixel, so nothing flickers.
    vec3 bumpy = n;
    float px = max(length(dFdx(vPos)), length(dFdy(vPos)));
    if (vLeaf > 0.5 && !needles && !is(3.0) && px < 1.1) {
      vec3 size = 1.0 - smoothstep(vec3(0.55, 0.22, 0.09), vec3(1.1, 0.45, 0.18), vec3(px));
      float rough = 0.55 * (noise(vPos * 0.95 + 5.0) - 0.5) * size.x;
      if (size.y > 0.0) rough += 0.34 * (noise(vPos * 2.7) - 0.5) * size.y;
      if (size.z > 0.0) rough += 0.17 * (noise(vPos * 6.8 + 9.0) - 0.5) * size.z;
      vec3 east = dFdx(vPos), north = dFdy(vPos), a = cross(north, n), b = cross(n, east);
      float det = dot(east, a);
      bumpy = normalize((abs(det) + 1e-7) * n - 2.6 * sign(det) * (dFdx(rough) * a + dFdy(rough) * b));
      clump = mix(clump, clamp(0.47 + rough * 2.2, 0.0, 1.0), size.x);
    }
    #endif
    // Leaves end raggedly, so the outline never looks like a ball.
    #ifndef TWIGS
    if (vLeaf > 0.5 && !is(3.0) && close > 0.0) {
      float edge = abs(dot(n, eye)), cut = needles ? 0.0 : 0.30 + 1.05 * edge;
      if (needles) {
        // The normal points up at the spire. Measure the edge across the
        // trunk instead, so the sky breaks through the sides, not the centre.
        float side = abs(dot(n.xz, eye.xz)) / max(0.01, length(n.xz));
        cut = 0.06 + 0.88 * side + 0.93 * (clump - 0.5) - 0.17 * vSpray + 0.42 * abs(eye.y);
        cut -= 0.16 * smoothstep(0.71, 0.98, vUp);
        if (vForm == 0.0) cut -= 0.08;
      }
      cut += 1.0 - close;
      // Noise never passes 1, so most of a crown needs no look at it.
      if (cut < 1.0 && (needles ? noise(vPos * vec3(4.6, 8.4, 4.6) + 7.0) : noise(vPos * 1.1 + 3.0) * 0.55 + noise(vPos * 3.1 + 7.0) * 0.45) > cut) discard;
    }
    // For someone standing beside it, each spray breaks up into single flowers.
    float foot = bloom > 0.0 ? bloom * (1.0 - smoothstep(18.0, 70.0, vDist)) : 0.0;
    if (vLeaf > 0.5 && (spray < 0.43 * close * bloom || (foot > 0.0 && noise(vPos * 17.0) + spray * 0.5 < 0.72 * foot))) discard;
    #endif
    #ifndef TWIGS
    n = bumpy;
    #endif
    vec3 green = mix(vec3(0.22, 0.28, 0.15), vec3(0.34, 0.37, 0.21), vSeed);
    vec3 bark = vec3(0.34, 0.29, 0.24);
    if (needles) {
      if (is(2.0)) green *= vec3(0.72, 0.84, 0.92);
      green *= mix(vec3(0.89, 0.94, 1.02), vec3(1.12, 1.06, 0.97), vSeed);
      if (vForm == 0.0) {
        bark = vec3(0.52, 0.31, 0.18) * (0.66 + 0.44 * smoothstep(0.01, 0.08, abs(clump - 0.5)));
      } else if (vForm == 1.0) bark = vec3(0.45, 0.265, 0.17);
      #ifndef TWIGS
      green *= (vForm == 0.0 ? 0.89 : vForm == 2.0 ? 0.82 : 0.77) + 0.32 * vSpray;
      #endif
    } else if (vShape < 1.5) green *= mix(vec3(0.70, 0.87, 0.92), vec3(1.05, 1.10, 0.86), fract(vSeed * 7.3)); // from bluish and dark to yellowish and light
    else if (is(3.0)) { green *= vec3(1.02, 1.08, 0.88); bark = vec3(0.45, 0.40, 0.33); }
    else if (is(4.0)) green *= vec3(0.70, 0.82, 0.80);
    else if (is(5.0)) { green *= vec3(1.22, 1.20, 1.02); bark = mix(vec3(0.80, 0.79, 0.75), vec3(0.20, 0.19, 0.18), close * step(0.70, noise(vPos * vec3(2.0, 9.0, 2.0)))); }
    else if (is(6.0)) { green *= vec3(1.20, 1.16, 0.96); bark = mix(vec3(0.66, 0.64, 0.52), vec3(0.42, 0.40, 0.31), close * smoothstep(0.45, 0.6, noise(vPos * vec3(5.0, 3.0, 5.0)))); }
    else if (is(7.0)) green *= vec3(0.74, 0.92, 0.72);
    else if (is(8.0) || is(22.0) || is(23.0)) green *= vec3(1.20, 1.28, 0.88);
    else if (is(9.0)) { green = mix(green, vec3(0.37, 0.42, 0.34), 0.75); bark = vec3(0.70, 0.64, 0.56); }
    else if (is(10.0)) green = mix(vec3(0.27, 0.12, 0.14), vec3(0.36, 0.16, 0.18), vSeed);
    else if (is(11.0)) green *= vec3(1.09, 1.23, 0.89);
    else if (is(12.0)) { green *= vec3(0.56, 0.72, 0.69); bark = vec3(0.42, 0.29, 0.22); }
    else if (is(13.0)) { green *= vec3(0.78, 0.99, 0.78); bark = vec3(0.49, 0.44, 0.38); }
    else if (is(14.0)) green *= vec3(0.76, 0.85, 0.73);
    // Gray-green olives, dark street evergreens, and the red bark of the strawberry tree 'Marina'.
    else if (is(17.0)) { green *= vec3(0.62, 0.75, 0.66); bark = vec3(0.45, 0.42, 0.38); }
    else if (is(18.0)) { green = mix(green, vec3(0.43, 0.46, 0.38), 0.75); bark = vec3(0.45, 0.42, 0.37); }
    else if (is(19.0)) {
      green *= vec3(0.86, 0.93, 0.92);
      // Red brushes stand at the ends of the twigs. From far away they are only a tinge.
      float brush = noise(vPos * 5.2 + 11.0);
      green = mix(green, vec3(0.62, 0.10, 0.11), mix(0.06, smoothstep(0.60, 0.70, brush) * 0.85, close));
    }
    else if (is(20.0)) green *= vec3(1.10, 1.20, 0.92);
    else if (is(21.0)) { green *= vec3(0.74, 0.88, 0.66); bark = vec3(0.60, 0.27, 0.17); }
    else if (vShape > 14.5) {
      bark = vec3(0.20, 0.16, 0.15);
      #ifdef TWIGS
      bark *= 1.6; // the picture of the bark has its own dark cracks
      #endif
    }
    #ifdef SCRUB
    // Bushes on a dry slope are as brown as the slope, or they would stand out like dots.
    float open = min(vScrub.x, 1.0);
    vec3 dry = vScrub.x > 1.5 ? mix(vec3(0.232, 0.226, 0.142), vec3(0.34, 0.27, 0.165), smoothstep(0.35, 0.8, vSeed)) : vec3(0.232, 0.226, 0.142);
    green = mix(green, dry * (0.86 + 0.28 * vSeed), 0.85 * open);
    #endif
    vec3 c = (vLeaf > 0.5 ? green * leafShade(clump, close) : bark) * tint;
    if (bloom > 0.0 && vLeaf > 0.5) {
      // Kanzan is pink, a jacaranda violet, an ipê yellow, and the others are nearly white. Buds and shade between the flowers are deeper than the petals.
      bool pink = is(16.0), violet = is(22.0), yellow = is(23.0);
      vec3 petal = pink ? mix(vec3(0.95, 0.36, 0.55), vec3(0.98, 0.47, 0.64), vSeed) : mix(vec3(0.95, 0.84, 0.88), vec3(1.02, 0.95, 0.96), vSeed);
      if (violet) petal = mix(vec3(0.51, 0.42, 0.72), vec3(0.64, 0.54, 0.84), vSeed);
      if (yellow) petal = mix(vec3(0.95, 0.70, 0.06), vec3(1.02, 0.82, 0.14), vSeed);
      petal *= 1.0 + close * (clump - 0.5) * 0.3;
      petal = mix(petal * (pink ? vec3(0.66, 0.50, 0.54) : yellow ? vec3(0.80, 0.68, 0.40) : vec3(0.78, 0.69, 0.73)), petal, smoothstep(0.40, 0.66, spray));
      #ifdef TWIGS
      petal *= tint;
      #else
      float near = 1.0 - smoothstep(60.0, 260.0, vDist);
      petal *= 1.0 + near * (noise(vPos * 13.0) - 0.5) * 0.5;
      petal = mix(petal, vec3(0.50, 0.24, 0.27), near * step(pink ? 0.80 : 0.86, noise(vPos * 9.0 + 5.0)) * 0.6);
      #endif
      c = mix(c, petal, bloom);
    }
    c = leafSnow(c, n.y, clump, vPos.y);
    float sun = (max(dot(n, uSun) * 0.75 + 0.25, 0.0) + through) * (1.0 - uStorm * 0.75) * reached(vPos, n);
    #ifdef SCRUB
    // A slope that turns away from the sun darkens what grows on it too.
    sun *= mix(1.0, vScrub.y * vScrub.y, open);
    #endif
    c *= uShade * mix(vec3(0.50, 0.54, 0.62), vec3(0.64, 0.68, 0.75), 0.5 + 0.5 * n.y) + uBeam * sun * 0.72 + spilled(vPos.xz + n.xz * 1.5) * mix(0.8, 0.2, clamp(vUp, 0.0, 1.0));
    c *= vLeaf > 0.5 ? mix(0.62, 1.05, smoothstep(0.25, 0.85, vUp)) : 0.95;
    #ifdef FESTIVE
    // Christmas lights: every tree around the middle of town is wrapped, and most others. A tree has one color, and some have all of them.
    if (uFestive > 0.01 && vLeaf > 0.5) {
      float pick = fract(vSeed * 13.7), hue = fract(vSeed * 47.3); bool town = distance(vPos.xz, uMiddle.xy) < uMiddle.z;
      if (pick < (town ? 0.97 : 0.66)) {
        vec3 q = vPos * 2.3, cell = floor(q), off = (fract(q) - 0.5 - 0.5 * (vec3(hash(cell), hash(cell + 7.0), hash(cell + 13.0)) - 0.5)) / 2.3;
        off -= n * dot(off, n);
        float px = max(length(dFdx(vPos)), length(dFdy(vPos))), near = 1.0 - smoothstep(0.10, 0.42, px), d = length(off), one = hash(cell + 3.0);
        float which = hue < 0.10 ? floor(one * 6.0) : hue < 0.36 ? 0.0 : hue < 0.62 ? 1.0 : hue < 0.76 ? 2.0 : hue < 0.86 ? 3.0 : hue < 0.95 ? 4.0 : 5.0;
        vec3 light = which < 0.5 ? vec3(1.0, 0.13, 0.10) : which < 1.5 ? vec3(1.0, 0.66, 0.26) : which < 2.5 ? vec3(0.88, 0.93, 1.0) : which < 3.5 ? vec3(0.16, 0.38, 1.0) : which < 4.5 ? vec3(0.10, 0.86, 0.34) : vec3(0.72, 0.26, 1.0);
        // Real bulbs beside someone, and larger ones from the air, where they would be too small to see.
        float tight = mix(2600.0, 260.0, smoothstep(4.0, 95.0, vDist)), bulb = exp(-d * d * tight) * 2.4 + exp(-d * d * tight * 0.17) * 0.8, blink = 0.82 + 0.18 * sin(uTime * (1.0 + 2.0 * one) + one * 40.0);
        // From afar the bulbs melt into a glow that is brightest where the crown faces the eye and thin at its edge.
        float body = 0.46 + 0.42 * clump, dim = mix(0.62, 1.0, exp(-vDist / 1500.0));
        c = mix(c, c * 0.45 + light * 0.09, uFestive) + light * uFestive * mix(body * dim, bulb * blink, near);
        c += vec3(0.8) * uFestive * near * exp(-d * d * tight * 5.0);
      }
    }
    #endif
    return haze(c, vDist, vPos);
  }
`;

export const treeFragment = /* glsl */ `
  ${treeLight}
  void main() {
    if (twigsHere()) discard;
    gl_FragColor = vec4(treeColor(vec3(1.0), 0.0, normalize(vNormal2)), 1.0);
  }
`;

export const treeShadowVertex = /* glsl */ `
  ${tree}
  uniform vec3 uSun;
  varying float vDist;
  void main() {
    mat2 turn;
    vec3 p = shaped(position);
    float form = coniferForm();
    if (form >= 0.0 && aLeaf > 0.5) p = whorl(p, p.y, form);
    p = stand(p, turn);
    // Slide along the sunlight until it meets the slope.
    vec2 ray = uSun.xz / uSun.y, off = p.xz - aTree.xy;
    p.xz -= ray * (p.y - aGround.x - dot(aGround.yz, off)) / max(0.3, 1.0 - dot(aGround.yz, ray));
    p.y = aGround.x + dot(aGround.yz, p.xz - aTree.xy) + (aGround.x == 0.0 ? 0.0 : 0.5);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
    // On a bank the shadow's flat piece can reach out over a road in a cutting. Nobody sees a shadow from below, so it is left out there instead of hanging in the sky.
    if (dot(mat3(modelViewMatrix) * vec3(-aGround.y, 1.0, -aGround.z), mv.xyz) > 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

export const shadowFragment = /* glsl */ `
  uniform float uStorm; uniform float uFar; uniform float uDark; uniform vec3 uGround;
  varying float vDist;
  void main() { gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, uDark * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(uFar * 0.4, uFar, vDist))); }
`;

/** Streets around a person. `aRoad` is how far across, how far from the nearest crossing, half the road's width, and how far along. */
/**
 * Rain on a street up close. A damp film darkens it everywhere. Water stands only where the ground is level or sunken, and mirrors the sky, the buildings around and, after dark, the street lamps. On a slope it runs down in threads and mirrors little.
 * Which ground holds water, and the rings of the drops, are adapted from Jetpack City, scene/ground.ts. Copyright (c) 2026 dannomayernotabot, MIT (see DATA-LICENSE.md).
 */
const wet = /* glsl */ `
  uniform sampler2D uRoofs; uniform vec3 uRoofsAt; uniform float uTime;
  #ifndef SMALL
  uniform vec4 uNightSources[8]; uniform vec3 uNightColors[8]; uniform int uNightCount;
  #endif
  varying vec3 vLie; varying vec3 vWay;
  /** The sky while it rains, in the same colors as skyFragment. */
  vec3 clouds(float up) { return mix(mix(uHorizon, uHorizon * 0.88, smoothstep(-0.01, 0.12, up)), uHorizon * 0.68, smoothstep(0.08, 0.4, up)); }
  float roofAt(vec2 p) { return texture2D(uRoofs, (p - uRoofsAt.xy) / (2.0 * uRoofsAt.z) + 0.5).r; }
  /** What still water mirrors: the sky, and the real outlines of the buildings around, with made-up windows. r is where the light comes from. */
  vec3 around(vec3 at, vec3 r) {
    vec3 c = clouds(r.y);
    vec2 way = r.xz / max(length(r.xz), 0.001);
    float climb = max(r.y, 0.0) / max(length(r.xz), 0.001), far = 3.0, before = 0.0;
    // Follows the light until it meets a building.
    for (int i = 0; i < 10; i++) {
      if (roofAt(at.xz + way * far) > at.y + climb * far) {
        // Finds the wall more exactly, or its windows would lean.
        for (int k = 0; k < 7; k++) { float mid = (before + far) * 0.5; if (roofAt(at.xz + way * mid) > at.y + climb * mid) far = mid; else before = mid; }
        // Most walls run along the street or across it.
        vec2 street = vWay.z > 0.0 ? vWay.xy : vec2(1.0, 0.0), wide = vec2(-street.y, street.x);
        float up = climb * far, side = dot(at.xz + way * far, abs(dot(way, wide)) > 0.3 ? street : wide);
        // Shop windows are wider than the ones above them.
        vec2 pane = up < 4.0 ? vec2(side / 5.2, up / 4.0) : vec2(side / 2.6, up / 3.3), in_ = abs(fract(pane) - 0.5) * (up < 4.0 ? vec2(0.62, 0.85) : vec2(1.0));
        float glass = (1.0 - smoothstep(0.2, 0.34, in_.x)) * (1.0 - smoothstep(0.24, 0.38, in_.y)) * (1.0 - smoothstep(35.0, 90.0, far));
        vec3 lit = up < 4.0 ? vec3(1.0, 0.80, 0.56) : step(0.55, hash(floor(pane) + 7.0)) * vec3(1.0, 0.72, 0.42);
        // By day the air and the water take the color out of a wall, more so higher up and farther away.
        vec3 wall = mix(vec3(0.45, 0.46, 0.48), vec3(0.26, 0.29, 0.33), glass * 0.8) * uShade * 0.8;
        return mix(wall, c, (1.0 - uNight) * (0.22 + 0.4 * smoothstep(0.0, 1.8, climb) + 0.25 * smoothstep(20.0, 120.0, far))) + uNight * glass * lit;
      }
      before = far;
      far *= 1.5;
    }
    return c;
  }
  /** What damp asphalt mirrors: only a blur of the sky, and of a row of houses along the street. */
  vec3 blurred(vec3 r) {
    float climb = max(r.y, 0.0) / max(length(r.xz), 0.001), side = abs(r.x * vWay.y - r.z * vWay.x) / max(length(r.xz), 0.001);
    float house = vWay.z > 0.0 ? 1.0 - smoothstep(0.2, 1.6, climb / max(side, 0.08)) : 0.0;
    return mix(clouds(r.y), vec3(0.42, 0.40, 0.385) * uShade * 0.8 + uNight * vec3(1.0, 0.76, 0.48) * (0.10 + 0.40 * exp(-climb * 4.0)), house * 0.8);
  }
  /** Street lamps in the water: long streaks toward whoever looks, longest where the surface is rough. They stand where build.ts puts them. */
  vec3 lamplight(float across, float along, float half_, vec3 r, float still) {
    vec2 to = vec2(r.x * vWay.x + r.z * vWay.y, r.x * vWay.y - r.z * vWay.x);
    to /= max(length(to), 0.001);
    float apart = half_ >= 5.5 ? 26.0 : 38.0, first = floor((along - 20.0) / apart) + (to.x > 0.0 ? 1.0 : 0.0), climb = r.y / max(length(r.xz), 0.001), sum = 0.0;
    for (int i = 0; i < 4; i++) {
      float n = first + float(i) * (to.x > 0.0 ? 1.0 : -1.0), stands = 20.0 + n * apart;
      if (n < 0.0 || stands > vWay.z) continue;
      vec2 lamp = vec2(stands - along, (mod(n, 2.0) < 0.5 ? half_ : -half_) - across);
      float away = dot(lamp, to);
      if (away < 0.5) continue;
      float beside = (lamp.x * to.y - lamp.y * to.x) / (0.16 + away * mix(0.045, 0.02, still)), rise = (climb - 8.0 / away) / mix(0.55, 0.22, still);
      sum += exp(-beside * beside - rise * rise) / (1.0 + away * 0.012);
    }
    return vec3(1.0, 0.66, 0.32) * sum;
  }
  #ifndef SMALL
  /** Whether no building stands between a spot on the ground and a light. The last meters don't count, because a sign hangs on a building of its own, and the picture of rooftops is too coarse to tell its wall from the street. */
  float clearTo(vec3 at, vec3 to) {
    float far = length(to.xz - at.xz);
    // One step for each cell of that picture, so no building is stepped over.
    for (int k = 1; k < 25; k++) {
      float gone = float(k) * 4.0;
      if (gone > far - 6.0) break;
      vec3 p = mix(at, to, gone / far);
      if (roofAt(p.xz) > p.y + 2.0) return 0.0;
    }
    return 1.0;
  }
  /** Signs, shop windows and headlights in the water: sharp in a puddle, and long soft streaks on damp asphalt. */
  vec3 reflectedLights(vec3 at, vec3 r, float still, float strength) {
    vec3 sum = vec3(0.0);
    vec2 way = r.xz / max(length(r.xz), 0.001);
    float climb = r.y / max(length(r.xz), 0.001);
    for (int i = 0; i < 8; i++) {
      if (i >= uNightCount) break;
      vec4 source = uNightSources[i];
      vec2 delta = source.xz - at.xz;
      float away = dot(delta, way);
      if (away <= 1.0 || away > 100.0) continue;
      float beside = (delta.x * way.y - delta.y * way.x) / (source.w + away * mix(0.05, 0.025, still));
      float rise = (climb - (source.y - at.y) / away) / mix(0.65, 0.32, still);
      float off = beside * beside + rise * rise;
      if (off > 5.5) continue;
      float much = exp(-off) / (1.0 + away * 0.025) * strength;
      // Too faint to see, so it isn't worth looking for buildings in between.
      if (much < 0.002) continue;
      sum += uNightColors[i] * much * clearTo(at, source.xyz);
    }
    return sum;
  }
  #endif
  /** x: how damp it is, y: how much water stands there, z: how much runs down. */
  vec3 rainOn(float across, float along, float half_, float rain) {
    float slope = length(vLie.xy), level = 1.0 - smoothstep(0.018, 0.045, slope);
    // The top of a rise is level too, but nothing gathers there.
    level *= smoothstep(-0.12, 0.0, vLie.z);
    float dips = soft(vPos.xz * 0.17 + 60.0) * 0.72 + soft(vPos.xz * 0.61 + 4.0) * 0.2 + soft(vPos.xz * 2.3) * 0.08;
    // The middle of a street is a little higher than its edges.
    if (uWalk < 0.5) dips += 0.12 * smoothstep(half_ * 0.45, half_, abs(across));
    else dips -= 0.06;
    dips += 0.25 * smoothstep(0.02, 0.2, vLie.z);
    float stands = level * smoothstep(0.58, 0.64, dips - 0.3 * (1.0 - rain));
    return vec3(rain, stands * rain, smoothstep(0.02, 0.07, slope) * rain);
  }
  /** Rings where drops fall. */
  vec2 rings(vec2 at) {
    vec2 sum = vec2(0.0);
    for (int i = 0; i < 2; i++) {
      vec2 p = at * (i == 0 ? 2.1 : 3.3) + float(i) * 0.37, cell = floor(p), d = fract(p) - 0.5;
      float own = hash(cell), clock = uTime * 1.4 + own * 9.0, t = fract(clock);
      d += (vec2(hash(cell + floor(clock)), hash(cell - floor(clock) + 5.0)) - 0.5) * 0.5;
      float far = length(d) - t * 0.42;
      sum += normalize(d + 0.001) * sin(far * 60.0) * exp(-far * far * 700.0) * (1.0 - t);
    }
    return sum;
  }
  vec3 mirror(vec3 c, vec3 rain, float across, float along, float half_) {
    vec3 eye = normalize(cameraPosition - vPos), n = normalize(vec3(-vLie.x, 1.0, -vLie.y));
    float near = 1.0 - smoothstep(8.0, 26.0, vDist), damp = rain.x * (1.0 - rain.y);
    n.xz += rings(vPos.xz) * 0.055 * rain.y * near;
    // Falling rain never leaves a puddle quite still, so the edges of what it mirrors waver.
    n.xz += (vec2(soft(vPos.xz * 3.1 + uTime * 0.7), soft(vPos.xz * 3.1 + 30.0 - uTime * 0.6)) - 0.5) * 0.035 * rain.y * near;
    // Water runs down along the street, and changes sides at the top of a hill, where there is none of it.
    float fall = dot(vLie.xy, vec2(vWay.x, vWay.y)), bend = across + 0.5 * soft(vec2(along * 0.25, 3.0)), thread = soft(vec2(bend * 5.0, along * 0.1 + sign(fall) * uTime * 0.45)) * 0.65 + soft(vec2(bend * 11.0, along * 0.3 + sign(fall) * uTime * 0.9)) * 0.35;
    float runs = rain.z * smoothstep(0.02, 0.06, abs(fall)) * smoothstep(0.52, 0.72, thread) * (1.0 - smoothstep(14.0, 45.0, vDist));
    // Asphalt keeps its grain under a thin film, so that mirrors softly.
    n.xz += (vec2(soft(vPos.xz * 6.0), soft(vPos.xz * 6.0 + 40.0)) - 0.5) * 0.07 * damp * (1.0 - smoothstep(6.0, 22.0, vDist));
    n = normalize(n);
    float bare = 1.0 - clamp(dot(eye, n), 0.0, 1.0), much = 0.03 + 0.97 * bare * bare * bare * bare;
    float shine = much * mix((0.28 + 0.2 * uNight) * damp + 0.35 * runs, 0.95, rain.y);
    if (shine < 0.004) return c;
    vec3 r = reflect(-eye, n);
    r.y = abs(r.y);
    vec3 seen = blurred(r);
    if (rain.y > 0.01) seen = mix(seen, around(vPos, r), rain.y);
    c = mix(c, seen, shine);
    if (uNight > 0.05 && vWay.z > 0.0) c += uNight * lamplight(across, along, half_, r, rain.y) * mix(0.45 * damp + 0.2 * runs, 1.0, rain.y) * (0.12 + 0.88 * much);
    #ifndef SMALL
    if (uNight > 0.05 && uNightCount > 0) c += reflectedLights(vPos, r, rain.y, uNight * mix(0.7 * damp + 0.2 * runs, 1.0, rain.y) * (0.3 + 0.7 * much));
    #endif
    return c;
  }
`;

export const streetVertex = /* glsl */ `
  attribute float aAlong; attribute vec3 aRoad; attribute vec3 aLie; attribute vec3 aWay; attribute vec3 aMark;
  varying vec4 vRoad; varying vec3 vPos; varying float vDist; varying vec3 vLie; varying vec3 vWay; varying vec3 vMark;
  void main() {
    vRoad = vec4(aRoad.x/512.0, aRoad.z/128.0, aRoad.y/512.0, aAlong); vLie = aLie; vWay = aWay; vMark = aMark; vPos = (modelMatrix * vec4(position, 1.0)).xyz;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
export const streetFragment = /* glsl */ `
  ${pitMask}
  ${fog}
  ${photo}
  ${sunlight}
  uniform float uWalk; uniform float uStorm; uniform vec2 uSett; uniform vec3 uSettDark; uniform vec3 uSettLight;
  #ifdef LOCAL_PAVING
  uniform sampler2D uAggregate;
  #endif
  // How this place paints its streets, from road-marks.ts. The first of two is at traffic lights, or on two-lane streets.
  uniform vec3 uBars[2]; uniform vec3 uEdges[2]; uniform vec4 uCentre[2]; uniform vec2 uLane; uniform float uLeft; uniform vec3 uGold;
  varying vec3 vMark;
  #ifdef LOCAL_STREET
  uniform vec4 uCurb, uMedian;
  #endif
  varying vec4 vRoad; varying vec3 vPos; varying float vDist;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
  ${wet}
  // 1 between a and b, with edges one pixel soft.
  float within(float x, float a, float b) { float w = max(fwidth(x), 0.001); return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }
  // 1 on the painted part of a line, whose marks and gaps are in meters. Without a gap the line goes on.
  float dashes(float at, vec2 mark) { float w = max(fwidth(at), 0.001), x = mod(at, mark.x + mark.y); return mark.y > 0.0 ? smoothstep(-w, w, x) * (1.0 - smoothstep(mark.x - w, mark.x + w, x)) : 1.0; }
  float stroke(vec2 p, vec2 a, vec2 b) {
    vec2 d = b - a;
    return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0));
  }
  // White bicycle stencil with the wheels along the path.
  float bicycle(vec2 p) {
    vec2 a = vec2(-0.49, 0.17), b = vec2(0.49, 0.17), c = vec2(-0.13, 0.17);
    vec2 d = vec2(-0.33, -0.21), e = vec2(0.26, -0.21);
    float r = abs(length(vec2(abs(p.x), p.y) - b) - 0.27);
    r = min(r, min(stroke(p,a,c), stroke(p,a,d)));
    r = min(r, min(stroke(p,c,e), stroke(p,d,e)));
    r = min(r, min(stroke(p,c,vec2(-0.4,-0.35)), stroke(p,b,vec2(0.21,-0.36))));
    r = min(r, min(stroke(p,vec2(-0.5,-0.35),vec2(-0.3,-0.35)), stroke(p,vec2(0.21,-0.36),vec2(0.42,-0.36))));
    float aa = max(fwidth(p.x), fwidth(p.y));
    return 1.0 - smoothstep(0.032 - aa, 0.032 + aa, r);
  }
  // Stones laid by hand, with their long side across the street: rows wander a little, each is set off from the last by a different amount, and the stones differ in width.
  // Their corners are round, so the joints widen where four meet. From far away they blend into their average.
  vec3 setts(float across, float along, float grain) {
    vec2 sett = vec2(across, along) / uSett, most = uSett / min(uSett.x, uSett.y);
    // How much of a stone one pixel covers. Joints soften with it and are gone before they are finer than a pixel, or they would form rings.
    float pixel = max(fwidth(sett.x), fwidth(sett.y)), fine = 1.0 - smoothstep(0.2, 0.7, pixel), blur = 0.4 * pixel;
    sett.y += 0.3 * (soft(vec2(across, along) * 0.9) - 0.5);
    float row = floor(sett.y);
    sett.x += hash(vec2(row, 7.0)) + 0.25 * soft(vec2(sett.x * 0.7, row * 3.1));
    vec2 corner = (abs(fract(sett) - 0.5) - 0.5) * most + 0.18;
    float seam = 0.18 - length(max(corner, 0.0)) - min(max(corner.x, corner.y), 0.0);
    float gap = mix(0.24, 1.0 - smoothstep(0.03 - blur, 0.09 + blur, seam), fine), head = mix(0.45, smoothstep(0.04 - blur, 0.3 + blur, seam), fine);
    float stone = mix(0.5, hash(floor(sett)), fine) * 0.7 + 0.3 * soft(vec2(across, along) * 1.3);
    return mix(uSettDark, uSettLight, stone) * (1.0 + 0.12 * grain + 0.10 * (head - 0.45) - 0.42 * gap);
  }
  void main() {
    #ifdef PITS
    cutPits(vPos.xz);
    #endif
    // A street 6 or 8 m wide sits right on a limit below, so its paint would flicker without the centimeter.
    float across = vRoad.x, free = vRoad.y, half_ = vRoad.z + 0.01, along = vRoad.w, off = abs(across), close = 1.0 - smoothstep(25.0, 90.0, vDist);
    float grain = (soft(vPos.xz * 9.0) - 0.5) * close + (soft(vPos.xz * 0.35) - 0.5) * 0.9;
    vec3 c;
    // Where a place says which of its streets have small setts, every stone lies in rows across its street.
    bool rows = uWalk > 4.5 && uWalk < 5.5;
    bool soil = uWalk > 5.5;
    if (soil) {
      // A bed around a trunk: earth and bits of bark, a few weeds, and a narrow stone rim. "free" and "half_" are half its length and width.
      float rim = min(half_ - off, free - abs(along)), bits = soft(vPos.xz * 31.0) * 0.6 + soft(vPos.xz * 73.0) * 0.4;
      c = mix(vec3(0.21, 0.165, 0.12), vec3(0.40, 0.315, 0.225), mix(0.5, bits, close));
      c = mix(c, vec3(0.30, 0.37, 0.17), 0.75 * close * smoothstep(0.60, 0.74, soft(vPos.xz * 5.0 + 9.0)) * smoothstep(0.35, 0.6, bits));
      // It lies a little lower than the paving, so the rim shades it.
      c *= mix(0.62, 1.0, smoothstep(0.07, 0.19, rim));
      float aa = max(fwidth(rim), 0.001);
      c = mix(c, vec3(0.66, 0.64, 0.60) * (1.0 + 0.2 * grain), 1.0 - smoothstep(0.07 - aa, 0.07 + aa, rim));
    } else if (uWalk > 2.5 && !rows) {
      bool crossing = uWalk > 3.5;
      c = (crossing ? vec3(0.18, 0.45, 0.63) : vec3(0.31, 0.326, 0.335)) * (1.0 + 0.14 * grain);
      float rim = within(half_ - off, 0.06, 0.16);
      if (crossing) rim *= within(fract(along / 1.6), 0.0, 0.6);
      float mark = bicycle(vec2(mod(along + 24.0, 29.0) - 0.5, across)) * close;
      c = mix(c, vec3(0.90, 0.89, 0.84), max(rim, mark));
    } else if (rows && free < 0.5) {
      c = setts(across, along, grain);
    } else if (uWalk > 1.5) {
      vec2 block = (rows ? vec2(across, along) : vPos.xz) / vec2(0.65, 0.36);
      block.x += 0.5 * mod(floor(block.y), 2.0);
      float grout = max(within(fract(block.x), 0.0, 0.025), within(fract(block.y), 0.0, 0.045));
      // Beside gray setts the slabs are a light gray stone.
      c = (rows ? vec3(0.64, 0.61, 0.56) : vec3(0.69, 0.57, 0.46)) * (1.0 + 0.10 * grain + close * (0.32 * (hash(floor(block)) - 0.5) - 0.46 * grout));
    } else if (uWalk > 0.5) {

      float edge = off - half_;
      vec2 paver = vec2((edge-0.36)/1.08, along/0.78);
      paver.y += 0.5*mod(floor(paver.x),2.0);
      if(edge<0.36) paver = vec2(.5,along/1.32);
      vec2 joint = abs(fract(paver+0.5)-0.5);
      float seam = min(joint.x,joint.y);
      float cut = (1.0-smoothstep(0.004,0.035,seam))*close;
      float bevel = (1.0-smoothstep(0.03,0.067,seam))*close;
      float stone = hash(floor(paver));
      c = mix(vec3(0.49,0.495,0.50),vec3(0.76,0.715,0.645),stone);
      if(edge<0.36) c = vec3(0.84,0.81,0.74)*(0.91+0.12*stone);
      #ifdef LOCAL_STREET
      // Painted curbs along main streets, worn in places, and grass between two roadways. Below -2, the strip is such a median, and the rest is half its width. Each roadway draws its own half.
      if(half_>4.4&&edge<0.36) c = mix(c,uCurb.rgb*(0.86+0.2*stone),uCurb.a*(0.72+0.28*smoothstep(0.2,0.5,soft(vPos.xz*2.3))));
      if(free < -2.5 && edge > -2.0-free) discard;
      float lawn = uMedian.a*(1.0-smoothstep(-1.9,-1.1,free))*smoothstep(0.45,0.6,edge);
      cut *= 1.0-lawn; bevel *= 1.0-lawn;
      c = mix(c,uMedian.rgb*(0.8+0.4*soft(vPos.xz*1.7)),lawn);
      #endif
      c *= (1.0+0.17*grain+0.16*bevel-0.49*cut);
      if(edge<0.36){
        vec3 face=normalize(cross(dFdx(vPos),dFdy(vPos)));
        float upright=1.0-smoothstep(.1,.6,abs(face.y));
        c*=1.0-upright*(.31-.09*face.x);
      }
    } else if (free > 110.0) {
      // COBBLED in explore/streets.ts. No lines are painted on cobbles.
      c = setts(across, along, grain);
    #ifdef CONCRETE
    } else {
      // Slabs with a joint down the middle and one across every 4.5 m on each side, ribbed for grip, and a worn white line along the edge.
      float lane = across < 0.0 ? 0.0 : 1.0, slab = hash(vec2(floor(along / 4.5 + lane * 0.5), lane));
      float rib = (soft(vec2(across * 0.8, along * 26.0)) - 0.5) * (1.0 - smoothstep(0.15, 0.5, fwidth(along * 26.0)));
      c = vec3(0.565, 0.535, 0.495) * (1.0 + 0.16 * grain + 0.10 * (slab - 0.5) * close + 0.16 * rib);
      float seam = max(within(off, -1.0, 0.025), 0.7 * within(abs(fract(along / 4.5 + lane * 0.5) - 0.5) * 4.5, -1.0, 0.018));
      c *= 1.0 - 0.5 * seam * close;
      c = mix(c, vec3(0.80, 0.79, 0.75), within(half_ - off, 0.12, 0.24) * smoothstep(0.25, 0.7, soft(vec2(along * 0.6, across * 5.0))) * 0.7 * step(3.0, half_));
    }
    #else
    } else {
      float gutter = half_-off;
      float track = abs(abs(off-half_*0.5)-0.86);
      #ifdef LOCAL_PAVING
      // World-space, mipmapped aggregate and broad wear; keep native markings and drainage.
      float chips = texture2D(uAggregate,vPos.xz/5.12).r-.5;
      float mottling = texture2D(uAggregate,mat2(.8,.6,-.6,.8)*vPos.xz/86.0).r-.5;
      float clear = smoothstep(.4,3.5,free);
      float rubber = (1.0-smoothstep(.13,.47,track))*clear;
      float dust = (1.0-smoothstep(.04,.64,gutter))*clear;
      c = mix(vec3(.265,.271,.278),vec3(.47,.435,.38),dust*.62);
      c *= 1.0 + .43*chips + .15*mottling + .12*(soft(vPos.xz*.11)-.5) - .115*rubber;
      #else
      c = vec3(0.192,0.215,0.25)*(1.0+0.34*grain+0.19*smoothstep(0.06,0.57,track)*close);
      #endif
      float drain = within(gutter,0.04,0.44)*within(mod(along,16.0),0.1,0.91)*close;
      float slot = within(fract(along*11.0),0.1,0.69);
      c *= 1.0-drain*(.16+.45*slot)*step(6.0,free);
      float worn = 0.72 + 0.28 * soft(vPos.xz * 3.0), line = 0.0;
      float gold = 0.0, open = step(7.0, free);
      bool lit = vMark.x > 1.5, oneWay = vMark.z > 0.5, wide = half_ >= ${FOUR_LANES / 2};
      // The middle of a two-way street keeps the two directions apart. On a one-way street it is only another lane.
      if (half_ >= 4.0) {
        vec4 middle = wide ? uCentre[1] : uCentre[0];
        if (oneWay) line = max(line, within(off, -1.0, 0.07) * dashes(along, uLane) * open);
        else {
          float kept = (middle.y > 1.5 ? within(off, 0.09, 0.21) : within(off, -1.0, 0.07)) * dashes(along, middle.zw) * open;
          if (middle.x > 0.5) gold = kept; else line = max(line, kept);
        }
      }
      if (wide) line = max(line, within(abs(off - half_ * 0.5), -1.0, 0.07) * dashes(along, uLane) * open);
      // No crossings on raised roads, so nothing is worked out for them there.
      #ifndef RAISED
      if (half_ >= 3.0) {
        vec3 bars = lit ? uBars[0] : uBars[1]; vec3 edges = lit ? uEdges[0] : uEdges[1];
        float painted = 0.0;
        if (bars.x > 0.0) {
          float every = bars.x + bars.y, at = across / every, soft_ = clamp(fwidth(at), 0.001, 0.249), share = 0.5 * bars.x / every;
          painted = within(free, 1.0, 4.0) * (1.0 - smoothstep(share - soft_, share + soft_, abs(fract(at) - 0.5)));
        }
        if (edges.x > 0.0) painted = max(painted, max(within(free, 1.0, 1.0 + edges.x), within(free, 4.0 - edges.x, 4.0)) * dashes(across, edges.yz));
        painted *= step(off, half_ - 0.5);
        if (bars.z > 0.5) gold = max(gold, painted); else line = max(line, painted);
        // Traffic stops only on the side that comes to the crossing: at lights, or where a smaller street meets a larger one.
        float comes = oneWay ? step(0.0, vMark.y) : step(0.0, across * vMark.y * uLeft);
        line = max(line, within(free, 5.2, 5.6) * step(off, half_ - 0.4) * step(0.5, vMark.x) * comes);
      }
      #endif
      c = mix(c, vec3(0.80, 0.80, 0.77), line * worn);
      c = mix(c, uGold, gold * worn);
    }
    #endif
    c = mix(c, vec3(0.90, 0.92, 0.95), frostAt(vPos.y) * (uWalk > 0.5 ? 0.85 : 0.55));
    float rain = uRain * (1.0 - frostAt(vPos.y));
    vec3 water = rain > 0.01 ? rainOn(across, along, half_, rain) : vec3(0.0);
    // Soil drinks the rain, so no puddle stands on it.
    if (soil) water.yz = vec2(0.0);
    // What soaks up water turns darker.
    c *= mix(1.0, uWalk > 0.5 ? 0.66 : 0.58, water.x) * mix(1.0, 0.8, water.y);
    #ifdef HILLS
    c = mix(c, c * vec3(0.62, 0.64, 0.69), (1.0 - uStorm * 0.8) * (1.0 - reached(vPos, vec3(0.0, 1.0, 0.0))) * smoothstep(0.0, 0.3, uDark));
    #endif
    // Lamps and lit windows pool on the street after dark, over a faint even glow.
    vec3 pool = spilled(vPos.xz);
    c = c * uGround + c * (lampGlow(vec3(0.24, 0.16, 0.085), vec3(0.62, 0.42, 0.22) * (0.6 + 0.4 * cos(along * 0.2417))) + pool);
    if (rain > 0.01) c = mirror(c, water, across, along, half_);
    gl_FragColor = vec4(haze(c, vDist, vPos), 1.0 - smoothstep(210.0, 270.0, vDist));
  }
`;

export const carVertex = /* glsl */ `
  varying vec3 vColor; varying vec3 vN; varying float vUp; varying float vEnd; varying float vDist; varying vec3 vAt; varying vec3 vPos;
  void main() {
    vColor = instanceColor; vAt = position; vPos = (instanceMatrix * vec4(position, 1.0)).xyz;
    vN = normalize(mat3(instanceMatrix) * normal);
    vUp = position.y; vEnd = normal.z;
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

export const carFragment = /* glsl */ `
  #define OWN_LIGHT
  ${fog}
  varying vec3 vPos;
  varying vec3 vColor; varying vec3 vN; varying float vUp; varying float vEnd; varying float vDist; varying vec3 vAt;
  void main() {
    // Dark glass around the upper half, body color on the roof and below.
    vec3 c = vN.y < 0.5 && vUp > 1.7 ? vec3(0.16, 0.19, 0.23) : vColor;
    c *= 0.62 * uShade + 0.45 * uBeam / vec3(1.0, 0.91, 0.76) * max(dot(vN, uSun), 0.0) + spilledOn(vPos, vN, vUp);
    #ifdef CLOSE
    if (vUp > 1.74 && vUp < 2.84) c = vec3(0.13, 0.16, 0.20) * (0.5 + 0.5 * uShade);
    // Tires, a bumper line, and lamps the size of real ones.
    if (vUp < 0.62 || abs(vAt.x) > 1.86) c = vec3(0.07) * (0.4 + uShade);
    bool lamp = abs(vEnd) > 0.5 && abs(vAt.x) > 1.05 && abs(vAt.x) < 1.75 && vUp > 1.05 && vUp < 1.5;
    if (lamp) c = vEnd > 0.0 ? vec3(0.85, 0.86, 0.84) : vec3(0.55, 0.08, 0.06);
    #else
    bool lamp = abs(vEnd) > 0.5 && vUp < 1.8;
    #endif
    float night = uNight;
    #ifdef TUNNELED
    vec4 inside = tunnelAt(vPos, vN);
    c = c * inside.a + vColor * inside.rgb;
    night = max(night, 1.0 - inside.a);
    #endif
    // Headlights in front, tail lights behind.
    if (lamp) c = mix(c, vEnd > 0.0 ? vec3(1.0, 0.93, 0.78) : vec3(0.85, 0.10, 0.06), night);
    gl_FragColor = vec4(haze(c, vDist, vPos), 1.0);
  }
`;
