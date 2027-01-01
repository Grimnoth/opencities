// Wind, tone, surface slopes and transitions adapted from Jetpack City, flora/skin.ts and index.ts.
// Copyright (c) 2026 dannomayernotabot, MIT (see DATA-LICENSE.md).
import * as THREE from "three";
import type { buildCity } from "../build.ts";
import { CELL } from "../detail.ts";
import { treeLight, treeTop } from "../shaders.ts";
import { CONE, ROUND, SHAPES } from "../tree-shapes.mjs";
import { grow, middle, type Level } from "./grow.ts";
import { twigs } from "./twigs.ts";

type City = Awaited<ReturnType<typeof buildCity>>;
type Batch = THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
const STEP = 4, KINDS = SHAPES.length;
export const MOST = 40;
export const DESKTOP = { full: MOST, half: 96, few: 332, across: 80, reach: 200 };
export const PHONE = { full: 16, half: 26, few: 78, across: 57, reach: 200 };
export const variantOf = (shape: number, seed: number) => shape === ROUND ? Math.floor(seed * 74) % 2 : 0;

/** For the offline comparison. The viewer takes the same steps over several frames. */
export function leafy(shape: number = ROUND, variant = 0, level: Level = 0) {
  const steps = grow(shape || ROUND, variant, level);
  let step;
  do { step = steps.next(); } while (!step.done);
  return step.value;
}

