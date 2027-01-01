// node --experimental-strip-types packages/opencities/tests/crowns.mjs
// Surface lighting adapted from Jetpack City, Copyright (c) 2026 dannomayernotabot, MIT (see DATA-LICENSE.md).
// The same tree at each level. Count leaves inside the plain crown, not inside a box or just where the twigs reached.
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as THREE from "three";
import { treeGeometry } from "../src/engine/detail.ts";
import { leafy, variantOf } from "../src/engine/explore/leaves.ts";
import { levelsOf } from "../src/engine/explore/twigs.ts";
import { HOURS } from "../src/engine/light.ts";
import { BANYAN, BOTTLEBRUSH, CHERRY, CONE, EVERGREEN, KANZAN, LIVEOAK, OLIVE, OPEN, PALM, PARASOL, RED, ROUND, SHAPES, SLENDER, SPREADING, STRAWBERRY, UMBRELLA } from "../src/engine/tree-shapes.mjs";

const { sun, beam } = HOURS.afternoon, light = new THREE.Vector3(...sun).normalize();
const sky = [166, 206, 238], mix = (a, b, t) => a + (b - a) * t;
const fract = (n) => n - Math.floor(n);
export async function sheet(small = false) {
  const load = (name) => sharp(fileURLToPath(new URL(`../../../site/public/drive/${name}${small ? "-small" : ""}.webp`, import.meta.url))).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const [color, normal, bark] = await Promise.all(["leaves", "leaves-n", "bark"].map(load));
  const size = color.info.width, part = bark.info.width;
  function mips(data, width) {
    const list = [{ data, width }];
    while (width > 1) {
      width /= 2;
      const small = new Uint8Array(width * width * 4), step = width * 8;
      for (let i = 0; i < small.length; i++) {
        const j = (i >> 2) * 8 + Math.floor(i / 4 / width) * step + i % 4;
        small[i] = Math.round((data[j] + data[j + 4] + data[j + step] + data[j + step + 4]) / 4);
      }
      list.push({ data: small, width });
      data = small;
    }
    return list;
  }
  return {
    color: await levelsOf(color.data, size), normal: mips(normal.data, size),
    bark: Array.from({ length: 8 }, (_, i) => mips(bark.data.subarray(i * part * part * 4, (i + 1) * part * part * 4), part)),
  };
}

/** Sample the same mip chain, including the colors that bleed out into the gaps. */
function sample({ data, width }, u, v, channel) {
  const x = u * width - 0.5, y = v * width - 0.5, i = Math.floor(x), j = Math.floor(y);
  const left = (i & (width - 1)) * 4 + channel, right = ((i + 1) & (width - 1)) * 4 + channel;
  const top = (j & (width - 1)) * width * 4, bottom = ((j + 1) & (width - 1)) * width * 4;
  return mix(mix(data[top + left], data[top + right], x - i), mix(data[bottom + left], data[bottom + right], x - i), y - j);
}

function texel(list, lod, u, v, k) {
  const l = Math.floor(lod);
  return mix(sample(list[l], u, v, k), sample(list[Math.min(l + 1, list.length - 1)], u, v, k), lod - l);
}

/** `green` before lighting in treeColor. */
function green(shape, seed) {
  const c = [0.22 + 0.12 * seed, 0.28 + 0.09 * seed, 0.15 + 0.06 * seed];
  if (shape === RED) return [0.27 + 0.09 * seed, 0.12 + 0.04 * seed, 0.14 + 0.04 * seed];
  if (shape === OPEN) return c.map((v, i) => mix(v, [0.37, 0.42, 0.34][i], 0.75));
  if (shape === OLIVE) return c.map((v, i) => mix(v, [0.43, 0.46, 0.38][i], 0.75));
  if (shape === BOTTLEBRUSH) return c.map((v, i) => mix(v * [0.86, 0.93, 0.92][i], [0.62, 0.10, 0.11][i], 0.06));
  const tint = [null, null, [0.72, 0.84, 0.92], [1.02, 1.08, 0.88], [0.70, 0.82, 0.80], [1.22, 1.20, 1.02], [1.20, 1.16, 0.96], [0.74, 0.92, 0.72], [1.20, 1.28, 0.88], null, null, [1.09, 1.23, 0.89], [0.56, 0.72, 0.69], [0.78, 0.99, 0.78], [0.76, 0.85, 0.73], null, null, [0.62, 0.75, 0.66], null, null, [1.10, 1.20, 0.92], [0.74, 0.88, 0.66], [1.20, 1.28, 0.88], [1.20, 1.28, 0.88]][shape];
  return tint ? c.map((v, i) => v * tint[i]) : c;
}

