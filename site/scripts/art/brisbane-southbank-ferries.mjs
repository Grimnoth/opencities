// Run with node site/scripts/art/brisbane-southbank-ferries.mjs [terminal node IDs]
// Generic pontoon equipment and three plain, two-hulled ferries. No signs or liveries.
import { writeFileSync } from "node:fs";
import { rect, round } from "./tools.mjs";
import { folder, put, read, structure, terrain, track } from "./brisbane-southbank-kit.mjs";
const white = "paint #eeeee9", blue = "paint #186390", hull = "paint #123e68", glass = "paint #273f4a";
const iron = "metal #919b9e", black = "metal #354144", deck = "concrete #bcb4a3", light = "lamp #fff4d8";
const only = process.argv.slice(2);

// Node, terminal, spot, centre of deck in metres from the stop, heading from east,
// deck length, beam, freeboard, side of the berthed boat, access ramp where missing.
const stops = [
  ["n79368403", "North Quay", [-27.472723, 153.022454], 9, -7, -56, 33, 5.4, 1.4, -1],
  ["n307020191", "South Bank", [-27.475848, 153.022330], -4, -4, -61, 41, 10.8, 0.95, 1, [[-26,-15],[-8,-6]]],
  ["n130077045", "Riverside", [-27.46688, 153.031343], -6.3, -14, 75.6, 49, 5.3, 1.4, -1],
  ["n3658298694", "QUT Gardens Point", [-27.478506, 153.026209], -1.5, 4.3, -51, 37, 6.3, 0.5, 0],
  ["n130077279", "New Farm Park", [-27.471729, 153.052588], 0, 0, 35.5, 26, 5.5, 0.62, 0],
  ["n643028695", "Howard Smith Wharves", [-27.463247, 153.037542], 1.6, 1.7, -43.1, 30, 4.6, 1.4, 0],
  // w214315845, w214315842 and w506310098, on the reach around New Farm.
  ["n7880377178", "Bulimba", [-27.4506938, 153.0521172], 3.48, -1.69, 101.4, 24.5, 5.65, 0.6, 0],
  ["n170839327", "Hawthorne", [-27.4611672, 153.0530886], 2.68, 2.26, 97.5, 25.6, 5.5, 0.58, 0, [[53,0.4],[4.6,0.6]]],
  ["n4960820062", "Teneriffe", [-27.4518376, 153.0494784], -2.44, -1, 116.2, 21.6, 5.35, 0.6, 0],
  // w214305076, w325148048, w456714066 and w569088328.
  ["n79370280", "Regatta", [-27.4832774, 152.9969348], -5.5, -3.5, 63.7, 26.5, 6.1, 0.59, 0, [[-37.1,18.2],[-2.8,7.3]]],
  ["n4540674292", "Milton", [-27.4736218, 153.0056308], -12.08, -7.14, 39.9, 35.5, 5.6, 0.61, 0, [[-30,21],[-24,16.3]]],
  ["n356280554", "UQ St Lucia", [-27.4967418, 153.0195876], -2.3, -4.85, 114.8, 30, 6.4, 1.4, 0],
  ["n4974704278", "West End", [-27.4904067, 153.0032262], -1.55, 2.85, -0.4, 18.4, 5.65, 0.5, 0],
  // w566447534 and w318655544 at Hamilton.
  ["n170910504", "Bretts Wharf", [-27.4402911, 153.0641099], 0.4, 4.14, -7, 21.3, 7.6, 0.61, 0, [[25,31],[2.8,6.5]]],
  ["n170908655", "Northshore Hamilton", [-27.4454806, 153.0837895], 0.5, 3.1, -14.6, 21.3, 5.4, 1.4, 0],
  // w48019064 and w569060228 have the shape of a pier in the water but no raised deck.
  ["n262618811", "Guyatt Park", [-27.4923077, 153.0021812], 0, -8.2, 0, 27, 15.8, 0.94, 0, [[-18,-32],[-11,-15]]],
  ["n356611414", "Holman Street", [-27.465684, 153.0334817], 1.5, -6.7, 73, 30.6, 8.5, 0.62, 0, [[40,-8],[5,2]]],
  // At w569138363 and w30263624 the old access is still visible.
  // Pontoon locations checked against Brisbane City Council, Ferry Terminal locations (CC BY 4.0).
  // https://data.brisbane.qld.gov.au/explore/dataset/ferry-terminals/
  ["n100929708", "Mowbray Park", [-27.4772631, 153.0432673], 11.3, -7.1, -29.5, 34.3, 12, 1.26, 0],
  ["n356610332", "Dockside", [-27.4724457, 153.0390447], 14.6, 6.5, -69, 27.6, 7.9, 0.62, 0, [[-18,-6],[12,5.4]]]
];