export const vertexShader = /* glsl */ `
  ${treeTop}
  attribute vec4 aBough;
  attribute vec3 aBand;
  flat varying vec2 vBand;
  // WebGL has room for 16 of these, and counts the ones that nothing uses too.
  #ifndef MIDDLE
  attribute vec3 aOffset;
  #else
  attribute vec3 position1, position2, normal1, normal2;
  attribute vec2 aUv1, aUv2;
  attribute vec4 aBough1, aBough2;
  #endif
  uniform float uWind;
  varying vec2 vTwig;
  varying vec4 vBough;
  vec3 sway(vec3 p, float t) {
    float gust = 0.55 + 0.45 * sin(t * 0.37 + dot(aTree.xy, vec2(0.021, 0.013)));
    float k = aTree.w * 6.283, b = vBough.z * 6.283, high = max(p.y, 0.0) * (aTree.z - 100.0 * shapeOf());
    vec2 trunk = vec2(sin(t * 0.83 + k + aTree.x * 0.02), cos(t * 0.67 + k * 1.7)) * high * min(high, 18.0) * 0.00034 * gust;
    float bough = (sin(t * 1.7 + b + k) + 0.5 * sin(t * 2.9 + b * 2.3)) * vBough.y * gust;
    float flutter = sin(t * 7.3 + b * 5.0 + dot(p, vec3(37.2, 27.6, 44.4))) * vBough.y * float(vBough.w < 0.0) * vBough.x * gust * gust;
    #ifdef MIDDLE
    flutter *= aBand.x > 1.5 ? 0.15 : 0.45;
    #endif
    return vec3(trunk.x + bough * 0.035, bough * 0.055 + flutter * 0.012, trunk.y + bough * 0.03 + flutter * 0.012);
  }
  void main() {
    vBand = aBand.yz;
    vTwig = uv; vBough = aBough;
    vec3 p = position, n = normal;
    #ifdef MIDDLE
    if (aBand.x > 1.5) { p = position2; n = normal2; vTwig = aUv2; vBough = aBough2; }
    else if (aBand.x > 0.5) { p = position1; n = normal1; vTwig = aUv1; vBough = aBough1; }
    #else
    p += aOffset;
    #endif
    float form = coniferForm();
    if (form >= 0.0) {
      bool spray = vBough.w < 0.0;
      float root = spray ? -1.0 - vBough.w : vBough.x;
      if (root > 0.0) {
        float reach = length(p.xz);
        if (form == 0.0) {
          // Upturned limbs with the long tufts gathered at the outer ends.
          p.y = mix(root, p.y, 0.72) + 1.15 * reach * reach;
          p.xz *= 0.88;
          if (spray) {
            float u = (fract(vTwig.x * 4.0) - 0.0625) / 0.875;
            p.xz += normalize(n.xz) * (1.0 - u) * (1.0 - root) * 0.066;
            if (vTwig.y > 0.75) vTwig.x += 0.5;
            n = normalize(n - vec3(0.0, 0.14, 0.0));
          }
        } else if (form == 1.0) {
          p.y -= reach * 0.22;
          if (spray) {
            p.xz *= 0.93 + 0.18 * root;
            if (vTwig.y < 0.75) vTwig = (vec2(1.0, 3.0) + fract(vTwig * 4.0)) * 0.25;
            vBough.x *= 1.02;
          }
        } else if (form == 2.0) p.xz *= 1.04;
        p = whorl(p, root, form);
      }
      if (!spray && form == 1.0) { vBough.w = 1.0; vTwig.y *= 0.5; }
    }
    // The underside of a broad skirt fills the view up close, not from across the street.
    float shape = shapeOf();
    if (vBough.w < 0.0 && (shape == 11.0 || shape == 13.0 || shape == 14.0)) {
      float street = smoothstep(15.0, 42.0, distance(cameraPosition, vec3(aTree.x, aGround.x, aTree.y)));
      #ifdef MIDDLE
      n.y -= (1.0 - street) * 0.29;
      #else
      n.y += street * (shape == 11.0 ? 0.2 : 0.32);
      #endif
      n = normalize(n);
    }
    plant(p, uWind > 0.0 ? sway(p, uWind) : vec3(0.0), n, float(vBough.w < 0.0));
  }
`;
const fragmentShader = /* glsl */ `
  ${treeLight}
  uniform sampler2D uTwigs, uSlopes;
  uniform highp sampler2DArray uBark;
  varying vec2 vTwig;
  varying vec4 vBough;
  flat varying vec2 vBand;
  /** One spray of cherry flowers, five petals each. From across the street it is a ragged cushion instead, or the petals would flicker. */
  float flowers(float wide, out vec3 tint) {
    vec2 at = (fract(vTwig * 4.0) - 0.0625) / 0.875, q = at * 10.0, cell = floor(q);
    float own = floor(vBough.z * 97.0), away = length(at - 0.5) * 2.0, small = smoothstep(0.2, 0.6, wide * 45.7);
    vec3 key = vec3(cell, own);
    vec2 p = fract(q) - 0.5 + 0.24 * (vec2(hash(key + 3.0), hash(key + 9.0)) - 0.5);
    float turn = atan(p.y, p.x) + 6.28 * hash(key + 5.0), r = length(p), petal = 0.46 * (0.7 + 0.3 * abs(cos(turn * 2.5)));
    float edge = clamp(wide * 45.7, 0.02, 0.3);
    float one = (1.0 - smoothstep(petal - edge, petal + edge, r)) * float(hash(key) < 1.3 - 0.75 * away);
    float all = 1.0 - smoothstep(-0.1, 0.1, away - 0.5 - 0.5 * noise(vec3(at * 4.0, own)));
    float shade = 0.86 + 0.24 * hash(key + 1.0), light = 0.72 + 0.28 * clamp(vBough.x, 0.0, 1.2);
    // A Kanzan's flower is full of petals, so its middle is hardly darker.
    vec3 flower = mix(is(16.0) || is(22.0) || is(23.0) ? vec3(0.88, 0.84, 0.88) : vec3(0.78, 0.42, 0.5), vec3(is(16.0) ? 1.12 : 1.0), smoothstep(0.05, 0.2, r)) * shade;
    tint = mix(flower, vec3(0.93), small) * light;
    return mix(one, all, small);
  }
  void main() {
    vec3 dx = dFdx(vPos), dy = dFdy(vPos);
    vec2 ux = dFdx(vTwig), uy = dFdy(vTwig);
    float turn = sign(ux.x * uy.y - uy.x * ux.y);
    vec3 along = normalize(dx * uy.y - dy * ux.y) * turn;
    vec3 up = normalize(dx * uy.x - dy * ux.x) * turn;
    float alpha = 1.0, through = 0.0;
    vec3 tint, slope;
    // A cherry's sprays carry flowers instead of leaves, more of them as it comes out.
    if (vLeaf > 0.5 && blooms() && fract(vBough.z * 57.3) < uBloom) {
      flowering = 1.0;
      alpha = flowers(max(length(ux), length(uy)), tint);
      #ifdef COVER
      if (alpha <= 0.0) discard;
      #else
      if (alpha < 0.5) discard;
      #endif
      slope = vec3(0.502);
      through = 0.35 * pow(max(0.0, dot(normalize(vPos - cameraPosition), uSun)), 3.0);
    } else if (vLeaf > 0.5) {
      float size = float(textureSize(uTwigs, 0).x);
      float lod = clamp(log2(size * max(length(ux), length(uy))), 0.0, log2(size / 32.0));
      vec4 twig = textureLod(uTwigs, vTwig, lod);
      // A spray seen edge on would otherwise stretch one texel into a streak.
      twig.a *= smoothstep(0.025, 0.14, abs(dot(normalize(cross(dx, dy)), normalize(cameraPosition - vPos))));
      #ifdef COVER
      float edge = clamp(fwidth(twig.a) * 0.5, 0.01, 0.4);
      alpha = smoothstep(0.5 - edge, 0.5 + edge, twig.a);
      if (alpha <= 0.0) discard;
      #else
      if (twig.a < 0.5) discard;
      #endif
      slope = textureLod(uSlopes, vTwig, lod).rgb;
      float warmth = fract(vBough.z * 7.7) * 0.65 + clamp(vBough.x - 0.45, 0.0, 1.0) * 0.35;
      vec3 tone = mix(vec3(0.89, 0.95, 1.1), vec3(1.11, 1.05, 0.9), warmth);
      tint = twig.rgb * (255.0 / 144.0) * tone * vBough.x * (0.9 + 0.2 * fract(vBough.z * 23.1));
      through = 0.72 * slope.b * vBough.x * pow(max(0.0, dot(normalize(vPos - cameraPosition), uSun)), 3.0);
    } else {
      tint = texture(uBark, vec3(vTwig, vBough.w)).rgb * (255.0 / 144.0);
      slope = texture(uBark, vec3(vTwig, vBough.w + 4.0)).rgb;
      tint *= 0.77 + 0.46 * slope.b;
    }
    float grain = treeGrain();
    if (grain < vBand.x || grain >= min(vBand.y, vTwigs)) discard;
    vec3 bent = along * (slope.r - 0.502) + up * (slope.g - 0.502);
    vec3 n = normalize(normalize(vNormal2) + bent * (vLeaf > 0.5 ? (gl_FrontFacing ? 1.5 : -1.5) : 2.2));
    if (is(13.0) && vLeaf > 0.5) through += 0.16 * pow(max(0.0, dot(n, normalize(uSun + normalize(cameraPosition - vPos)))), 16.0);
    gl_FragColor = vec4(treeColor(tint, through, n), alpha);
  }
`;

