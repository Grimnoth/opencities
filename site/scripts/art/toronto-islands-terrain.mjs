// Terrain placement for Toronto's airport pavement and island gardens.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { clipBox } from "../../../packages/opencities/src/builder/shapes.mjs";
import { glb, shape } from "./tools.mjs";

export const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const difference = (a, b) => [b[0] - a[0], b[1] - a[1]];
const cross = ([x, y], [u, v]) => x * v - y * u;
const signed = ([a, b, c]) => cross(difference(a, b), difference(a, c));

/** The part of a flat shape on one side of a line. */
function cut(ring, position) {
  const out = [];
  ring.forEach((point, index) => {
    const next = ring[(index + 1) % ring.length], a = position(point), b = position(next);
    if (a >= 0) out.push(point);
    if ((a >= 0) !== (b >= 0)) out.push(point.map((v, axis) => v + (next[axis] - v) * a / (a - b)));
  });
  return out;
}

export function landscape(folder) {
  const place = read(join(folder, "place.json")), { hills } = read(join(folder, "scene.json"));
  const { half, across, steps } = hills, cell = 2 * half / (across - 1);
  let total = 0;
  const heights = Float32Array.from(steps, (step) => (total += step) / 10);
  const p = project(place.center), soft = groundFrom(hills);
  const to = (point) => p.exact(point).map((value) => value / 2);
  const spot = ([east, north]) => {
    const { lat, lon } = p.from([east * 2, north * 2]);
    return [lat, lon].map((value) => Math.round(value * 1e6) / 1e6);
  };
  const col = (x) => (x + half) / cell, row = (y) => (half - y) / cell;
  const ground = ([x, y]) => {
    const c = col(x), r = row(y), i = Math.floor(c), j = Math.floor(r), u = c - i, v = r - j;
    const k = j * across + i, a = heights[k], b = heights[k + 1], d = heights[k + across], e = heights[k + across + 1];
    return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
  };

  /** Break a flat shape where the terrain's triangles meet. */
  function onGround(ring) {
    const faces = ShapeUtils.triangulateShape(ring.map((point) => new Vector2(...point)), []);
    const pieces = [];
    for (const face of faces) {
      const triangle = face.map((i) => ring[i]), cols = triangle.map(([x]) => col(x)), rows = triangle.map(([, y]) => row(y));
      for (let j = Math.floor(Math.min(...rows)); j <= Math.floor(Math.max(...rows)); j++) {
        const north = half - j * cell;
        for (let i = Math.floor(Math.min(...cols)); i <= Math.floor(Math.max(...cols)); i++) {
          const west = i * cell - half, inside = clipBox(triangle, [west, north - cell, west + cell, north]);
          if (!inside) continue;
          const diagonal = ([x, y]) => x - west + north - y - cell;
          for (const side of [cut(inside, diagonal), cut(inside, (q) => -diagonal(q))]) {
            for (let k = 1; k + 1 < side.length; k++) {
              const piece = [side[0], side[k], side[k + 1]], direction = signed(piece);
              if (Math.abs(direction) < 0.001) continue;
              pieces.push(direction < 0 ? piece.toReversed() : piece);
            }
          }
        }
      }
    }
    return pieces;
  }

  return { ground, spot, to, model(at, box) {
    const origin = to({ lat: at[0], lon: at[1] }), foot = Math.round(soft(origin.map((v) => v * 2)) * 10) / 10;
    const art = shape();
    const vertex = ([x, y], up) => [x - origin[0], up - foot, origin[1] - y];
    // The landmark loader buries its lowest 0.3 m. Keep the draped top clear of those foundation vertices.
    const pavingUp = (point, rise) => Math.max(foot + 0.4, ground(point)) + rise;
    const paving = (material, ring, rise) => {
      const clipped = box ? clipBox(ring, box) : ring;
      if (!clipped || clipped.length < 3) return;
      for (const piece of onGround(clipped)) art.tri(material, ...piece.map((p) => vertex(p, pavingUp(p, rise))));
    };
    return { art, vertex, paving, pavingUp };
  } };
}

export function strip(a, b, width) {
  const [dx, dy] = difference(a, b), length = Math.hypot(dx, dy);
  if (length < 0.001) return [];
  const x = dy * width / (2 * length), y = -dx * width / (2 * length);
  return [[a[0] - x, a[1] - y], [b[0] - x, b[1] - y], [b[0] + x, b[1] + y], [a[0] + x, a[1] + y]];
}

export async function writeArt(folder, model, mesh, nearMesh) {
  const { soup } = await readGlb(glb(mesh)), { corners, faces } = await lightShape(soup);
  if (!faces.length) throw new Error("Nothing to draw for " + model.id);
  mkdirSync(join(folder, "models"), { recursive: true });
  saveModel(folder, { ...model, by: "gdilla", license: "ODbL-1.0", ...(nearMesh && { near: true }), corners, faces });
  if (nearMesh) {
    const { soup: detail, ...pictures } = await readGlb(glb(nearMesh));
    const { full, small } = await packNear(detail, pictures);
    mkdirSync(join(folder, "near"), { recursive: true });
    writeFileSync(join(folder, "near", model.id + ".bin"), full);
    writeFileSync(join(folder, "near", model.id + "-small.bin"), small);
  }
  console.log(model.name + ": " + faces.reduce((n, face) => n + (face.length - 2) / 3, 0) + " triangles");
}
