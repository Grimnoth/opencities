import { fog, sunlight } from "./shaders.ts";

/** Tracks, their beds and slopes, platforms, bridges and posts. aAbout: meters across, meters along, and what it is, as in rails.ts. */
export const railVertex = /* glsl */ `
  attribute vec3 aAbout;
  varying vec3 vPos; varying vec3 vN; varying vec3 vAbout; varying float vDist;
  void main() {
    #ifdef MANY
    vec4 at = instanceMatrix * vec4(position, 1.0); vN = mat3(instanceMatrix) * normal;
    #else
    vec4 at = vec4(position, 1.0); vN = normal;
    #endif
    vPos = at.xyz; vAbout = aAbout;
    vec4 mv = modelViewMatrix * at;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
export const railFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm;
  varying vec3 vPos; varying vec3 vN; varying vec3 vAbout; varying float vDist;
  float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
  // How much of a pixel this wide lies between a and b, so thin things fade instead of flickering.
  float cover(float x, float a, float b, float w) { w = max(w, 0.0001); return clamp((min(x + w * 0.5, b) - max(x - w * 0.5, a)) / w, 0.0, 1.0); }
  float upTo(float x, float a) { return floor(x) * a + min(fract(x), a); }
  void main() {
    vec3 n = normalize(vN), c; float alpha = 1.0, close = 1.0 - smoothstep(60.0, 260.0, vDist);
    #ifdef OVER
    float w = fwidth(vAbout.x), l = fwidth(vAbout.y) / 0.6, side = abs(vAbout.x), rail = cover(side, 0.70, 0.79, w), tie = (upTo(vAbout.y / 0.6 + l * 0.5, 0.42) - upTo(vAbout.y / 0.6 - l * 0.5, 0.42)) / max(l, 0.0001);
    tie *= cover(side, 0.0, 1.28, w);
    if (vAbout.z > 4.5) { c = vec3(0.93, 0.74, 0.16); alpha = 1.0 - smoothstep(150.0, 500.0, vDist); } else {
    c = mix(vec3(0.53, 0.51, 0.48), vec3(0.42, 0.33, 0.27), rail);
    // Worn steel shines along the top.
    float shiny = cover(side, 0.725, 0.765, w); c = mix(c, vec3(0.74, 0.75, 0.76), shiny * 0.8);
    alpha = max(rail, tie * 0.85);
    // From high above, two rails become one dark line.
    float far = smoothstep(0.35, 1.4, w); c = mix(c, vec3(0.33, 0.28, 0.25), far); alpha = mix(alpha, 0.62, far); }
    #else
    float kind = vAbout.z;
    vec3 stones = vec3(0.50, 0.465, 0.43) * (1.0 + (grain(vPos.xz * 9.0) - 0.5) * 0.42 * close + (grain(vPos.xz * 0.6) - 0.5) * 0.06);
    if (kind < 0.5) c = stones * mix(vec3(1.0), vec3(0.86, 0.80, 0.75), 1.0 - smoothstep(0.4, 1.5, abs(vAbout.x)));
    else if (kind < 1.5) c = mix(stones, vec3(0.36, 0.45, 0.22) * (0.93 + 0.14 * grain(vPos.xz * 1.7)), smoothstep(0.7, 1.3, vAbout.x));
    else if (kind < 2.5) c = vec3(0.42, 0.45, 0.44);
    else if (kind < 3.5) c = vec3(0.62, 0.60, 0.56);
    else if (kind > 5.5) c = n.y < -0.5 ? vec3(0.40, 0.40, 0.41) : vec3(0.72, 0.73, 0.74);
    else c = vec3(0.70, 0.69, 0.66) * (1.0 + (grain(vPos.xz * 2.0) - 0.5) * 0.08 * close);
    #endif
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.75 * max(n.y, 0.0));
    float sun = 1.0;
    #ifdef PHOTO
    sun = reached(vPos + vec3(0.0, 0.6, 0.0), n);
    #endif
    // Lit like the ground around it.
    c *= mix(1.0, clamp(dot(n, uSun) / uSun.y, 0.35, 1.4), 0.7 * (1.0 - uStorm * 0.6));
    c = mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - uStorm * 0.8) * (1.0 - sun)) * uGround;
    #ifndef OVER
    if (vAbout.z > 3.5 && vAbout.z < 4.5) c += uNight * vec3(0.34, 0.27, 0.17);
    #endif
    gl_FragColor = vec4(haze(c, vDist, vPos), alpha);
  }
`;
export const wireVertex = /* glsl */ `
  varying float vDist; varying vec3 vPos;
  void main() { vPos = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }
`;
export const wireFragment = /* glsl */ `
  ${fog}
  varying float vDist; varying vec3 vPos;
  void main() { gl_FragColor = vec4(haze(vec3(0.20, 0.21, 0.22) * (0.3 + 0.7 * uGround), vDist, vPos), 0.55 * (1.0 - smoothstep(120.0, 420.0, vDist))); }
`;