function wood(shape) {
  if (shape === PALM) return [0.45, 0.4, 0.33];
  if (shape === SLENDER) return [0.68, 0.67, 0.64];
  if (shape === SPREADING) return [0.55, 0.53, 0.42];
  if (shape === OPEN) return [0.70, 0.64, 0.56];
  if (shape === PARASOL) return [0.42, 0.29, 0.22];
  if (shape === BANYAN) return [0.49, 0.44, 0.38];
  if (shape === CHERRY || shape === KANZAN) return [0.20, 0.16, 0.15];
  if (shape === EVERGREEN) return [0.45, 0.42, 0.38];
  if (shape === OLIVE) return [0.45, 0.42, 0.37];
  if (shape === STRAWBERRY) return [0.60, 0.27, 0.17];
  return [0.34, 0.29, 0.24];
}

export const coniferForm = (seed) => Math.floor(fract(Math.fround(Math.fround(seed) * 19)) * 4);

/** The vertex shaders move the entire whorl, including the wood inside it. */
function whorl(p, n, twig, form, seed, root, cards, leaf) {
  if (root > 0) {
    const t = THREE.MathUtils.clamp((root - 0.12) / 0.88, 0, 1), reach = Math.hypot(p.x, p.z);
    let lift = (fract(seed * 31.3) - 0.5) * 0.08, wide = 1;
    if (form === 0) {
      if (cards) {
        p.y = mix(root, p.y, 0.72) + 1.15 * reach * reach;
        p.x *= 0.88; p.z *= 0.88;
        if (leaf) {
          const u = (fract(twig.u * 4) - 0.0625) / 0.875;
          p.addScaledVector(new THREE.Vector3(n.x, 0, n.z).normalize(), (1 - u) * (1 - root) * 0.066);
          if (twig.v > 0.75) twig.u += 0.5;
          n.y -= 0.14; n.normalize();
        }
      }
      lift += 0.30 + 0.31 * t;
      wide = 0.79 + t * (1.85 + 0.6 * t);
    } else if (form === 1) {
      if (cards) {
        p.y -= reach * 0.22;
        if (leaf) {
          p.x *= 0.93 + 0.18 * root; p.z *= 0.93 + 0.18 * root;
          if (twig.v < 0.75) { twig.u = (1 + fract(twig.u * 4)) / 4; twig.v = (3 + fract(twig.v * 4)) / 4; }
        }
      }
      lift += 0.025;
      wide = 0.77 + 0.12 * t;
    } else if (form === 2) { lift += 0.12; if (cards) wide = 1.04; }
    else { lift = -0.087 + 0.32 * lift; wide = 1.11 - 0.16 * t; }
    p.x *= wide; p.z *= wide;
    p.y = THREE.MathUtils.clamp(p.y + lift * (1 - root), 0.01, 1);
  }
  if (cards && !leaf && form === 1) { twig.layer = 1; twig.v *= 0.5; }
  p.x += (fract(seed * 7.1) - 0.5) * 0.09 * p.y;
}

