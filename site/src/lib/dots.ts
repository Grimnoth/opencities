import * as THREE from "three";

/** The dot that stands for a place, the same on every globe of the site. */
export const CITY = "#ffd68c", PARK = "#8cf0b4";
/** How much of a disc is its bright dot. The rest is the hairline and the glow. */
export const CORE = 0.42;
// A fine dot with a dark hairline and a soft glow.
export const dotFragment = `varying vec3 vColor; varying vec2 vAt;
  void main() {
    float r = length(vAt), soft = fwidth(r), core = 1.0 - smoothstep(${CORE} - soft, ${CORE}, r), line = 1.0 - smoothstep(0.49 - soft, 0.49, r), glow = 0.6 * pow(max(0.0, 1.0 - r), 2.0);
    gl_FragColor = vec4(mix(mix(vColor, vec3(0.05, 0.12, 0.18), line), vColor, core), max(line, glow));
  }`;
/** A disc lying on the ground, one unit wide from the middle. */
export const dotShape = () => new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2).translate(0, 0.12, 0);
/** The smallest and the largest radius of a dot on screen, in pixels, on a globe this wide. */
export const dotRange = (width: number): [number, number] => (width < 700 ? [6, 11] : [9, 13]);
/** How far each place is from the one next to it, on a globe whose radius is 1. */
export const apartOf = (spots: THREE.Vector3[]) => spots.map((a, i) => spots.reduce((least, b, j) => (i === j ? least : Math.min(least, a.distanceTo(b))), 9));

// Cities that nobody has built yet are hollow rings.
export const ringVertex = "attribute float aSize; uniform float uScale; uniform int uLit; varying float vLit; varying float vSize; varying float vFront; void main() { vFront = smoothstep(1.0, 1.12, dot(normalize(position), cameraPosition)); vLit = gl_VertexID == uLit ? 1.0 : 0.0; gl_PointSize = aSize * uScale * (1.0 + 0.5 * vLit); vSize = gl_PointSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
export const ringFragment = `varying float vLit; varying float vSize; varying float vFront; void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0, soft = 2.5 / vSize; if (d > 1.0) discard;
    float edge = 1.0 - smoothstep(1.0 - soft, 1.0, d), ring = edge * smoothstep(1.0 - 4.5 / vSize - soft, 1.0 - 4.5 / vSize, d);
    gl_FragColor = vec4(0.80, 0.91, 1.0, max(ring * 0.95, mix(0.16, 0.9, vLit) * edge) * vFront); }`;
