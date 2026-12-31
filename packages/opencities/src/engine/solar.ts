import * as THREE from "three";
import { fog, sunlight } from "./shaders.ts";
import { KIND, type Sheet, type SolarFile, unpackSheets } from "./solar-sheets.ts";

// Draws the solar panels of a place. Each sheet of panels is one thin box, and its cells and frames are painted by the shader, so a whole city takes a few draws.
// `solar-plan.ts` says where they are.

type Skin = { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> };
/** How large a piece of the map is drawn at once, and from how far away only the top of each sheet is, in meters. */
const PIECE = 1200, FLAT = 500;

const vertex = /* glsl */ `
  attribute vec3 aAt; attribute vec4 aSize; attribute vec4 aTurn;
  varying vec3 vPos; varying vec3 vN; varying vec2 vOn; varying vec2 vCells; varying float vTop; varying float vKind; varying float vFill; varying float vDist;
  void main() {
    float away = length(cameraPosition - aAt), steel = step(1.5, aTurn.z);
    // Between rows on a flat roof lies a narrow gap. From far away the rows grow together, or they would flicker.
    vFill = aTurn.w * smoothstep(160.0, 520.0, away);
    float up = mix(aSize.y, 1.42, vFill), t = aTurn.y * (1.0 - vFill), s = sin(aTurn.x), c = cos(aTurn.x);
    vec3 u = vec3(c, 0.0, s), v = vec3(-s * cos(t), sin(t), c * cos(t)), n = vec3(s * sin(t), cos(t), -c * sin(t)), at = position * vec3(aSize.x, aSize.x, up);
    // A sheet is 4.5 cm thick, and flat from farther away, where its edges would only flicker.
    if (steel < 0.5) at.y = 0.0225 - (0.5 - position.y) * 0.045 * (1.0 - smoothstep(60.0, 200.0, away));
    vPos = aAt + u * at.x + n * at.y + v * at.z;
    vN = u * normal.x + n * normal.y + v * normal.z;
    vOn = (position.xz + 0.5) * aSize.zw;
    // Panels on their side have more cells along the row.
    vCells = aSize.x * aSize.w > aSize.y * aSize.z ? vec2(10.0, 6.0) : vec2(6.0, 10.0); vTop = normal.y; vKind = aTurn.z;
    vec4 mv = modelViewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
const fragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm; uniform vec3 uSky;
  varying vec3 vPos; varying vec3 vN; varying vec2 vOn; varying vec2 vCells; varying float vTop; varying float vKind; varying float vFill; varying float vDist;
  // The share of a pixel that lies on a line around every whole number, half as wide as a. Far away this becomes an even tone.
  vec2 lines(vec2 x, vec2 a) { vec2 w = max(fwidth(x), vec2(0.0001)), lo = x - w * 0.5 + a, hi = x + w * 0.5 + a; return clamp((floor(hi) * 2.0 * a + min(fract(hi), 2.0 * a) - floor(lo) * 2.0 * a - min(fract(lo), 2.0 * a)) / w, 0.0, 1.0); }
  void main() {
    vec3 n = normalize(vN), eye = normalize(cameraPosition - vPos), c; float glass = 0.0;
    if (vKind > 1.5) c = vec3(0.60, 0.62, 0.63);
    else if (vTop > 0.5 && !gl_FrontFacing) c = vec3(0.42, 0.43, 0.44);
    else if (vTop < 0.5) c = mix(vec3(0.09), vec3(0.55, 0.57, 0.58), step(0.5, vKind));
    else {
      // Black panels have black frames. Blue ones have frames of bare metal, and pale lines between their cells.
      bool blue = vKind > 0.5;
      vec2 frame = lines(vOn, 0.13 / vCells), cells = lines(vOn * vCells, vec2(0.03));
      c = blue ? vec3(0.050, 0.072, 0.130) : vec3(0.040, 0.048, 0.068);
      c = mix(c, blue ? vec3(0.34, 0.39, 0.48) : vec3(0.15, 0.165, 0.20), max(cells.x, cells.y) * 0.55);
      glass = 1.0 - max(frame.x, frame.y);
      c = mix(blue ? vec3(0.62, 0.64, 0.66) : vec3(0.17, 0.18, 0.20), c, glass);
      // The roof shows between the rows.
      c = mix(c, vec3(0.42, 0.41, 0.39), 0.24 * vFill);
    }
    if (dot(n, eye) < 0.0) n = -n;
    float sun = max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75);
    #ifdef PHOTO
    if (sun > 0.0) sun *= reached(vPos, n);
    #endif
    float snowy = uSnow * 0.75 * smoothstep(0.5, 0.95, n.y);
    c = mix(c, vec3(0.92, 0.94, 0.97), snowy); glass *= 1.0 - snowy;
    vec3 lit = c * (uShade * mix(vec3(0.50, 0.54, 0.62), vec3(0.64, 0.68, 0.75), 0.5 + 0.5 * n.y) + uBeam * sun * 0.66);
    // Glass mirrors the sky, more so at a low angle, and the sun as a bright spot.
    float low = pow(1.0 - max(dot(n, eye), 0.0), 4.0);
    lit = mix(lit, uSky * (0.3 + 0.7 * uShade), glass * (0.11 + 0.55 * low) * (1.0 - 0.6 * uStorm));
    lit += uGlare * pow(max(dot(reflect(-eye, n), normalize(uDisc)), 0.0), 90.0) * 0.55 * glass * (1.0 - uStorm) * (1.0 - uNight) * step(0.001, sun);
    gl_FragColor = vec4(haze(lit, vDist, vPos), 1.0);
  }
`;