/** Keep showing one list while sorting the next. The extra tree bounds the last ring. */
export function stand(limit: number) {
  const rows = Array.from({ length: limit + 1 }, () => ({ distance: 0, x: 0, y: 0, z: 0, tall: 0, seed: 0, east: 0, south: 0, shape: 0, key: 0 }));
  return { at: new THREE.Vector3(), rows, count: 0 };
}
type Stand = ReturnType<typeof stand>;
type Spot = Stand["rows"][number];

/** Keep the farthest of the chosen trees at the root. The rest of a dense square need no storage. */
function sink(rows: Spot[], n: number) {
  let i = 0;
  const root = rows[0];
  while (2 * i + 1 < n) {
    let child = 2 * i + 1;
    if (child + 1 < n && rows[child + 1].distance > rows[child].distance) child++;
    if (rows[child].distance <= root.distance) break;
    rows[i] = rows[child];
    i = child;
  }
  rows[i] = root;
}

/** Read the instances actually planted, including the ground slope and the turn on a streamed map. */
export function* closest(grove: City["grove"], at: THREE.Vector3, next: Stand, reach: number) {
  const { rows } = next, range = reach + STEP * 2;
  next.at.copy(at);
  let n = 0, work = 0;
  for (const cell of grove.cells) {
    if (++work % 256 === 0) yield;
    if (Math.abs(cell.middle.x - next.at.x) > CELL / 2 + range || Math.abs(cell.middle.z - next.at.z) > CELL / 2 + range) continue;
    for (const mesh of cell.near) {
      const { aTree: tree, aGround: ground } = mesh.geometry.attributes;
      for (let i = 0; i < tree.count; i++) {
        if (++work % 256 === 0) yield;
        const dx = tree.getX(i) - next.at.x, dz = tree.getY(i) - next.at.z;
        if (Math.abs(dx) > range || Math.abs(dz) > range) continue;
        const dy = ground.getX(i) - next.at.y, distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (distance > range || (n === rows.length && distance >= rows[0].distance)) continue;
        const full = n === rows.length, row = rows[full ? 0 : n];
        row.distance = distance;
        row.x = tree.getX(i); row.y = ground.getX(i); row.z = tree.getY(i);
        row.tall = tree.getZ(i); row.seed = tree.getW(i);
        row.east = ground.getY(i); row.south = ground.getZ(i);
        row.shape = Math.floor(row.tall / 100) || grove.usual;
        row.key = row.shape + variantOf(row.shape, row.seed) * KINDS;
        if (full) sink(rows, n);
        else {
          let j = n++;
          while (j && rows[(j - 1) >> 1].distance < distance) {
            rows[j] = rows[(j - 1) >> 1];
            j = (j - 1) >> 1;
          }
          rows[j] = row;
        }
      }
    }
  }
  next.count = n;
  while (n > 1) {
    const far = rows[0];
    rows[0] = rows[--n]; rows[n] = far;
    sink(rows, n);
    if (!(n % 64)) yield;
  }
}

