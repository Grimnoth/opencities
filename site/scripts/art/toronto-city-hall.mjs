// Simplified volumes from OpenStreetMap footprints and published dimensions.
// Rebuild: node site/scripts/art/toronto-city-hall.mjs .cache/toronto-city-hall.glb
// Local coordinates are east, up and south in meters from 43.653430, -79.383980.
// https://www.openstreetmap.org/relation/542980
// https://wsmtp.cpci.ca/en/about_us/project_month/march_2004/
import { writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { glb, round, shape } from "./tools.mjs";

const cityHall = shape();
const CONCRETE = "concrete #c8c4b9";
const INNER = "paint #829095";
const PODIUM = "concrete #b5b1a8";
const ROOF = "concrete #a5a39a";
const CHAMBER = "concrete #dbd9d0";
const DECK = 8;

// The crescent outlines follow mapped parts 27767543 and 27767544.
const westOutside = [
  [-22.5, 24.2], [-24.4, 24.2], [-34, 11.1], [-39.1, -0.5],
  [-40.2, -7.3], [-39.2, -14.7], [-36, -23.5], [-27.9, -34.2],
  [-20.2, -41.5], [-16.5, -37],
];
const westInside = [
  [-16.5, -37], [-23.4, -27.2], [-27.8, -19.4], [-30.1, -6],
  [-28.1, 4], [-25.3, 10.6], [-19.8, 20.1], [-22.5, 24.2],
];
const eastOutside = [
  [-6.9, -49.5], [10, -47.4], [23.5, -43.4], [32.2, -37.9],
  [39.3, -28.8], [42, -19.9], [42.7, -10.6], [42.2, -3.9],
  [40.6, 7.2], [38.2, 14.5], [33.1, 12],
];
const eastInside = [
  [33.1, 12], [34, 0.8], [33.7, -8], [31.7, -17.9], [28, -25],
  [22.4, -31.7], [13.5, -36.9], [2.6, -40.6], [-7.5, -43],
  [-8.4, -47.6], [-6.9, -49.5],
];
const podium = [
  [40, -79.6], [65.8, 7.8], [64.1, 8.6], [76.1, 48.4], [67.7, 41.5],
  [57.7, 36.5], [46.5, 34.1], [35.8, 35.1], [22.5, 39],
  [-0.6, 45.7], [-42.1, 47.7], [-70, -46.3],
];

const point = ([x, z], up) => [x, up, z];
const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

function top(outline, height) {
  const triangles = ShapeUtils.triangulateShape(outline.map(([x, z]) => new Vector2(x, z)), []);
  for (const face of triangles) {
    const [a, b, c] = face.map((i) => outline[i]);
    const ordered = turn(a, b, c) < 0 ? [a, b, c] : [c, b, a];
    cityHall.tri(ROOF, ...ordered.map((p) => point(p, height)));
  }
}

function wall(material, path, bottom, height) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    cityHall.quad(material, point(b, bottom), point(a, bottom), point(a, height), point(b, height));
  }
}

function tower(outside, inside, height) {
  const interior = inside.slice(1, -1);
  wall(CONCRETE, outside, DECK, height);
  wall(CONCRETE, [inside[0], interior[0]], DECK, height);
  wall(INNER, interior, DECK, height);
  wall(CONCRETE, [interior.at(-1), inside.at(-1)], DECK, height);
  top([...outside.slice(0, -1), ...inside.slice(0, -1)], height);
}

wall(PODIUM, [...podium, podium[0]], 0, DECK);
top(podium, DECK);
tower(westOutside, westInside, 79.4);
tower(eastOutside, eastInside, 99.5);

// The chamber is 47 m across. The height above the podium and the dome profile are approximate.
const center = [1.5, -6.9];
const profile = [
  [9, DECK], [9, 12], [23.5, 18.5], [23.5, 19.5],
  [20.4, 20.8], [16, 22.5], [9, 24.2], [3, 24.9],
];
const rings = profile.map(([radius, height]) => round(radius, height, 48, ...center));
cityHall.skin(CHAMBER, rings, { cap: false });
const domeTop = point(center, 25);
rings.at(-1).forEach((p, i, ring) => cityHall.tri(CHAMBER, domeTop, p, ring[(i + 1) % ring.length]));

const file = process.argv[2] ?? ".cache/toronto-city-hall.glb";
writeFileSync(file, glb(cityHall));
