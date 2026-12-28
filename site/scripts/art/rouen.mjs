// Drawing and export helpers for Rouen's landmarks.
import { box } from "./masonry.mjs";
import { cross, sub, plus, unit } from "./tools.mjs";

export const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
export const spot = (f, u, d) => {
  const [x, , z] = f.at(u, 0, d);
  return [x, -z];
};
export const beamFor = (s) => (m, a, b, w) => {
  const d = unit(sub(b, a)),
    t = unit(cross(d, Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])),
    v = cross(d, t);
  s.skin(
    m,
    [a, b].map((p) => box(-w / 2, w / 2, -w / 2, w / 2).map(([i, j]) => plus(plus(p, t, i), v, j))),
    { base: true },
  );
};

// Keep the same GLB usable in standalone viewers. The map only reads a flag
// for lit pictures. A glTF viewer also needs the picture as its emission map.
export function portable(glb, name, tile = "0561-6929") {
  const size = glb.readUInt32LE(12),
    json = JSON.parse(glb.subarray(20, 20 + size)),
    data = glb.subarray(20 + size);
  json.asset.copyright =
    name +
    " by omartineau (CC BY 4.0), OpenCities, © OpenStreetMap contributors (ODbL), IGN LiDAR HD " +
    tile +
    " (Licence Ouverte 2.0)";
  for (const material of json.materials)
    if (material.emissiveFactor) {
      material.emissiveTexture = material.pbrMetallicRoughness.baseColorTexture;
      material.emissiveFactor = [0.23, 0.23, 0.23];
    }
  for (const p of json.meshes[0].primitives) {
    const a = json.accessors[p.attributes.POSITION],
      start = 8 + json.bufferViews[a.bufferView].byteOffset;
    a.min = [Infinity, Infinity, Infinity];
    a.max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < 3 * a.count; i++) {
      const v = data.readFloatLE(start + i * 4),
        axis = i % 3;
      a.min[axis] = Math.min(a.min[axis], v);
      a.max[axis] = Math.max(a.max[axis], v);
    }
  }
  const header = glb.subarray(0, 20),
    body = Buffer.from(JSON.stringify(json)),
    padding = Buffer.alloc((4 - (body.length % 4)) % 4, 32);
  header.writeUInt32LE(body.length + padding.length, 12);
  header.writeUInt32LE(20 + body.length + padding.length + data.length, 8);
  return Buffer.concat([header, body, padding, data]);
}
