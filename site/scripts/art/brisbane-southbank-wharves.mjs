// Run with node site/scripts/art/brisbane-southbank-wharves.mjs
// Simple sections on the warehouse footprints. Local +y is uphill, away from the river.
import { building, osm, photo, register } from "./brisbane-southbank-kit.mjs";
const timber = "#695149", pale = "#e4dfce", iron = "#6a7277", dark = "#373c42", glass = "#54707a", zinc = "#d9ddd9";
const wharf = photo("Howard_Smith_Wharves_and_the_Story_Bridge_seen_from_Kangaroo_Point,_Queensland_03.jpg");
const river = (n) => photo(`Howard_Smith_Wharves_seen_from_the_river,_November_2019,_0${n}.jpg`);
const note = "The plan follows OpenStreetMap. The deck, windows, roof heights and colors are estimated from river views.";
const gable = (roofHeight, short = false) => ({ roof: "gable", roofHeight, ...(short && { ridge: "short" }) });
function deck(b, x1, x2, y1, y2, z) {
  b.box(x1, x2, y1, y2, z - 0.48, z, timber, "#ab8973");
  const n = Math.round((x2 - x1 - 1) / 4.4);
  for (let i = 0; i <= n; i++) {
    const x = x1 + 0.5 + (x2 - x1 - 1) * i / n;
    b.box(x - 0.2, x + 0.2, y1 + 0.24, y1 + 0.64, 0, z - 0.38, dark);
  }
}

// Long low sheds. White iron roofs contrast with the dark open bays underneath.
for (const [id, title, at, angle, a, z, width, bays, roof] of [
  ["w58693374", "Howard Smith Wharves — brewery shed", [-27.4624149, 153.036263], 0.73, -39, 39, 8.7, 17, "#e7e3dc"],
  ["w58693380", "Howard Smith Wharves — western shed", [-27.4624106, 153.0353695], 0.81, -17, 17, 8.05, 8, "#e8e4dc"],
  ["w679146329", "Rivershed", [-27.4633812, 153.0382102], -53.34, -26, 38.3, 12.6, 15, zinc]
]) {
  const b = building(id, title, at, angle);
  deck(b, a - 0.5, z + 0.5, -width - 2.75, width, 1.63);
  b.box(a, z, -width + 0.35, width, 1.63, 6.7, timber, iron, "separate");
  b.box(a - 0.56, z + 0.56, -width - 0.65, width + 0.55, 6.61, 10.27, timber, roof, "none", gable(3.41));
  b.box(a, z, -width - 0.75, -width - 0.45, 6.29, 6.68, pale);
  b.box(a, z, -width - 0.17, -width + 0.42, 2.13, 6.18, "#364950", dark, "glass");
  b.box(a - 0.1, z + 0.1, -width - 2.1, -width, 4.85, 5.1, iron, id === "w679146329" ? "#878d89" : "#e9e7e0");
  for (let j = 0; j <= bays; j++) {
    const x = a + (z - a) * j / bays;
    b.box(x - 0.115, x + 0.115, -width - 1.88, -width - 1.61, 1.63, 4.9, pale);
    b.box(x - 0.18, x + 0.18, -width - 0.34, -width + 0.06, 1.63, 6.48, timber);
  }
  // One long gable on each, also on Rivershed, as photos from the cliff show.
  b.save(note, id === "w58693380" ? [wharf, register, osm("w679146309")] : [wharf, register]);
}

