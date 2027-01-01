// Brisbane's skyline, as simple sections. Run from the root with node site/scripts/art/brisbane-towers.mjs.
// Heights in metres from CTBUH, checked 2026-12-31 unless dated below. Plans are from the map, simplified in metres
// east and north of the centre. Setbacks, colours and the positions of the bands are estimates.
// The numbers at the ends of the photo names are part of the Commons titles.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { checkBuilding, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { trianglesOf } from "../../../packages/opencities/src/engine/heavy.ts";
import { ccw, far, inset, lerp, out, storeys } from "./tower-kit.mjs";

const place = new URL("../../../places/au/brisbane/", import.meta.url);
const read = (file) => JSON.parse(readFileSync(new URL(file, place), "utf8"));
const scene = read("scene.json"), { center } = read("place.json"), outlines = outlinesOf(scene);
const ground = groundOf(scene.hills), { PI, sin, cos, round, max, min, abs } = Math;
const rad = (deg) => deg * PI / 180, ky = 111320, kx = ky * cos(rad(center[0]));
const n = (v) => round(v * 100) / 100;
const spot = ([x, y]) => [center[0] + y / ky, center[1] + x / kx].map((v) => round(v * 1e7) / 1e7);
const osm = (id) => `https://www.openstreetmap.org/${id[0] === "r" ? "relation" : id[0] === "n" ? "node" : "way"}/${id.slice(1)}`;
const ct = (path) => "https://www.skyscrapercenter.com/building/" + path;
const deckPage = "https://queenswharfbrisbane.com.au/explore/sky-deck/";
const heights = {
  w49748166: ["Midtown Centre", 101.3, "midtown-centre/38674", "2027-01-01"],
  w141621913: ["144 Edward Street", 90, osm("w141621913"), "2027-01-01"],
  w683336940: ["Brisbane Skytower", 269.7, "brisbane-skytower/17360", "2027-01-01"],
  w1227322381: ["The One Residences", 261.7, "the-one/15955"],
  w482352141: ["Meriton Infinity Tower", 249, "infinity/8762"],
  w224320346: ["Soleil Building", 243, "soleil/13307"],
  w1267671507: ["Queen's Wharf Residences", 228.3, "queens-wharf-residences/27183"],
  w44173034: ["Aurora Tower", 207, "aurora/1532"],
  w134816032: ["One One One Eagle St", 199.7, "one-one-one-eagle-street/1839"],
  w140808831: ["Riparian Plaza", 249.8, "riparian-plaza/1672"],
  w521115344: ["One William Street", 259.8, "1-william-street/15228"],
  w138278498: ["Central Plaza 1", 174, "central-plaza-one/2574"],
  w140804995: ["Waterfront Place", 162, "waterfront-place/3208"],
  w1568527390: ["443 Queen Street", 184, "443-queen-street/22199"],
  w963343037: ["Brisbane Square", 165, "brisbane-square/3938"],
  w153545827: ["400 George", 149.9, "400-george-street/4017", "2027-01-01"],
  w236155564: ["Skyline Apartments", 150, "skyline-apartments/3990"],
  w1017694360: ["The Star Grand Hotel Brisbane", 166, "the-star-grand-hotel-brisbane/27178"],
  w153545818: ["Santos Place", 146, "santos-place/4009"],
  w49748184: ["M on Mary", 145, "m-on-mary/4171"],
  w134816031: ["Riverside Centre", 142, "riverside-centre/4247"],
  w144179730: ["275 George St", 171, "275-george-street/2689"],
  w128686875: ["Oaks Charlotte Towers", 138, "charlotte-towers/4381"],
  w236155565: ["River Place Apartments", 126, "river-place-apartments/4651"],
  w481145058: ["Abian", 148.1, "abian-apartments/18124"],
  w140794397: ["Festival Towers", 135, "festival-towers/4454"],
  w140808722: ["Blue Tower", 134, "comalco-place/13350"],
  w141282241: ["Hitachi", 142, "hitachi-building/13315"],
  w140804554: ["Felix Tower", 131, "felix-tower/4529"],
  w141295842: ["State Law Building", 128, "state-law-building/4622"],
  w186586603: ["Spire Residences", 131.1, "spire/19436"],
  w1465613265: ["The Westin Brisbane", 130.6, "mary-lane/12216"],
  w140792852: ["Education House", 105, "education-house/13321"],
  w141318681: ["Commonwealth Bank Building", 120, "commonwealth-bank-building/13310"],
  w26386543: ["Admiralty Towers II", 126, "admiralty-towers-ii/4650"],
  w140794201: ["River City Apartments", 124, "river-city-apartments/11454"],
  w93414424: ["CPA Centre", 102, "cpa-centre/13336"],
  w146581572: ["Student One Wharf Street", 126.3, "student-one-wharf-street/23176"],
  w153549214: ["Evolution Apartments", 111, "evolution/13314"],
  w568836537: ["Mantra on Queen", 102, "mantra-on-queen/13335"],
  w135843087: ["Central Plaza 2", 110, "central-plaza-two/13316"],
  w236155566: ["Admiralty Quays", 114, "admiralty-quays/13333"],
  w141195287: ["Matisse Tower", 103, "matisse-tower/13334"],
  w141622215: ["Westpac", 105, "westpac-building/13323"],
  w141194516: ["Oaks on Margaret", 115, "oaks-212-margaret/13312"],
  w1220211695: ["Brisbane 1 Towers", 97.2, "brisbane-1-tower-3/22585"],
  w140834463: ["ANZ Centre", 106, "anz-centre/13320"],
  w1267671508: ["Rosewood & Dorsett Hotel Brisbane", 110.9, "rosewood--dorsett-hotel-brisbane/27181"],
  w1267671509: ["The Star Grand Hotel South Tower", 110.9, "the-star-grand-hotel-south-tower/27182"],
  w26387267: ["480 Queen", 153, "480-queen-street/13299"],
  w141295964: ["Heritage Lanes", 140.1, "80-ann-street/32369"],
  w243870312: ["180 Brisbane by Daisho", 152, "180-brisbane-by-daisho/15999"],
  w140834462: ["360 Queen Street", 157, "360-queen-street/32842"],
  w64143008: ["205 North Quay", 150.8, "205-north-quay/38853"],
  w140799323: ["Casino Towers", 120, "casino-towers/13308"],
  w49748175: ["Metropole Apartments", 120, "metropole-apartments/13309"],
  w136558076: ["Emirates House", 119, "emirates-house/13311"],
  w500024360: ["Upper House", 119.7, "upper-house/35602"],
  w528449600: ["Brisbane Casino Towers", 105.4, "brisbane-casino-towers/27216"],
  w1527697695: ["Thornton", 62, "thornton/27134"],
  w683621114: ["Walan", 54.8, "walan/28119"],
  w570550749: ["Haven", 86, "haven/31207"],
  w500792633: ["Skyring Apartments", 80, "skyring-apartments/17489"],
  w748898976: ["No. 1 Fortitude Valley", 101.3, "no-1-fortitude-valley/28402"],
  w761967361: ["Valley House", 95.9, "fv---valley-house/16532"],
  w761973783: ["Flatiron", 95.2, "fv---flatiron/16531"],
  w988507912: ["Eve", 97.4, "eve/28412"],
  w988507913: ["Ivy", 96.4, "ivy/28411"],
  w129998416: ["Ibis Styles Hotel", 92, "ibis-hotel/19474"],
  w141194794: ["53 Albert Street", 82.9, "53-albert-street/24340"],
  w1388103232: ["Jubilee Place", 74.1, "jubilee-place/42971"],
  w26253094: ["Brisbane Marriott Hotel", 107, "brisbane-marriot-hotel/13319"],
  w17751640: ["Woolloongabba Exchange", 90, "woolloongabba-telstra-exchange/13347"],
  w140799426: ["Elizabeth Arcade", 106.6, "97-elizabeth-street/23239"],
  w140998705: ["T&G Building", 88, "tg-building/35935"],
  w141622865: ["179 Turbot Street", 103.2, "179-turbot-street/13332"],
  w356208291: ["The Milton", 103, "the-milton-residences/13301"],
  w140806846: ["123 Albert Street", 127, "123-albert-street/13306"],
  w373595546: ["Suncorp Metway Plaza", 118, "suncorp-metway-plaza/4812"],
};
// Chris Olszewski, CC BY-SA 4.0. The photos from eagle onwards are by Kgbo, also CC BY-SA 4.0.
const photos = {
  kp1: "Brisbane_CBD_seen_from_Kangaroo_Point,_2024,_01.jpg",
  kp5: "Brisbane_CBD_seen_from_Kangaroo_Point,_2024,_05.jpg",
  kp8: "Brisbane_CBD_seen_from_Kangaroo_Point,_2024,_08.jpg",
  hill: "Brisbane_CBD_seen_from_Mount_Coot-tha_Lookout,_2026,_02.jpg",
  west: "Brisbane_CBD_seen_from_Kurilpa_Bridge,_2025.jpg",
  sb: "Brisbane_CBD_seen_from_South_Bank,_2025,_01.jpg",
  q1: "Queen's_Wharf,_Brisbane_CBD_seen_from_South_Bank,_2025,_01.jpg",
  q4: "Queen's_Wharf,_Brisbane_CBD_seen_from_South_Bank,_2025,_04.jpg",
  wharf: "Queen's_Wharf,_Brisbane,_2025,_01.jpg",
  east: "Riverfront_buildings_in_Brisbane_CBD_at_sunset,_2026,_01.jpg",
  east4: "Riverfront_buildings_in_Brisbane_CBD_at_sunset,_2026,_04.jpg",
  east7: "Riverfront_buildings_in_Brisbane_CBD_at_sunset,_2026,_07.jpg",
  night: "Riverfront_buildings_in_Brisbane_CBD_at_night,_2026,_03.jpg",
  queen: "360_Queen_Street,_Aurora_Tower,_Brisbane,_2026.jpg",
  square: "Brisbane_Sign,_The_One,_Brisbane,_2024,_01.jpg",
  quay: "205_North_Quay,_Brisbane,_February_2026.jpg",
  court: "Queen_Elizabeth_II_Courts_of_Law,_Brisbane,_2024.jpg",
  casino: "Oaks_Casino_Towers_hotel,_Brisbane,_2020.jpg",
  eagle: "AMP_Place,_Riparian_Plaza,_One_One_One_Eagle_Street,_Riverside_Centre,_Central_Plaza_1,_Brisbane,_Queensland,_2023.jpg",
  ann: "80_Ann_Street,_Brisbane,_2024.jpg",
  george: "275_George_Street,_300_George_Street,_The_One,_W_Brisbane,_2024.jpg",
  soleil: "Soleil_and_Brisbane_CBD_seen_from_Fortitude_Valley,_Queensland,_2020,_03.jpg",
  soleil2: "Soleil_Brisbane,_Queensland,_2020,_01.jpg",
  valley: "Soleil,_Brisbane_seen_from_James_Street,_Fortitude_Valley_zoom.jpg",
  flats: "Apartment_buildings_in_Newstead,_Queensland_2020,_01.jpg",
  westend: "Apartment_buildings_in_West_End,_Brisbane_seen_across_Brisbane_River.jpg",
  point: "Scott_Street,_Kangaroo_Point_flanked_by_apartment_buildings,_Queensland,_2021,_02.jpg",
  dock: "Dockside_apartments_Kangaroo_Point,_Brisbane.JPG",
  emp: "Emporium_Hotel_South_Bank_seen_from_South_Bank_Parklands,_Brisbane.jpg",
  arcade: "Student_One_at_97_Elizabeth_Street,_Brisbane.jpg",
  four: "500_Queen_Street,_480_Queen_Street,_Brisbane,_2023,_01.jpg",
  boxes: "Brisbane_Square_building,_Brisbane_seen_from_Reddacliff_Place.jpg",
  office: "400_George_Street,_Brisbane_seen_from_Wickham_Park,_2020.jpg",
  trio: "Brisbane_1,_South_Brisbane,_2021.jpg",
  abian: "Abian_Botanic_Gardens_in_the_afternoon_sun,_Brisbane,_Queensland.jpg",
};

const pearl = "#e4e2d9", silver = "#bac5c8", iron = "#57626b", dark = "#344351";
const ink = "#355771", sea = "#5a999f", cream = "#dfd3bd";
const list = (count, f) => Array.from({ length: count }, (_, i) => f(i));
const around = (r, f) => ccw(r).forEach((a, i, ring) => f(a, ring[(i + 1) % ring.length], i));
const centre = (r) => [0, 1].map((i) => r.reduce((s, p) => s + p[i], 0) / r.length);
const scale = (r, t, c = centre(r)) => r.map((p) => lerp(c, p, t));
const local = ([x, y], deg = 0) => {
  const u = cos(rad(deg)), v = sin(rad(deg));
  return ([a, b]) => [x + a * u - b * v, y + a * v + b * u];
};
const rect = (c, w, d, turn = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => local(c, turn)([x * w / 2, y * d / 2]));
const oval = (c, u, v, turn = 0, count = 16) => list(count, (i) => {
  const a = 2 * PI * i / count;
  return local(c, turn)([u * cos(a), v * sin(a)]);
});
const strip = (a, b, depth, back = 0.4) => [...out(a, b, depth), ...out(a, b, -back).reverse()];
const edge = (a, b, mid, width, depth, back) => {
  const t = width / (2 * far(a, b));
  return strip(lerp(a, b, mid - t), lerp(a, b, mid + t), depth, back);
};
/** Like `inset`, for a ring with short sides: one that would turn around on the way in is left out, so the ring never crosses itself. */
const inner = (ring, d) => {
  const loop = ccw(ring);
  let sides = loop.map((a, i) => [a, loop[(i + 1) % loop.length]]).filter(([a, b]) => far(a, b) > 0.05);
  for (;;) {
    const lines = sides.map(([a, b]) => out(a, b, -d));
    const corners = lines.map(([c, e], i) => {
      const [a, b] = lines.at(i - 1), u = [b[0] - a[0], b[1] - a[1]], v = [e[0] - c[0], e[1] - c[1]], k = u[0] * v[1] - u[1] * v[0];
      if (abs(k) < 1e-3 * far(a, b) * far(c, e)) return lerp(b, c, 0.5);
      const t = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / k;
      return [a[0] + u[0] * t, a[1] + u[1] * t];
    });
    const back = sides.map(([a, b], i) => { const p = corners[i], q = corners[(i + 1) % corners.length]; return (q[0] - p[0]) * (b[0] - a[0]) + (q[1] - p[1]) * (b[1] - a[1]) <= 0 ? far(a, b) : Infinity; });
    const least = min(...back);
    if (least === Infinity || sides.length < 4) return corners;
    sides = sides.filter((_, i) => i !== back.indexOf(least));
  }
};
const slope = (height, toward) => ({ roof: "slope", roofHeight: height, slopeToward: toward });
const rows = (from, to, step) => storeys(from, to, step).slice(1, -1);

