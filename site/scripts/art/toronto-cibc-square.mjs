// 141 Bay Street. The four main volumes use the City of Toronto's 3D Massing
// dataset (City Planning building 657, Open Government Licence – Toronto).
// Canam gives the as-built height of the west shaft as 243.1 m.
// The model represents the major surveyed volumes in plain colors.
//   node site/scripts/art/toronto-cibc-square.mjs .cache/toronto-cibc-square.glb
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { ShapeUtils, Vector2 } from "three";
import { glb, shape } from "./tools.mjs";

const at = [43.645474, -79.37818];
const metersNorth = 111320;
const metersEast = metersNorth * Math.cos(at[0] * Math.PI / 180);
const toLocal = ([lat, lon]) => [(lon - at[1]) * metersEast, (at[0] - lat) * metersNorth];

// Outlines are simplified from the city's two shafts and two podium roofs.
const westShaft = [
  [43.6452938, -79.3784161], [43.6454277, -79.3784287], [43.6455599, -79.3784765],
  [43.6456064, -79.3784606], [43.6456154, -79.3782737], [43.6456502, -79.3780933],
  [43.6456095, -79.3780568], [43.6454671, -79.3780423], [43.6453435, -79.3779961],
  [43.6452951, -79.3780135], [43.6452874, -79.378199], [43.6452516, -79.37838],
];
const eastShaft = [
  [43.6456457, -79.3780924], [43.6456632, -79.377999], [43.6456734, -79.3777891],
  [43.6457084, -79.3776162], [43.6456553, -79.3775784], [43.6455277, -79.3775661],
  [43.6454002, -79.3775195], [43.6453523, -79.3775355], [43.6453434, -79.3777218],
  [43.6453043, -79.377919], [43.6453002, -79.3780146], [43.6453435, -79.3779961],
  [43.6454671, -79.3780423], [43.6456095, -79.3780568],
];
const podium = [
  [43.6455308, -79.376871], [43.6455008, -79.3768237], [43.6454006, -79.376781],
  [43.6453318, -79.3773561], [43.6454387, -79.3773801], [43.645421, -79.3775266],
  [43.6456553, -79.3775784], [43.6456658, -79.37749], [43.6456889, -79.3774369],
  [43.6457542, -79.3768907], [43.6455941, -79.376854],
];
const podiumPenthouse = [
  [43.6456244, -79.3773987], [43.6456738, -79.3769838],
  [43.6454228, -79.376927], [43.6453734, -79.377342],
];

// The lobby stays north of the rails. The shafts overhang this base from the
// sky-lobby level, leaving the real rail corridor clear below them.
const lobby = [
  [43.6453457, -79.378681], [43.6453887, -79.378474], [43.6453376, -79.3784522],
  [43.6453558, -79.3783158], [43.6454525, -79.3774996], [43.6454692, -79.3773588],
  [43.645477, -79.3773227], [43.645536, -79.3767458], [43.645541, -79.3767896],
  [43.6456067, -79.3768394], [43.6457548, -79.3768758], [43.645674, -79.3773787],
  [43.6457419, -79.3776011], [43.6456985, -79.3780027], [43.6456854, -79.3781221],
  [43.6456138, -79.3785698], [43.6454462, -79.3784984], [43.6454022, -79.3787037],
];

const lobbyColor = "paint #5a747c";
const podiumColor = "paint #647f8a";
const roofColor = "paint #65747b";
const crownColor = "paint #718b99";
const shaftColor = "paint #638795";

function asRing(outline) {
  const vectors = outline.map(([x, z]) => new Vector2(x, z));
  return ShapeUtils.isClockWise(vectors) ? outline : [...outline].reverse();
}

function cap(building, ring, y, material, up) {
  const faces = ShapeUtils.triangulateShape(ring.map(([x, z]) => new Vector2(x, z)), []);
  for (const face of faces) {
    const [a, b, c] = face.map((i) => [ring[i][0], y, ring[i][1]]);
    const normal = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    building.tri(material, a, ...(normal * up > 0 ? [b, c] : [c, b]));
  }
}

export function volume(building, outline, bottom, top, material, topMaterial) {
  const ring = asRing(outline);
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i];
    const [nextX, nextZ] = ring[(i + 1) % ring.length];
    building.quad(material, [x, bottom, z], [nextX, bottom, nextZ], [nextX, top, nextZ], [x, top, z]);
  }
  cap(building, ring, top, topMaterial, 1);
  cap(building, ring, bottom, material, -1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [out] = process.argv.slice(2);
  if (!out) throw new Error("Usage: node site/scripts/art/toronto-cibc-square.mjs OUT.glb");
  const building = shape();
  volume(building, lobby.map(toLocal), -0.4, 21.6, lobbyColor, roofColor);
  volume(building, podium.map(toLocal), 9, 40.4, podiumColor, roofColor);
  volume(building, podiumPenthouse.map(toLocal), 40.4, 44.5, crownColor, roofColor);
  volume(building, westShaft.map(toLocal), 21.6, 240.9, shaftColor, roofColor);
  volume(building, eastShaft.map(toLocal), 21.6, 218.6, shaftColor, roofColor);
  volume(building, westShaft.map(toLocal), 240.9, 243.1, crownColor, roofColor);
  volume(building, eastShaft.map(toLocal), 218.6, 220.8, crownColor, roofColor);
  writeFileSync(out, glb(building));
  console.log(`Anchor ${at.join(", ")} · 243.1 m · ${[...building.sets.values()].reduce((sum, face) => sum + face.length / 9, 0)} triangles`);
}