const inside = (radius: number, width: number) => radius - Math.min(width, radius * 0.22);
function target(old: number, edge: number, max: number) {
  const safe = Math.max(0, Math.min(edge, max));
  // Hold the smaller radius until two metres of room have opened up again.
  if (old && safe > old && safe < max && safe - old < 2) return old;
  return safe;
}

function add(m: Batch, row: Spot, page: number, low: number, high: number) {
  const g = m.geometry, j = g.instanceCount++;
  g.attributes.aTree.setXYZW(j, row.x, row.z, row.tall, row.seed);
  g.attributes.aGround.setXYZ(j, row.y, row.east, row.south);
  g.attributes.aBand.setXYZ(j, page, low, high);
}

/** Cumulative radii. Separate the three fade bands even as a crowd pushes them in. */
function rings(limits: typeof DESKTOP) {
  const { full, half, few, across, reach } = limits;
  const center = new THREE.Vector3(), radii = new THREE.Vector3(), aim = new THREE.Vector3();
  let moving = true;
  return {
    update(at: THREE.Vector3, dt: number, list: Stand, meshes: (Batch | undefined)[], changed: boolean, walker: THREE.Vector4) {
      const travel = center.distanceTo(at);
      if (!changed && !moving && travel <= 1) return;
      // A metre of slack keeps a step back over the line from reversing the handover.
      if (travel > 1) center.lerp(at, 1 - 0.99 / travel);
      // The nearest omitted tree can have come at most this much closer since the last sort.
      const { rows, count } = list, moved = list.at.distanceTo(center) + 0.01;
      let outer = count > few ? rows[few].distance : reach + STEP * 2;
      const middle = count > half ? rows[half].distance : outer;
      let inner = count > full ? rows[full].distance : middle;
      for (let i = 0; i < count && i < few; i++) {
        const row = rows[i];
        if (!meshes[2 * KINDS + row.shape]) { outer = row.distance; break; }
        if (!meshes[row.key]) inner = Math.min(inner, row.distance);
      }
      aim.z = count ? target(aim.z, outer - moved, reach - 1) : 0;
      aim.y = target(aim.y, middle - moved, across - 1);
      aim.x = target(aim.x, inner - moved, 44);
      // Keep the outer sweep under a second and a half, even in open country.
      const z = Math.min(aim.z, radii.z + dt * 150);
      const y = Math.max(0, Math.min(aim.y, inside(z, 14) - 0.01, radii.y + dt * 75));
      const x = Math.min(aim.x, inside(y, 9), radii.x + dt * 50);
      moving = !dt || x !== radii.x || y !== radii.y || z !== radii.z;
      radii.set(x, y, z);
      walker.set(center.x, center.y, center.z, z);
      for (let i = 0; i < meshes.length; i++) {
        const m = meshes[i];
        if (m) m.geometry.instanceCount = 0;
      }
      for (let j = 0; j < count && j < few && z > 0; j++) {
        const row = rows[j], dx = center.x - row.x, dy = center.y - row.y, dz = center.z - row.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        // Allow for rounding when the shader subtracts two map coordinates.
        if (d >= z + 0.005) continue;
        const fine = x > 0 ? 1 - THREE.MathUtils.smoothstep(d, inside(x, 5), x) : 0;
        const some = y > 0 ? 1 - THREE.MathUtils.smoothstep(d, inside(y, 9), y) : 0;
        if (fine > 0) add(meshes[row.key]!, row, 0, 0, fine);
        const m = meshes[2 * KINDS + row.shape]!;
        if (some > fine) {
          add(m, row, 0, fine, some);
          add(m, row, 1, fine, some);
        }
        if (some < 1) add(m, row, 2, some, 1);
      }
      for (let i = 0; i < meshes.length; i++) {
        const m = meshes[i];
        if (!m) continue;
        m.visible = m.geometry.instanceCount > 0;
        if (m.visible) {
          const a = m.geometry.attributes;
          a.aTree.needsUpdate = a.aGround.needsUpdate = a.aBand.needsUpdate = true;
        }
      }
    },
  };
}