// 205 North Quay has only a construction lot (w64143008) in this extract. There is no
// building to replace, so export the same plain prisms for landmark --at "-27.467868,153.018582".
// node site/scripts/art/brisbane-towers.mjs --quay FILE.glb
// https://www.openstreetmap.org/way/64143008 and the photo "quay" above.
if (process.argv[2] === "--quay") {
  const { tower } = await import("./tower-kit.mjs"), { glb } = await import("./tools.mjs");
  const t = tower(), bronze = "metal #996343", tint = "glass #225784";
  const shaft = rect([0, 0], 46, 29, 41), cap = heights.w64143008[1];
  t.block("glass #384549", rect([0, 0], 41, 23, 41), -2.5, 11);
  t.block(bronze, shaft, 11, 14);
  t.block(tint, shaft, 14, 138);
  t.block("metal #464340", shaft, 138, cap);
  for (const h of [139, 144, 149]) t.block(bronze, inset(shaft, -0.32), h, h + 1.3);
  for (const p of shaft) t.block(bronze, rect(p, 0.95, 0.95, 41), 10, cap);
  for (const i of [1, 3]) for (const u of [1 / 3, 2 / 3]) {
    const p = lerp(shaft[i], shaft[(i + 1) % 4], u);
    t.block("metal #966044", rect(p, 0.42, 0.3, 41), 14, 138);
  }
  writeFileSync(process.argv[3], glb(t.s));
  process.exit();
}

// A contributor replaces the whole map id. Keep all its towers, even when a single id covers a city block.
const parts = new Map();
for (const p of scene.parts) {
  if (!parts.has(p[9])) parts.set(p[9], []);
  parts.get(p[9]).push(p[0] / 2);
}
const pending = [];
function building(id, sources, draw, notes, estimate) {
  const [name, height, page, checked = "2026-12-31"] = heights[id] ?? estimate;
  const rings = outlines.get(id).map((r, i) => ({ top: parts.get(id)?.[i] ?? height, ring: ccw(r.map(([x, y]) => [x / 2, y / 2])) }));
  const sorted = rings.sort((a, b) => b.top - a.top).map((p) => p.ring);
  const sections = [];
  const block = (ring, base, top, wall, windows = "none", roofColor = wall, more = {}) =>
    sections.push({ outline: ring.map(spot), ...(base ? { base: n(base) } : {}), top: n(top), wall, roofColor, windows, ...more });
  // Keep the top of a projecting band clear of the main roof, even when
  // its fascia hides the meeting of the two sections from street level.
  const band = (r, levels, high = 0.55, paint = pearl, depth = 0.42, light = "none") => {
    const rim = inset(r, -depth);
    for (const h of levels) block(rim, h - high, h, paint, light);
  };
  const fins = (r, base, top, spacing, width, depth, color, select = () => true) => around(r, (a, b, i) => {
    if (!select(a, b, i)) return;
    const count = round(far(a, b) / spacing);
    for (let j = 0; j < count; j++) block(edge(a, b, (j + 0.5) / count, width, depth), base, top, color);
  });
  const mast = (c, low, high, color = silver) => {
    const joint = low + (high - low) * 0.45;
    block(oval(c, 1.15, 1.15, 0, 8), low, joint, color);
    block(oval(c, 0.64, 0.64, 0, 8), joint, high - 0.85, color);
    block(oval(c, 0.75, 0.75, 0, 8), high - 0.85, high, "#f45e45", "lit");
  };
  draw({ block, band, fins, mast, height, rings: sorted, ring: sorted[0] });
  const b = {
    id, name, by: "jernejk",
    ...(page ? { facts: { height: { value: height, source: page.startsWith("https://") ? page : ct(page), checked } } } : {}),
    shapeSources: [osm(id), ...sources.map((s) => photos[s] ? "https://commons.wikimedia.org/wiki/File:" + photos[s] : s)],
    notes: notes ?? "The height is published and the outline follows OpenStreetMap. The setbacks, colours and roof details are estimated from photos.",
    sections,
  };
  pending.push(b);
}

// Queen's Wharf. The roof walk is on four different outlines, each with its own ground level.
// Stations run from the tall hotel around the river side of the two crescents to the residences.
// A station pairs the outside of the walk with its inside. Shared ends meet at the same elevation.
const polar = (r, deg) => [-365 + r * cos(rad(deg)), -555 + r * sin(rad(deg))];
const arc = (a, b, r0, r1, steps) => list(steps + 1, (i) => [r1, r0].map((r) => polar(r, a + (b - a) * i / steps)));
const ribbon = (path, u = 0, v = 1) => [...path.map(([a, b]) => lerp(a, b, u)), ...path.map(([a, b]) => lerp(a, b, v)).reverse()];
const northJoin = [[-414, -507], [-404, -512]];
const walks = [
  [[[-399, -488], [-390, -499]], [[-408, -497], [-397, -505]], northJoin],
  [northJoin, [[-423, -516], [-404, -523]], ...arc(156, 223, 50, 76, 13)],
  [...arc(223, 288, 50, 76, 13), [[-331, -619], [-341, -599]], [[-322, -607], [-335, -592]]],
  [[[-322, -607], [-335, -592]], [[-306, -584], [-323, -574]]],
];
const wharf = ["q1", "q4", "wharf", deckPage];
// Only the ground floor contributes to the viewer's average elevation for each tower.
const deckLevel = (foot) => 100 - scene.hills.low - foot.reduce((s, [x, y]) => s + ground(x, -y), 0) / foot.length;
function walk(block, index, foot) {
  const path = walks[index], h = deckLevel(foot);
  block(ribbon(path, 0.04, 0.96), h - 5.5, h - 2.9, "#515259");
  block(ribbon(path), h - 2.9, h, pearl, "lit", "#bca689");
  for (const t of [0, 0.96]) block(ribbon(path, t, t + 0.04), h, h + 1.4, silver);
  if (index === 1 || index === 2) {
    const pavilion = path.slice(4, 11);
    block(ribbon(pavilion, 0.27, 0.85), h, h + 4, ink, "glass");
    block(ribbon(pavilion, 0.22, 0.91), h + 4, h + 4.85, pearl, "lit");
    for (const part of [path.slice(1, 4), path.slice(10, 13)]) block(ribbon(part, 0.12, 0.22), h, h + 1, "#647a44");
  }
}

building("w1017694360", [...wharf, osm("w1313149144")], ({ ring, height, block, band }) => {
  // Set the entrance back beside the public walk through the site.
  const lobby = ring.map(([x, y]) => [x, max(y, -524.3 + (x + 405) * 0.879)]);
  block(lobby, 0, 10, "#284965", "glass");
  block(ring, 10, 145, "#284965", "glass");
  block(ring, 145, height, "#30475e", "glass", iron, slope(6, 282));
  band(ring, [22, 42, 62, 82, 102, 122, 142], 0.87, pearl, 0.52, "lit");
  const a = [-397, -500], b = [-389, -500];
  block(strip(a, b, 0.5), 2, 153, dark);
  for (const t of [0, 1]) block(edge(a, b, t, 0.85, 0.9), 2, 154, pearl, "lit");
  for (const h of rows(4, 150, 4)) block(strip(a, b, 1.15), h - 0.85, h, "#7d8962");
  walk(block, 0, lobby);
}, "The tower height is published. The glass, open vertical slot and link to the Sky Deck are estimated from photos.");

building("w1267671507", wharf, ({ ring, height, block, band }) => {
  block(ring, 0, 93, "#4b6676", "glass");
  block(ring, 93, 215, "#124464", "glass");
  // Small pale frames, limited to a few strips on the river elevation.
  for (const [p, q] of [[[-326, -577], [-325, -586]], [[-325, -586], [-321, -593]], [[-326, -577], [-322, -562]]]) {
    const [a, b] = p[1] > q[1] ? [p, q] : [q, p];
    for (const h of rows(122, 210, 6.4)) block(edge(a, b, 0.5, 2.5, 0.6), h - 0.66, h, pearl);
  }
  block(ring, 215, height, "#3d6176", "glass", iron, slope(9, 260));
  band(ring, [91.2, 94], 1.25, iron);
  around(ring, (a, b, i) => {
    if (far(a, b) < 4.1 || i % 3 === 0) return;
    block(edge(a, b, 0.5, 2.25, 0.35), 26, 118, dark, "bands");
    block(edge(a, b, 0.5, 1.35, 0.32), 120, 211, "#51758b", "separate");
  });
  walk(block, 3, ring);
}, "The tower height is published. Its curved walls follow the map, with the roof slope, colours and link to the Sky Deck estimated from photos.");

for (const [id, index, from, to] of [["w1267671508", 1, 152, 213], ["w1267671509", 2, 235, 300]]) {
  const paths = index === 2 ? ["w1255468672", "w1104813682"] : ["w1335909072", "w1366071229", "w1366071230", "w1323984935", "w1313149144"];
  building(id, [...wharf, ...paths.map(osm)], ({ block, height }) => {
    const plan = arc(from, to, 49.5, 75.5, 12), r = ribbon(plan);
    // Keep the lower crescent and its posts behind the slip road. The
    // higher terraces still run the full arc above the pavement.
    const setback = ([x, y]) => index === 2 ? [x, max(y, -626.5 + (x + 345) * 0.516)] : [x, y];
    const terrace = ribbon(arc(index === 1 ? 151 : 223, index === 1 ? 223 : 301, 43, 77, 14)).map(setback);
    // The stairways up from the north and the William Street pavement
    // run below the ends of the two hotel wings.
    const base = index === 1 ? ribbon(arc(170, 223, 43, 77, 11)) : ribbon(arc(223, 291.5, 43, 77, 13)).map(setback);
    const level = deckLevel(base);
    block(base, 0, 8, "#64594f", "bands");
    // The public path from Neville Bonner Bridge crosses the western wing
    // at 45 degrees. Leave the deck and its edges open below the terrace.
    const across = ([x, y]) => (y - x + 123.7) / Math.SQRT2;
    if (index === 1) {
      for (const side of [-1, 1]) {
        const wall = terrace.flatMap((a, i) => {
          const b = terrace[(i + 1) % terrace.length], u = side * across(a) - 3.6, v = side * across(b) - 3.6;
          const cut = u >= 0 ? [a] : [];
          if ((u >= 0) !== (v >= 0)) cut.push(lerp(a, b, u / (u - v)));
          return cut;
        });
        block(wall, 8, 14.5, "#64594f", "bands");
      }
    }
    block(terrace, index === 1 ? 14.5 : 8, 24, "#64594f", "bands", "#717e5d");
    for (let j = 0; j < 26; j++) {
      const angle = (index === 1 ? 152 : 223) + (j + 0.5) * (index === 1 ? 71 : 76) / 26;
      const post = setback(polar(77.1, angle));
      if (index === 1 && abs(across(post)) < 4.2) continue;
      block(rect(post, 0.8, 0.76, angle), angle < 170 || angle > 291.5 ? 8 : 3, 22, "#493e35");
    }
    block(ribbon(plan, 0.21, 0.87), 24, 30, dark, "glass");
    block(r, 30, level - 5.5, "#29565b", "glass");
    for (const h of rows(29, level - 5, 4.4)) block(ribbon(arc(from, to, 74, 75.89, 10)), h - 0.44, h, dark);
    block(ribbon(arc(from, to, 72, 77.8, 12)), 23.3, 24.5, "#798a4e");
    block(ribbon(arc(from, to, 72, 78.1, 12)), 21.7, 22.6, "#b29f84");
    for (const t of [0, 11]) block(ribbon(plan.slice(t, t + 2)), 24, level - 5.42, "#867869");
    // Alternating metal blades on the river face, with a deep band of shade below the rooms.
    for (let i = 0; i < 12; i++) {
      const [a, b] = [plan[i][0], plan[i + 1][0]];
      block(edge(a, b, 0.5, 0.8, 0.35), 22, 30, silver);
      for (let j = 0; j < 3; j++) {
        const light = (i + j) % 3;
        block(edge(a, b, (j + 0.5) / 3, 0.44, 0.44), 30 + light * 6, level - 6 - (2 - light) * 7, ["#b7b7a0", "#d0ab64", "#54605e"][light]);
      }
    }
    walk(block, index, base);
    // Use a slim post for the recorded tip. Keep the low pavilion visible.
    const post = polar(58, (from + to) / 2);
    block(oval(post, 0.34, 0.34, 0, 6), level + 4.85, height, silver);
  }, "The published tip is 110.9 m, shown as a slim roof post. The Sky Deck is about 100 m above the river, with its width, supports and colours estimated from photos.");
}

building("r18377129", [...wharf, osm("w1341405146"), osm("w1462035429"), osm("w1313149144"), osm("w1104813682"), osm("w1580052408")], ({ block }) => {
  const r = [[-410, -539], [-377, -501], [-352, -494], [-344, -480], [-319, -501], [-295, -522], [-306, -535], [-276, -566], [-334, -613], [-347, -599], [-392, -592], [-410, -570]];
  // William Street passes underneath the podium. Leave both pavements
  // and the crossing path at its northern end open below the first terrace.
  const river = [[-336.4, -610.4], [-347, -599], [-392, -592], [-410, -570], [-410, -539], [-408.7, -537.5], [-403.1, -532.6]];
  const city = [[-352, -494], [-344, -480], [-319, -501], [-295, -522], [-306, -535], [-276, -566], [-317.4, -599.6], [-339, -575.1], [-333.4, -570.1], [-341.8, -560.7], [-347.4, -565.6], [-388.2, -519.4], [-362.8, -497]];
  for (const wall of [river, city]) block(ccw(wall), 0, 11.5, "#665950", "bands", "#838775");
  block(r, 11.5, 17, "#665950", "bands", "#838775");
  block(scale(r, 0.94), 17, 21, "#504a43", "glass", "#879060");
  block(oval([-359, -551], 34, 23, 45), 21, 23, "#b6a686", "none", "#aa9a80");
  block(oval([-372, -561], 15, 9, 45), 23, 23.4, "#599da4");
}, "The podium and the street beneath it follow OpenStreetMap. Its height, clearance, terraces and colours are estimated from river views.", ["Queen's Wharf podium", 23.4]);