{
  const b = building("w679146315", "Howard Smith Wharves — Barrel Hall", [-27.4625947, 153.0373217], -27.85);
  // The riverwalk passes behind the shed on a narrow strip below the cliff.
  deck(b, -30, 31, -15.7, 10.7, 1.76);
  b.box(-29.8, 30.8, -13.9, 10.7, 1.76, 7.6, glass, dark, "glass");
  b.box(-38, -29.5, -2, 9, 0, 6.1, dark, iron, "glass");
  b.box(30.7, 37.7, -6.5, 8, 0, 6, timber, iron, "separate");
  for (let i = 0; i < 9; i++) {
    const x = -30 + i * 6.8;
    b.box(x, x + 6.8, -14.6, 11.25, 7.45, 9.31, dark, iron, "none", gable(1.65));
    b.box(x, x + 0.27, -14.22, -13.82, 1.76, 7.7, "#909594");
  }
  b.box(-30, 31, -14.27, -13.87, 4.82, 5.12, dark);
  b.save(note, [osm("w679146324"), wharf, register]);
}
{
  const b = building("w58693432", "Stanley Restaurant", [-27.4624266, 153.0351051], 1.79);
  const white = "#eceae3", tile = "#c0603f", red = "#8b4438";
  deck(b, -8.2, 8.2, -8.9, 7.4, 1.2);
  // Two white floors under a tiled hip roof, with a balcony towards the river.
  b.box(-8.1, 8.1, -4.7, 7.2, 1.2, 7.9, white, tile, "separate");
  b.box(-8.8, 8.8, -5.2, 7.3, 7.75, 10.75, white, tile, "none", { roof: "pointed", roofHeight: 2.75 });
  b.box(-3.9, 3.9, -4.82, -4.6, 4.75, 6.95, red, red);
  b.box(-4, 4, -5.05, -4.8, 4.5, 5.45, white);
  b.box(-4.4, 4.4, -5.9, -4.65, 6.95, 7.2, tile, tile);
  b.box(-8, 8, -7.9, -4.7, 3.95, 4.15, pale, white);
  b.save("The footprint follows OpenStreetMap. The heights, roof, balcony and colors are estimated from photos.", [river(1), wharf]);
}
{
  const b = building("w679146312", "Mr Percival’s", [-27.4626348, 153.035722]);
  const ring = (r) => Array.from({ length: 8 }, (_, i) => [Math.cos((i + 0.5) * Math.PI / 4) * r, Math.sin((i + 0.5) * Math.PI / 4) * r]);
  const mint = "#b9cfc3", roof = "#676c70";
  // A wide deck over the water. Its back steps in between the two sheds.
  deck(b, -18, 18, -10, 4.6, 2.2);
  b.box(-13, 13, 4.5, 15, 1.72, 2.18, timber, "#ab8973");
  b.box(-18.1, 18.1, -10.14, -9.96, 1.5, 2.34, "#cdd6d0");
  b.poly(ring(7.4), 2.2, 5.9, mint, mint, "separate");
  b.poly(ring(9), 5.8, 8.5, mint, roof, "none", { roof: "pointed", roofHeight: 2.5 });
  b.poly(ring(2.9), 7.2, 8.45, "#4f625d", mint, "glass");
  b.poly(ring(3.3), 8.4, 9.35, mint, roof, "none", { roof: "pointed", roofHeight: 0.8 });
  // The gabled entrance faces the arch of the pier.
  b.box(-2.9, 2.9, 5.9, 10, 2.2, 6.1, mint, roof, "none", gable(1.3, true));
  b.box(-0.9, 0.9, 9.9, 10.06, 2.2, 4.4, "#3f5650", "#3f5650");
  b.box(-1.1, 1.1, 10, 10.8, 4.5, 4.7, "#f0eee6", "#f0eee6");
  // Flat black awnings shade the tables on both sides.
  for (const e of [-1, 1]) {
    const [a, z] = [e * 10.2, e * 17.2].sort((p, q) => p - q);
    b.box(a, z, -5.5, 4.3, 5.1, 5.3, dark, "#4a4f54");
    b.box(a + 3.4, a + 3.6, -5.3, 4.1, 4.9, 5.1, dark);
    for (const y of [-5.3, 4.1]) b.box(a + 3.4, a + 3.6, y - 0.1, y + 0.1, 2.2, 5.1, dark);
  }
  b.save("The building follows OpenStreetMap. The deck, awnings, heights and colors are estimated from photos.", [river(2), photo("Mr_Percival%E2%80%99s_at_Howard_Smith_Wharves.jpg"), register]);
}
{
  const b = building("w679146305", "Crystalbrook Vincent", [-27.4620663, 153.0355995], -1.14);
  // Seven floors beside the bridge. East of the arch only a low wing with a terrace on top, so the cliff shows above it.
  b.poly([[-56, 3], [-43, -13], [-7, -12], [-7, 11.3], [-48, 10]], 0, 21.4, dark, "#a3a39b", "glass");
  b.poly([[-7, -3], [19, -3], [33, -13], [56, -12], [56, -8], [28, 13], [-7, 11.4]], 0, 11.2, dark, "#b3aa9a", "glass");
  for (const [x0, x1, y, top] of [[-42, -8, -12.7, 21.5], [32.7, 55.6, -12.75, 11.3], [-7, 19, -3, 11.3]]) {
    const n = Math.round((x1 - x0) / 5.3);
    for (let i = 0; i < n; i++) {
      const a = x0 + i * (x1 - x0) / n;
      b.box(a, a + 0.8, y - 0.91, y + 0.9, 3.3, top, i % 2 ? dark : "#a5a298");
    }
    for (let z = 3.3; z < top; z += 3.2) b.box(x0, x1, y - 0.82, y + 0.78, z, z + 0.24, "#8b8b86");
  }
  b.box(-41, -20, -8, 9, 21.4, 23.1, iron, dark);
  b.box(21, 31, 2, 9, 11.2, 14.3, dark, "#515657");
  b.save("The plan follows OpenStreetMap. The dark front, window spacing, low wing and heights are estimates from river views.", [river(1), river(2), wharf]);
}
{
  const b = building("w1085817540", "Green House", [-27.4633406, 153.0387133], -42.6);
  const green = "#a7bdae";
  // A timber cottage under a dark roof, with an open porch towards the path.
  b.box(-12.4, 12.2, -4.1, 4.3, 0, 5.6, green, "#5b5f63", "none", gable(2.2));
  b.box(-12.1, 11.9, -4.16, -3.9, 0.4, 2.7, "#56655e", green, "glass");
  b.box(-12.6, 12.4, -6.1, -4, 2.85, 3.05, "#8a6a50", "#8a6a50");
  for (const x of [-12, -6, 0, 6, 12]) b.box(x - 0.09, x + 0.09, -6, -5.8, 0, 2.9, green);
  b.save("The plan follows OpenStreetMap. The height, porch and colors are estimated from photos.", [photo("Green_House_at_Howard_Smith_Wharves,_Brisbane_in_2019.jpg")]);
}

