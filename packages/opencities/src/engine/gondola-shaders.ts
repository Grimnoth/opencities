import { fog, sunlight } from "./shaders.ts";

/** Cabins, towers and stations of aerial lifts. Each corner brings its own color. `aGlass` is 1 on windows and 0 elsewhere. */
export const liftVertex = /* glsl */ `
  attribute vec3 aPaint; attribute float aGlass;
  varying vec3 vPaint; varying float vGlass; varying vec3 vN; varying vec3 vPos; varying float vDist;
  void main() {
    #ifdef USE_INSTANCING
    vec4 at = instanceMatrix * vec4(position, 1.0); vN = mat3(instanceMatrix) * normal;
    #else
    vec4 at = vec4(position, 1.0); vN = normal;
    #endif
    vPaint = aPaint; vGlass = aGlass; vPos = at.xyz;
    vec4 mv = modelViewMatrix * at;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
export const liftFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm; uniform vec3 uSky;
  varying vec3 vPaint; varying float vGlass; varying vec3 vN; varying vec3 vPos; varying float vDist;
  void main() {
    vec3 n = normalize(vN), eye = normalize(cameraPosition - vPos);
    vec3 dark = mix(vec3(0.10, 0.13, 0.16), uSky, 0.2 + 0.4 * pow(1.0 - max(dot(n, eye), 0.0), 3.0));
    float sun = max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75);
    #ifdef PHOTO
    if (sun > 0.0) sun *= reached(vPos, n);
    #endif
    vec3 c = mix(vPaint, vec3(1.0), uSnow * 0.7 * smoothstep(0.5, 0.9, n.y));
    vec3 lit = mix(c * (uShade * mix(vec3(0.50, 0.54, 0.62), vec3(0.64, 0.68, 0.75), 0.5 + 0.5 * n.y) + uBeam * sun * 0.66), dark * (0.35 + 0.65 * uShade), vGlass);
    lit += uGlare * pow(max(dot(reflect(-eye, n), normalize(uDisc)), 0.0), 40.0) * 0.35 * (1.0 - uStorm) * vGlass;
    // A small lamp burns in every cabin and station after dark.
    lit = mix(lit, vec3(1.0, 0.84, 0.58), vGlass * uNight * 0.85);
    gl_FragColor = vec4(haze(lit, vDist, vPos), 1.0);
  }
`;
/** The ropes. They get thinner with distance, but never vanish while the cabins are in sight. */
export const ropeVertex = /* glsl */ `
  varying float vDist; varying vec3 vPos;
  void main() { vPos = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }
`;
export const ropeFragment = /* glsl */ `
  ${fog}
  varying float vDist; varying vec3 vPos;
  void main() { gl_FragColor = vec4(haze(vec3(0.17, 0.19, 0.21) * (0.3 + 0.7 * uGround), vDist, vPos), mix(0.9, 0.3, smoothstep(150.0, 1800.0, vDist))); }
`;