// The two peaks beside the Botanic Gardens.
building("w683336940", ["kp8", "kp5", "east"], ({ ring, height, block, band }) => {
  const rim = [[-46, -313], [-27, -296], [-20, -293], [-14, -295], [-9, -301], [-6, -323], [-10, -333], [-18, -337], [-42, -333], [-48, -327], [-50, -320]];
  block(ring, 0, 9, dark, "glass");
  for (const [a, b] of [[9, 99], [106, 187], [195, 265]]) block(ring, a, b, "#143f62", "glass");
  for (const [a, b] of [[99, 106], [187, 195]]) {
    block(inset(ring, 1.3), a, b, dark);
    band(rim, [a + 0.1, b + 0.8], 0.9, "#486477", 0.25);
  }
  const levels = [34, 40, 46, 56, 62, 68, 83, 89, 95, 121, 130, 139, 151, 160, 166, 172, 178, 183, 198, 203, 208, 218, 224, 230, 237, 243, 249];
  // The pale lines turn the corners but stop short of the dark middle of the flats.
  for (const h of levels) {
    const corner = h > 209 || h < 170;
    const path = corner ? rim.slice(4, 8) : rim;
    const slab = corner ? [...path, [-22, -318]] : path;
    band(slab, [h], 0.84, "#d7e8f0", 0.84, "lit");
  }
  block(ring, 265, 268, "#2a4c63");
  block(scale(ring, 0.82), 268, height, iron);
}, "The published architectural height is 269.6 m and the tip is 269.7 m. The two recessed floors, silver bands and glass colour are estimated from photos.");

building("w521115344", ["q1", "q4", "kp1", "sb"], ({ rings, height, block, band, mast }) => {
  const r = rings[1], low = 179.1, peak = 224, bearing = 202;
  const along = ([x, y]) => x * sin(rad(bearing)) + y * cos(rad(bearing));
  const bottom = min(...r.map(along)), end = max(...r.map(along));
  const high = (p) => peak - (along(p) - bottom) * (peak - low) / (end - bottom);
  // One plane cuts both the curved glass wall and its silver edge. Keep the mechanical floor dark.
  block(scale(r, 0.91), 0, 14, iron, "glass");
  block(r, 14, 79, "#839ab8", "glass");
  block(scale(r, 0.985), 79, 85, "#424958");
  block(r, 85, peak, "#416d99", "glass", "#a39989", slope(peak - low, bearing));
  band(r, [14.1, 79.1, 85.5], 0.55, silver);
  // The broad south-west face has a dark central strip and paired uprights.
  const a = [-339.5, -695.5], b = [-325.5, -711.5];
  block(strip(a, b, 0.32), 3, 181, "#334e69", "glass");
  for (const t of [0.05, 0.28, 0.51, 0.74, 0.97]) block(edge(a, b, t, 0.8, 0.93), 4, 180, pearl);
  around(r, (p, q) => {
    const count = round(far(p, q) / 3.1);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      block(edge(p, q, t, 0.39, 0.52), 13.9, high(lerp(p, q, t)) - 1.1, "#d6d6cd");
    }
    // Divide the rim where the fall is steep so its upright face stays narrow.
    const steps = max(1, Math.ceil(abs(high(p) - high(q)) / 1.65));
    for (let j = 0; j < steps; j++) {
      const cap = strip(lerp(p, q, j / steps), lerp(p, q, (j + 1) / steps), 0.52, 0.62), levels = cap.map(high);
      const hi = max(...levels), lo = min(...levels);
      block(cap, lo - 0.65, hi + 0.34, pearl, "lit", pearl, slope(n(hi - lo), bearing));
    }
  });
  // Two dark panels set in from the parapet. Their tops share the fall of the main roof.
  for (const panel of [
    [[-327, -660], [-315, -713], [-321, -713], [-325, -710], [-338, -695], [-340, -689], [-340, -670], [-338, -665], [-333, -661]],
    [[-325, -659], [-300, -661], [-293, -664], [-288, -669], [-286, -676], [-288, -706], [-292, -712], [-299, -714], [-313, -714]],
  ]) {
    const z = panel.map(high), hi = max(...z), lo = min(...z);
    block(panel, lo - 1, hi + 0.36, iron, "none", "#37383e", slope(n(hi - lo), bearing));
  }
  mast([-300, -665], 214, height);
}, "The published height includes the mast and the top occupied floor is at 179.1 m. The slope, metal ribs, glass colour and mast position are estimated from photos.");

// Brisbane Quarter. The river hotel and the office tower are parts of The One on the map.
building("w1227322381", ["west", "george", "square", osm("w651860063"), osm("w651860064"), osm("w651860065"), ct("300-george-street/15957"), ct("w-brisbane/15956")], ({ rings, block, band, height }) => {
  const [one, office, hotel, podium] = rings;
  block(podium, 0, 15, "#aaa9a3", "bands", "#90978c");
  block(one, 15, 122, "#5a94ac", "glass");
  block(one, 122, 126, "#364755");
  block(one, 126, 253, "#47799a", "glass");
  block(one, 253, height, "#3c6381", "glass", iron, slope(6, 275));
  band(one, [149, 170, 191, 212, 233, 252], 0.46, silver, 0.36, "lit");
  const a = [-714, -147], b = [-682.5, -147];
  block(edge(a, b, 0.52, 7.5, 3.3), 15, 254, dark, "glass");
  for (const t of [0.41, 0.63]) block(edge(a, b, t, 1.35, 3.7), 15, 254, cream);
  block(oval([-715, -153], 3.6, 5.1, -8, 10), 15, 251, iron, "bands");
  block(office, 15, 173, "#50728a", "glass");
  block(scale(office, 0.97), 173, 182.2, "#506678", "glass", iron);
  band(office, rows(14, 181, 16.5), 0.48, silver);
  const p = [-710.5, -95.5], q = [-684, -129.5];
  block(edge(p, q, 0.49, 10, 0.95), 15, 179, "#354553", "glass");
  for (const h of rows(16, 179, 5.4)) block(edge(p, q, 0.49, 10, 1.25), h - 0.38, h, silver);
  block(hotel, 15, 123, "#426377", "glass");
  const u = [-749.5, -128], v = [-721.5, -103];
  block(edge(v, u, 0.86, 9, 1.15), 15, 126.8, pearl);
  block(hotel, 123, 126.8, pearl, "none", "#959597");
}, "The published heights are 261.7 m for The One, 182.2 m for 300 George Street and 126.8 m to the hotel tip. The podium follows the map and the glass, fins and crowns are estimated from photos.");

building("w482352141", ["quay", "square", "hill"], ({ rings: [r, base], block, height }) => {
  block(base, 0, 14.2, "#a6a095", "bands");
  block(r, 14.2, 245, "#153a5b", "glass");
  block(r, 245, height, "#52687a", "none", iron);
  const corner = [[-949, 115], [-939, 109.6], [-927, 108.7], [-918, 111.5], [-914, 119.5], [-913.5, 130], [-915, 138.9]];
  const balconies = [...corner, [-930, 128]];
  for (const h of rows(14.2, 245, 3.05)) block(balconies, h - 0.84, h, pearl);
  // White panels run up the less curved wall in irregular vertical groups.
  for (let i = 0; i < 9; i++) {
    const p = lerp([-950, 139], [-950.6, 119], (i + 0.5) / 9);
    for (let h = 20 + (i * 17) % 23; h < 233; h += 37) block(rect(p, 1.42, 1.16, -3), h, min(246, h + 10 + (i * 3 + h) % 16), pearl);
  }
}, "The published tower height is 249 m. The podium and curved plan follow the map, with balcony edges and colours estimated from photos.");

building("w224320346", ["soleil", "soleil2", "valley"], ({ rings: [r, base], height, block, band }) => {
  block(base, 0, 24, "#6a737c", "bands");
  block(r, 24, 239, "#354f66", "glass");
  block(r, 239, height, "#3c4f5e");
  around(r, (a, b) => {
    if (far(a, b) < 12) return;
    block(edge(a, b, 0.5, 1.15, 0.78), 24, 242, "#758691");
  });
  // Interrupted balcony stripes form a dark diagonal across the two longer sides.
  for (const [i, h] of rows(24, 240, 3.1).entries()) {
    const mid = max(0.05, min(0.95, (h - 90) / 70));
    for (const [a, b] of [[r[0], r[1]], i % 2 ? [r[3], r[4]] : [r[4], r[0]]]) {
      const t0 = h < 97 || h > 165 ? 0.04 : mid, t1 = h < 97 || h > 165 ? 0.96 : 0.99;
      block(strip(lerp(a, b, t0), lerp(a, b, t1), 0.64), h - 0.52, h, silver);
    }
  }
  band(r, [238.5], 0.5, pearl);
});

// Eagle Street and the bend of the river.
building("w140808831", ["east", "night", "eagle"], ({ height, block, band, fins, mast }) => {
  // Chamfered corners cut back below the apartments. The through floor separates them from the offices.
  const at = local([138.5, 87], 41);
  const plan = [[-20, -12], [-14, -20], [11, -20], [20, -12], [20, 12], [14, 20], [-14, 20], [-20, 13]].map(at);
  block(plan, 0, 43, "#bdb7ad", "separate");
  fins(plan, 4, 43, 2.3, 0.86, 0.4, cream);
  block(inset(plan, 2.3), 43, 50, dark);
  block(plan, 50, 148, "#6b797d", "glass");
  band(plan, rows(47, 149, 3.8), 1.37, pearl, 0.78);
  for (const p of plan) block(oval(p, 0.93, 0.93, 0, 6), 0, 149, pearl);
  // Open mechanical floors and deep triangular corner recesses between the uprights.
  block(inset(plan, 5.3), 148, 155, dark, "glass");
  for (const i of [1, 3, 5, 7]) {
    const a = plan[i], b = plan[(i + 1) % plan.length];
    for (const t of [0.2, 0.4, 0.6, 0.8]) {
      block(edge(a, b, t, 0.76, 0.8), 43, 155, pearl);
    }
  }
  const upper = [[-18, -14], [-9, -19], [12, -19], [21, -9], [21, 10], [10, 19], [-12, 19], [-18, 14]].map(at);
  block(upper, 155, 189, "#556370", "glass");
  band(upper, rows(152, 191, 3.5), 1.1, pearl, 1.3);
  // Offset the outside edge of alternate balcony slabs to make the triangular returns legible.
  for (const i of [1, 3, 5]) {
    const a = upper[i], b = upper[i + 1];
    for (const [j, h] of rows(152, 191, 3.5).entries()) {
      const [p, q] = out(a, b, 3.1);
      block([a, b, lerp(p, q, j % 2 ? 0.24 : 0.76)], h - 1.1, h - 0.05, pearl);
    }
  }
  for (const p of upper) block(rect(p, 1.18, 1.18, 41), 147, 192, pearl);
  block(inset(upper, 1.4), 189, 197, pearl, "bands");
  block(rect(at([-5, 2]), 19, 26, 41), 197, 200, pearl, "none", silver);
  for (const i of [1, 3, 5]) {
    const a = upper[i], b = upper[i + 1];
    block(strip(lerp(a, b, 0.56), lerp(a, b, 0.90), -1.18, 1.7), 190, 195, dark, "glass");
  }
  const pole = at([-4, 4]);
  mast(pole, 200, height, "#9f9f97");
  for (const h of [205, 210, 215, 221]) block(oval(pole, 2.6, 2.6, 0, 8), h - 0.47, h, silver);
}, "The published roof is 200 m high and the mast reaches 249.8 m. The cut corners, open floors and colours are estimated from photos.");

building("w134816032", ["east", "eagle", "night"], ({ block, height, band }) => {
  const r = [[97, 127], [132, 118], [137, 131], [140, 141], [143, 154], [144, 165], [109, 174]];
  block(scale(r, 0.87), 0, 14, dark, "glass");
  block(r, 14, 185, "#106ca5", "glass");
  band(r, [44, 95, 145, 184.5], 0.65, "#536879");
  block(scale(r, 0.76), 185, 194.23, "#394e60");
  band(r, [190.4, 194.7], 0.47, silver, 0.24);
  // Light piers on the two street faces. Leave out the branching pattern.
  for (const [a, b] of [[r[6], r[0]], [r[0], r[1]]]) {
    for (const t of [0.2, 0.5, 0.8]) block(edge(a, b, t, 1.16, 0.6), 0, 184.8, "#c4cecd");
  }
  around(r, (a, b) => {
    const count = round(far(a, b) / 5);
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count;
      block(edge(a, b, t, 0.64, 0.32), 184.8, j === 1 ? height : 194.7, silver, "lit");
    }
  });
}, "The published height is 194.7 m to the crown and 199.7 m to the tip. The pale piers, glass colour and open crown are estimates.");

building("w134816031", ["eagle", "east"], ({ ring, height, block, band, fins }) => {
  block(scale(ring, 0.84), 0, 11, iron, "glass");
  block(ring, 11, 134, "#b7b9b9", "bands");
  band(ring, rows(8, 135, 7), 1.08, pearl, 0.8);
  fins(ring, 2, 136, 7, 0.68, 0.93, "#ddd7c7");
  block(ring, 134, height - 0.82, "#dddcd4", "bands", silver);
  band(ring, [height], 0.82);
});

for (const [id, turn] of [["w138278498", 224], ["w135843087", 222]]) {
  building(id, ["eagle", "kp1"], ({ ring, height, block, fins }) => {
    const shoulder = height - (height > 120 ? 16 : 11);
    block(ring, 0, shoulder, "#e4e2d7", "bands");
    block(ring, shoulder, height, pearl, "none", "#b8cad0", slope(height - shoulder, turn));
    fins(ring, 5, shoulder, 50, 1.7, 0.59, pearl);
    around(ring, (a, b) => {
      if (far(a, b) < 16) block(strip(a, b, 0.54), 0, shoulder, pearl);
    });
    if (id === "w135843087") {
      const cover = [[19.2,168], [30.5,155.6], [39,163], [27,177]];
      block(cover, 4.4, 4.7, "#34363a", "none", "#fffdf8");
      for (const p of [[31.7,157.8], [21.6,167.9]]) {
        block(rect(p, 0.32, 0.32, 41), 0, 4.6, "#262626");
        block(rect(local(p, 41)([3.7,0]), 7.7, 0.34, 41), 4.18, 4.48, "#232322");
      }
    }
  });
}

