// Run with node site/scripts/art/brisbane-southbank-grounds.mjs
// Recent stands, kept to simple sections. The landscape script for the grass and field markings runs afterwards.
import { building, osm, photo, rad } from "./brisbane-southbank-kit.mjs";

const { cos, sin, PI, min, max } = Math;
const concrete = "#c4c2ba", pale = "#e4e5df", white = "#f1f1e9", glass = "#52717b", dark = "#414c53", grey = "#969c9c";
const gabba = [-27.485886, 153.03814], milton = [-27.464833, 153.009559];

/** A long curved wall made of the two halves of a ring. */
function band(b, curve, n, inner, outer, base, top, wall, windows = "none", color = wall) {
  for (const start of [0, n / 2]) {
    const arc = (r) => Array.from({ length: n / 2 + 1 }, (_, i) => curve(start + i, r));
    b.poly([...arc(outer), ...arc(inner).reverse()], base, top, wall, color, windows);
  }
}

function cricket() {
  const b = building("r6669609", "The Gabba", gabba);
  // The inner and outer edges of the white roof panels on the map fit two ovals.
  const n = 62, angle = (i) => 2 * PI * i / n;
  const oval = (i, d) => [(88 + d) * cos(angle(i)), (78.5 + d) * sin(angle(i))];
  const arc = (i, r, z) => [...oval(i, r), z];
  // The southern stands project over Stanley Street. Bring the lower
  // concourse back to the pavement and stop the columns on the soffit.
  const stanley = (x) => -96.1 - 0.18 * x, vulture = (x) => 101.1 - 0.174 * x;
  // Leave the playing area open. A solid section under the turf would keep
  // the walker out of the ground and put them inside the nearest stand.
  for (let i = 0; i < n; i++) {
    const seats = (r, d, lo, hi, base, color) => b.slope([arc(i, r, lo), arc(i, d, hi), arc(i + 1, d, hi), arc(i + 1, r, lo)], base, dark, color);
    // Two banks of seats, with the boxes between them.
    // Keep the rear of the lower bank inside the clipped wall on Stanley Street.
    seats(0, 15.4, 1.18, 10.4, 0, ["#699a99", "#c6a060", "#699097", "#80a6a9", "#6c889e", "#8c9c9e", "#c9b485"][i % 7]);
    seats(14, 27.7, 14.5, 23.7, 13, ["#56818e", "#a99976", "#818e92", "#60829d", "#62928f"][i % 5]);
    const panel = (a, z) => [oval(i, a), oval(i, z), oval(i + 1, z), oval(i + 1, a)];
    b.poly(panel(1.5, 32.5), 30.35, 32.34, grey, i % 2 ? white : "#e7e9e7", "none", { roof: "gable", roofHeight: 1.12 });
    if (i % 2 === 0) {
      const [u, v] = oval(i, 30), raised = v < stanley(u) || v > vulture(u);
      const [x, y] = oval(i, raised ? 28.7 : 30);
      b.box(x - 0.52, x + 0.52, y - 0.52, y + 0.52, raised ? 9.7 : 0, 30.5, pale);
    }
  }
  const ring = (a, z, lo, hi, color, look) => band(b, (i, d) => oval(n * i / 32, d), 32, a, z, lo, hi, color, look);
  // Fascia under the canopy joins the corrugations along the lit inner rim.
  band(b, oval, n, 1.6, 32.45, 29.84, 30.43, "#b5b9b6", "lit", pale);
  band(b, (i, d) => {
    const [x, y] = oval(n * i / 32, d);
    return [x, min(vulture(x), max(y, stanley(x)))];
  }, 32, 15, 28, 0, 6.8, concrete, "bands");
  ring(15, 28, 6.8, 10.4, concrete, "bands");
  ring(15, 27, 10.4, 13, glass, "glass");
  ring(26.7, 29.15, 9.7, 22, "#b8b9b6", "bands");
  ring(27.2, 29.65, 22, 24.9, "#e0d9ca");
  ring(13.65, 15.24, 12.49, 13.26, pale, "lit");
  // The screen behind each end of the field.
  for (const sign of [-1, 1]) {
    const left = Math.min(sign * 108, sign * 110), right = Math.max(sign * 108, sign * 110);
    b.box(left, right, -9.7, 9.7, 18.3, 28.6, "#31393f");
  }
  // Street blocks along the west wall. Two smaller, angled entrances
  // project towards the crossroads at the eastern end.
  const west = [[-138,-49],[-107,-51],[-115,-24],[-119,0],[-114,28],[-95,64],[-135,63],[-135,29],[-144,29],[-148,-34],[-138,-34]];
  b.poly(west, 0, 18.83, "#cfc3aa", "#b7b3aa", "bands");
  b.poly(west, 18.83, 20, "#d8cbb2");
  for (let x = -138; x < -120; x += 6) b.box(x, x+1.4, -51.36, -48, 0, 19.95, pale);
  for (const gate of [
    [[64,-91],[78,-93],[80,-79],[73,-84]],
    [[112,35.6],[115,49],[112,54],[121,56],[109,75],[104,70],[98,77],[90,73],[101,59],[107,49]]
  ]) {
    b.poly(gate, 0, 6.6, "#655749", dark, "glass");
    b.poly(gate, 6.6, 17.4, "#ccb585", concrete, "bands");
    b.poly(gate, 17.4, 20, "#dbcca8");
  }
  // The gold return walls on the way in from Vulture Street.
  const entry = (s,t,a,z,lo,hi,color,window) => {
    const q = (u,v) => [115.2 + 0.851*v - 0.525*u, 65.3 + 0.525*v + 0.851*u];
    b.poly([q(s,a), q(s,z), q(t,z), q(t,a)],lo,hi,color, pale,window);
  };
  entry(-9.9,9.9,-0.5,0.65,5.3,14.6,glass,"glass");
  for (const x of [-9.8,9.8]) entry(x-1.12,x+1.12,-3,1.54,0,19.8,"#ce9e46");
  entry(-10.9,10.9,0.38,2.6,5.06,5.85,pale,"lit");
  entry(-8.9,8.9,0.46,0.91,15.4,18.6,"#c2a776");
  // Four freestanding banks of lights, facing the centre of the oval.
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    const x = 95.5 * side, y = 73 * end, t = Math.atan2(y, x), point = (u, v) => [x + u * sin(t) + v * cos(t), y - u * cos(t) + v * sin(t)];
    // Six sides on the poles keep the full roof and light banks visible at a distance.
    const post = (r) => Array.from({ length: 6 }, (_, i) => point(r * cos(i * PI / 3), r * sin(i * PI / 3)));
    b.poly(post(1.34), 0, 20, pale);
    b.poly(post(1.07), 20, 41, pale);
    b.poly(post(0.88), 41, 58, pale);
    b.poly([point(-6.2, -0.3), point(6.2, -0.3), point(6.2, 1.7), point(-6.2, 1.7)], 57, 65, grey);
    for (let j = 0; j < 4; j++) {
      const r = 5.4 + 0.38 * j;
      b.poly([point(-r, -1.15), point(r, -1.15), point(r, -0.3), point(-r, -0.3)], 57.35 + 1.95 * j, 58.9 + 1.95 * j, white, pale, "lit");
    }
  }
  b.save("The oval, the width of the roof and the blocks beside the stands follow OpenStreetMap. The heights, seats, floodlights and colors are estimated from photos.",
    [osm("w721954649"), osm("w482744399"), osm("w1274748442"), osm("w974508393"), osm("w4049692"), osm("w447974670"), osm("w482744401"), osm("w483353590"), osm("w483353591"), osm("w483353592"), photo("Gabba_aerial_view_Jan_2017.jpg"), photo("The_Gabba_eastern_end_entrance_2026.jpg"), photo("The_Gabba_from_Ipswich_Road_2026.jpg"), photo("Australia_v_England_ODI_the_Gabba.jpg")]);
}

