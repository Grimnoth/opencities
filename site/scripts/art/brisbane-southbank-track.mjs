// Eagle Farm. Run with node site/scripts/art/brisbane-southbank-track.mjs
// QHR 602195 describes the stands from east to west. The redevelopment
// includes demolition of the John Power Stand. Leave that end as mapped.
// https://www.racingqueensland.com.au/infrastructure/flagship-projects/eagle-farm-racecourse
import { building, photo, register } from "./brisbane-southbank-kit.mjs";

const brick = "#a2644c", stucco = "#d3be9c", stone = "#bba799", roof = "#b6b3a9";
const front = "#edddbd", shadow = "#4c4844", iron = "#494744";
const stands = [
  // ID, name, centre, direction of the front, half width, back, front, bays.
  ["w482567343", "Members’ Stand", [-27.429258, 153.0643878], -31.26, 16.4, -9, 12.4, 4],
  ["w482567344", "Paddock Stand", [-27.4296381, 153.0649815], -27.53, 40.1, -5.5, 18.3, 9],
  ["w566458734", "St Leger Stand", [-27.4300523, 153.0662792], -18.17, 34.4, -10, 15.2, 8]
];

for (const [id, name, at, angle, w, back, edge, bays] of stands) {
  const b = building(id, "Eagle Farm Racecourse — " + name, at, angle);
  const members = id === "w482567343", paddock = id === "w482567344";
  const h = members ? 15.1 : paddock ? 13.6 : 12.9, low = members ? 5.5 : 3;
  const start = back + 4.4, end = edge - 1.55;
  // Solid base and back wall under an open stand. Local north faces the track.
  b.box(-w, w, back, start, 0, h, brick, roof, "separate");
  b.box(-w, w, start, end, 0, low, members ? stucco : brick, stone, "bands");
  b.box(-w, w, end, edge, low - 0.45, low + 0.12, front);
  const seats = (a, z, y0, y1, lo, hi, color) =>
    b.slope([[a, y0, hi], [z, y0, hi], [z, y1, lo], [a, y1, lo]], low, shadow, color);
  const sections = members ? 2 : 4;
  for (let i = 0; i < sections; i++) {
    const x = -w + 2 * w * i / sections;
    seats(x + 0.6, x + 2 * w / sections - 0.6, start, end, low + 0.25, h - 3.05, i % 2 ? "#87877a" : "#98988b");
  }
  for (let i = 0; i <= bays; i++) {
    const x = (-w + 0.43) * (1 - 2 * i / bays);
    b.box(x - 0.19, x + 0.19, edge - 1.38, edge - 1, 0, members ? low : h, members ? front : iron);
  }
  const gable = (a, z, y, depth, top, rise, wall) =>
    b.box(a, z, y, depth, h - 0.1, top, wall, roof, "none", { roof: "gable", roofHeight: rise });
  if (paddock) {
    gable(-w - 0.35, w + 0.35, back - 0.55, edge + 0.55, h + 2.7, 2.25, front);
    b.box(-w + 1, 5, back + 9.8, back + 13.8, h + 2.3, h + 3.6, iron, roof, "none", { roof: "gable", roofHeight: 0.46 });
    b.box(-2.2, 8.4, -18, back, 0, 7.7, brick, roof, "separate");
  } else if (members) {
    gable(-w - 0.15, w + 0.15, back, edge + 1.6, h + 2.2, 1.6, front);
    b.box(-7, 9, -12.3, back, 0, h + 0.15, stucco, roof, "separate");
    b.box(-w, w, start, start + 1, h - 4, h, shadow, iron, "glass");
  } else {
    gable(-w - 0.25, w + 0.25, back - 1, edge + 0.6, h + 3.9, 3.4, front);
    for (const x of [-12, 11.6]) {
      b.box(x - 3.5, x + 3.5, back - 4.5, back, 0, h, stucco, roof, "separate");
      gable(x - 4, x + 4, back - 5, back + 4, h + 2.3, 1.95, stucco);
    }
  }
  const images = members ? ["View_of_Members%27_Stand,_Eagle_Farm_Racecource.jpeg", "Members%27_Stand,_Eagle_Farm_Racecource.jpeg"]
    : paddock ? ["View_of_Public_Stand,_Eagle_Farm_Racecource,_052013.jpeg"] : ["St._Leger_Stand_Eagle_Farm_Racecource.jpeg", "Eagle_Farm_Racecourse_St._Leger_Stand.jpeg"];
  b.save("The footprint follows OpenStreetMap and the roof and brickwork follow the heritage register. Heights, seating and colors are estimated from photos.", [register, ...images.map(photo)]);
}