// Creek Street. The glass tower above Elizabeth Street rests on splayed pairs of piers.
building("w108180180", [], ({ height, block, band, fins }) => {
  const at = local([38, 98], 41), plate = rect([0, 0], 25, 29).map(at);
  block(rect([0,-2], 16, 20).map(at), 0, 6.6, "#344440", "glass");
  for (const [x,y] of [[-8,11.3], [0,11.3], [8,11.3], [10.6,1.5], [10.6,-8]]) for (const sign of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      const lean = sign * (0.55 + i * 0.15);
      const p = y === 11.3 ? [x + lean,y] : [x,y + lean];
      block(rect(p, 1.15, 1.15).map(at), i * 0.41, (i + 1) * 0.41, "#fbf8ee");
    }
  }
  for (const y of [-10, 0]) block(rect([-10,y], 1.4, 1.4).map(at), 0, 6.4, pearl);
  block(inset(plate, -1.2), 6.15, 6.95, "#e0ded6", "none", "#fefff8");
  block(plate, 6.95, height - 3.4, "#344d5b", "glass");
  band(plate, rows(7, height - 3.4, 3.75), 0.33, "#293942", 0.15);
  band(plate, [29.4, height - 3.3], 1.05, silver, 0.58);
  fins(plate, 7, height - 3.4, 4.7, 0.15, 0.21, iron);
  block(scale(plate, 0.73), height - 3.4, height, iron);
}, "The plan follows the mapped corner. The height, overhang, colours and sloping columns are estimated from street photos.", ["295 Elizabeth Street", 59]);

building("w93414425", [], ({ ring, block, band, height, fins }) => {
  const glass = "#172324", cap = "#393f40", tower = inner(ring, 3.3);
  block(inner(ring, 1.35), 0, 4.7, glass, "glass");
  block(ring, 4.7, 20, glass, "glass");
  band(ring, [5.15, 20.1], 0.9, cap, 0.15);
  block(tower, 20, height - 2, "#303f49", "glass");
  band(ring, [8.8, 12.45, 16.1], 0.14, silver, 0.11);
  fins(ring, 4.9, 20, 2.2, 0.16, 0.22, "#dde1df");
  fins(tower, 20, height - 2, 2.2, 0.16, 0.19, "#c3c9c8");
  fins(ring, 0, 4.8, 8, 0.63, 0.05, "#bebaae");
  block(inner(ring, 6), height - 2, height, cap);
}, "The footprint and height follow OpenStreetMap. The glass, mullions and podium setback are estimated from street photos.", ["40 Creek Street", 58.4]);

// Eagle Street. The entrance is a deep, open cream frame in front of the striped office floors.
building("w136558081", [], ({ ring, height, block, band }) => {
  const plaster = "#ffe8bf", frame = "#e9e3d6", a = [172.5,377], b = [156,362];
  const front = (start, end, back, depth) => strip(lerp(a, b, start), lerp(a, b, end), depth, -back);
  block(inner(ring, 2.2), 0, 9.8, "#2c4548", "glass");
  block(ring, 9.8, height - 4, "#252f42", "glass");
  band(ring, storeys(9.89, height - 3.91, 4.15), 1.96, frame, 0.29);
  for (const p of ring) block(rect(p, 1.22, 1.22, 42), 0, height - 3.6, frame);
  block(inner(ring, 3.4), height - 4, height, frame, "bands");
  block(front(0.43, 0.96, -3.2, 4.3), 5.6, 6.03, plaster);
  block(front(0.43, 0.96, -3.2, 4.3), 9.24, 9.96, plaster);
  for (const [t, end] of [[0.43,0.53], [0.91,0.96]]) block(front(t, end, -3.15, 4.3), 6, 9.29, plaster);
  for (const t of [0.16, 0.46, 0.68, 0.91]) block(front(t, t + 0.053, -1.1, 0.28), 0, 5.8, "#ccbcaa");
  block(front(0.63, 0.87, -3, 5.9), 5.46, 5.85, plaster);
  block(front(0.54, 0.9, 0.35, 1.1), 6, 9.25, "#42857c", "glass", "#35625d");
}, "The outline and height follow OpenStreetMap. The bands and the depth, height and colour of the entrance are estimated from street photos.", ["175 Eagle Street", 96]);

building("w138278959", [], ({ ring, block, band, height }) => {
  const white = "#f4ead5";
  block(inner(ring, 1.65), 0, 4.3, "#343d3d", "glass");
  block(ring, 4.3, height - 5, "#273039", "glass");
  band(ring, storeys(4.39, height - 4.91, 3.8), 2.14, white, 0.42);
  block(ring, height - 5, height - 0.88, "#66727a", "glass");
  block(inset(ring, -0.48), height - 0.88, height, white);
  around(ring, (a, b) => {
    const n = round(far(a, b) / 5.6);
    for (let j = 0; j < n; j++) block(edge(a, b, j / n, 0.24, 0.5), 0, height - 4.8, "#453e33");
  });
}, "The footprint follows OpenStreetMap. The height of about twelve storeys and the spacing and colours of the bands are estimated from street photos.", ["ANL House", 50]);

// The rounded north end wraps around the mechanical floors. Keep the
// saw-tooth glass returns at the back clear of the stone bands.
building("w140804995", ["kp5", "east"], ({ rings, block }) => {
  const hull = rings.at(-1), glass = "#286b79", stone = "#b1a08c";
  const bow = [[163,-107.5], [152,-109], [147.5,-111], [143.5,-113.5], [140,-116.6], [137,-120],
    [134.6,-124.2], [133,-129], [132.3,-134], [132.5,-139], [133.5,-146.5]];
  const face = [...bow, [147,-150], [162,-124]];
  block(scale(hull, 0.93), 0, 10, "#304944", "glass");
  block([...hull.slice(0, 23), ...bow, ...hull.slice(-2)], 10, 144.7, glass, "glass");
  // Only the stone projects. Each course follows both curves in one piece.
  const skin = inset(face, -0.29);
  for (const [lo, hi, count] of [[13.5, 68, 15], [75, 113.5, 11], [120.5, 144.7, 7]]) {
    for (let j = 0; j < count; j++) {
      const y = lo + (hi - lo) * j / count;
      block(skin, y, y + 1.37, stone, "none", "#91877c");
    }
  }
  for (const base of [10, 68, 113.5]) {
    const h = base === 10 ? 3.5 : 7;
    block(skin, base, base + h, stone);
    for (let j = 0; j < 9; j++) {
      const a = bow[j], b = bow[j + 1], count = round(far(a, b) / 1.83);
      for (let i = 0; i < count; i++) {
        block(edge(a, b, (i + 0.5) / count, 0.88, 0.4), base + 0.54, base + h - 0.55, "#333739");
      }
    }
  }
  for (const [i, r] of rings.slice(0, -1).entries()) {
    block(r, 144.7, i === 0 ? 162 : i < 5 ? 154 : 146, "#347886", "glass", iron);
  }
}, "The published height is 162 m. The stepped crown follows the mapped parts and the stone bands and dark slots are estimated from photos.");

building("w140804554", ["east"], ({ ring, block, height }) => {
  const white = "#fbf8ed", dark = "#454d54", glass = "#41666b", red = "#b72037";
  const rim = [[72,-152.3],[69,-153],[68,-166],[80,-182.5],[93,-185],[96,-175],[95,-166],
    [93.5,-162],[91,-158.8],[87,-155],[83,-153],[81,-152.5]];
  block(ring, 0, 13, "#c7d0cf", "bands");
  block(inset(rim, 1.25), 13, 122, glass, "glass");
  const face = (x, w, a, b, c, n = -152.7) => block(rect([x, n], w, 2.55), a, b, c);
  for (const x of [71, 76.5, 82]) face(x, x === 82 ? 0.99 : 0.48, 13, 123, x === 82 ? white : dark);
  block(edge(rim[8], rim[9], 0.54, 3.44, 0.14, 1.9), 13, 125, red);
  block(edge(rim[7], rim[8], 0.42, 0.88, 0.1, 1.8), 13, 124, white);
  block(edge(rim[9], rim[10], 0.68, 0.71, 0.2, 2), 13, 126.5, white);
  const lip = inset(rim, -0.36);
  for (let j = 0; j < 35; j++) {
    const y = 13.2 + j * 3.1;
    block(j % 9 === 0 ? lip : rim, y, y + (j % 9 === 0 ? 0.8 : 0.38), j % 9 === 0 ? white : "#e1e4e2");
  }
  block(inset(rim, 1.8), 122, 125.7, white);
  face(76.5, 14.2, 120.3, 122.64, "#717a7e");
  face(88.9, 1.69, 115.5, 126, white, -157.1);
  block(rect([82,-166.6], 17.2, 15.6), 125.7, height, white, "none", "#aeb3b1");
  block(rect([83,-157.6], 10.8, 5.96), 123.8, 130.96, white);
  face(82, 0.94, 122.5, 129.4, white, -154.4);
}, "The height is published. The white crown, upright red recess, curved balconies and setbacks within the mapped plan are estimates from photos.");

// Edward and Mary Streets. The two directions of the street grid are 49
// and 139 degrees. 120 Edward turns its square lid to face its own corner.
const grid = 41;
const fromMap = "The footprint and height follow OpenStreetMap. The roof, colours and spacing of the windows are estimates from photos.";
building("w49748164", [], ({ block, ring, height }) => {
  const c = [-59.5,-144], at = local(c, -5), stone = "#d0bfaa", edge = "#c3beb0";
  const lobes = [[-15,-14],[15,-14],[18,-10],[20,-5],[20.5,0],[20,5],[18,10],[15,14],
    [12,14],[9,16.6],[5,18.2],[0,18.9],[-5,18.2],[-9,16.6],[-13,14],[-15,14],[-19,7],[-20,0],[-19,-7]].map(at);
  block(ring, 0, 6, stone, "bands");
  block(scale(lobes, 0.91, c), 6, 80.8, "#303338", "glass");
  for (let i = 0; i < 20; i++) block(lobes, 7.5 + i * 3.67, 8.03 + i * 3.67, edge);
  // Pale service spine between the rounded wings.
  block(rect(at([12.4,12.1]), 6.5, 6.3, -5), 5.5, 84.1, stone, "separate");
  for (const [x, y] of [[15.65,15.25],[15.65,9],[9.1,15.25]]) block(rect(at([x,y]), 0.49, 0.49, -5), 5.5, 84.3, pearl);
  block(rect(c, 31.1, 30.5, -5), 78.7, 84.8, stone, "bands");
  const lid = rect(c, 33.7, 32.6, -5);
  block(lid, 84.8, 86.8, "#524944", "none", "#8f8880");
  const roof = rect(c, 35.84, 34.74, -5);
  block(roof, 86.73, 87.04, edge, "none", "#747777");
  around(roof, (a, b) => block(strip(a, b, 0.07, 0.28), 87.01, 87.15, edge));
  block(rect(at([-1,0]), 17.2, 13, -5), 87.15, 91.9, "#bab8b2", "bands", "#797d7e");
  block(rect(at([-1,0]), 18, 13.8, -5), 91.9, 92.34, iron);
  for (const i of [-1,1]) block(rect(at([-1,i*3]), 16, 5.4, -5), 92.34, height, "#536478");
}, "The map gives the outline and height. The two bows, projecting sunshades and square lid are estimated from photos.", ["120 Edward Street",93]);

building("w141621913", [ct("144-edward-street/30777")], ({ block, height }) => {
  const c = [-99.75,-97], at = local(c, grid), concrete = "#c1b8a5", window = "#2b353c";
  const bay = (x, y, w, d) => rect(at([x,y]), w, d, grid);
  block(bay(0,0,32.8,26.6), 0, 86.6, window, "glass");
  for (const side of [-1,1]) {
    for (const y of [-13.2,-4.4,4.4,13.2]) block(bay(16.57*side,y,1.4,1.17), 0, 88.9, concrete);
    for (const v of [-8.8,0,8.8]) {
      for (let i = -2; i <= 2; i++) block(bay(side*16.55,v+i*1.31,0.37,0.18), 4, 85.97, "#b5b4a9");
      block(bay(16.85*side,v,0.29,7.7), 83, 86.14, pearl);
    }
    block(bay(0,13.32*side,31.6,0.67), 1, 86.4, "#a5988a", "bands");
    for (const x of [-14,-10,-6,-2,2,6,10,14]) block(bay(x,13.7*side,0.41,0.32), 0, 87.1, concrete);
  }
  block(bay(0,0,34.5,27.72), 86, 89, concrete, "none", "#858787");
  for (const x of [-7,6]) block(bay(x,1,9,18), 89, height, silver, "none", pearl);
}, "OpenStreetMap gives 90 m, used here. The Skyscraper Center gives 82 m. The roof corners in a photo suggest about 95 m. The three dark bays, concrete piers and pale band under the roof are estimated from the map and photos.");

// The two earlier towers still appear as separate parts in the extract.
building("w49748166", ["https://midtowncentre.com.au/the-building/"], ({ block, rings, height }) => {
  const at = local([-75.5,-183.8], grid), face = "#34383c", cap = "#4c4140";
  const box = (x,y,w,d) => rect(at([x,y]), w, d, grid);
  block(rings[2], 0, 13, "#605850", "bands");
  block(box(0,0,27,77), 13, 96.4, face, "glass", iron);
  for (const y of [-25,-12,0,12,25]) block(box(13.55,y,0.7,1.41), 13, 96.29, "#2c2c2c");
  for (const h of [22,31,40,49,58,67,76]) block(box(13.58,0,1.27,76.8), h, h + 0.56, "#bfb8b2");
  for (let j = -19; j <= 19; j++) block(box(13.82,j*1.96,0.45,0.22), 77, 96.05, j%3 ? "#705d52" : "#494449");
  block(box(-1,0,23,67), 96.4, 97.25, iron);
  for (const y of [-20,20]) {
    block(box(-1,y,21,27.5), 97.25, height, cap, "none", "#797878");
    block(box(9.67,y,0.53,14.6), 97.48, 100.7, "#373335");
  }
}, "The published height is 101.3 m. The joined centre, setbacks, two roof enclosures and bronze fins are estimates from the mapped wings and photos.");