// A bevel at each bow and a low cabin set back from the ends of the two hulls.
function boat(s, z, water, far) {
  const p = (x, y, d) => [x, water + y, z + d];
  for (const side of [-1, 1]) {
    const end = (y, w, l) => [[-l, w], [l - 4.2, w], [l, 0.12], [l, -0.12], [l - 4.2, -w], [-l, -w]].map(([x, d]) => p(x, y, d + side * 2.55));
    s.skin(hull, [end(-0.68, 0.54, 11.2), end(0.54, 0.91, 12.6)]);
    s.skin(white, [end(0.54, 0.91, 12.6), end(1.13, 0.89, 12.98)]);
  }
  const level = (y, a, b, w) => rect((a + b) / 2, z, b - a, w, water + y);
  s.skin(blue, [level(0.61, -11.17, 8.6, 6.98), level(1.2, -11.17, 9.62, 7.16)], { base: true });
  s.skin(white, [level(1.18, -7.4, 7.3, 6.64), level(1.92, -7.4, 6.9, 6.64)]);
  s.skin(glass, [level(1.92, -7.4, 6.9, 6.63), level(3.54, -7.24, 5.85, 6.07)]);
  s.skin(white, [level(3.54, -10.32, 6.3, 6.91), level(3.85, -9.97, 6.09, 6.68)], { base: true });
  s.skin(glass, [level(3.85, 2.7, 6.12, 4.32), level(5.08, 2.86, 6.52, 4.04)]);
  s.box(white, 4.72, z, 4.04, 4.44, water + 5.08, water + 5.29);
  if (far) return;
  for (const side of [-1, 1]) {
    const d = side * 3.39;
    for (let x = -7.25; x < 6.6; x += 1.72) s.bar(white, p(x, 1.91, side * 3.31), p(x, 3.54, side * 3.05), 0.11);
    for (let x = -10.9; x < 9.21; x += 2) s.bar(iron, p(x, 1.17, d), p(x, 2.11, d), 0.078);
    s.bar(iron, p(-10.9, 2.11, d), p(9.1, 2.11, d), 0.074);
    s.bar(blue, p(-9.8, 1.2, d), p(-9.8, 3.58, d), 0.16);
    s.bar(white, p(2.87, 3.84, side * 2.15), p(2.87, 5.12, side * 2.03), 0.15);
    s.bar(white, p(6.04, 3.84, side * 2.15), p(6.51, 5.12, side * 2.03), 0.15);
  }
  s.bar(iron, p(3.3, 5.19, 0), p(3.17, 6.68, 0), 0.11);
  s.bar(light, p(3.17, 6.61, -0.44), p(3.17, 6.61, 0.44), 0.16);
}