function rugby() {
  const b = building("r2424136", "Suncorp Stadium", milton, -9.6);
  const red = "#a53d3d", wine = "#8e3135";
  // Parallel rounded rectangles keep the two ranks of seats continuous at the corners.
  const path = [];
  for (let i = 0; i < 4; i++) {
    const a = i * 90 * rad, x = i === 0 || i === 3 ? 30 : -30, y = i < 2 ? 55 : -55;
    for (let j = 0; j <= 4; j++) {
      const t = a + j * PI / 8;
      path.push([x, y, cos(t), sin(t)]);
    }
    const count = i % 2 ? 10 : 6;
    for (let k = 1; k < count; k++) path.push([i % 2 ? x : x * (1 - 2 * k / count), i % 2 ? y * (1 - 2 * k / count) : y, -sin(a), cos(a)]);
  }
  const n = path.length;
  const at = (i, d) => { const [x, y, u, v] = path[i % n]; return [x + u * (9 + d), y + v * (9 + d)]; };
  const curve = (i, d) => {
    const [x, y] = at(i, 0), side = min(1, Math.abs(x) / 39);
    return 38 + 2 * side - 3.6 * (x / 39 * y / 64) ** 2 - d;
  };
  for (let i = 0; i < n; i++) {
    const quad = (a, r, low, high) => [[...at(i, a), low(i)], [...at(i, r), high(i)], [...at(i + 1, r), high(i + 1)], [...at(i + 1, a), low(i + 1)]];
    b.slope(quad(0, 23, () => 0.54, () => 13.6), 0, dark, i % 3 ? red : wine);
    b.slope(quad(19, 40, () => 17.6, () => 30.2), 16, dark, i % 2 ? "#b14d45" : red);
    const top = quad(3.1, 48, (j) => curve(j, 0), (j) => curve(j, 0.9));
    b.slope(top, 34.01, "#c3c9c9", i % 2 ? "#e0e3e2" : "#e6eae9");
    const [x, y] = at(i, 40);
    b.box(x - 0.68, x + 0.68, y - 0.68, y + 0.68, 0, curve(i, 1.8), concrete);
  }
  band(b, at, n, 2.9, 47.94, 33.6, 34.16, "#acb3b5", "lit", pale);
  band(b, at, n, 22, 39.5, 0, 13.6, concrete, "bands");
  band(b, at, n, 22, 40, 13.6, 16.1, glass, "glass");
  band(b, at, n, 38, 40.5, 16, 30.4, "#959da0", "bands");
  for (const g of [-1, 1]) {
    const front = (x0, x1, a, z, lo, hi, wall, windows) => b.box(x0, x1, min(g * a, g * z), max(g * a, g * z), lo, hi, wall, grey, windows);
    front(-39, 39, 102, 114, 0, 27, "#456874", "glass");
    for (const x of [-29, 29]) front(x - 8, x + 8, 105, 115, 0, 30.7, "#b52e33");
    front(-19, 19, 108, 114.7, 26.6, 30.7, pale);
    front(-28, 28, 114.5, 116.3, 4.95, 25.1, "#446b77", "glass");
    front(-27, 27, 116.38, 116.75, 4.6, 5.6, "#92272d");
    for (let x = -26; x <= 26; x += 4) front(x-0.17, x+0.17, 116.26, 116.77, 0, 24.95, "#5d6368");
    front(-37, 37, 114.26, 117.1, 4, 4.7, "#9e272f");
    front(-37, 37, 116.7, 117.1, 3.8, 4.01, pale, "lit");
    for (const x of [-57, 57]) front(x - 11, x + 11, 89, 103, 0, 23, "#47747c", "glass");
    for (const x of [-80, 80]) front(x - 6, x + 6, 61, 99, 0, 26, concrete, "bands");
  }
  b.save("The stands, pitch and 40 m roof height follow OpenStreetMap. The curve of the roof, seats, entrances and colors are estimated from photos.",
    [osm("w10635959"), osm("w28683232"), osm("w508057262"), photo("Suncorp_Stadium_seen_from_adjacent_office_building_in_Milton,_Queensland.jpg"), photo("Brisbane_Lang_Park_main_entrance.jpg"), photo("2026_RLWC_Final_kickoff.jpg")]);
}

cricket();
rugby();