building("w128686875", ["kp5"], ({ block, ring, height }) => {
  const at = local([-165.5,-146.95], grid), white = "#f9f8ee", slate = "#35383b";
  const box = (x,y,w,d) => rect(at([x,y]), w, d, grid);
  block(ring, 0, 18, "#d6c8b8", "bands");
  block(box(-1,0,34.3,34.2), 18, 132.7, slate, "glass", iron);
  block(box(16,0,1.3,33.9), 18, 135.6, slate);
  block(box(17,4.7,2,9.2), 18, 132.5, "#344d50", "glass");
  for (const y of [-0.7,10.1]) block(box(18.55,y,6.2,1.94), 17, 133.89, white);
  for (let i = 0; i < 36; i++) {
    const y = 18.9 + i * 3.14;
    block(box(19.4,4.7,4.33,9.52), y, y + 0.44, white);
    block(box(16.55,-9,1.33,13.8), y + 0.11, y + 0.45, "#535458");
  }
  block(box(19,4.7,5.4,12.7), 131.7, 134.67, white);
  block(box(0,0,32,32.6), 132.7, 137.35, "#4a4949");
  block(box(13.6,3.6,11.4,6.7), 132.71, height, white);
}, "The height is published and the street walls follow the map. The dark upper walls and white balcony frame are estimated from photos.");

building("w49748163", [], ({ ring, block, band }) => {
  const at = local([-25.25,-180.5], grid), face = rect(at([0,-1]),31,23.1,grid);
  block(ring, 0, 10, "#938780", "bands");
  block(face, 10, 66.7, "#483930", "glass", "#666566");
  band(face, rows(10,66.7,3.69), 0.47, "#6d5c53", 0.26);
  block(rect(at([-8,6]), 13.5, 9.5, grid), 10, 71.5, "#eee8dd", "separate");
  block(rect(at([-9,1]), 12.5, 18.5, grid), 66.75, 70.91, "#eee8dd", "none", "#c8ac84");
  block(rect(at([8.7,11.7]), 15.5, 3.2, grid), 7, 39.2, "#a6a298");
  for (let i=0; i<3; i++) block(oval(at([4.5+i*4,11.8]), 1.81, 1.17, grid, 8), 39.2, 40.6+i*0.35, "#52663f");
}, "The footprint follows the map. The height, brown glass, pale service core and planted terrace are estimates from photos.", ["100 Edward Street",71.5]);

// The plant at 200 Mary sits below the top of the perimeter wall. Each
// sloping course has four trapezoids meeting at their mitred corners.
building("w49748192", [], ({ ring, block }) => {
  const at = local([48.25,-106.75], grid), sand = "#a98767", brown = "#775f51", window = "#373f45";
  const box = (x,y,w,d) => rect(at([x,y]), w, d, grid);
  block(ring, 0, 9.4, "#c6b7a5", "bands");
  const shaft = box(0,0,27.65,33.9);
  block(shaft, 9.4, 79, window, "glass");
  for (const y of rows(9.4,79,3.93)) {
    const rim = box(0,0,29.1,35.3);
    block(rim,y-0.94,y,brown, "none", "#b69e85");
  }
  // Square courses about the centre of the shaft. Each side runs 6.4 m
  // from the edge of the roof to the open plant court.
  const rimAt = t => scale(box(0,0,32.74,32.74), 1 - t * 12.8 / 32.74, at([0,0]));
  block(box(0,0,32.74,35.36), 78.7, 79.1, brown);
  block(rimAt(1), 78.9, 93.37, sand, "none", "#6c6764");
  const course = (start, end, low, high, paint) => {
    const a = rimAt(start), b = rimAt(end);
    for (let i = 0; i < 4; i++) {
      const j = (i+1)%4;
      block([a[i],a[j],b[j],b[i]], 78.95, high, paint, "none", paint, slope(high-low, (139-i*90+360)%360));
    }
  };
  course(0,0.18,79.1,81.5,brown);
  course(0.18,0.24,81.5,82.4,window);
  course(0.24,1,82.4,93.28,sand);
  for (let i=0; i<4; i++) {
    const span = loop => [0.355,0.645].map(t=>lerp(loop[i],loop[(i+1)%4],t));
    for (const t of [0.62,0.75,0.88]) {
      const y = 82.4 + (t-0.24)*10.88/0.76;
      const pane = [...span(rimAt(t)), ...span(rimAt(t+0.049)).reverse()];
      block(pane, y-0.32, y+0.83, window, "none", window, slope(0.7, (139-i*90+360)%360));
    }
  }
  const rim = rimAt(1);
  around(rim, (a,b,i) => block(strip(a,b,0.1,0.26), 93.02, 97.05 + (i%2)*0.05, "#e8cda9", "none", pearl));
  block(box(0,-7.65,19.6,3.55), 93.37, 95.73, "#8e765d", "none", "#a48a71");
  block(box(-6.48,1.88,6.48,12.9), 93.37, 96.44, "#8b7964", "none", "#b59474");
  for (const y of [-1.27,4.32]) {
    const plant = oval(at([6.58,y]), 1.95, 1.95, grid, 12);
    block(plant,93.37,95.76, "#b3b4ad");
    block(scale(plant,0.86),95.76,95.94,"#545459");
  }
  for (const x of [-3,3.92,9.33]) block(box(x,1.88,0.22,12.9), 93.37, 96.18, silver);
  for (const y of [-3.6,1.92,7.02]) block(box(3.14,y,12.68,0.18),95.97,96.25,silver);
}, "The plan follows OpenStreetMap. The height, concrete slopes, sunken roof and plant are estimated from photos.", ["200 Mary Street",97.1]);

building("w140794031", [], ({ ring, block, band, height }) => {
  const white = "#f7f4ee", c = [30.5,-240.8];
  block(scale(ring,0.95,c), 0, 69, "#354248", "glass");
  band(ring, rows(4,69,4.06), 1.35, white, 0.1);
  block(ring, 69, 70.55, white);
  block(rect(c,17.5,26.5,grid), 70.55, 73.7, white, "bands");
  block(rect([30,-240],11.5,17,grid), 73.7, height, white, "none", "#a5aaac");
}, fromMap, ["RACQ House",77]);

building("w612259681", [osm("w140794074"), osm("w49748169")], ({ rings: [r, podium], block, band }) => {
  block(podium, 0, 4, "#c2b6a3", "bands");
  block(r, 4, 68.95, "#473d38", "glass");
  band(r, rows(5,69,4.4), 0.54, "#746555", 0.23);
  for (const i of [1,3,5,7]) block(strip(r[i],r[i+1],0.6), 3.7, 69.74, "#bca488");
  block(inset(r,-0.18), 68.95, 69.56, "#e2d7c2", "none", "#b1aaa0");
  block(rect([-13,-252],17,11.5,grid),69.56,72.4,"#83807c");
  for (const x of [-6,0,6]) block(oval(local([-13,-252], grid)([x,0]),2.4,2.4,0,10),72.4,73,silver,"none",iron);
}, "The two mapped parts give the plan and height. The bronze glass, stone corners and plant are estimates from photos.", ["133 Mary Street",73]);

building("w49748161", [], ({ ring, block, height }) => {
  const white = "#f5f2e7";
  block(ring, 0, 10.6, "#d6cdbe", "bands");
  block(ring, 10.6, 69.5, white, "separate", "#bcbdb9");
  // The corner nearest the city is a solid return beside the window grid.
  block(rect([134.4,-246.4],10.5,11.5,grid), 10.1, 74, white);
  block(rect([152.6,-231.7],32.6,9.65,grid), 69.45, 72.1, white, "bands", "#8eb7b4");
  block(rect([140.8,-242.3],9,9.8,grid), 72.1, height, white);
  block(rect([168,-265],11.9,23,10), 69.48, 73.6, "#e4e4d9");
}, fromMap, ["Stamford Plaza",77]);

building("w49748196", [], ({ ring, block, band }) => {
  block(ring, 0, 42.9, "#f6f5ef", "bands", "#b4b6b2");
  band(ring,[41.8],1.1,"#f6f4ec");
  block(rect([115,-211],16,15,grid),42.9,45,pearl,"none",silver);
}, fromMap, ["10 Felix Street",45]);

building("w140793981", [], ({ ring, block }) => {
  block(ring, 0, 70.6, "#e4ceb5", "separate", "#d7c9b3");
  block(rect([53,-266.3],17.6,9.4,grid),70.6,73,cream);
}, fromMap, ["River Quarter",73]);

// Scott Street, the river end of the bridge and the smaller bows just
// upstream. Leave the two taller blocks at the published heights below.
building("w50127163", [], ({ ring, block }) => {
  block(ring, 0, 5, pearl);
  block(scale(ring,0.9), 5, 45.3, "#5c6263", "glass");
  for (let i=0; i<12; i++) block(ring,5.2+3.26*i,6.24+3.26*i,"#ddd7c6");
  block(ring,45.3,46.2,pearl);
  block(rect([602,-162],13,10,9),46.2,48,cream);
}, "The plan follows the map. The height, balconies and colours are estimated from the map and photos.", ["1 Scott Street",48]);

building("w26253829", [], ({ ring, block, band }) => {
  block(scale(ring,0.91),0,50.1,"#566469","glass");
  band(ring,rows(1,49.6,3.34),1.07,"#f7f4eb",0.2);
  block(ring,50.1,51.2,pearl);
  block(scale(ring,0.53),51.2,53,pearl,"none",silver);
}, fromMap, ["Bridgeport Apartments",53]);

building("w50544661", [], ({ ring, block, band }) => {
  block(ring, 0, 5.8, "#c6b9ab");
  for (const [x,y,turn,high] of [[553.5,-277,1,45.8],[551,-302,22,41],[541,-330,10,43]]) {
    const r = oval([x,y],10.5,14.92,turn,12);
    block(scale(r,0.9),5.8,high-1.4,"#596265","glass");
    band(r,rows(6.3,high-1.5,3.22),1.05,"#f5f4ee",0.1);
    block(r,high-1.4,high-0.69,pearl);
    block(scale(r,0.53),high-0.69,high,pearl);
  }
}, "The curved wings share a mapped base. The height, setbacks and balcony bands are estimated from the map and photos.", ["Main Street apartments",46]);

building("w44173034", ["queen", "kp5"], ({ ring, height, block, band }) => {
  block(ring, 0, 183, "#d5cec0", "separate");
  const curve = ring.slice(5);
  block([...curve, [130, 425]], 6, 194, "#597488", "glass");
  const ledge = [curve[0], curve[2], curve[4], curve.at(-1), [130, 425]];
  band(ledge, rows(6, 190, 3.12), 0.75, cream, 1.2);
  block(ring, 183, 197, "#bdb7af", "bands");
  block(scale(ring, 0.93), 197, height, "#906e54", "none", iron, slope(8, 230));
  for (const p of [ring[0], ring[5], ring.at(-1)]) block(rect(p, 1.45, 1.75), 0, 198, pearl);
});

building("w1568527390", ["east4", "east7", "night", osm("w1568527388"), osm("w1568527389")], ({ rings: [, base], height, block, band }) => {
  // A recessed glass lobby leaves the river walk open under one flat slab.
  block([[233,439], [249,430], [266,457], [263,473], [252,469], [244,459]], 0, 10.6, "#e4c99f");
  block([[242,452], [255,448], [261,466], [251,474.5], [244,469]], 0, 10.6, "#537c77", "glass");
  for (const p of [[236,431], [258,426], [274,464], [248,476], [233,448]]) {
    block(oval(p, 0.82, 0.82, 0, 8), 0, 10.6, "#909592");
  }
  block(base, 10.6, 12.5, "#c39a71");
  for (let i = 0; i < 4; i++) {
    const terrace = scale(base, 1 - i * 0.035), h = 12.5 + 4.5 * i;
    block(scale(terrace, 0.94), h, h + 4.5, "#665749", "bands");
    block(terrace, h + 3.15, h + 3.73, "#b68e6b");
    block(terrace, h + 3.73, h + 4.53, "#566b37");
  }
  // Keep the two wings and the waist between them in a single outline.
  const shaft = [[239,427], [260,430], [265,445], [257,449], [260,454], [266,451], [272,462],
    [260,477], [241,466], [250,456], [244,449], [234,447]];
  block(shaft, 30.5, 176.5, "#57908d", "glass");
  band(shaft, rows(34, 176, 3.33), 0.57, "#bcb4a5", 0.56);
  band(shaft, [33.1, 176.8], 1.9, "#725744");
  for (const [c, turn] of [[[251, 438], 12], [[257, 463], 38]]) {
    block(rect(c, 18, 17, turn), 176.5, height, "#846b53", "bands", "#716a60");
  }
}, "The published height and mapped podium locate the two wings. The setbacks, green terraces, bands and colours are estimates.");

// George Street and Ann Street. Broad floor plates at street level often hide a much narrower tower.
building("w963343037", ["boxes", "square", "west", osm("w845873725")], ({ block, band, height, mast }) => {
  const c = [-633.5, -187.4], at = local(c, 41);
  // The five projecting rooms are separate on the map.
  // Entrance at the end of the walk from George Street.
  block([[-34.5,-24], [-6,-24], [-6,-12], [2,-12], [2,-24], [34.5,-24], [34.5,14], [-34.5,14]].map(at), 0, 9, "#56636a", "glass");
  for (const [i, x] of [-28, -14, 0, 14, 28].entries()) {
    const width = i === 2 ? 9 : 11.5, depth = [67, 55, 60, 52, 65][i];
    const box = rect(at([x, -7]), width, depth, 41);
    const color = ["#d49b4d", "#b96c58", "#96ab75", "#d8bf55", "#e09b72"][i];
    block(box, 9, 21, color, "none", "#95958a");
    for (const j of [0, 2]) {
      const a = box[j], b = box[j + 1];
      block(edge(a, b, 0.5, width * 0.65, 0.2), 12, 17, "#444b4c", "glass");
    }
  }
  const body = rect(c, 64, 28, 41);
  block(body, 21, 117, "#c5cdd2", "bands");
  block(rect(at([30, 0]), 8, 28.5, 41), 20, 122, "#849aa8", "glass");
  block(scale(body, 0.91), 117, 121, dark);
  const upper = rect(c, 73, 29, 41);
  block(upper, 121, 151, "#263e56", "bands", iron);
  band(upper, [126, 133, 140, 147], 0.4, silver);
  mast(at([15, -6]), 151, height);
}, "The office block is 151 m tall and the published tip reaches 165 m. The coloured boxes, overhang and mast position are estimated from photos.");