function wharf(far, [id, , at, x, y, angle, len, w, height, side, ramp]) {
  const s = structure(), g = terrain(at), a = angle * Math.PI / 180, c = Math.cos(a), d = Math.sin(a);
  const south = id === "n307020191";
  // A few docks have only a narrow walk or a painted patch in the base map.
  // Supply a raft there. On the others use the existing deck and ramp.
  // The viewer already supplies the 0.5 m floats and 1.4 m fixed decks.
  const raft = height !== 0.5 && height !== 1.4;
  const water = (e) => g(x - e * d, y + e * c);
  const h = (raft ? water(0) : Math.min(water(-22), water(22), water(0))) + height;
  const deckWidth = w - 0.45, shadeWidth = w - 1.4;
  if (raft) {
    const rim = (y) => rect(0, 0, len, w, h + y);
    s.skin(black, [rim(-1.13), rim(-0.15)], { cap: false });
    s.skin(deck, [rim(-0.15), rim(0)]);
  }
  const color = south ? "metal #5c6c76" : white;
  s.box(color, 0, 0, len - 3.1, shadeWidth, h + 3.39, h + 3.69);
  if (!far) s.box(iron, 0, 0, len - 4.06, shadeWidth - 0.4, h + 3.69, h + 3.77);
  const bays = far ? 1 : Math.ceil((len - 5) / 7);
  for (const k of [-1, 1]) {
    const line = (shadeWidth / 2 - 0.51) * k;
    for (let i = 0; i <= bays; i++) {
      const t = (len - 5.1) * (i / bays - 0.5);
      s.bar(iron, [t, h - 0.84, line], [t, h + 3.44, line], 0.23);
      if (!far && i < bays) s.bar(light, [t + 0.5, h + 3.33, line], [t + 2.8, h + 3.33, line], 0.18, 0.16);
    }
    for (const u of [-1, 1]) {
      const X = u * (len / 2 - 0.88), Z = k * (deckWidth / 2 - 0.17);
      const ring = (r, t) => round(r, h + t, far ? 4 : 6, X, Z);
      s.skin(black, [ring(0.31, -2.8), ring(0.31, 5.1)], { cap:false });
      if (!far) s.skin(white, [ring(0.32, 5.1), ring(0.08, 5.49)]);
      if (!far) s.skin("paint #d6a444", [ring(0.34, 0.2), ring(0.34, 0.54)], { cap: false });
    }
    if (!far) {
      if (south) s.box(white, 0, k * (shadeWidth / 2 - 0.06), len - 3, 0.13, h + 3.4, h + 3.76);
      s.box("paint #95795c", 0, line, len * 0.39, 0.61, h - 0.24, h + 0.51);
    }
  }
  if (side) {
    const berth = side * (w / 2 + 4.1);
    boat(s, -berth, water(berth), far);
  }
  s.turn(angle);
  for (const list of s.sets.values()) for (let i = 0; i < list.length; i += 3) { list[i] += x; list[i + 2] -= y; }
  function gangway(a, b, za, zb, omitStart = false) {
    const [u,v] = a, [r,t] = b, dx = r-u, dy = t-v, length = Math.hypot(dx,dy);
    const p = (along,side,height) => [u + along*dx - dy*side/length, za + along*(zb-za) + height, -v - along*dy - dx*side/length];
    s.quad(deck,p(0,-1.5,0),p(1,-1.5,0),p(1,1.5,0),p(0,1.5,0));
    for (const side of [-1.42,1.42]) {
      s.bar(iron, p(0,side,-0.1), p(1,side,-0.1), 0.14, 0.25);
      s.bar(iron, p(0,side,1.09), p(1,side,1.09), 0.14);
      const count = Math.ceil(length / 3.4);
      if (!far) for (let j = omitStart ? 1 : 0; j <= count; j++) {
        s.bar(iron, p(j/count,side,0), p(j/count,side,1.09), 0.09);
      }
    }
  }
  // The ground also gives the river surface. A long straight plank can
  // disappear beneath a hump halfway along the approach.
  function approach(first, last, endLevel) {
    const middle = first.map((v, i) => (v + last[i]) / 2);
    const start = g(...first) + 0.09, high = Math.max(g(...middle) + 0.32, endLevel);
    gangway(first, middle, start, high);
    gangway(middle, last, high, endLevel, true);
  }
  if (ramp) approach(...ramp, h - 0.03);
  // w1015736496 joins the stepped landing to the riverside walk.
  if (id === "n643028695") {
    gangway([26.6,6.1], [29.3,7.4], h - 0.03, h + 0.39);
    approach([11,35], [29.3,7.4], h + 0.39);
  }
  return s;
}

const script = "brisbane-southbank-ferries";
for (const stop of stops) {
  const [building, name, at] = stop;
  if (only.length && !only.includes(building)) continue;
  const id = name.toLowerCase().replaceAll(" ", "-") + "-ferry-terminal";
  const council = building === "n100929708" || building === "n356610332";
  await put(script, (far) => wharf(far, stop), { id, name: name + " ferry terminal", at, building, open: true, hollow: true, land: true, terrainFit: true,
    notes: council ? "The pontoon position and length follow Brisbane City Council’s ferry terminal data. The fittings and height are estimates."
      : "The stop location comes from OpenStreetMap. The size and fittings of the plain pontoon" + (stop[9] ? " and an example ferry" : "") + " are estimated from map outlines and photos." });
}