export function compare(shape, levels, seed = 0.137, tall = 12, size = 320, distance = 15, level = 0, view) {
  const angle = seed * 43, wide = 0.85 + 0.4 * (seed * 17.3 % 1), color = green(view?.usual ? 0 : shape, seed * 91.7 % 1);
  if (shape === CONE) for (let k = 0; k < 3; k++) color[k] *= mix([0.89, 0.94, 1.02][k], [1.12, 1.06, 0.97][k], fract(seed * 91.7));
  if (shape <= ROUND) for (let k = 0; k < 3; k++) color[k] *= mix([0.70, 0.87, 0.92][k], [1.30, 1.17, 0.84][k], fract(fract(seed * 91.7) * 7.3));
  const form = shape === CONE ? coniferForm(seed) : -1;
  const camera = new THREE.PerspectiveCamera(), bark = form === 0 ? [0.52, 0.31, 0.18] : form === 1 ? [0.45, 0.265, 0.17] : wood(shape);
  camera.position.set(-(view?.x ?? 0), 1.65, distance);
  const across = THREE.MathUtils.smoothstep(camera.position.length(), 15, 42);
  if (view) camera.rotation.x = view.pitch;
  else camera.lookAt(0, distance === 6 && (shape === PALM || shape === PARASOL) ? tall * 0.72 : tall / 2, 0);
  camera.updateMatrixWorld();
  const scale = view?.scale ?? (distance === 6 ? size * 0.86 : size * (distance >= 30 ? 2.2 : 1) / (tall / 12) / (shape === UMBRELLA || shape === LIVEOAK ? 2.25 : shape === BANYAN ? 1.65 : 1.06));
  const height = view?.height ?? size;
  const draw = (g, cards) => {
    const { position, normal, aLeaf, aOffset, aBough, uv } = g.attributes, index = g.index?.array;
    const pixels = view?.pixels ?? new Uint8ClampedArray(size * height * 3), depth = view?.depth ?? new Float32Array(size * height), leaves = view ? null : new Float32Array(size * size);
    if (!view) for (let i = 0; i < pixels.length; i += 3) pixels.set(sky, i);
    const points = Array.from({ length: view?.far && !cards ? aLeaf.array.indexOf(0) : position.count }, (_, i) => {
      const p = new THREE.Vector3().fromBufferAttribute(position, i), n = new THREE.Vector3().fromBufferAttribute(normal, i);
      const off = cards ? new THREE.Vector3().fromBufferAttribute(aOffset, i) : new THREE.Vector3();
      if (cards && aLeaf.getX(i) && (shape === UMBRELLA || shape === LIVEOAK || shape === BANYAN)) {
        n.y += level ? -(1 - across) * 0.29 : across * (shape === UMBRELLA ? 0.2 : 0.32);
        n.normalize();
      }
      p.add(off);
      const spray = shape === CONE && !cards ? THREE.MathUtils.smoothstep(Math.hypot(p.x, p.z) / Math.max(0.14, 1 - p.y), 0.16, 0.27) : 0;
      const leaf = aLeaf.getX(i), twig = { u: cards ? uv.getX(i) : 0, v: cards ? uv.getY(i) : 0, layer: aBough?.getW(i) };
      if (form >= 0) {
        const root = cards ? (leaf ? -1 - twig.layer : aBough.getX(i)) : leaf ? p.y : 0;
        whorl(p, n, twig, form, seed, root, cards, leaf);
      }
      const up = p.y;
      const own = shape <= ROUND ? mix(1, mix(0.74, 1.26, fract(seed * 23.7)) * (1 + mix(-1, 1, fract(seed * 57.1)) * (p.y - 0.62)), THREE.MathUtils.smoothstep(p.y, 0.1, 0.3)) : 1;
      p.multiply(new THREE.Vector3(wide * own, 1, wide * own)).multiplyScalar(tall);
      p.applyAxisAngle(THREE.Object3D.DEFAULT_UP, -angle);
      n.applyAxisAngle(THREE.Object3D.DEFAULT_UP, -angle);
      const q = p.clone().applyMatrix4(camera.matrixWorldInverse);
      const w = -1 / q.z;
      return { x: size / 2 + q.x * w * scale, y: height / 2 - q.y * w * scale, w, n, up, p, ...twig,
        leaf, spray, light: aBough?.getX(i) * (form === 1 ? 1.02 : 1), beat: aBough?.getZ(i) };
    });
    const n = new THREE.Vector3(), eye = new THREE.Vector3(), half = new THREE.Vector3(), along = new THREE.Vector3(), up = new THREE.Vector3(), face = new THREE.Vector3();
    const tint = [1, 1, 1];
    for (let f = 0; f < (index?.length ?? points.length); f += 3) {
      const a = points[index ? index[f] : f], b = points[index ? index[f + 1] : f + 1], c = points[index ? index[f + 2] : f + 2];
      const bx = b.x - a.x, by = b.y - a.y, cx = c.x - a.x, cy = c.y - a.y, det = bx * cy - cx * by;
      if (Math.abs(det) < 1e-7 || a.w <= 0 || b.w <= 0 || c.w <= 0) continue;
      if (view && !cards && det > 0) continue;
      const minX = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x))), maxX = Math.min(size - 1, Math.floor(Math.max(a.x, b.x, c.x)));
      const minY = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y))), maxY = Math.min(height - 1, Math.floor(Math.max(a.y, b.y, c.y)));
      const paint = a.leaf ? color : bark;
      const base = a.leaf ? levels.color : levels.bark[a.layer], slopes = a.leaf ? levels.normal : levels.bark[a.layer + 4];
      if (cards) {
        const ab = b.p.clone().sub(a.p), ac = c.p.clone().sub(a.p);
        face.crossVectors(ab, ac).normalize();
        const turn = Math.sign((b.u - a.u) * (c.v - a.v) - (c.u - a.u) * (b.v - a.v));
        along.copy(ab).multiplyScalar(c.v - a.v).addScaledVector(ac, a.v - b.v).normalize().multiplyScalar(turn);
        up.copy(ab).multiplyScalar(c.u - a.u).addScaledVector(ac, a.u - b.u).normalize().multiplyScalar(turn);
      }
      const slopeScale = a.leaf ? (det < 0 ? 1.5 : -1.5) : 2.2;
      const step = (key, x, y) => ((b[key] * b.w - a[key] * a.w) * x - (c[key] * c.w - a[key] * a.w) * y) / det;
      const wx = ((b.w - a.w) * cy - (c.w - a.w) * by) / det, wy = ((c.w - a.w) * bx - (b.w - a.w) * cx) / det;
      const ux = step("u", cy, by), uy = step("u", -cx, -bx), vx = step("v", cy, by), vy = step("v", -cx, -bx);
      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const i = y * size + x, s = ((x - a.x) * cy - (y - a.y) * cx) / det, t = ((y - a.y) * bx - (x - a.x) * by) / det;
        if (s < 0 || t < 0 || s + t > 1) continue;
        const w = a.w * (1 - s - t) + b.w * s + c.w * t;
        if (w <= depth[i]) continue;
        const l = (1 - s - t) * a.w / w, m = s * b.w / w, r = t * c.w / w;
        n.copy(a.n).multiplyScalar(l).addScaledVector(b.n, m).addScaledVector(c.n, r).normalize();
        let through = 0;
        if (cards) {
          const u = a.u * l + b.u * m + c.u * r, v = a.v * l + b.v * m + c.v * r;
          const step = Math.max(Math.hypot(ux - u * wx, vx - v * wx), Math.hypot(uy - u * wy, vy - v * wy)) / w;
          const lod = Math.min(base.length - (a.leaf ? 6 : 1), Math.max(0, Math.log2(base[0].width * step)));
          if (a.leaf) {
            eye.set(size / 2 - x, y - height / 2, scale).normalize().applyQuaternion(camera.quaternion);
            if (texel(base, lod, u, v, 3) * THREE.MathUtils.smoothstep(Math.abs(face.dot(eye)), 0.025, 0.14) < 127.5) continue;
          }
          const slope = (k) => texel(slopes, lod, u, v, k) / 255;
          n.addScaledVector(along, (slope(0) - 0.502) * slopeScale).addScaledVector(up, (slope(1) - 0.502) * slopeScale).normalize();
          const open = l * a.light + m * b.light + r * c.light, thin = slope(2);
          const warmth = fract(a.beat * 7.7) * 0.65 + THREE.MathUtils.clamp(open - 0.45, 0, 1) * 0.35;
          for (let k = 0; k < 3; k++) {
            const tone = mix([0.89, 0.95, 1.1][k], [1.11, 1.05, 0.9][k], warmth);
            tint[k] = texel(base, lod, u, v, k) / 144 * (a.leaf ? tone * open * (0.9 + 0.2 * fract(a.beat * 23.1)) : 0.77 + 0.46 * thin);
          }
          if (a.leaf) {
            through = 0.72 * thin * open * Math.max(0, -eye.dot(light)) ** 3;
            if (shape === BANYAN) through += 0.16 * Math.max(0, n.dot(half.copy(light).add(eye).normalize())) ** 16;
          }
        }
        const spray = l * a.spray + m * b.spray + r * c.spray;
        let grain = 1;
        if (view && (a.leaf || form === 0)) {
          eye.set(size / 2 - x, y - height / 2, scale).normalize().applyQuaternion(camera.quaternion);
          grain = view.grain(x, y, w, n, eye, cards, spray, a.leaf, form, a.up * l + b.up * m + c.up * r);
          if (!grain) continue;
        }
        if (!cards && a.leaf && shape === CONE) grain *= (form === 0 ? 0.89 : form === 2 ? 0.82 : 0.77) + 0.32 * spray;
        depth[i] = w;
        if (leaves) leaves[i] = a.leaf ? tint[1] : 0;
        // Clear afternoon, with the shader's clump noise at its mean.
        const sun = (Math.max(n.dot(light) * 0.75 + 0.25, 0) + through) * 0.72, rise = 0.62 + 0.43 * THREE.MathUtils.smoothstep(a.up * l + b.up * m + c.up * r, 0.25, 0.85);
        for (let k = 0; k < 3; k++) pixels[i * 3 + k] = 255 * paint[k] * tint[k] * grain * rise * ([0.57, 0.61, 0.685][k] + (k === 2 ? 0.065 : 0.07) * n.y + beam[k] * sun);
      }
    }
    g.dispose();
    return { pixels, leaves, triangles: (index?.length ?? points.length) / 3 };
  };
  if (view) return view.plain ? draw(treeGeometry(!view.far, shape), false) : draw(leafy(shape, level ? 0 : variantOf(shape, seed), level), true);
  const plain = draw(treeGeometry(true, shape || ROUND), false), near = draw(leafy(shape, level ? 0 : variantOf(shape || ROUND, seed), level), true);
  let crown = 0, hits = 0, total = 0, gain = 0;
  let left = size, right = 0, first = size, last = 0;
  const plainRGB = [0, 0, 0], nearRGB = [0, 0, 0];
  for (let i = 0; i < plain.leaves.length; i++) {
    if (plain.leaves[i]) {
      crown++; if (near.leaves[i]) hits++;
      left = Math.min(left, i % size); right = Math.max(right, i % size);
    }
    if (near.leaves[i]) {
      total++; gain += near.leaves[i];
      first = Math.min(first, i % size); last = Math.max(last, i % size);
    }
    for (let k = 0; k < 3; k++) {
      if (plain.leaves[i]) plainRGB[k] += plain.pixels[i * 3 + k];
      if (near.leaves[i]) nearRGB[k] += near.pixels[i * 3 + k];
    }
  }
  return { plain: plain.pixels, near: near.pixels, triangles: near.triangles, width: (last - first + 1) / (right - left + 1), share: hits / crown, gain: gain / total, lit: nearRGB.map((v, i) => v / total / (plainRGB[i] / crown)) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const levels = await sheet(), size = 420, width = size * 8, height = (size + 38) * 8, tiles = [];
  for (const [i, name] of SHAPES.entries()) {
    const seed = i === ROUND ? 0.135 : 0.137;
    const { plain, near, share, gain, lit, triangles } = compare(i, levels, seed, 12, size);
    const close = compare(i, levels, seed, 12, size, 6);
    const label = `${name}   ${triangles} triangles    15 m: plain / leafy ${(100 * share).toFixed(1)}%    6 m: plain / leafy ${(100 * close.share).toFixed(1)}%    ${(100 * gain).toFixed(1)}% of base color`;
    console.log(label, "  lit RGB ratios:", lit.map((n) => n.toFixed(3)).join(" "));
    const left = (i % 2) * size * 4, top = Math.floor(i / 2) * (size + 38);
    tiles.push({ input: Buffer.from(`<svg width="${size * 4}" height="38"><text x="14" y="26" fill="white" font-family="sans-serif" font-size="20">${label}</text></svg>`), left, top });
    for (const [j, pixels] of [plain, near, close.plain, close.near].entries()) tiles.push({ input: Buffer.from(pixels), raw: { width: size, height: size, channels: 3 }, top: top + 38, left: left + j * size });
  }
  mkdirSync(".cache", { recursive: true });
  await sharp({ create: { width, height, channels: 3, background: "#203340" } }).composite(tiles).png().toFile(".cache/crowns.png");
  await street(levels);
}

