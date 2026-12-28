import * as THREE from "three";

/** How far below the highest point a roof can be, in meters. */
const DEEP = 2000;

/**
 * What a window shows: the drawn sky with its clouds, and the buildings across the street.
 * The idea and the marching over heights come from Jetpack City's src/scene/mirror.ts (MIT, see DATA-LICENSE.md).
 * Comes after `fog`, and needs uSky, uMid, uShade, uBeam, uSun, uGround and uStorm.
 */
export const mirror = /* glsl */ `
  vec3 skyIn(vec3 d) {
    vec3 c = mix(mix(uHorizon, uMid, smoothstep(0.0, 0.3, d.y)), uSky, smoothstep(0.25, 0.8, d.y) * (1.0 - uStorm));
    if (uAir > 0.0) c = mix(c, film(textureLod(uDome, vec2(atan(d.z, d.x) * 0.15915494 + 0.5, sqrt(asin(clamp(d.y, 0.0, 1.0)) * 0.63661977)), 0.0).rgb * 0.74), 0.84 * uAir);
    return c;
  }
  // A street or a wall too far or too low to trace.
  vec3 streetIn(vec3 d) { return mix(uHorizon, uShade * vec3(0.34, 0.35, 0.37), smoothstep(0.0, 0.22, -d.y)); }
  #ifdef MIRROR
  /** The roofs from straight above, as depth, and the square they cover: x, z, half its width, and the height of its top. */
  uniform sampler2D uTops; uniform vec4 uTopsAt;
  float topOf(vec2 p) {
    vec2 s = (p - uTopsAt.xy) / uTopsAt.z * 0.5 + 0.5;
    if (max(abs(s.x - 0.5), abs(s.y - 0.5)) > 0.498) return -1e4;
    float z = textureLod(uTops, vec2(s.x, 1.0 - s.y), 0.0).r;
    return z > 0.9999 ? -1e4 : uTopsAt.w - z * ${DEEP.toFixed(1)};
  }
  float seedOf(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  // floor0 is the height of the street, and fine says whether the windows over there can still be told apart.
  vec3 mirrored(vec3 from, vec3 d, float floor0, float fine) {
    vec3 p = from; float gone = 0.0, step0 = 5.0, flat2 = max(length(d.xz), 0.05);
    bool met = false;
    for (int i = 0; i < 16; i++) {
      float go = step0 / flat2;
      vec3 q = p + d * go;
      if (q.y < floor0 || (d.y > 0.0 && q.y > uTopsAt.w)) break;
      if (q.y < topOf(q.xz)) {
        // Closer in on the wall.
        vec3 a = p, b = q;
        for (int k = 0; k < 5; k++) { vec3 m = (a + b) * 0.5; if (m.y < topOf(m.xz)) b = m; else a = m; }
        p = b; met = true; break;
      }
      p = q; gone += go; step0 *= 1.28;
    }
    if (!met) {
      if (d.y >= 0.0) return skyIn(d);
      // The street, in the shade of its buildings.
      return streetIn(d);
    }
    float e = uTopsAt.z / 1024.0 * 1.5, top = topOf(p.xz + d.xz / flat2 * e);
    vec2 up = vec2(max(topOf(p.xz + vec2(e, 0.0)), floor0) - max(topOf(p.xz - vec2(e, 0.0)), floor0), max(topOf(p.xz + vec2(0.0, e)), floor0) - max(topOf(p.xz - vec2(0.0, e)), floor0));
    vec2 side = length(up) > 1.0 ? -normalize(up) : -d.xz / flat2;
    // Buildings there keep one color each, by their height.
    float one = seedOf(vec2(floor(max(top, 0.0) * 1.5), 7.0)), row = (p.y - floor0) / 3.6, along = dot(p.xz, vec2(-side.y, side.x)) / 3.2;
    vec3 wall = mix(vec3(0.42, 0.44, 0.47), vec3(0.74, 0.68, 0.60), one) * (0.8 + 0.3 * seedOf(vec2(one * 91.0, 3.0)));
    float sharp = fine * (1.0 - smoothstep(120.0, 420.0, length(p - from))), hole = smoothstep(0.22, 0.3, fract(row)) * smoothstep(0.2, 0.28, fract(along)) * step(row, 400.0);
    float sun = max(dot(vec3(side.x, 0.0, side.y), uSun), 0.0) * (1.0 - uStorm * 0.75);
    vec3 c = wall * (uShade * 0.9 + uBeam * sun * 0.7);
    c = mix(c, mix(uShade * vec3(0.16, 0.20, 0.25), skyIn(normalize(vec3(side.x, 0.5, side.y))), 0.3), mix(0.42, hole * 0.62, sharp));
    c += vec3(1.0, 0.76, 0.46) * uNight * 0.7 * mix(0.12, hole * step(0.68, seedOf(vec2(floor(row), floor(along)))), sharp);
    c *= mix(0.7, 1.0, smoothstep(0.0, 14.0, p.y - floor0));
    return mix(c, airAt(normalize(vec3(d.x, 0.0, d.z))), smoothstep(100.0, 1400.0, length(p - from)) * 0.7);
  }
  #endif
`;

/** What draws the roofs from straight above, for the windows to look up what stands across the street. */
export function fromTheSky(blocks: THREE.BufferGeometry[], reach: number, ink: THREE.Material) {
  let high = 0;
  for (const g of blocks) { if (!g.boundingBox) g.computeBoundingBox(); high = Math.max(high, g.boundingBox!.max.y); }
  high += 10;
  const camera = new THREE.OrthographicCamera(-reach, reach, reach, -reach, 0, DEEP);
  camera.position.set(0, high, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, high - 1, 0);
  camera.updateMatrixWorld();
  const only = new THREE.Scene();
  for (const g of blocks) { const m = new THREE.Mesh(g, ink); m.frustumCulled = false; only.add(m); }
  return { camera, only, square: new THREE.Vector4(0, 0, reach, high) };
}