// The mapped City Reach Boardwalk, w30968615 and w197477757. Only its river edge,
// clear of the Waterfront Brisbane construction site and the adjoining buildings.
const boardwalk = [[24.6,-337.9],[17,-281],[18.6,-268.9],[13.7,-257.7],[3.5,-185.6],[15.1,-182.4],[20.4,-179.2],[22.1,-175.4],[20.9,-164.4],[16.9,-153.6],[10.8,-97.7],[14.6,-76.9],[21,-59.2],[12.5,-20.4],[4.1,-5.9],[-1.2,42.3],[-3.1,47.9],[-11.9,62],[-11.2,69.2],[-8.3,74],[-3.9,77.5],[7.9,81.9],[12,87.3],[12.9,95.9],[11.1,106.2],[6.4,114.5],[0.8,120.6],[-0.7,126.6],[9.1,167.7],[23.5,190.2],[24.4,197.6],[21.2,214],[26.8,236.5]];
const spot = [-27.469, 153.0309];
// The mapped river still runs behind the boardwalk at Eagle Street.
// Continue the bank under the deck, between the two unchanged bends.
function riverEdge() {
  const scene = read("scene"), east = (spot[1] - read("place").center[1]) * 111320 * Math.cos(spot[0] * Math.PI / 180);
  const vertex = (r, x, y) => r.findIndex((q, i) => i % 2 === 0 && q === x && r[i + 1] === y);
  const ring = scene.water.find((r) => vertex(r, 355, 122) >= 0 && vertex(r, 412, -372) >= 0);
  if (!ring) throw Error("Check the bank at Eagle Street");
  const a = vertex(ring, 355, 122) + 2, b = vertex(ring, 412, -372);
  if (b <= a) throw Error("Check the direction of the Brisbane River");
  const edge = boardwalk.filter(([, n]) => n < 61 && n >= -179.2).reverse();
  ring.splice(a, b - a, ...edge.flatMap(([x, y]) => [Math.round(2 * (x + east)), Math.round(2 * y)]));
  writeFileSync(folder + "/scene.json", JSON.stringify(scene));
}

// Open construction ground between the water and the footpath, estimated
// from street photos. Follow the ground in small strips up to the deck.
function site(s, g, far) {
  // North, then the east offsets of the street side and river side.
  const rows = [[-177,-13,20],[-155,-14,17],[-107,-14,11],[-100,-53,11],[-77,-55,15],[-59,-55,21],
    [-40,-54,17],[-20,-54,12.5],[-6,-55,4.1],[42,-61,-1],[48,-60,-3],[56,-41,-9],[61,-16,-11.6]];
  const across = far ? 9 : 22, mix = (a,b,t) => a + (b-a)*t;
  for (let i = 1; i < rows.length; i++) {
    const [n,a,b] = rows[i-1], [m,c,d] = rows[i], count = Math.ceil((m-n) / (far ? 7 : 3));
    const point = (u,v) => {
      const x = mix(mix(a,c,v), mix(b,d,v), u), y = mix(n,m,v);
      return [x, g(x,y) + 0.16, -y];
    };
    for (let k = 0; k < count; k++) for (let j = 0; j < across; j++) {
      const l = j / across, r = (j+1) / across, bottom = k / count, top = (k+1) / count;
      s.quad("concrete #a3a39f", point(l,bottom), point(r,bottom), point(r,top), point(l,top));
    }
  }
}

function walk(far) {
  const s = structure(), g = terrain(spot), path = track(boardwalk);
  const p = (u, d, h) => { const [x,y] = path.at(u,d); return [x, g(...path.at(u)) + h, -y]; };
  site(s, g, far);
  const n = Math.ceil(path.length / (far ? 12 : 4.96));
  for (let i = 0; i < n; i++) {
    const a = path.length * i / n, b = path.length * (i + 1) / n;
    s.quad(deck, p(a,-3.2,0.49), p(b,-3.2,0.49), p(b,2,0.49), p(a,2,0.49));
    for (const k of [-3.2,2]) {
      const low = k < 0 ? -0.38 : 0.49, high = k < 0 ? 0.49 : -0.38;
      s.quad(iron, p(a,k,low), p(b,k,low), p(b,k,high), p(a,k,high));
    }
    if (!far) {
      s.bar(black, p(a,-2.65,-2.95), p(a,-2.65,0.33), 0.43);
      s.bar(iron, p(a,-2.98,0.46), p(a,-2.98,1.62), 0.1);
      s.bar(iron, p(a,-2.98,1.62), p(b,-2.98,1.62), 0.1);
      if (i % 6 === 1) {
        s.bar(iron, p(a,-2.51,0.36), p(a,-2.51,4.34), 0.125);
        s.bar(light, p(a,-2.51,4.34), p(a,-1.43,4.34), 0.18);
      }
    }
  }
  return s;
}
if (!only.length || only.includes("w30968615")) {
  riverEdge();
  await put(script, walk, { id:"city-reach-boardwalk", name:"City Reach Boardwalk", building:"w30968615", at:spot, open:true, land:true, hollow:true, terrainFit:true,
    notes:"The boardwalk follows OpenStreetMap. The deck, rail, posts and grey construction ground up to the walk are estimates from photos." });
}