{
  const b = building("w1085817543", "Ciao Papi", [-27.463772, 153.0385373]);
  const ring = [[6, -1], [8, 0.5], [-1.5, 18], [-13, 9.5], [-3, -8], [-1, -6.5], [1, -9], [8, -3.5]];
  b.poly(ring, 0, 4, "#d8d3c6", "#8d9491", "glass");
  b.poly(ring.map((p) => p.map((v) => v * 1.07)), 4, 4.45, "#eceae2", "#b9beba");
  b.save("The plan follows OpenStreetMap. The low flat roof and the colors are estimated from a photo from the cliff.", [photo("Howard_Smith_Wharves,_Brisbane_in_Oct_2019,_02.jpg")]);
}

{
  // The map had no height for these apartments above the hotel. Plain blocks with bands, in meters east and north of the anchor.
  const b = building("w26386779", "Apartments above Howard Smith Wharves", [-27.4615, 153.0351]), cream = "#e2d2ab";
  b.poly([[29, -1.9], [7.5, 15.1], [-3.5, 14.1], [-28, -14.9], [-18, -23.9], [3.5, 1.1], [19.5, -12.4]], 0, 22.5, cream, "#a19c90", "bands");
  b.poly([[24, -2], [6, 12.4], [-2.5, 11.8], [-24.5, -14.4], [-18.2, -20], [3.2, 4.8], [18.8, -8]], 22.5, 25.6, cream, "#a19c90", "bands");
  b.save("The plan follows OpenStreetMap. The number of floors, the step and the colors are estimated from photos from the river.", [river(1), river(2)]);
}
{
  // White apartments west of the hotel, with a bare rounded end wall towards the bridge.
  const b = building("w58693409", "Apartments beside Howard Smith Wharves", [-27.4620022, 153.0346189], 49), white = "#e9e7e1", roof = "#d3d4d1";
  b.poly([[13.8, -8.4], [29.4, -1.7], [29.4, 5], [20.8, 8.1], [18.3, 14], [-39.3, 15.5], [-39.9, 11.7], [-36.8, 6.5], [-33.3, 0.9], [-26, -7.4], [-13.8, -7.4]], 0, 11, white, roof, "bands");
  b.box(-31, 29, -6.8, 13.4, 11, 13.4, white, roof, "none", gable(1.9));
  b.box(13.8, 30.7, -25, -1.9, 0, 15, white, roof, "bands", gable(1.5));
  b.box(13.6, 30.9, -25.5, -24.9, 0, 15.4, white, roof, "none", gable(1.6, true));
  b.save("The plan follows OpenStreetMap. The heights, roofs and colors are estimated from a photo from the river.", [river(1)]);
}