/** Rows on a flat roof, which grow together from far away. */
const filled = (s: Sheet) => (s.kind !== KIND.steel && s.rows === 1 && s.up < 1.1 && Math.abs(s.tilt - Math.PI / 18) < 0.002 ? 1 : 0);

/** A box with its top first, so that the rest can be left out. It has no underside: that lies so close to the top that the two flicker from afar, so from below people see the back of the top. */
function shape() {
  const box = new THREE.BoxGeometry(1, 1, 1), all = Array.from(box.index!.array);
  return box.setIndex([...all.slice(12, 18), ...all.slice(0, 12), ...all.slice(24)]);
}

/** Builds all panels. Where the map comes in squares, `has` says which of them are up. */
export function buildSolar(data: SolarFile, skin: Skin, bySquare = false) {
  const group = new THREE.Group(), box = shape(), pieces = new Map<string, Sheet[]>(), meshes: { key: string; mesh: THREE.Mesh }[] = [];
  for (const [square, list] of Object.entries(data.squares)) for (const s of unpackSheets(list)) {
    const key = bySquare ? square : `${Math.floor(s.x / PIECE)} ${Math.floor(s.z / PIECE)}`, own = pieces.get(key);
    if (own) own.push(s); else pieces.set(key, [s]);
  }
  const paint = new THREE.ShaderMaterial({ defines: skin.defines, vertexShader: vertex, fragmentShader: fragment, uniforms: skin.uniforms, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  for (const [key, list] of pieces) {
    const at = new Float32Array(list.length * 3), size = new Float32Array(list.length * 4), turn = new Float32Array(list.length * 4), bounds = new THREE.Box3(), p = new THREE.Vector3();
    list.forEach((s, i) => { at.set([s.x, s.y, s.z], i * 3); size.set([s.across, s.up, s.cols, s.rows], i * 4); turn.set([s.face, s.tilt, s.kind, filled(s)], i * 4); bounds.expandByPoint(p.set(s.x, s.y, s.z)); });
    const g = new THREE.InstancedBufferGeometry();
    g.setIndex(box.index); g.setAttribute("position", box.attributes.position); g.setAttribute("normal", box.attributes.normal);
    g.setAttribute("aAt", new THREE.InstancedBufferAttribute(at, 3)); g.setAttribute("aSize", new THREE.InstancedBufferAttribute(size, 4)); g.setAttribute("aTurn", new THREE.InstancedBufferAttribute(turn, 4));
    g.instanceCount = list.length;
    g.boundingSphere = bounds.expandByScalar(40).getBoundingSphere(new THREE.Sphere());
    const mesh = new THREE.Mesh(g, paint);
    const { center, radius } = g.boundingSphere!;
    mesh.onBeforeRender = (_renderer, _scene, camera) => g.setDrawRange(0, camera.position.distanceTo(center) - radius > FLAT ? 6 : box.index!.count);
    mesh.renderOrder = 11; meshes.push({ key, mesh }); group.add(mesh);
  }
  return {
    group,
    /** Numbers of the buildings with panels whose roofs would otherwise get other things. */
    on: new Set(data.on),
    show(has: (square: string) => boolean) { for (const { key, mesh } of meshes) mesh.visible = !key || has(key); },
    dispose() { for (const { mesh } of meshes) mesh.geometry.dispose(); box.dispose(); paint.dispose(); },
  };
}
