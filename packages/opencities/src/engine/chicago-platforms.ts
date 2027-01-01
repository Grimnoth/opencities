import * as THREE from "three";
import { platformSigns, POST, type PlatformSign } from "./chicago-stations.ts";
import { drawChicagoPlatform } from "./explore/signs/chicago-platform.js";
import type { Rails } from "./rails.ts";

// Estimated 8:1 name panels, with the bottom above a pedestrian's head.
const WIDTH = 2.4, HEIGHT = 0.3, CLEAR = 2.1;
const W = 384, H = 48, GAP = 4, COLUMNS = 4;

/** Both faces and all platforms with the same service share one cell. */
async function atlas(signs: PlatformSign[], rest: () => Promise<void>, closed: () => boolean) {
  const cells = new Map<string, number>();
  const labels: PlatformSign[] = [];
  const slots = signs.map((sign) => {
    const key = [sign.name, ...sign.lines].join("|");
    if (!cells.has(key)) cells.set(key, labels.push(sign) - 1);
    return cells.get(key)!;
  });
  const sheet = document.createElement("canvas");
  sheet.width = COLUMNS * (W + 2 * GAP);
  sheet.height = Math.ceil(labels.length / COLUMNS) * (H + 2 * GAP) + 16;
  const ctx = sheet.getContext("2d");
  if (!ctx) return;
  // Reserve a strip of the same sheet for the metal posts and edges.
  ctx.fillStyle = "#687477";
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  const faces: { u: number; v: number }[] = [];
  let since = performance.now();
  for (const [i, { name, lines }] of labels.entries()) {
    // Cold font measurements can be slow. Draw at most one row per turn.
    if (i && (i % COLUMNS === 0 || performance.now() - since > 12)) {
      await rest();
      if (closed()) return;
      since = performance.now();
    }
    const x = (i % COLUMNS) * (W + 2 * GAP) + GAP, y = Math.floor(i / COLUMNS) * (H + 2 * GAP) + GAP;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    drawChicagoPlatform(ctx, name, lines, W, H);
    ctx.restore();
    faces.push({ u: x / sheet.width, v: 1 - (y + H) / sheet.height });
  }
  const texture = new THREE.CanvasTexture(sheet);
  texture.anisotropy = 4;
  return { texture, slots: slots.map((i) => faces[i]), width: W / sheet.width, height: H / sheet.height, metal: 8 / sheet.height };
}

/** All the boards and their mounts in one draw call, only on Chicago's visible CTA platforms. */
export async function chicagoPlatforms(data: Rails, center: [number, number], rest: () => Promise<void>, closed = () => false) {
  const group = new THREE.Group();
  const signs = typeof document === "undefined" ? [] : platformSigns(data, center);
  const sheet = signs.length ? await atlas(signs, rest, closed) : undefined;
  if (!sheet) return { group, dispose() { group.removeFromParent(); } };

  const unit = new THREE.BoxGeometry(), { position, normal, uv } = unit.attributes;
  const points: number[] = [], coords: number[] = [], indices: number[] = [];
  signs.forEach(({ x, z, dx, dz, left, right }, i) => {
    const bottom = Math.max(left, right) + CLEAR, cell = sheet.slots[i];
    const box = (along: number, base: number, top: number, width: number, depth: number, board = false) => {
      const start = points.length / 3;
      for (let j = 0; j < position.count; j++) {
        const a = along + position.getX(j) * width, b = position.getZ(j) * depth;
        points.push(x + dx * a - dz * b, base + (0.5 + position.getY(j)) * (top - base), z + dz * a + dx * b);
        // BoxGeometry reverses the back's U axis so the name is legible from either side.
        if (board && normal.getZ(j)) coords.push(cell.u + uv.getX(j) * sheet.width, cell.v + uv.getY(j) * sheet.height);
        else coords.push(0.5, sheet.metal);
      }
      for (const index of unit.index!.array) indices.push(start + index);
    };
    box(-POST, left, bottom, 0.075, 0.075);
    box(POST, right, bottom, 0.075, 0.075);
    box(0, bottom, bottom + HEIGHT, WIDTH, 0.08, true);
  });
  unit.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(coords, 2));
  geometry.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({ map: sheet.texture });
  group.add(new THREE.Mesh(geometry, material));
  return { group, dispose() { group.removeFromParent(); geometry.dispose(); material.dispose(); sheet.texture.dispose(); } };
}