{
  const b = building("w33434768", "Naval Stores", [-27.4745605, 153.03449], 85.91);
  // Twin gables to the south, long cream wall to the river.
  for (const y of [-3.85, 3.85]) b.box(-14.15, 14.15, y - 3.87, y + 3.87, 0, 9.2, "#e7ddc6", zinc, "separate", gable(2.09));
  b.box(-14.4, 14.4, 7.45, 8, 6.9, 7.24, pale, zinc);
  b.box(3.7, 9.2, 7.4, 8.6, 6.72, 8, pale, zinc, "none", gable(1.07, true));
  b.box(-13, -7.2, 7.5, 8.35, 0, 4.1, "#c4af85", zinc, "separate", gable(0.96));
  for (const x of [-8.4, 9.1]) b.box(x, x + 0.67, 3.4, 4.1, 8.8, 9.9, zinc);
  b.save("The plan follows OpenStreetMap. The height and colors of the walls and twin roofs are estimated from photos.", [register, osm("w50544652"), photo("Naval_Stores_(former)_(2015).jpg"), photo("St_Mary%27s_Anglican_Church_and_Naval_Stores_Building_Kangaroo_Point_from_Brisbane_City_Botanic_Gardens_Alice_St_Brisbane_P1080656.jpg")]);
}

{
  // Bulimba Ferry House, QHR 602211. Keep the path to the pontoon open.
  const b = building("w214315839", "Bulimba Ferry House", [-27.4503353, 153.0524864], 2.6);
  const blue = "#526a80", tile = "#a9593b", white = "#e7e1ce";
  b.box(-5.1, 5, -2.9, -0.25, 0, 3.8, blue, iron, "bands");
  for (const x of [-4.93, -2.35, 2.35, 4.93]) {
    for (const y of [-3.38, 3.38]) b.box(x - 0.15, x + 0.15, y - 0.15, y + 0.15, 0, 4.25, white);
  }
  b.box(-5.68, 5.68, -4.22, 4.22, 3.72, 6.24, white, tile, "none", gable(2.2));
  b.box(-1.96, 1.96, -4.7, 0.06, 4.05, 6.21, blue, tile, "none", gable(1.72));
  b.box(-1.21, 1.21, -1.26, 1.16, 5.64, 7.54, blue);
  b.box(-1.26, 1.26, -1.31, 1.21, 7.54, 8.91, "#a4b3be", "#a4b3be", "none", { roof: "dome", roofHeight: 1.29 });
  b.save("The plan follows OpenStreetMap. The roof and cupola follow the heritage register, with sizes and colors estimated from photos.",
    [register, photo("Bulimba_Ferry_Terminal_(2008).jpg"), photo("Bulimba_ferry_terminal_in_February_2019,01.jpg")]);
}