building("w153545818", ["west", "square"], ({ ring, block, band, height }) => {
  const c = [-835.7, 17.2], at = local(c, 41);
  block(ring, 0, 10, iron, "glass");
  const slab = rect(c, 37.3, 40, 41);
  block(slab, 10, 137, "#288887", "glass");
  const colours = ["#af7259", "#ba8554", "#957068", "#b49767"];
  for (const [i, h] of rows(9, 138, 3.87).entries()) band(slab, [h], 1.57, colours[i % 4], 0.42);
  block(rect(c, 33, 30, 41), 137, 143, "#465e61", "bands");
  for (const x of [-14.4, 14.4]) {
    const fin = rect(at([x, 0]), 8.6, 40.6, 41);
    block(fin, 137, height - 1.72, sea, "glass");
    band(fin, [141, height], 1.72, "#b6815d");
  }
});

building("w153545827", ["office", "square"], ({ ring, height, block, fins, band }) => {
  const c = [-808, 46.5], r = rect(c, 48.5, 35.8, -49);
  block(ring, 0, 11, dark, "glass");
  block(r, 11, 68, "#557a81", "glass");
  block(scale(r, 0.92), 68, 74, dark, "glass");
  block(r, 74, 138, "#286784", "glass");
  fins(r, 14, 138, 3.2, 0.34, 0.41, "#7898a5");
  band(r, rows(14, 138, 13.6), 0.54, "#a6bfc9");
  block(scale(r, 0.85), 138, 143, iron);
  block(rect(local(c, -49)([-4, 4]), 36, 26, -49), 143, height, silver, "bands", "#737e87", slope(3, 228));
}, "The Skyscraper Center gives an architectural height of 149.9 m and a lower tip of 149.4 m. The higher figure sets the roof. The blue glass, fins and slope are estimates from photos.");

building("w144179730", ["george", "west"], ({ ring, height, block, mast, band }) => {
  const r = rect([-611, -83], 40, 32, 41);
  block(ring, 0, 11, "#647777", "glass");
  block(r, 11, 139, "#215963", "glass");
  band(r, rows(11, 139, 4.0), 0.98, "#97a9a6");
  for (const p of r) block(rect(p, 1.35, 1.35, 41), 8, 143, silver);
  block(scale(r, 0.94), 139, 143, pearl);
  mast([-603, -85], 143, height, pearl);
}, "The map stops at the roof, about 143 m. The published height includes the mast reaching 171 m and the colours are estimated from photos.");

building("w141295964", ["ann", "george"], ({ ring, block, band, fins, mast, height }) => {
  const at = local([-656, 44], -49);
  block(ring, 0, 15, "#a48061", "bands", "#78865a");
  block(rect(at([1, -11]), 61, 13.4, -49), 15, 132.14, "#a3a4a1", "separate");
  for (const side of [-1, 1]) {
    for (const [i, lo, hi] of [[0, 15, 54], [1, 58, 94], [2, 98, 132]]) {
      const x = 15.2 * side;
      const r = rect(at([x, 5]), i === 2 && side < 0 ? 26 : 28.8, 24.7, -49);
      block(r, lo, hi, "#387681", "glass");
      band(r, rows(lo, hi, 4.2), 0.68, "#909fa6", 0.66);
      if (i < 2) {
        block(scale(r, 0.78), hi, hi + 4, dark, "glass");
        band(r, [hi + 0.7], 0.7, "#758759");
      }
      if (i === 2 && side < 0) fins(r, lo, hi + 5, 2.7, 0.54, 0.77, "#af9673");
    }
  }
  block(rect(at([0, 0]), 57, 28, -49), 132, 139, iron, "bands");
  mast(at([12, 1]), 138, height);
}, "The published height includes a tip 1.1 m above the main roof. The garden levels, pale service wall and metal screens are estimated from photos.");

// Set back from the wide podium, 480 Queen was drawn as 14 residential floors.
building("w26387267", ["four", "east4"], ({ ring, block, fins, band, height }) => {
  const r = rect([171, 503], 48, 39, 41), stone = ["#c3b3a2", "#d1c3b4", "#b0a294"];
  // Cut the Adelaide Street entrance back into the lower floors. The ground here is higher than on Queen.
  const street = local([123,497.5], 40.91), white = "#fffdf6";
  const entrance = (d) => inset(ring, d).flatMap((p, i) => ring[i][0] === 175.5 ?
    [p, ...[[36,-d], [36,-18], [11,-18], [11,-d]].map(street)] : [p]);
  const lobby = entrance(1.6);
  block(lobby, 0, 5, "#33474a", "glass");
  fins(lobby, 0, 4.5, 2.05, 0.4, 0.22, "#768d84", (a, b) => a[0] > 198 && b[0] > 198);
  block(entrance(0), 5, 11, "#528575", "glass");
  block(entrance(-2.2), 4.5, 4.95, "#e6e8e5");
  for (const plan of [[[10.8,0.7], [15.8,0.7], [19,-15.7], [10.8,-18]],
    [[28.3,-1], [36.2,1], [36.2,-18], [27,-16]]]) block(plan.map(street), 7.55, 17.7, white);
  block(rect([23.5,-10], 25.3, 6.7).map(street), 13.3, 18.2, white);
  block(rect([23.5,-17.9], 25.3, 0.6).map(street), 0, 15.2, "#273335", "glass");
  for (const x of [13.5,32.3]) {
    block(rect([x,-9], 4.8, 14.9).map(street), 0, 7.5, "#817359", "glass");
    block(rect([x,-9], 5.9, 15.9).map(street), 6.8, 7.6, pearl);
    for (const y of [-3,-13]) block(oval(street([x + (x < 20 ? 2.6 : -2.6),y]), 0.53, 0.53, 0, 10), 0, 7.6, white);
  }
  for (const x of [19.8,21.7]) block(rect([x,-12.8], 1.82, 10.3).map(street), 0, 8.25, iron, "none", dark, slope(6.5, 319));
  for (const x of [18.85,20.75,22.65]) block(rect([x,-12.8], 0.13, 10.3).map(street), 0, 9, silver, "none", iron, slope(6.5, 319));
  block(rect([26,-16.85], 6.5, 1.6).map(street), 0, 6.1, "#9b8973", "glass");
  block(rect([26,-16.85], 6.5, 1.6).map(street), 6.1, 6.6, white);
  // The corner on Queen Street has a long white canopy and a green glass bay above it.
  const face = [[204,475.5], [209.5,504.5]];
  block(strip(...face, 2.64, 2.4), 4.36, 5.12, white);
  block(edge(...face, 0.23, 8.7, 1.7, 1.3), 5, 11, "#209873", "glass");
  block(edge(...face, 0.77, 5.1, 1.61, 1.3), 5, 11, "#75b29d", "glass");
  block(edge(...face, 0.66, 16.8, 1.73, 0.35), 6.5, 7.12, "#9cc8be");
  block(strip(...face, 2.37, 2.4), 10.52, 11.27, white);
  around(ring, (a, b) => {
    if (a[0] === 175.5) return;
    const count = round(far(a, b) / 6);
    for (let j = 0; j < count; j++) block(edge(a, b, (j + 0.5) / count, 0.3, 0.12), 0, 11, "#c9d0cc");
  });
  // The stone wall over the glass climbs in steps, with planted notches.
  block(entrance(0.8), 11, 18.4, "#4b5550", "glass", "#708159");
  block(entrance(-0.35), 11, 15.3, stone[0], "none", "#66793f");
  around(ring, (a, b, side) => {
    if (a[0] === 175.5) return;
    const count = round(far(a, b) / 3.4);
    for (let j = 0; j < count; j++) {
      const pick = (side * 3 + j * 5 + (j >> 2)) % 7, at = (j + 0.5) / count;
      if (pick === 3) block(edge(a, b, at, 2.6, 0.4), 15.1, 17.7, "#68803f");
      else block(edge(a, b, at, 3.45, 0.48), 13, 16.5 + (pick % 4) * 1.06, stone[pick % 3]);
    }
  });
  block(scale(ring, 0.81), 17, 24, dark, "glass");
  block(r, 24, 144, "#286a88", "glass");
  fins(r, 24, 144, 3.7, 0.46, 0.45, "#bbc4bc");
  band(r, rows(23, 145, 8.1), 0.5, "#839da9");
  block(scale(r, 0.93), 144, height, "#485e6a", "bands", "#718063");
}, "The height is published and the outline follows OpenStreetMap. The folded entrance, stepped stone wall, setbacks and colours are estimated from photos.");

building("w186423797", [], ({ ring, height, block, fins, band }) => {
  block(inner(ring, 1.4), 0, 8.2, "#314754", "glass");
  block(ring, 8.2, height, "#205b8a", "glass");
  fins(ring, 8.2, height, 4, 0.16, 0.15, "#294864");
  band(ring, [8.5, height + 0.09], 0.39, iron, 0.15);
}, "The low wing beside 480 Queen follows the mapped height and plan. The glass and entrance are estimated from street photos.", ["488 Queen Street", 23.5]);

building("w26253053", [], ({ rings: [high, low], height, block, band }) => {
  const base = [[192.5,555.5], [213,531], [216,530], [219,532], [226,567], [225.6,572],
    [224.4,574.4], [222,576.2], [219,576.9], [216,576.1], [212.5,573.5]];
  const top = [[196,558], [215,536.5], [221.8,570], [221.8,573], [220.9,575.1], [219.2,576.2], [217.3,576.1], [215.6,575]];
  block(inner(low, 2.6), 0, 4.2, dark, "glass");
  block(base, 4.2, 17, "#1f373e", "glass");
  band(base, [4.65, 8.8, 12.95, 17.1], 1.82, "#949da1", 1.25);
  for (const p of [[221,568], [216,572], [204,563], [220,551]]) block(oval(p, 0.56, 0.56, 0, 8), 0, 5, silver);
  block(top, 17, height - 2, "#345261", "glass");
  band(top, rows(17, height, 3.8), 1.32, "#52646c", 0.31);
  block(scale(high, 0.85), height - 2, height, iron);
}, "The plan and height follow OpenStreetMap. The rounded corners, setbacks and dark bands are estimated from photos.", ["500 Queen Street", 64]);

// Two mapped outlines share the corner at 340 Adelaide. Keep the podium inside the upper columns.
building("w186248014", [osm("w26253030")], ({ ring, block }) => {
  block(inner(ring, 2.2), 0, 4.5, "#6b5e4a", "bands");
  block(inner(ring, 2.9), 4.5, 9.5, "#456467", "glass");
}, "The base shares the mapped tower site. Its setback, height and colours are estimated from street photos.", ["340 Adelaide Street podium", 9.5]);

building("w26253030", [osm("w186248014")], ({ ring, height, block, band, fins }) => {
  const jade = "#317373", light = "#769da1", darkTeal = "#1e3536";
  block(inner(ring, 6.7), 9, 29.2, darkTeal, "glass");
  around(ring, (a, b) => {
    const n = max(1, round(far(a, b) / 8));
    for (let j = 0; j < n; j++) block(rect(lerp(a, b, j / n), 1.21, 1.38, 41), 0, 30, light);
  });
  block(ring, 29, height - 2.5, jade, "glass");
  band(ring, rows(29, height - 2, 4.1), 0.54, light, 0.22);
  fins(ring, 29, height - 2.3, 12, 1.24, 0.28, light);
  block(scale(ring, 0.86), height - 2.5, height, jade);
}, "The height and plan follow OpenStreetMap. The cut-away base, columns and teal glass are estimated from street photos.", ["Oracle", 80]);

building("w26385311", [], ({ ring, block, height, band, fins }) => {
  block(ring, 0, height - 3, "#bb9077", "separate");
  band(ring, [5, 12, 19, height - 2.7], 0.42, "#e0bf96", 0.24);
  fins(ring, 2, height - 2.8, 5.5, 0.47, 0.38, "#d8b38b");
  block(ring, height - 3, height, "#b4755c", "none", "#ae5f47", { roof: "gable", roofHeight: 3 });
}, "The plan and approximate height follow the map. The windows, walls and roof are estimated from street photos.", ["373 Ann Street", 27]);

building("w26253094", ["east4"], ({ ring, block, band, height }) => {
  const shaft = scale(ring, 0.935), trim = "#f8e8ce", stone = "#dcc19e";
  block(ring, 0, 16.4, stone);
  band(ring, [4.5, 9.35, 13.8, 16.5], 0.66, trim, 0.62);
  block(shaft, 16.4, height - 4, "#e8d1ae");
  around(shaft, (a, b) => {
    if (far(a, b) < 8) return;
    const n = round(far(a, b) / 4.5);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      block(edge(a, b, u, 1.98, 0.2), 17, height - 5, "#326759");
      block(edge(a, b, u, 0.32, 0.22), 17, height - 5, "#628b7a", "glass");
      block(edge(a, b, u, 2.45, 1.52), 0, 4.3, "#234338", "glass");
      for (const h of [5.1,9.9]) block(edge(a, b, u, 2.41, 1.55), h, h + 3.1, "#426759", "glass");
    }
  });
  band(shaft, rows(16, height - 3, 3.5), 0.13, "#c0ab8e", 0.23);
  band(shaft, rows(16, height - 3, 10.5), 0.75, trim, 0.25);
  block(scale(shaft, 0.83), height - 4, height, stone, "bands");
}, "The height is published and the footprint follows OpenStreetMap. The stone base and tall strips of green glass are estimated from street photos.");

building("w140834462", ["queen", "hill"], ({ ring, block, band, height }) => {
  const at = local([31,325], 41), glass = "#123260", edge = "#121d2c";
  // The blue front steps out twice. The end bays turn the corner.
  const r = [[-25,-18], [8,-18], [8,-19.7], [21,-19.7], [25,-17.3], [27.4,-13],
    [27.4,3], [25.5,3], [25.5,15.8], [23.1,18], [-25,18]].map(at);
  block(ring, 0, 11, "#34494e", "glass", "#637651");
  block(scale(r, 0.86), 11, 19, edge, "glass");
  block(r, 19, 151, glass, "glass");
  band(r, rows(19, 151, 3.95), 0.52, edge, 0.18);
  band(r, [19.1, 65, 108, 151.1], 2.4, "#182937", 0.33, "bands");
  for (const p of [r[1],r[6],r[9]]) block(rect(p, 0.82, 0.83, 41), 18, 152, "#846e52");
  block(scale(r, 0.9), 151, height, "#263849", "bands");
}, "The height is published and the site follows OpenStreetMap. The setbacks, bands and blue glass are estimated from street photos.");

