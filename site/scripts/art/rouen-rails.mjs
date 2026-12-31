// node --experimental-strip-types site/scripts/art/rouen-rails.mjs
// Keep the ordinary regional lines, fit them to the two surveyed sites, and
// run the shared, segregated part of the Métro between its tunnel mouths.
import { readFileSync, writeFileSync } from "node:fs";
import { ASKED, layRails } from "../../../packages/opencities/src/builder/trains.mjs";
import { project, METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { overpass, RECENT } from "../../../packages/opencities/src/builder/net.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { lineOf } from "../../../packages/opencities/src/engine/rails.ts";
import { checkRails, checkPits } from "../../../packages/opencities/src/check.mjs";

const folder = "places/fr/rouen/", read = (file) => JSON.parse(readFileSync(folder + file, "utf8"));
const place = read("place.json"), scene = read("scene.json"), ground = groundOf(scene.hills);
const { exact, from } = project(place.center);
const flat = (p) => exact(p).map((v) => v / 2);
const tenth = (v) => Math.round(v * 10) / 10;
const unpack = (a) => lineOf(a).map(({ x, y, z }) => [x, -z, y]);
function pack(points) {
  const values = points.map((p) => p.slice(0, 3).map((v) => Math.round(10 * v)));
  return values.flatMap((p, i) => p.map((v, k) => v - (values[i - 1]?.[k] ?? 0)));
}

// Same queries as npm run trains. Retain the platform outlines as the
// automatic height and clearance tests cannot see below the station deck.
const [lat, lon] = place.center, d = (place.reach * 1.1) / METERS, e = d / Math.cos(lat * Math.PI / 180);
const box = "(" + [lat - d, lon - e, lat + d, lon + e].map((v) => v.toFixed(5)).join(",") + ");";
const ask = (q) => overpass(q, { maxAge: RECENT });
const elements = await Promise.all(ASKED.map((filters, i) => ask(
  `[out:json][timeout:180][maxsize:1000000000];(${filters.map((f) => f + box).join("")});out body${i === 1 ? "" : " geom"};`
)));
const rails = layRails(elements, place, scene);
const tram = await ask("[out:json][timeout:60];(way[railway=tram](49.411,1.052,49.464,1.139);node[railway=tram_stop](49.411,1.052,49.464,1.139);relation[route=tram](49.411,1.052,49.464,1.139););out body geom;");

// Rive-Droite. Leave the parking deck and both streets over the cutting
// intact. Coordinates of the open areas follow the slight slant of the line.
// The IGN ground grid falls from about 27.5 to 26 m above sea level here.
const level = (x) => 26.6 - x * 0.004;
const rail = (x) => level(x) - scene.hills.low + 0.3;
const cutting = (x, n) => x > -278 && x < 145 && Math.abs(n + x * 0.16 - 1003) < 40;
const openings = [
  [[-225, 982], [-197, 978], [-142, 973], [-142, 1022], [-167, 1019], [-194, 1011], [-225, 1004]],
  [[16, 977], [44, 978], [44, 1028], [16, 1031]],
  [[63, 986], [95, 990], [131, 993], [131, 1008], [95, 1011], [63, 1019]],
];
const pits = openings.map((points, i) => {
  const edge = points.map(([x, y]) => {
    const { lat, lon } = from([2 * x, 2 * (y - x * 0.16)]);
    return [+lat.toFixed(7), +lon.toFixed(7)];
  });
  return { name: "Rouen-Rive-Droite " + (i + 1), edge, floor: [edge.map((p, j) => [...p, +level(points[j][0]).toFixed(3)])] };
});
for (const id of [903883054, 14773011, 14773012, 14773013]) {
  const platform = elements[3].find((item) => item.id === id);
  const outline = platform?.geometry ?? platform?.members?.find((m) => m.role === "outer")?.geometry;
  if (!outline?.length || outline[0].lat !== outline.at(-1).lat || outline[0].lon !== outline.at(-1).lon)
    throw Error("Check the station platform outline " + id);
  rails.platforms.push(pack(outline.slice(0, -1).map(flat).map(([x, n]) => [x, n, rail(x) + 0.76])));
}

// Take the deck line and its heights from each model. Shift across its
// local normal by the same distances as tracks() in rouen-bridges.mjs.
function deck(id, offset, lift) {
  const axis = read("models/" + id + ".json").road.along.map(([lat, lon, h]) => [...flat({ lat, lon }), h]);
  return axis.map(([x, n, h], i) => {
    const a = axis[Math.max(0, i - 1)], b = axis[Math.min(axis.length - 1, i + 1)];
    const dx = b[0] - a[0], dn = b[1] - a[1], k = offset / Math.hypot(dx, dn);
    return [x - k * dn, n + k * dx, h + lift];
  });
}
const east = deck("viaduc-eauplet", -1.94, 0.06), west = deck("viaduc-eauplet", 1.94, 0.06);
// The Martainville freight tunnel (OSM way 200506141) is shorter than
// the train builder's 100 m cutoff. Its track must stay on the lower quay
// under Avenue Aristide Briand. IGN ground levels at both portals and
// along the open cutting, plus the same 30 cm as at the station.
const freight = [[258, 4.5], [334, 4.1], [440, 3.9], [499, 4.3], [546, 4.4], [596, 4.6], [660, 5.1], [705, 5.5]];
function underQuay([x, n, h]) {
  const i = freight.findIndex(([e]) => e >= x);
  if (i <= 0) return [x, n, h];
  const [a, u] = freight[i - 1], [b, v] = freight[i];
  return [x, n, u + (v - u) * (x - a) / (b - a)];
}
function span(x, n) {
  const across = n + 1642 - (x - 900) * 248 / 255;
  if (Math.abs(across) > 7 || x < 850 || x > 1230) return;
  return across < 0 ? east : west;
}
function fit([x, n, h]) {
  // Do not climb back to street level until well inside the tunnels.
  if (x > -670 && x < 520 && Math.abs(n + x * 0.16 - 1003) < 70) {
    const approach = Math.max(0, -278 - x, x - 145);
    return [x, n, approach === 0 ? rail(x) : Math.min(h, rail(x) + approach * 0.05)];
  }
  const line = span(x, n);
  if (!line) return [x, n, h];
  const a = line[0], b = line.at(-1);
  // Blend the approach gradients into the surrounding map.
  if (x < a[0]) return [x, n, a[2] + (h - a[2]) * Math.min(1, (a[0] - x) / 45)];
  if (x > b[0]) return [x, n, b[2] + (h - b[2]) * Math.min(1, (x - b[0]) / 75)];
  const i = Math.max(1, line.findIndex((p) => p[0] >= x)), p = line[i - 1], q = line[i];
  return p.map((v, k) => v + (q[k] - v) * (x - p[0]) / (q[0] - p[0]));
}
for (const route of rails.routes) route.line = pack(unpack(route.line).map(fit));

// The model already draws both tracks, sleepers and supports. End the
// automatic ballast at each abutment, even for long, two-point segments.
rails.tracks = rails.tracks.flatMap(([kind, ...path]) => {
  const points = unpack(path).map(fit);
  if (points.some(([x, n]) => Math.hypot(x - 440, n + 470) < 1)) return [[kind, ...pack(points.map(underQuay))]];
  const line = points.map(([x, n]) => span(x, n)).find(Boolean);
  if (!line) return [[kind, ...pack(points)]];
  if (points[0][0] > points.at(-1)[0]) points.reverse();
  const a = line[0], b = line.at(-1);
  const before = points.filter(([x]) => x < a[0]), after = points.filter(([x]) => x > b[0]);
  if (before.length && before.length < points.length) before.push(a);
  if (after.length && after.length < points.length) after.unshift(b);
  return [before, after].filter((p) => p.length > 1).map((p) => [kind, ...pack(p)]);
});
const posts = [];
let last = [0, 0, 0];
for (let i = 0; i < rails.masts.length; i += 4) {
  last = last.map((v, j) => v + rails.masts[i + j]);
  const [x, n, h] = last.map((v) => v / 10);
  if (!cutting(x, n) && !(span(x, n) && x >= 898 && x <= 1157)) posts.push([...fit([x, n, h]), rails.masts[i + 3]]);
}
const coords = pack(posts);
rails.masts = posts.flatMap((p, i) => [...coords.slice(3 * i, 3 * i + 3), p[3]]);

// The street tram is separate from traffic here. Use just the common
// route, from Théâtre des Arts to the tunnel beyond Saint-Sever.
const paint = ["#e6ebef", "#25394d", "#173e82", "#9aa7ad"];
rails.cars.cab = { long: 7.7, paint, doors: "#47789d", low: "#346da5", nose: 1.8, front: "#273c52" };
rails.cars.link = { long: 5, paint, doors: "#47789d", low: "#346da5" };
rails.trains.metro = { cars: ["cab", "link", "link", "link", "link", "link", "-cab"], speed: 10 };
const ways = new Map(tram.filter((w) => w.type === "way").map((w) => [w.id, w]));
for (const south of [true, false]) {
  const relation = tram.find((r) => r.id === (south ? 165610 : 2629639));
  if (!relation) throw Error("Check the Métro route relations");
  const order = relation.members.filter((m) => m.type === "way" && !m.role).map((m) => m.ref);
  const start = order.indexOf(south ? 1318131103 : 69719264), end = order.indexOf(south ? 31232430 : 167081629);
  if (start < 0 || end <= start) throw Error("Check the Métro tunnel portals");
  const stops = [], hidden = [], points = [];
  const bridge = deck("pont-jeanne", south ? 5.75 : 2.4, 0);
  if (south) bridge.reverse();
  let distance = 0;
  for (let part = start; part <= end; part++) {
    const id = order[part];
    const w = ways.get(id), before = distance;
    if (!w?.geometry) throw Error("Missing Métro way " + id);
    const tunnel = w.tags.tunnel === "yes";
    const crossing = id === 29471142 || id === 44785339;
    let path;
    if (crossing) {
      path = bridge;
    } else {
      path = w.geometry.map(flat).map(([x, n], i) => {
        let h = ground(x, -n) + 0.32;
        // Correct the approaches gradually, keeping both tracks on the west
        // side all the way to the abutments.
        if (n > -495 && n < -52) {
          const t = Math.max(0, Math.min(1, (n + 495) / 144, (-52 - n) / 107));
          x -= 7.6 * t;
          h += ((n < -250 ? 11.3 : 11) - h) * t;
        }
        // Saint-Sever crosses a hollow that the ground grid smooths out.
        if (x < -780 && n < -885) h = Math.max(h, Math.min(10.24, 10.24 + (x + 1038) * 0.02, 10.24 - (x + 939) * 0.025));
        return [x, n, h, w.nodes[i]];
      });
      if (id === 167081629) path = path.slice(0, 5);
      if (order[part + 1] === (south ? 29471142 : 44785339)) path[path.length - 1] = bridge[0];
    }
    const prev = points.at(-1);
    if (prev) {
      if (Math.hypot(path[0][0] - prev[0], path[0][1] - prev[1]) > 12)
        throw Error("Check the direction of Métro way " + id);
      path[0] = prev;
    }
    for (const p of path.slice(prev ? 1 : 0)) {
      const q = points.at(-1);
      if (q) distance += Math.hypot(p[0] - q[0], p[1] - q[1]);
      points.push(p);
      if ([324808059, 2058536236, 767165015, 1649542702].includes(p[3])) stops.push([tenth(distance), 17]);
    }
    if (tunnel) {
      if (hidden.at(-1)?.[1] === tenth(before)) hidden.at(-1)[1] = tenth(distance);
      else hidden.push([tenth(before), tenth(distance)]);
    }
    else if (!crossing) rails.tracks.push([w.tags.bridge ? 4 : 0, ...pack(path)]);
  }
  if (stops.length !== 2) throw Error("Check Joffre-Mutualité and Saint-Sever stops");
  const route = rails.routes.push({ name: "Métro", speed: 10, long: tenth(distance), line: pack(points), stops, hidden }) - 1;
  for (let at = south ? rails.period - 25 : rails.period - 3; at >= 0; at -= 120) rails.trips.push([route, "metro", at]);
}

const other = (place.pits ?? []).filter((p) => !p.name.startsWith("Rouen-Rive-Droite "));
place.pits = [...other, ...pits];
const errors = [...checkRails(rails), ...checkPits(place.pits, place)];
if (errors.length) throw Error(errors.join("\n"));
writeFileSync(folder + "rails.json", JSON.stringify(rails) + "\n");
writeFileSync(folder + "place.json", JSON.stringify(place, null, 2) + "\n");
console.log(rails.tracks.length, "tracks,", rails.platforms.length, "platforms,", rails.trips.length, "trips");