export async function street(levels) {
  const size = 240, width = size * 12, height = SHAPES.length * (size + 26), tiles = [];
  for (const [shape, name] of SHAPES.entries()) {
    const top = shape * (size + 26), seed = shape === ROUND ? 0.135 : 0.137;
    for (const [i, distance] of [30, 60, 120].entries()) {
      const views = [0, 1, 2].map((level) => compare(shape, levels, seed, 12, size, distance, level));
      const shares = views.map((v) => (100 * v.share).toFixed(1)).join(" / ");
      const label = `${name}    ${distance} m     plain / full / half / few     ${shares}%`;
      console.log(label, " triangles", views.map((v) => v.triangles).join("/"), "lit", views.map((v) => v.lit[1].toFixed(2)).join("/"));
      const left = i * size * 4;
      tiles.push({ input: Buffer.from(`<svg width="${size * 4}" height="26"><text x="10" y="19" fill="white" font-family="sans-serif" font-size="16">${label}</text></svg>`), left, top });
      for (const [j, pixels] of [views[0].plain, ...views.map((v) => v.near)].entries()) {
        tiles.push({ input: Buffer.from(pixels), raw: { width: size, height: size, channels: 3 }, top: top + 26, left: left + j * size });
      }
    }
  }
  await sharp({ create: { width, height, channels: 3, background: "#203340" } }).composite(tiles).png().toFile(".cache/middle.png");
}