// Lower offices along the same side of Queen Street. Keep the steps in their mapped corners.
for (const [id, name, high, low, glass, frame] of [
  ["w140834661", "388 Queen Street", 58, 26, "#263b4b", "#c3c2b6"],
  ["w1228794620", "400 Queen Street", 50, 22, "#101d35", "#232631"],
  ["w140838631", "410 Queen Street", 56, 6, "#16232d", "#ece5d6"],
]) {
  building(id, [], ({ rings, block, band, fins }) => {
    const r = rings[0], base = rings.at(-1);
    block(scale(base, 0.92), 0, 5, "#17211f", "glass");
    block(base, 5, low, glass, "glass");
    block(r, low, high - 1.3, glass, "glass");
    band(r, rows(low, high, 3.8), 0.42, "#1e2731", 0.21);
    block(r, high - 1.3, high, frame);
    if (low > 10) band(base, [5.5, low + 0.09], 0.46, frame, 0.65);
    else fins(r, 5, high, 7.4, 0.84, 0.35, frame);
  }, "The footprint and height follow the map. The dark glass, trim and entrance are estimated from street photos.", [name, high]);
}

building("w243870312", ["hill", "george", osm("w963512004"), osm("w462038302")], ({ ring, block, height, band }) => {
  const r = [[-493, 248], [-465, 217], [-449, 230], [-432, 214], [-421, 216], [-424, 232], [-431, 245], [-457, 276]];
  const lobby = [[-467,214.5], [-454,226], [-438,207], [-432.5,206.5], [-416.5,206.5], [-417,214.5], [-420,227], [-422.7,233], [-461,277.2], [-496,248.5]];
  block(lobby, 0, 5, "#988674", "glass");
  block(ring, 5, 10, "#988674", "glass");
  block(r, 10, 145, "#56777a", "glass");
  band(r, [12, 52, 95, 145.1], 1.7, "#425a60");
  block(scale(r, 0.78), 145, height, iron, "bands");
});

// Older offices. The map gives the actual plan, including the clipped corners.
for (const [id, color, look, width, source, heightOfCap] of [
  ["w140808722", "#25528a", "glass", 0.8, "eagle", 4],
  ["w140792852", "#bea587", "bands", 1.5, "kp1", 6],
  ["w141195287", "#797c81", "bands", 0.95, "kp1", 9],
  ["w141318681", "#ac9e88", "separate", 2.2, "hill", 7],
  ["w93414424", "#edd5b7", "bands", 1.13, "kp5", 7],
  ["w141622215", "#ab836c", "glass", 1.5, "hill", 6],
  ["w140834463", "#b2ad9f", "separate", 0.75, "hill", 5],
  ["w136558076", "#998671", "bands", 1.3, "east4", 8],
]) {
  building(id, [source], ({ block, fins, height, ring, rings }) => {
    const low = rings.length > 1 ? 21.5 : 8;
    block(rings.at(-1), 0, low, iron, "glass");
    block(ring, low, height - heightOfCap, color, look);
    fins(ring, low, height - heightOfCap, width > 1.6 ? 6.5 : 4.5, width, 0.54, color);
    if (id === "w93414424") {
      // Low shops on the Creek Street side of 307 Queen Street.
      const a = [-12.8, 171.8], b = [-32.3, 194.1];
      block(strip(a, b, 0, 8), 0, 9.3, "#3a483f", "glass");
      block(strip(a, b, 1.2, 8.1), 9.2, 9.8, iron, "none", pearl);
      block(strip(a, b, 2.3, 1), 3.55, 5.18, "#ecd9af");
      block(strip(a, b, 3.35), 5.12, 7.13, "#84cec0", "none", "#9fdfd5", slope(1.9, 49));
      for (let i = 0; i <= 10; i++) {
        block(edge(a, b, i / 10, 0.18, 3.45), 5, 7.25, pearl, "none", pearl, slope(1.95, 49));
        if (i % 2 === 0) block(edge(a, b, i / 10, 0.38, 0.39), 0, 9.4, cream);
        if (i === 3 || i === 7 || i === 10) continue;
        block(edge(a, b, (i + 0.5) / 10, 2.83, 2.34, -1.57), 0, 0.94, cream, "none", "#728553");
        block(edge(a, b, (i + 0.5) / 10, 2.53, 2.17, -1.7), 0.9, 1.55 + (i % 3) * 0.32, "#4c612e");
      }
    }
    block(scale(ring, 0.86), height - heightOfCap, height - 1.4, color, "none", iron);
    block(scale(ring, 0.56), height - 1.4, height, iron);
  }, id === "w93414424" ? "The height is published and the plan follows OpenStreetMap. The low shops, glass roof and colours are estimated from street photos." :
    "The published height and mapped plan set the size. The colours, window pattern and smaller roof are estimates.");
}

building("w141282241", ["square", "west"], ({ ring, height, block, band, mast }) => {
  block(ring, 0, 104, "#b7af9e", "bands");
  band(ring, [11, 53, 104.1], 2.1, iron);
  block(scale(ring, 0.76), 104, 111, silver);
  mast(centre(ring), 111, height);
}, "The published roof height is 111 m and the tip is 142 m. The cladding and the position of the mast are estimates.");

building("w141295842", ["george", "west"], ({ rings, height, block, band }) => {
  const r = rings.at(-1);
  block(r, 0, 104, "#667383", "bands");
  band(r, [31, 72, 104.1], 1.3, "#858b8f");
  block(scale(r, 0.8), 104, 117, "#71808a", "glass");
  for (const t of [-1, 1]) {
    const a = local([-685.5, -2], 41)([t * 11, 0]);
    block(rect(a, 8.5, 32, 41), 104, height, "#69757e", "bands", iron, slope(11, t > 0 ? 229 : 49));
  }
  for (const rod of rings.slice(0, 2)) block(rod, 117, 133, silver);
}, "The published building height excludes the two small masts, mapped up to 133 m. The crown and colours are estimated from photos.");

building("w174609595", ["court"], ({ ring, height, block, fins, band }) => {
  block(ring, 0, 11, "#978975", "bands");
  const c = [-830, 166], box = rect(c, 78, 46, -49);
  block(box, 11, 51, "#5b858c", "glass");
  block(scale(box, 0.97), 51, 75, "#889fa3", "glass");
  band(box, rows(50, 76, 4), 1.1, silver, 0.85);
  fins(box, 11, 51, 3.5, 0.43, 0.54, dark);
  const insetFace = rect([-795, 169], 16, 12, -49);
  block(insetFace, 11, 51, cream);
  block(rect([-796, 171], 9, 12, -49), 16, 49, dark, "bands");
  block(rect([-828, 166], 43, 14, -49), 75, height, "#9a9589");
}, "The 78 m height and street outline follow the map. The setback, screens and colours are estimated from a photo.", ["Brisbane Supreme Court", 78]);

// Apartments along the river and around the Gardens.
building("w481145058", ["abian", "kp1"], ({ ring, height, block, band }) => {
  block(scale(ring, 0.84), 0, 8, dark, "glass");
  block(ring, 8, 99, "#2a6986", "glass");
  block(scale(ring, 0.94), 99, 101.5, "#233844");
  block(ring, 101.5, 145, "#256182", "glass");
  band(ring, [8.1, 101.9], 0.46, "#77959c");
  block(scale(ring, 0.78), 145, height, iron);
});

building("w140799323", ["casino", "west", osm("w127720615")], ({ ring, height, block, band, fins }) => {
  // The retail podium at 151 George Street has its own id. Keep the shaft inside it.
  const r = rect([-401, -330], 33.5, 23.5, -49);
  block(ring, 0, 17.5, dark, "glass");
  block(r, 17.5, 115, "#72989b", "glass");
  band(r, rows(17, 116, 3.25), 0.78, "#eee9d9", 1.5);
  fins(r, 17.5, 115, 5.8, 0.71, 1.75, cream);
  block(scale(r, 0.83), 115, 119, silver, "glass");
  block(r, 119, height, pearl);
});

building("w186586603", ["east4", "soleil"], ({ ring, block, height, band, fins }) => {
  const r = rect([181, 670], 35.6, 24.6, 16);
  block(ring, 0, 12, "#796c5e", "bands");
  block(r, 12, 124, "#547480", "glass");
  band(r, rows(12, 125, 3.15), 0.65, "#b0b5b0", 0.86);
  fins(r, 12, 126, 8.5, 1.12, 1.18, "#8d7d6e");
  block(scale(r, 0.72), 124, 127, "#587465", "none", "#79a7ad");
  block(rect([177, 676], 14, 7, 16), 127, height, cream);
});

building("w1465613265", ["kp1", "east"], ({ rings: [r, base], block, height, band }) => {
  block(base, 0, 11, "#9f9387", "bands");
  block(r, 11, 57, "#837c71", "separate");
  block(scale(r, 0.95), 57, 61, dark, "glass");
  block(r, 61, 126, "#577789", "glass");
  band(r, [16, 55, 62, 82, 102, 126.1], 0.93, silver, 0.5);
  block(scale(r, 0.78), 126, height, iron);
});

// The map contains the same Skyline shaft twice. Give the outer way only its podium.
building("w236155562", [osm("w236155564"), "soleil2"], ({ rings, block }) => {
  block(rings.at(-1), 0, 10.5, "#b8aea1", "bands", "#838c77");
}, "Only the mapped podium is drawn here. The tower has its own outline at the same address and the colours are estimated.", ["Skyline podium", 10.5]);

// Balconies read as much by their shadows as their rails. Keep the mapped corners on the main wall,
// putting slabs on the two long faces when a floor has too many returns for complete rings.
function flats(id, photo, color, concrete, ratio, level, pitch, look, estimate, separatePodium = false) {
  const covered = id === "w528449600";
  building(id, covered ? [photo, osm("w886602752")] : [photo], ({ rings, ring, block, band, height }) => {
    const r = scale(ring, ratio);
    if (covered) {
      block([[-1288.9,-349.2], [-1250.5,-327.5], [-1268,-299.5], [-1305.4,-322.1]], 0, 5, concrete, "bands");
      block(rings.at(-1), 5, level, concrete, "bands", "#969586");
    } else if (!separatePodium) block(rings.at(-1), 0, level, concrete, "bands", "#969586");
    const high = height - min(6, height * 0.065);
    block(r, level, high, color, look, "#a7a59c");
    // On complex footprints a projecting slab every other floor is enough.
    const paired = r.length * (high - level) / pitch > 245;
    const floors = rows(level, high, paired ? 2 * pitch : pitch);
    // A full balcony ring can cross itself in narrow recesses.
    if (floors.length * r.length < 286 && r.every((p, i) => far(p, r[(i + 1) % r.length]) > 1.6)) band(r, floors, 0.69, concrete, 0.92);
    else {
      const sides = r.map((p, i) => [p, r[(i + 1) % r.length]]).sort(([a, b], [c, d]) => far(c, d) - far(a, b)).slice(0, 2);
      for (const [a, b] of sides) {
        const lip = strip(a, b, 1.03);
        for (const h of floors) block(lip, h - 0.71, h, concrete);
      }
    }
    around(r, (a, b) => {
      if (far(a, b) < 13) return;
      const width = far(a, b);
      for (const t of [0.12, 0.88]) block(edge(a, b, t, 1.13, 1.21), level, high + 0.25, concrete);
      if (width > 20) block(edge(a, b, 0.48, min(4.8, width * 0.15), 1.12), level, high, color, "bands");
    });
    block(scale(r, 0.83), high, height - 2, concrete, "bands", silver);
    block(scale(r, 0.52), height - 2, height, "#878b88");
  }, estimate ? "The plan and approximate height follow the map. The balcony edges, rooftop and colours are estimated from local photos." :
    "The height is published and the plan follows the map. The upper floors, balconies and colours are estimated from local photos.", estimate);
}

for (const args of [
  ["w236155564", "soleil2", "#617889", pearl, 1, 10.5, 3.1, "glass", null, true],
  ["w236155565", "soleil2", "#9cafa9", pearl, 0.99, 11, 3.2, "bands"],
  ["w568836537", "valley", "#929998", cream, 0.98, 14, 3.3, "separate"],
  ["w49748184", "kp1", "#8898a1", "#c9c8c2", 0.79, 15, 3.2, "bands"],
  ["w49748175", "wharf", "#aec0be", pearl, 0.9, 10, 3.35, "glass"],
  ["w140794397", "kp8", "#8d999a", cream, 0.68, 19, 3.15, "separate"],
  ["w140794201", "kp8", "#a3a8a7", pearl, 0.84, 14, 3.1, "bands"],
  ["w153549214", "quay", "#759799", pearl, 0.96, 14.2, 3.13, "glass"],
  ["w141194516", "kp8", "#709094", cream, 0.92, 16, 3.15, "glass"],
  ["w500024360", "trio", "#676c6c", "#b6a18b", 0.91, 18, 3.2, "glass"],
  ["w528449600", "trio", "#6a7d81", pearl, 0.87, 10, 3.15, "glass"],
]) flats(...args);

