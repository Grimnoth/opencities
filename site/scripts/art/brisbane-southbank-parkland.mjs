// Roma Street Parkland. Run with node site/scripts/art/brisbane-southbank-parkland.mjs
// The lake, raised timber walks and Fern Gully Bridge are already on the map.
import { put, structure, terrain, track } from "./brisbane-southbank-kit.mjs";

const at = [-27.4627, 153.0183], ground = terrain(at);
const concrete = "concrete #c2b7a1", asphalt = "concrete #787975", iron = "metal #b7b9b4";

// OpenStreetMap way, estimated width and simplified centreline, in metres east
// and north. Bend the paths slightly around the trees planted by the viewer.
const paths = [
  ["w19792462", 2.7, [[2.9, -13.5], [3.3, -10.7], [-7, -5.5], [-15.1, 3.1], [-19.9, 13.6], [-26.8, 22.6], [-36.2, 29], [-43.7, 38.1], [-57, 45.8]]],
  ["w30335277", 3, [[-71.6, -89.7], [-83.7, -79.5], [-93.6, -67.2], [-99.9, -57.1], [-112.2, -32.7], [-120.8, -1.7], [-120.1, 18], [-112.9, 36.9], [-102.2, 48.3], [-91.1, 52.5], [-83.3, 53.6]]],
  ["w30335282", 2.8, [[18.9, 59.5], [0.9, 51.8], [-2.9, 51.5], [-19.6, 48.5], [-29.9, 51.2], [-39.2, 58.8], [-41.9, 61.5], [-53.3, 77.4], [-57.7, 88.1], [-59.7, 95.4], [-60.7, 107.1]]],
  ["w30335285", 2.5, [[-40.8, 60], [-48.4, 60.1], [-49.7, 63.6], [-51.9, 65.7], [-55.7, 65.6]]],
  ["w30335298", 2.8, [[21, -1.9], [20.7, 7.6], [16.6, 14.5], [15.6, 22], [16.7, 33.2], [18.9, 59.5]]],
  ["w30335300", 2.4, [[-20.3, 15.5], [-16.8, 16.9], [-13.6, 15], [-7.7, 9.9], [-2.5, 4.2], [3.4, -0.7], [11, -3.6], [18.9, -3.2], [33.1, 3.3], [40.8, 4.1]]],
  ["w19792451", 3, [[115, 22.9], [108.6, 24.2], [97.8, 28.9], [85.7, 39], [77.9, 40.8], [62.1, 41.2], [58.2, 42.4], [44.2, 49.5], [18.9, 59.5]]],
  ["w19792458", 3.4, [[92.2, -125.6], [77.1, -99.5], [72.4, -76], [67, -65.3], [64.1, -63.2], [60.2, -62.3], [56.7, -60.4], [44.2, -50.5], [41.8, -47.3], [36.8, -32.2], [34.4, -29.8], [18.6, -27.8]]],
  ["w19792467", 2.8, [[44.1, -50.4], [-1.1, -64.6], [-4.2, -66.8], [-12.7, -80.1]]],
  ["w30335278", 2.5, [[-20.3, -63.3], [-40, -48]]],
  ["w741577689", 2.6, [[12.7, -32.9], [7.2, -38.3], [6.8, -46], [3.9, -52.7], [-3.2, -65.3]]],
  ["w44360423", 2.8, [[47.2, -120.8], [35.5, -122.4], [31.4, -120.9], [27.1, -120.2], [11.1, -108.2], [5.5, -104.3], [3.1, -95.4], [-7.4, -88.4], [-19.9, -64], [-27, -37.5]]],
  ["w30335287", 2.8, [[33.6, -121.3], [18.1, -122.3], [2.7, -120.3], [-16.1, -115.9], [-27.1, -112.4], [-40.9, -105.4], [-51.9, -101.9], [-71.6, -89.7]]],
];

// Lake side of the long pontoon w1153085056. Leave the two fishing fingers clear.
const bank = [[-103.8,11], [-96.4,7.1], [-91.7,3.8], [-87.7,0.5], [-84.8,-2.8], [-75.1,-20.3], [-72,-25], [-69.1,-28], [-64,-30.4], [-53,-33.7], [-46.6,-37.7], [-38.8,-44.4], [-29.5,-37.3]];
const bend = [[-25.8,-35.3], [-14.6,-31.1], [-4.3,-29.2], [4.4,-29.5], [10.6,-30.8]];

function garden(far) {
  const s = structure();
  // The walks cross sharp changes of slope above the lake. Split an edge
  // only where the ground rises or dips away from its midpoint.
  const lift = far ? 0.23 : 0.095;
  function pave(color, a, b, c, depth = 0) {
    if (depth < 7) {
      let worst = lift * 0.45, cut;
      for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]]) {
        const x = (p[0] + q[0]) / 2, z = (p[2] + q[2]) / 2, h = ground(x, -z) + lift;
        const gap = Math.abs(h - (p[1] + q[1]) / 2);
        if (gap > worst) { worst = gap; cut = [p, q, r, [x, h, z]]; }
      }
      if (cut) {
        const [p, q, r, middle] = cut;
        pave(color, p, middle, r, depth + 1);
        pave(color, middle, q, r, depth + 1);
        return;
      }
    }
    s.tri(color, a, b, c);
  }
  for (const [way, width, points] of paths) {
    const line = track(points), n = Math.ceil(line.length / (far ? 9.6 : 4.2));
    const color = way === "w19792451" ? asphalt : concrete;
    const p = (i, side) => {
      const [x, y] = line.at(line.length * i / n, width * side / 2);
      return [x, ground(x, y) + lift, -y];
    };
    for (let i = 0; i < n; i++) {
      const a = p(i, -1), b = p(i + 1, -1), c = p(i + 1, 1), d = p(i, 1);
      pave(color, a, b, c);
      pave(color, a, c, d);
    }

    // Short lamps on the walks marked lit. Spacing is an estimate.
    if (far || way === "w19792462" || way === "w30335285") continue;
    for (let u = 23; u < line.length - 8; u += 37) {
      const [x,y] = line.at(u, width / 2 + 0.42), h = ground(x,y);
      s.bar("metal #565b54", [x,h-0.1,-y], [x,h+0.92,-y], 0.19);
      s.box("lamp #ffe7ba", x, -y, 0.2, 0.2, h + 0.9, h + 1.09);
    }
  }
  if (!far) for (const side of [bank, bend]) {
    const line = track(side), n = Math.ceil(line.length / 3.8);
    // The planks of this pier lie about a metre above the lake surface.
    const p = (i, z) => {
      const [x,y] = line.at(line.length * i / n);
      return [x, ground(x,y) + z, -y];
    };
    for (let i = 0; i <= n; i++) {
      s.bar(iron, p(i,0.25), p(i,2.04), 0.13);
      if (i < n) s.bar(iron, p(i,2.04), p(i+1,2.04), 0.11);
    }
  }
  return s;
}

await put("brisbane-southbank-parkland", garden, {
  at, building: "w703310650", id: "roma-street-parkland", name: "Roma Street Parkland",
  land: true, hollow: true, open: true, terrainFit: true,
  notes: "The paths and lake edge follow OpenStreetMap, with small bends around trees. The path widths, handrail and lights are estimates."
});
