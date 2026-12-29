import * as THREE from "three";
import { nearFragment, nearVaryings } from "./near-shaders.ts";

// Admission and drawing must agree on which blades are still in reach.
const fringe = 0.57, stagger = 0.618034;

/** Curved blades above a shorter layer. The roots stay put while the tips catch the wind. */
const vertex = /* glsl */ `
  attribute vec4 root;
  attribute vec4 tint;
  attribute vec2 slope;
  uniform vec3 uFeet, uTrail, uLawnOrigin;
  uniform float uRadius, uTime, uSnow, uDensity;
  ${nearVaryings}
  void main() {
    vec3 delta = root.xyz - uFeet, path = uTrail - uFeet;
    float behind = clamp(dot(delta, path) / max(dot(path, path), 0.0001), 0.0, 1.0);
    vec3 away = delta - path * behind;
    float press = (1.0 - smoothstep(0.12, 0.51, length(away))) * (1.0 - 0.78 * behind);
    float seed = fract(root.w * (position.z + 1.0) + position.z * 0.38197);
    // Thin the fringe a blade at a time without shortening the blades.
    float distanceRatio = length(delta) / uRadius;
    float reach = mix(${fringe}, 1.0, fract(root.w * 17.0 + position.z * ${stagger}));
    float width = (1.0 - smoothstep(reach - 0.1, reach, distanceRatio)) * (1.0 + 0.55 * smoothstep(0.5, 0.95, distanceRatio));
    float snow = 1.0 - smoothstep(0.1, 0.8, uSnow);
    float angle = root.w * 6.283185 + position.z * 2.4 + seed * 1.4;
    vec2 axis = vec2(cos(angle), sin(angle)), side = vec2(-axis.y, axis.x);
    float t = position.y, h = (0.055 + seed * 0.034 - step(0.5, position.z) * 0.014) * snow;
    float gust = sin(dot(root.xz, vec2(1.6, 0.9)) - uTime * 2.7);
    float flutter = sin(uTime * 9.0 + angle + dot(root.xz, vec2(8.0, 5.0)));
    vec2 bend = axis * 0.32 + vec2(0.85, 0.35) * (0.14 + gust * 0.19 + flutter * 0.06);
    bend += press * (away.xz / max(length(away.xz), 0.07) + side * flutter * 0.25);
    // A low-discrepancy sequence fills the cell, starting at its sampled root.
    vec2 cell = fract(root.xz * uDensity);
    vec2 spread = (fract(cell + position.z * vec2(0.754878, 0.569840)) - cell) / uDensity;
    vec2 base = spread + side * position.x * width * snow;
    vec2 offset = base + h * (axis * 0.15 * t + bend * t * t);
    vPos = root.xyz + vec3(offset.x, dot(slope, base) + h * t * (1.0 - press * 0.74) - 0.002, offset.y);
    vec2 lean = mix(-slope, bend * 0.45, t);
    vNormal2 = normalize(vec3(lean.x, 1.0, lean.y));
    vColor2 = vec4(tint.rgb * (1.0 + t * (0.1 + 0.13 * seed)), tint.a);
    // Sample the ground's model-local patches at the blade base, not its moving tip.
    vNear = root.xyz - uLawnOrigin + vec3(spread.x, dot(slope, spread), spread.y);
    vKind = 14; vSpot = 0; vPicture = vec2(0.0);
    vec4 mv = viewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

function patchSize(radius: number, density: number, curved: number, straight: number) {
  const pad = Math.ceil((radius + 1) * density);
  // One root per cell. Count every cell whose nearest corner touches the padded circle.
  const reach = (radius + 0.71) * density;
  let capacity = 0;
  for (let i = 0; i <= reach; i++) capacity += 4 * (1 + Math.floor(Math.sqrt(reach * reach - i * i)));
  // Packed slope, root and tint, plus at most 1 KiB of shared vertices and indices.
  const cost = { triangles: capacity * (curved * 3 + straight), bytes: capacity * 22 + 1024 };
  return { radius, density, pad, capacity, curved, straight, cost };
}
export const patches = { small: patchSize(3, 8, 1, 6), large: patchSize(4, 10, 1, 11) };
const spare = [patchSize(4, 8, 1, 8), patches.small, patchSize(3, 5, 1, 2), patchSize(2.5, 4, 0, 1)];
export function patchFor(small: boolean, left: { triangles: number; bytes: number }, first: boolean) {
  const full = small ? patches.small : patches.large;
  const fits = ({ cost }: typeof full) => cost.triangles <= left.triangles && cost.bytes <= left.bytes;
  if (fits(full)) return full;
  // Only shrink the closest patch. Otherwise a second, sparse patch can churn at a seam.
  if (first) return spare.find(fits);
}

/** Rasterize into a jittered world grid, so crossing a cell or a triangle seam never moves a tuft. */
export function lawn(index: Uint32Array, place: Uint16Array, normal: Int8Array, color: Uint8Array, origin: THREE.Vector3, step: number, size: typeof patches.small, uniforms: Record<string, THREE.IUniform>, defines: Record<string, number> = {}) {
  // Keep only offsets into the model. Fill from opposite ends so paths are checked last.
  const faces = new Uint32Array(index.length / 3);
  let lawns = 0, covers = faces.length;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 4;
    if (normal[a + 1] <= 76) continue;
    if ((place[a + 3] & 15) === 14) faces[lawns++] = i;
    else faces[--covers] = i;
  }
  if (!lawns) return;
  faces.copyWithin(lawns, covers);
  const end = lawns + faces.length - covers;
  const { radius, density, pad, capacity, curved, straight } = size, width = pad * 2;
  const feet = new THREE.Vector3(), trail = new THREE.Vector3(), time = { value: 0 };
  const geometry = new THREE.InstancedBufferGeometry(), points: number[] = [], triangles: number[] = [];
  for (let i = 0; i < curved; i++) {
    const k = points.length / 3;
    points.push(-0.006, 0, i, 0.006, 0, i, -0.004, 0.55, i, 0.004, 0.55, i, 0, 1, i);
    triangles.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4);
  }
  for (let i = curved; i < curved + straight; i++) {
    const k = points.length / 3;
    const half = curved ? 0.005 : 0.012;
    points.push(-half, 0, i, half, 0, i, 0, 1, i);
    triangles.push(k, k + 1, k + 2);
  }
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex(triangles);
  const roots = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  const colors = new THREE.InstancedBufferAttribute(new Uint8Array(capacity * 4), 4, true);
  const slopes = new THREE.InstancedBufferAttribute(new Int8Array(capacity * 2), 2, true);
  geometry.setAttribute("root", roots);
  geometry.setAttribute("tint", colors);
  geometry.setAttribute("slope", slopes);
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: nearFragment, side: THREE.DoubleSide, defines: { ...defines, BLADES: 1 },
    uniforms: { ...uniforms, uFeet: { value: feet }, uTrail: { value: trail }, uLawnOrigin: { value: origin }, uRadius: { value: radius }, uDensity: { value: density }, uTime: time },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 11;
  const cells = new Int32Array(width * width);
  let lastX = Infinity, lastZ = Infinity, witness = 0;
  const point = new THREE.Vector3();
  function inRange(i: number) {
    const distance = point.fromBufferAttribute(roots, i).distanceToSquared(feet);
    if (distance >= radius * radius) return false;
    if (distance < (fringe * radius) ** 2) return true;
    for (let blade = 0; blade < curved + straight; blade++) {
      const reach = fringe + (1 - fringe) * ((roots.getW(i) * 17 + blade * stagger) % 1);
      if (distance < (reach * radius) ** 2) return true;
    }
    return false;
  }
  function fill(centerX: number, centerZ: number) {
    cells.fill(-1);
    let count = 0;
    const x0 = centerX * density - pad, z0 = centerZ * density - pad;
    for (let face = 0; face < end; face++) {
      if (face === lawns && !count) break;
      const i = faces[face];
      const a = index[i] * 4, b = index[i + 1] * 4, c = index[i + 2] * 4;
      const ax = origin.x + step * place[a], az = origin.z + step * place[a + 2];
      const bx = origin.x + step * place[b], bz = origin.z + step * place[b + 2];
      const cx = origin.x + step * place[c], cz = origin.z + step * place[c + 2];
      const left = Math.max(x0, Math.floor(Math.min(ax, bx, cx) * density)), right = Math.min(x0 + width - 1, Math.floor(Math.max(ax, bx, cx) * density));
      if (left > right) continue;
      const top = Math.max(z0, Math.floor(Math.min(az, bz, cz) * density)), bottom = Math.min(z0 + width - 1, Math.floor(Math.max(az, bz, cz) * density));
      const det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
      if (!det || top > bottom) continue;
      const dyB = step * (place[b + 1] - place[a + 1]), dyC = step * (place[c + 1] - place[a + 1]);
      const dx = (dyB * (cz - az) - dyC * (bz - az)) / det, dz = (dyC * (bx - ax) - dyB * (cx - ax)) / det;
      for (let j = top; j <= bottom; j++) for (let k = left; k <= right; k++) {
        let seed = Math.imul(k, 73856093) ^ Math.imul(j, 19349663);
        seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
        seed ^= seed >>> 16;
        const x = (k + (seed & 1023) / 1024) / density, z = (j + ((seed >>> 10) & 1023) / 1024) / density;
        if ((x - centerX) ** 2 + (z - centerZ) ** 2 > (radius + 0.71) ** 2) continue;
        const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det;
        const v = ((z - az) * (bx - ax) - (x - ax) * (bz - az)) / det;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const y = origin.y + step * ((1 - u - v) * place[a + 1] + u * place[b + 1] + v * place[c + 1]);
        const cell = (j - z0) * width + k - x0;
        if (face >= lawns) {
          // A path or bed can be draped just above the grass.
          const n = cells[cell];
          if (n >= 0 && y >= roots.getY(n) - 0.001 && y < roots.getY(n) + 0.2) roots.setW(n, -1);
          continue;
        }
        if (cells[cell] < 0) cells[cell] = count++;
        else if (roots.getY(cells[cell]) >= y) continue;
        const n = cells[cell];
        roots.setXYZW(n, x, y, z, (seed >>> 20) / 4096);
        slopes.setXY(n, Math.max(-1, Math.min(1, dx)), Math.max(-1, Math.min(1, dz)));
        for (let t = 0; t < 4; t++) colors.array[4 * n + t] = color[a + t];
      }
    }
    // Compact in place: the first unclaimed slot can only precede the next live root.
    let live = 0;
    for (let n = 0; n < count; n++) {
      if (roots.getW(n) < 0) continue;
      if (live !== n) { roots.copyAt(live, roots, n); colors.copyAt(live, colors, n); slopes.copyAt(live, slopes, n); }
      live++;
    }
    geometry.instanceCount = live;
    roots.needsUpdate = colors.needsUpdate = slopes.needsUpdate = true;
  }
  return {
    mesh, size,
    // The padded grid can contain roots that the vertex shader fades out completely.
    hasBlades() {
      if (witness < geometry.instanceCount && inRange(witness)) return true;
      for (witness = 0; witness < geometry.instanceCount; witness++) if (inRange(witness)) return true;
      return false;
    },
    follow(at: THREE.Vector3 | undefined, dt: number) {
      if (!at || uniforms.uSnow.value >= 0.8) { mesh.visible = false; return; }
      time.value += dt;
      if (!dt || !mesh.visible || at.distanceToSquared(feet) > 4) trail.copy(at);
      else trail.lerp(at, 1 - Math.exp(-dt * 6));
      feet.copy(at);
      const x = Math.round(at.x), z = Math.round(at.z);
      if (x !== lastX || z !== lastZ) { fill(x, z); lastX = x; lastZ = z; }
      mesh.visible = geometry.instanceCount > 0;
    },
    dispose() { mesh.removeFromParent(); geometry.dispose(); material.dispose(); },
  };
}