// The Admiralty towers have pale bow-front balconies between broad concrete blades.
// Use a single outline per storey, with the windows set back behind the balcony edge.
function admiralty(id, photo, at, lip, piers, tan, level, estimate) {
  building(id, [photo], ({ rings, height, block }) => {
    const rim = lip.map(at), wall = inset(rim, 1.15), top = height - 5;
    const white = "#faf6ec", base = rings.length > 1 ? rings.at(-1) : wall;
    block(base, 0, level, tan, "separate", "#b7b19f");
    if (id === "w26386571") {
      // Two open barrel roofs over the drive. A slope on each short section follows the curve.
      const drive = local([353,658], 17);
      const arc = [[0,10.86], [1.18,10.68], [2.24,10.17], [3.08,9.18], [3.61,7.78]];
      for (const x of [-3.61,3.61]) {
        for (const sign of [-1,1]) for (let i = 1; i < arc.length; i++) {
          const [u, high] = arc[i - 1], [v, low] = arc[i];
          const strip = rect(drive([x + sign * (u + v) / 2,-4.4]), v - u, 10.6, 17);
          block(strip, low - 0.19, high, "#d5b287", "none", "#fff6dd", slope(n(high - low), sign === 1 ? 73 : 253));
        }
        for (const y of [0,-9]) block(rect(drive([x,y]), 7.23, 0.78, 17), 7, 7.76, white);
      }
      for (const x of [-7.1,0,7.1]) {
        block(rect(drive([x,-4.6]), 0.56, 9.8, 17), 7.03, 7.8, white);
        for (const y of [0,-9]) block(rect(drive([x,y]), 0.66, 0.75, 17), 0, 7.1, white);
      }
    }
    block(wall, level, top, tan, "bands");
    for (const h of storeys(level, top, 3.12)) block(rim, h - 1.03, h + 0.09, white);
    for (const [x, y, w, d, windows] of piers) {
      block(rect([x, y], w, d).map(at), 0, top + 0.45, tan, windows);
    }
    block(scale(wall, 0.9), top, height - 1.6, tan, "bands");
    block(scale(wall, 0.58), height - 1.6, height, white);
  }, estimate ? "The outline and approximate height follow OpenStreetMap. The curved balconies, entrance roofs and colours are estimated from street photos." :
    "The height is published and the outline follows OpenStreetMap. The balcony curves, wall widths and colours are estimated from photos.", estimate);
}
admiralty("w26386543", "east4", local([298, 562], 52),
  [[-26,-5], [-13,-11], [-4,-14], [4,-14.5], [16,-10.5], [28,-6], [28,3], [21,7.5], [16,8.5], [10,6.5],
    [7,7], [4,8.5], [-3,9], [-8,6.5], [-11,7], [-16,9.4], [-20,9], [-24,6.5], [-26,5], [-27.2,1.2], [-27,-2]],
  [[-25.9,-4.8,2.2,3.8], [-25.9,4.7,2.2,3.3], [-22,-2,2.1,15.8], [-9.2,0,4.4,16.5,"separate"], [9.2,-0.7,4.2,17,"separate"],
    [24.5,0,1.65,12], [27.4,-3.7,2.6,5.8], [27.4,2.9,2.6,2.3], [-14,-9.2,2.5,5], [14,-9.2,2.5,5]], "#d6b79a", 4.6);
admiralty("w26386571", "soleil2", local([355, 636], 57),
  [[-19,1], [-12,-9], [-5,-14.5], [4,-17.5], [14,-17], [14,0], [15,4], [13,9], [8,13], [2,15.5],
    [-4,15], [-8,12], [-19,12]],
  [[-18,6,3.1,13], [-7,9.4,2.5,8], [12.8,-9,3.5,16,"separate"], [-7,-12,2.2,5]], "#eee6d3", 6.5, ["Admiralty Towers I", 87]);
admiralty("w236155566", "soleil2", local([420, 682], 24),
  [[-28,3], [-27.8,-1], [-26.3,-4], [-24.2,-5.9], [-22,-6.6], [-15,-9], [-3,-11.5], [15,-11], [22,-8], [29,-2], [31,3], [27,8],
    [22,10], [-20,10], [-25,8]],
  [[-26,4.6,4.5,6.2,"separate"], [-19,4,3.8,13], [0,7,8,7.2,"separate"], [23,3,3.5,12.5], [11,-8,2,7]], "#eadcc2", 7.5);

building("w146581572", ["queen", "hill"], ({ ring, height, block, band }) => {
  block(ring, 0, 10, iron, "glass");
  block(ring, 10, 121, "#645f5d", "separate");
  band(ring, [31, 58, 85, 111], 0.73, "#b17955");
  block(scale(ring, 0.76), 121, height, "#868383");
});

// Across the river and beyond the centre.
building("w1220211695", ["trio", ct("brisbane-1-tower-1/22584"), ct("brisbane-1-tower-2/36290")], ({ rings, block, band, fins }) => {
  for (const [i, r] of rings.entries()) {
    const h = [97.2, 93.4, 46.7][i];
    block(r, 0, h - 4, "#425e77", "glass");
    band(r, rows(8, h - 4, 6.4), 0.86, silver, 1);
    fins(r, 8, h - 3.5, 9.5, 0.68, 1.27, "#b4a996");
    block(scale(r, 0.83), h - 4, h, iron);
  }
}, "One map outline holds three towers with published heights of 97.2, 93.4 and 46.7 m. Balcony edges, colours and roof details are estimated from a photo.");

building("w507297714", ["emp", "https://www.emporiumhotels.com.au/stay/facilities/rooftop-pool"], ({ ring, height, block, band }) => {
  block(ring, 0, 9, "#685a4e", "glass");
  block(ring, 9, 66, "#587888", "glass");
  band(ring, rows(9, 67, 3.27), 0.92, pearl, 1.02);
  block(ring, 66, 67, silver);
  block(rect([-584, -1366], 23, 6.1, -60), 67, 67.3, "#5899a7");
  block(rect([-593, -1371], 35, 11, -60), 67, 70.7, iron, "glass");
  block(rect([-593, -1371], 39, 15, -60), 70.7, height, "#bb8860", "none", "#8f7765", slope(0.81, 208));
}, "The height is estimated from 21 storeys. The hotel gives the 23 m pool length and the roof, balconies and colours are estimated from a photo.", ["Emporium Hotel South Bank", 72]);

for (const args of [
  ["w500792633", "flats", "#75909a", pearl, 0.89, 9, 3.3, "glass"],
  ["w570550749", "flats", "#748493", "#d8d5ce", 0.92, 11, 3.15, "glass"],
  ["w684724291", "flats", "#537585", cream, 0.91, 9, 3.1, "glass", ["Gasworks Residences", 51.5]],
  ["w682230217", "westend", "#929b86", "#f0eee3", 0.96, 6, 3.15, "bands", ["Arcadia", 51.5]],
  ["w724562726", "westend", "#a59883", pearl, 0.9, 7, 3.25, "glass", ["Treehouse", 51.5]],
  ["w1527697695", "point", "#78695c", cream, 0.97, 6, 3.24, "glass"],
  ["w683621114", "point", "#95785e", "#e2ddd2", 0.96, 6, 3.3, "glass"],
  ["w26253777", "dock", "#99a69d", cream, 0.9, 8, 3.4, "bands", ["Macleay Tower and Villas", 89]],
  ["w26253785", "dock", "#91a1a6", pearl, 0.85, 9, 3.65, "bands", ["Stradbroke Tower and Villas", 89]],
]) flats(...args);

// The defaults for some untagged offices and flats were below 25 m. Retain the mapped
// floor plates and keep these smaller buildings simpler than the river landmarks.
for (const args of [
  ["w748898976", "valley", "#466579", "#a3aaad", 0.99, 16, 3.25, "glass"],
  ["w761967361", "valley", "#40546b", "#b0ada4", 0.98, 16, 3.25, "glass"],
  ["w761973783", "valley", "#475c68", "#a89c88", 0.98, 16, 3.25, "glass"],
  ["w988507912", "trio", "#617a88", pearl, 0.96, 11, 3.2, "glass"],
  ["w988507913", "trio", "#537982", "#d7d3c8", 0.96, 11, 3.2, "glass"],
  ["w356208291", "hill", "#698389", "#d2d8cd", 0.9, 9, 3.24, "bands"],
]) flats(...args);

for (const [id, source, wall, look, ratio] of [
  ["w129998416", "square", "#728285", "separate", 0.93],
  ["w141194794", "kp1", "#a1a296", "bands", 0.8],
  ["w1388103232", "valley", "#4e837f", "glass", 0.92],
  ["w140998705", "hill", "#c0b0a7", "bands", 0.95],
]) {
  building(id, [source], ({ ring, block, height, band }) => {
    block(ring, 0, 10, "#7d736a", "glass");
    const shaft = scale(ring, ratio);
    block(shaft, 10, height - 5, wall, look);
    band(shaft, [10.1, height - 6], 1.16, silver);
    block(scale(shaft, 0.78), height - 5, height, iron, "bands");
  }, "The height is published and the outline follows the map. The setbacks and colours are estimates.");
}

building("w140799426", ["arcade", "wharf", ct("student-one-elizabeth-street-tower/23240"), osm("w557899437"), osm("w1357127276"), osm("w1357127277")], ({ rings, block, band, height }) => {
  // The public passage and its steps run from Elizabeth Street to Charlotte Street.
  const left = [[-332.5,-255.5], [-358.5,-226], [-352.2,-220.5], [-292.9,-289.1], [-298.5,-294], [-327.5,-260.5]];
  const right = [[-343,-212.5], [-283.5,-281], [-289.2,-285.9], [-348.5,-217.3]];
  for (const side of [left, right]) block(ccw(side), 0, 6.5, "#957761", "glass");
  block(rings[2], 6.5, 14, "#745040", "glass");
  // The warm colours of the screen above the Elizabeth Street entrance.
  const a = right[0], b = left[1], colours = ["#d5ac87", "#a36143", "#9c8069", "#d88c66"];
  for (let i = 0; i < 14; i++) block(edge(a, b, (i + 0.5) / 14, 0.8, 0.56), 6.5, 14, colours[i % 4]);
  for (const h of [6.5, 10, 13.5]) block(strip(a, b, 0.85), h, h + 0.5, dark);
  for (let i = 0; i < 10; i++) {
    const t = (i + 0.5) / 10;
    block(strip(lerp(left[2], left[3], t), lerp(right[3], right[2], t), 0.35), 6, 6.5, "#d7b28b", "lit");
  }
  for (const [i, top] of [height, 77.9].entries()) {
    const r = rings[i];
    block(r, 14, top - 4, i ? "#8a8d82" : "#687c83", "separate");
    band(r, rows(11, top - 4, 17), 0.87, "#c3ae89");
    block(scale(r, 0.75), top - 4, top, iron);
  }
}, "The two published heights are 106.6 and 77.9 m. The arcade follows the map, with its clearance, colours and roof shapes estimated.");

building("w17751640", [osm("n6059174841"), osm("n6059174842")], ({ ring, block, height, mast }) => {
  block(ring, 0, 53, "#a99887", "separate");
  block(scale(ring, 0.83), 53, 58, "#817c6e");
  mast([738, -1687], 53, height);
  mast([709, -1666], 53, 78);
}, "The published height is 90 m. The heights of the 16 storeys and two mapped aerials are estimated, as are the colours.");

// The offices behind the church on Ann Street.
building("w141622865", ["hill"], ({ ring, height, block, band, fins }) => {
  const front = [[-534,213], [-513.5,188], [-502,188], [-471,215.5], [-496,245]];
  block(ring, 0, 9, "#2e4548", "glass");
  block(front, 9, 81, "#23acaa", "glass");
  band(front, storeys(10, 81.1, 3.75), 0.84, "#227d7e", 0.25);
  fins(front, 10, 81, 4, 0.31, 0.35, "#246c6c");
  block([[-527,214], [-509,194], [-481,218], [-498,238]], 81, height - 4, "#477975", "glass");
  block(scale(ring, 0.52), height - 4, height, "#525f63", "bands");
}, "The height is published and the site follows OpenStreetMap. The glazed corner, setbacks and colours are estimated from street photos.");

building("w141457309", [], ({ ring, height, block, band }) => {
  const white = "#fcf8ed", side = [[-497,181], [-475,154.5]];
  block(ring, 0, 7, "#3d4548", "glass");
  block(ring, 7, height, "#18232a", "glass");
  band(ring, storeys(8, height + 0.09, 3.51), 1.19, "#32343a", 0.22);
  // A pale end wall faces the square. The narrow return looks along Ann Street.
  block(strip(...side, 0.72), 7, height + 0.16, white);
  block(edge(side[1], [-444,181.5], 0.05, 4, 0.72), 7, height + 0.16, white);
  for (const h of rows(7, height, 7)) block(strip(...side, 0.79, 0.04), h - 0.15, h, "#dbd9d4");
  block(inner(ring, 0.14), height - 1.25, height + 0.21, white);
}, "The plan and approximate height follow the footprint and 21 storeys on OpenStreetMap. The white end wall and bands are estimated from street photos.", ["160 Ann Street", 72]);

building("w102232912", [], ({ ring, height, block, band, fins }) => {
  const top = height - 1.2;
  block(ring, 0, 6, "#252323", "glass");
  block(ring, 6, top, "#21292b", "glass");
  band(ring, storeys(6.5, top + 0.08, 0.98), 0.55, "#171719", 0.58);
  fins(ring, 6, top, 5.2, 0.21, 0.68, "#121317");
  block(inset(ring, -1), top, height, "#202022", "none", "#77787b");
}, "The footprint follows OpenStreetMap. The height, overhang and dark louvres are estimated from street photos.", ["Wesley House", 36]);

// The pale grids on opposite sides of the view across King George Square.
for (const [id, estimate] of [["w373595546"], ["w101475752", ["102 Adelaide Street", 38]]]) {
  building(id, [], ({ ring, height, block, band, fins }) => {
    const white = "#f5f3ee", top = height - 3;
    block(ring, 0, top, "#373f4b", "glass");
    band(ring, storeys(4.3, top + 0.08, 3.5), 1.75, white, 0.29);
    fins(ring, 0, top + 0.1, 4.3, 0.85, 0.39, white);
    block(ring, top, height, white, "none", silver);
  }, estimate ? "The height and footprint follow OpenStreetMap. The white grid is estimated from street photos." :
    "The height is published and the footprint follows OpenStreetMap. The spacing and colours of the grid are estimated from street photos.", estimate);
}

// The map already has the right outline and height for these offices. Supply their missing height
// facts without replacing their shapes. North Quay has a page once its prisms are on the map.
const factsOnly = ["w140806846"];
if (outlines.has("w64143008")) factsOnly.push("w64143008");
for (const id of factsOnly) {
  const [name, value, page] = heights[id];
  const b = { id, name, by: "jernejk", facts: { height: { value, source: ct(page), checked: "2026-12-31" } } };
  pending.push(b);
}

// Write only after every plan has passed the map's checks.
for (const b of pending) {
  const problems = checkBuilding(b, b.id + ".json", { center, outlines });
  if (problems.length) throw new Error(b.id + " " + problems.join("\n"));
}
mkdirSync(new URL("buildings/", place), { recursive: true });
for (const b of pending) {
  const size = (b.sections ?? []).reduce((total, s) => total + trianglesOf([0, 0, 0, 0, 0, 0, "", "", 0, 0, ...s.outline.flat()]), 0);
  console.log(b.id, b.name, b.sections?.length ?? 0, "sections,", size, "triangles");
  const text = JSON.stringify(b, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]");
  writeFileSync(new URL("buildings/" + b.id + ".json", place), text + "\n");
}