export function leavesOf(city: City, renderer: THREE.WebGLRenderer, prepare: (what: THREE.Object3D) => Promise<unknown> = async () => {}) {
  const { grove, scene, skin } = city, { uWalker, uGrown } = grove, limits = city.closeUp.small ? PHONE : DESKTOP;
  const still = matchMedia("(prefers-reduced-motion: reduce)"), uWind = { value: 0 }, bands = rings(limits);
  const meshes: (Batch | undefined)[] = new Array(KINDS * 3);
  let material: THREE.ShaderMaterial | undefined, reduced: THREE.ShaderMaterial | undefined, pictures: Awaited<ReturnType<typeof twigs>> | undefined;
  let growing: ReturnType<typeof grow> | undefined, key = 0, search: ReturnType<typeof closest> | undefined;
  let gone = false, change = -1, list = stand(limits.few), next = stand(limits.few), pending = false;
  void twigs(city.closeUp.small).then(async (loaded) => {
    if (gone) return loaded.dispose();
    pictures = loaded;
    const cover = !!renderer.getContext().getContextAttributes()?.antialias;
    const settings = { vertexShader, fragmentShader, side: THREE.DoubleSide, alphaToCoverage: cover, alphaTest: 0.5,
      defines: { ...skin.defines, TWIGS: 1, ...(grove.usual === CONE && { CONIFERS: 1 }), ...(cover && { COVER: 1 }) },
      uniforms: { ...skin.uniforms, uWalker, uGrown, uWind, uTwigs: { value: loaded.sheet }, uSlopes: { value: loaded.bumps }, uBark: { value: loaded.bark } } };
    const near = new THREE.ShaderMaterial(settings), middle = new THREE.ShaderMaterial({ ...settings, defines: { ...settings.defines, MIDDLE: 1 } });
    // The simple crowns stay until the graphics chip can draw the leafy ones, or a tree would be gone for a moment.
    const sample = new THREE.BufferGeometry();
    for (const name of ["position", "normal"]) sample.setAttribute(name, new THREE.Float32BufferAttribute([], 3));
    await prepare(new THREE.Group().add(new THREE.Mesh(sample, near), new THREE.Mesh(sample, middle)));
    if (gone) { near.dispose(); middle.dispose(); return; }
    material = near;
    reduced = middle;
  }, (error) => console.warn("Trees keep their plain crowns:", error));
  function needed() {
    for (let j = 0; j < list.count && j < limits.few; j++) {
      const row = list.rows[j], mid = 2 * KINDS + row.shape;
      if (!meshes[mid]) return mid;
      if (j < limits.full && row.distance < 45 + STEP * 2 && !meshes[row.key]) return row.key;
    }
    return 0;
  }
  return {
    follow(at: THREE.Vector3, dt: number) {
      if (!material || !reduced || gone) return;
      uWind.value = still.matches ? 0 : uWind.value + dt;
      let changed = false;
      if (change !== grove.change || (!search && list.at.distanceToSquared(at) >= STEP * STEP)) {
        if (change !== grove.change) { list.count = 0; changed = true; }
        change = grove.change;
        search = closest(grove, at, next, limits.reach);
      }
      const end = search || pending ? performance.now() + 0.75 : 0;
      if (search) {
        let step;
        do { step = search.next(); } while (!step.done && performance.now() < end);
        if (step.done) {
          const last = list; list = next; next = last;
          search = undefined;
          changed = pending = true;
        }
      }
      if (!search && pending && performance.now() < end) {
        const want = needed();
        if (!want) { pending = false; growing = undefined; }
        else {
          const mid = want >= 2 * KINDS;
          if (!growing || key !== want) {
            key = want;
            growing = mid ? middle(key % KINDS) : grow(key % KINDS, Math.floor(key / KINDS));
          }
          let step;
          do { step = growing.next(); } while (!step.done && performance.now() < end);
          if (step.done) {
            const g = step.value, limit = mid ? limits.few + 2 * limits.half : limits.full;
            g.setAttribute("aTree", new THREE.InstancedBufferAttribute(new Float32Array(limit * 4), 4));
            g.setAttribute("aGround", new THREE.InstancedBufferAttribute(new Float32Array(limit * 3), 3));
            g.setAttribute("aBand", new THREE.InstancedBufferAttribute(new Float32Array(limit * 3), 3));
            const m = new THREE.Mesh(g, mid ? reduced : material);
            m.frustumCulled = false;
            // Before the simple trees, so none is colored in behind a leafy one.
            m.renderOrder = 10.5;
            meshes[key] = m;
            scene.add(m);
            growing = undefined;
            changed = true;
          }
        }
      }
      bands.update(at, dt, list, meshes, changed, uWalker.value);
    },
    dispose() {
      gone = true;
      uWalker.value.w = 0;
      for (const m of meshes) if (m) { scene.remove(m); m.geometry.dispose(); }
      growing = undefined;
      search = undefined;
      pictures?.dispose();
      reduced?.dispose();
      material?.dispose();
    },
  };
}