/** One car of a train. uCar: half its length, the length of its nose, and 0 for a coach, 1 for a locomotive, 2 for an open wagon. */
export const trainVertex = /* glsl */ `
  varying vec3 vAt; varying vec3 vOwn; varying vec3 vN; varying vec3 vPos; varying float vDist;
  void main() {
    vec4 at = instanceMatrix * vec4(position, 1.0);
    vAt = position; vOwn = normal; vN = mat3(instanceMatrix) * normal; vPos = at.xyz;
    vec4 mv = modelViewMatrix * at;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
export const trainFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform vec3 uPaints[7]; uniform vec4 uCar; uniform float uStorm; uniform vec3 uSky;
  varying vec3 vAt; varying vec3 vOwn; varying vec3 vN; varying vec3 vPos; varying float vDist;
  float upTo(float x, float a) { return floor(x) * a + min(fract(x), a); }
  float part(float x, float a) { float w = max(fwidth(x), 0.0001); return (upTo(x + w * 0.5, a) - upTo(x - w * 0.5, a)) / w; }
  float between(float x, float a, float b) { float w = max(fwidth(x), 0.0001); return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }
  void main() {
    vec3 n = normalize(vN), own = normalize(vOwn), eye = normalize(cameraPosition - vPos);
    if (dot(n, eye) < 0.0) n = -n;
    float tip = uCar.x - vAt.z, nose = uCar.y > 0.0 ? clamp(1.0 - tip / uCar.y, 0.0, 1.0) : 0.0, y = vAt.y, glass = 0.0, lamp = 0.0;
    bool wall = abs(own.x) > 0.6, long2 = uCar.y > 3.0;
    vec3 c = uPaints[0];
    if (uCar.z < 1.5) {
      bool lined = mod(uCar.w, 2.0) > 0.5;
      float hem = (lined ? 1.62 : 1.02) + (long2 ? 0.35 * nose : 0.0);
      c = mix(c, uPaints[2], 1.0 - smoothstep(hem - 0.04, hem + 0.04, y));
      if (lined) c = mix(c, uPaints[4], 1.0 - smoothstep(1.06, 1.14, y));
      c = mix(c, uPaints[1], between(y, 2.95, 3.35));
      if (own.y > 0.55 && nose < 0.02) c = uPaints[3];
      // The hood of a long nose, and its dark windscreen.
      if (long2 && nose > 0.0) { c = mix(c, uPaints[1], smoothstep(0.12, 0.3, nose) * step(1.0 + 0.5 * nose, y)); if (own.y > 0.2 || abs(vAt.x) < 0.7) glass = between(nose, 0.32, 0.66) * step(1.7, y) * (1.0 - smoothstep(0.95, 1.05, abs(vAt.x))); }
      else if (nose > 0.0) { if (uCar.w > 1.5) c = uPaints[5]; if (own.z > 0.35) { c = uCar.w > 1.5 ? uPaints[5] : mix(uPaints[1], mod(uCar.w, 2.0) > 0.5 ? uPaints[2] : uPaints[0], step(y, 1.5)); glass = between(y, 1.75, 2.75) * (1.0 - smoothstep(1.0, 1.1, abs(vAt.x))); } }
      if (wall && y > 1.0) {
        if (uCar.z < 0.5) {
          float inside = step(1.2, uCar.x - abs(vAt.z)) * step(nose, 0.05), row = between(y, 1.72, 2.62), panes = part((vAt.z + uCar.x) / 2.2 + 0.15, 0.76), door = between(abs(abs(vAt.z) - uCar.x * 0.52), -1.0, 0.72);
          glass = max(glass, row * inside * max(panes, 0.0) * (1.0 - door));
          c = mix(c, uPaints[6] * 0.9, door * inside * between(y, 1.05, 2.9) * 0.9); glass = max(glass, door * inside * between(y, 1.7, 2.6) * 0.8);
        } else glass = max(glass, between(y, 1.9, 2.7) * step(uCar.x - 2.4, abs(vAt.z)) * step(abs(vAt.z), uCar.x - 1.3));
      }
      // Two lamps in front.
      if (nose > (long2 ? 0.8 : 0.6) && own.z > 0.3 && abs(vAt.x) > 0.42 && abs(vAt.x) < 0.95 && y > (long2 ? 0.95 : 1.05) && y < (long2 ? 1.35 : 1.42)) lamp = 1.0;
    } else { c = uPaints[0] * (0.9 + 0.2 * part(vAt.z / 1.8, 0.88)); if (own.y > 0.7) c = vec3(0.13, 0.12, 0.12); }
    if (y < 0.5) c = vec3(0.13, 0.13, 0.14);
    vec3 dark = mix(vec3(0.09, 0.11, 0.14), uSky, 0.18 + 0.4 * pow(1.0 - max(dot(n, eye), 0.0), 3.0));
    float sun = max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75);
    #ifdef PHOTO
    if (sun > 0.0) sun *= reached(vPos, n);
    #endif
    c = mix(c, vec3(1.0), uSnow * 0.7 * smoothstep(0.5, 0.9, n.y));
    vec3 lit = mix(c * (uShade * mix(vec3(0.50, 0.54, 0.62), vec3(0.64, 0.68, 0.75), 0.5 + 0.5 * n.y) + uBeam * sun * 0.66), dark * (0.35 + 0.65 * uShade), glass);
    lit += uGlare * pow(max(dot(reflect(-eye, n), normalize(uDisc)), 0.0), 40.0) * 0.35 * (1.0 - uStorm) * step(0.5, y);
    if (uCar.z < 0.5) lit = mix(lit, vec3(1.0, 0.84, 0.58), glass * uNight * 0.9 * step(nose, 0.05));
    lit = mix(lit, vec3(1.0, 0.96, 0.84), lamp * (0.45 + 0.55 * uNight));
    gl_FragColor = vec4(haze(lit, vDist, vPos), 1.0);
  }
`;
