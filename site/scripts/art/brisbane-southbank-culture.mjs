// The cultural centre and the halls behind it, as simple sections.
// Run from the project root with node site/scripts/art/brisbane-southbank-culture.mjs
import { building, osm, photo, register } from "./brisbane-southbank-kit.mjs";

const cream = "#dcd5c4", light = "#e8e3d6", slab = "#cbc5b8", roof = "#bfbcb2", pane = "#566a70", dark = "#374850", teal = "#5c8b89", green = "#5d7641";
const gallery = photo("Exterior_of_the_Queensland_Art_Gallery,_2025.jpg");
const river = photo("Gallery_of_Modern_Art_(right)_and_State_Library_of_Queensland_(left)_from_Kurilpa_Bridge.JPG");
const bank = photo("Brisbane_Cultural_Centre_from_North_Quay.jpg");
const estimate = "The footprint follows OpenStreetMap. Heights, setbacks and colors are estimated from photos.";

// For most of the precinct x is south-east along Grey Street, y points to the river.
function terrace(b, x0, x1, y0, y1, base, top, color = cream, step = 1.5) {
  b.box(x0, x1, y0, y1, base, top - 1.6, pane, roof, "glass");
  b.box(x0 - step, x1 + step, y0 - step, y1 + step, top - 1.6, top, color, roof);
}
function pillars(b, x0, x1, y, count, bottom, top, width = 0.9) {
  for (let i = 0; i <= count; i++) {
    const x = x0 + (x1 - x0) * i / count;
    b.box(x - width / 2, x + width / 2, y, y + 0.7, bottom, top, light);
  }
}

{
  const b = building("w146305201", "Queensland Performing Arts Centre", [-27.474741, 153.019569], -58.8);
  const plan = [[-80, -45], [20, -45], [20, -7], [44, -7], [44, -13], [59, -13], [59, -3], [81, -3], [81, 45], [-80, 45]];
  // The Grey Street passage crosses the building below the foyer.
  // Leave the walk along the west end open and set the staircase inside
  // the footprint, behind the long riverside path.
  b.box(-73.6, -60.1, -45, 45, 0, 5.5, slab, roof, "bands");
  b.poly([[-53.7,-45], ...plan.slice(1,-1), [9,45], [9,37.4], [-13,37.4], [-13,45], [-53.7,45]], 0, 5.5, slab, roof, "bands");
  terrace(b, -77, 78, -1, 41, 5.5, 12.4);
  b.box(-79, 19, -44, -1, 5.5, 14.6, cream, roof);
  b.box(21, 59, -7, -1, 5.5, 13.5, cream, roof);
  b.box(-78, -17, 26, 43, 12.4, 20.4, dark, roof, "glass");
  b.box(-79, -16, 24, 44, 20.4, 21.6, cream, roof);
  pillars(b, -77, -18, 43, 14, 10.8, 21.6, 0.68);
  pillars(b, -14, 76, 41.1, 17, 5.5, 10.8);
  // QHR 602844. The tops step outwards from the two inner walls rather
  // than retreating from the river. A glazed foyer links the venues.
  b.box(-18, 10, 13, 36, 12.4, 16.3, pane, roof, "glass");
  for (const [start, end, south, low, side, top] of [[-77,-15,-38,14.6,-1,35.2],[10,75,1,12.4,1,33.8]]) {
    for (let i = 0; i < 7; i++) {
      const x0 = start + (side < 0 ? i * 8.15 : 0), x1 = end - (side > 0 ? i * 7.9 : 0);
      const h = top - (6 - i) * (side < 0 ? 1.76 : 2.11);
      b.box(x0, x1, south + i * 0.46, 32.6 + (i < 3 ? -i * 0.33 : 0.8), i ? h - (side < 0 ? 1.76 : 2.11) : low, h, cream, roof, "none");
    }
    const inner = side > 0 ? start : end;
    b.box(inner - 1.15,inner + 1.15,12.44,34.37,12.4,top+0.36,light,roof);
  }
  b.box(-80.8,-77.01,-37.5,43.1,5.5,19.53,pane,roof,"glass");
  for (let y=-37; y<44; y+=3.72) b.box(-81.93,-80.72,y,y+0.48,5.5,19.69,light);
  for (let i=0;i<5;i++) {
    const x=-77+i*8.12;
    b.box(x,x+8.31,35.4,42.4,20.41,22.15+i*1.13,pane,roof,"glass");
    pillars(b,x,x+8.12,42.47,2,20.3,22.21+i*1.13,0.5);
  }
  for (let i=0;i<9;i++) b.box(-13,9,37.4+i*0.8,38.2+i*0.8,0,5.46-i*0.58,slab,light);
  b.box(-79.4,78.6,44.4,46.01,4.23,5.45,light);
  b.box(-12.8,8.76,35.9,44.89,5.5,12.2,pane,roof,"glass");
  b.box(-13.5,9.5,36.5,46.01,12.2,13.1,light,roof);
  b.box(-12, 15, -42, 5, 14.6, 23.5, cream, roof);
  b.box(45, 58, -12, -5, 5.5, 24, cream, roof);
  b.save(estimate, [bank, register, osm("w537603850"), osm("w40432936"), osm("w754494717"), osm("w1456808941"), photo("Queensland_Performing_Arts_Centre_seen_from_the_river,_June_2019.jpg"), photo("Performing_Arts_Complex_from_North_Quay_Ferry_Terminal_Brisbane_P1170238.jpg"), photo("Queensland_Performing_Arts_Centre,_2017_(01).jpg")]);
}
{
  const b = building("w558992192", "Glasshouse Theatre", [-27.475263, 153.019638], -59.1);
  b.box(-32, 32, -18, 11, 0, 6.5, pane, roof, "glass");
  b.box(-32, 13, -9, 11, 6.5, 24, cream, roof);
  b.box(-32, -10, 11, 17, 0, 23, cream, roof);
  b.box(7, 33, 11, 21, 0, 21, light, roof);
  b.box(13, 32, -9, 11, 6.5, 20.5, light, roof);
  b.box(-25, 1, -6, 12, 24, 32, light, roof);
  // A folded outline for the two bands of rippled glass on Grey Street.
  const edge = Array.from({ length: 65 }, (_, i) => [i - 32, -21 + 0.75 * Math.sin(Math.PI * i / 4)]);
  const foyer = [...edge, [32, -9], [-32, -9]];
  for (const z of [6.5, 13.4]) {
    b.poly(foyer, z, z + 0.45, dark);
    b.poly(foyer, z + 0.45, z + 6.9, "#679398", dark, "glass");
  }
  b.poly(foyer, 20.3, 21, dark, roof);
  for (let i = 0; i <= 64; i += 4) b.box(i - 32.1, i - 31.9, -21.2, -20.85, 6.5, 21, dark);
  b.save(estimate, ["https://www.qpac.com.au/visit/our-theatres-spaces/glasshouse-theatre", photo("Glasshouse_Theatre_at_Queensland_Performing_Arts_Centre,_2026.jpg")]);
}
{
  const b = building("r18157403", "Queensland Museum", [-27.472826, 153.018015], -58.7);
  // Whale Mall runs below the long terrace. The columns leave a gap for
  // the covered turn to the gallery.
  b.box(-79, 62, 2, 15.2, 0, 5.75, slab, roof, "bands");
  b.box(-79, 62, 2, 24, 5.75, 7.8, cream, roof);
  for (const x of [-66, -54, -43, -31, -19, -7, 5, 17, 29, 41, 53])
    b.box(x - 0.38, x + 0.38, 23, 23.76, 0, 5.75, light);
  b.box(-79, -43, -14, 2, 0, 21, slab, roof, "bands");
  b.box(-35, 56, -25, 2, 0, 7.8, cream, roof);
  terrace(b, -35, 55, -24, 22, 7.8, 13.7);
  b.box(-34, 53, -23, 19, 13.7, 25.3, cream, roof);
  b.box(-28, 43, -18, 17, 25.3, 27.8, light, roof);
  for (let x = -24; x <= 36; x += 10) b.box(x, x + 6, -15, 14, 27.8, 28.4, "#a5a8a4");
  b.box(-78, -35, 2, 23, 7.8, 17, cream, roof, "bands");
  b.box(-77, -44, 2, 20, 17, 21, cream, roof);
  b.box(55, 70, -1, 15.2, 0, 7.8, slab, roof);
  terrace(b, 55, 71, 1, 17, 7.8, 17.2);
  for (const x of [55, 70]) b.box(x, x + 1.1, 0, 15.2, 0, 17.2, light);
  b.save(estimate, [osm("w537114535"), osm("w537114538"), photo("Queensland-Museum.jpg"), photo("State_Library_of_Queensland_seen_from_40_Tank_Street,_Brisbane.jpg")]);
}
{
  const b = building("r7698202", "Queensland Art Gallery", [-27.47251, 153.01853], -58.5);
  // Leave the mapped passage open from the mall to the river.
  b.poly([[-68,-37], [-38,-37], [-38,-8], [-76,-8], [-76,-31.5], [-68,-31.5]], 0, 5.55, cream, roof);
  b.box(-29, 76, -37, -8, 0, 5.55, cream, roof);
  b.box(-76, 76, -37, -8, 5.55, 7, cream, roof);
  b.poly([[-29,-8], [66,-8], [66,23], [59.5,23], [59.5,34], [-29,34]], 0, 5.55, slab, roof);
  b.box(-37, 66, -8, 34, 5.55, 6.9, slab, roof);
  for (const y of [-5, 6, 17, 28]) b.box(-36.9, -36.2, y, y + 0.8, 0, 5.55, light);
  terrace(b, -73, 72, -35, -10, 7, 14.6);
  terrace(b, -34, 62, -7, 29, 6.9, 11.8);
  b.box(-31, 60, 30, 33.4, 10.7, 11.9, green);
  for (const [x0, x1] of [[-67, -40], [-38, -5], [-3, 31], [33, 66]]) {
    b.box(x0, x1, -32, -12, 14.6, 19, cream, roof);
    b.box(x0 + 2, x1 - 2, -30, -15, 19, 19.8, "#adb4b2");
  }
  b.box(-18, 46, -8, 24, 11.8, 15.6, cream, roof);
  for (let i = 0; i < 6; i++) b.box(-15 + 10 * i, -7 + 10 * i, -5, 19, 15.6, 16.8, pane, "#99a9aa", "none", { roof: "gable", roofHeight: 1 });
  pillars(b, -33, 62, 30, 13, 6.9, 11.4);
  b.save(estimate, [osm("w673265932"), osm("w537114539"), osm("w1265711318"), osm("w1265711320"), gallery, photo("State_Library_of_Queensland_seen_from_40_Tank_Street,_Brisbane.jpg")]);
}
{
  const b = building("w146305691", "State Library of Queensland", [-27.471252, 153.018109], 31.1);
  b.box(-30, 38, -40, 39, 0, 16, pane, roof, "bands");
  b.box(-49, -30, 2, 16, 0, 17, teal, roof);
  b.box(-30, 1, -45, -40, 0, 17, cream, roof);
  b.box(-29, -12, 39, 45, 0, 16, light);
  // A projecting red reading room between two gardens facing the river.
  for (const [a, z] of [[-40, -20], [2, 17], [25, 44]]) {
    // The walk beside the library turns in under its northern corner.
    const low = a === 25 ? 6 : 0;
    if (low) b.box(38, 44.5, a, z, 0, low, dark, roof, "glass");
    b.box(38, 47, a, z, low, 16, dark, roof, "glass");
    for (let h = low ? 7 : 3; h < 16; h += 4) {
      b.box(38, 49, a, z, h, h + 0.85, light);
      b.box(48, 49.2, a + 0.5, z - 0.5, h + 0.85, h + 1.46, green);
    }
    for (let y = a; y <= z; y += (z - a) / 3) b.box(47, 48.2, y - 0.44, y + 0.44, low, 16, cream);
  }
  b.box(38, 44, -18, -6, 5, 14, "#af533f", roof, "bands");
  b.box(-31, 48, -41, 44, 16, 16.7, dark);
  b.box(-29, 46, -39, 42, 16.7, 20.8, teal, roof, "glass");
  b.box(-32, 49, -42, 45, 20.8, 21.5, dark, roof);
  b.box(-26, 12, -34, 18, 21.5, 22.5, slab, roof);
  b.save(estimate, [river, osm("w34158713"), photo("State_Library_of_Queensland_seen_from_40_Tank_Street,_Brisbane.jpg")]);
}
{
  const b = building("w24228971", "Gallery of Modern Art", [-27.470544, 153.01711], 40.7);
  // The covered footway turns twice below the overhanging galleries.
  b.poly([[-49,-27], [45,-27], [45,14], [33,14], [33,22], [-1,22], [-1,30], [-49,30]], 0, 4, "#93908a", roof);
  b.box(-49, 17, -29, 29, 4, 19, "#545758", "#828485");
  b.box(17, 45, -25, 26, 4, 19, "#67858e", roof, "glass");
  b.box(-36, 17, -30, -22, 4, 17, pane, roof, "glass");
  for (const y of [-28, -12, 5, 21, 28]) b.box(45, 45.6, y, y + 0.55, 0, 23.4, light);
  for (const z of [9.2, 14.2, 19]) b.box(17, 46, -26, 26, z, z + 0.4, slab);
  for (let x = -49; x <= 45; x += 15.6) for (const y of [-29, 28]) b.box(x, x + 0.5, y, y + 0.5, 0, 23.4, "#95999c");
  b.box(-56, 56, -38, 38, 23.4, 24.2, "#656865", "#abaeab");
  b.box(-26, 22, -12, 13, 24.2, 25.2, "#999b99");
  b.save(estimate, [river, osm("w848687055"), osm("w891127485")]);
}


// The five saddle roofs follow the five bays on the long west wall.
// z(u,v) is a parabola up one way and down the other. Each cell is a plane.
{
  const b = building("w565816564", "Brisbane Convention and Exhibition Centre", [-27.476235, 153.01866], -58.73);
  // Russell Walk is a public passage from Grey Street to Merivale Street.
  for (const [a, z] of [[-205, -1.6], [8, 164]]) b.box(a, z, -90, 16, 0, 11.7, "#b3a594", roof, "bands");
  b.box(-1.6, 8, -90, 16, 6.5, 11.7, "#b3a594", roof, "bands");
  for (let i = 0; i < 5; i++) {
    const cx = -166 + i * 72.3;
    const at = (u, v) => [cx + u * 36.15, -39 + v * (v < 0 ? 58 : 57), 19.5 - 6.9 * u * u + 5 * v * v];
    for (let j = 0; j < 8; j++) for (let k = 0; k < 6; k++) {
      const u = j / 4 - 1, v = k / 3 - 1;
      b.slope([at(u, v), at(u + 0.25, v), at(u + 0.25, v + 1 / 3), at(u, v + 1 / 3)], 11.7, pane, "#d8dcdd");
    }
    b.box(cx - 5, cx + 5, -98, -89, 6, 24.7, cream, roof);
    b.box(cx - 5, cx + 5, 14, 20, 0, 24.7, cream, roof);
  }
  b.poly([[159, -90], [162, -90], [204, -38], [204, 17], [159, 17]], 0, 17, slab, roof, "bands");
  // Leave room for the small building beside the railway, w1431630918.
  b.poly([[-76,73], [-64,73], [-64,66], [-1.6,66], [-1.6,90], [-76,90]], 0, 20.3, pane, roof, "glass");
  b.box(8, 120, 66, 90, 0, 20.3, pane, roof, "glass");
  b.box(-1.6, 8, 66, 90, 6.5, 20.3, pane, roof, "glass");
  b.box(-77, 121, 65, 93, 20.3, 21.6, cream, roof);
  b.box(-54, 113, 68, 90, 21.6, 24, "#95999c", roof);
  pillars(b, -72, -3, 89.9, 7, 0, 20.3, 0.7);
  pillars(b, 9, 115, 89.9, 11, 0, 20.3, 0.7);
  b.save("The five bays, the outline and the approximate height of 24 m follow OpenStreetMap. The roof curves, entrances and colors are estimated from photos.", [osm("w145078167"), osm("w1431630918"), osm("w564918555"), osm("w981513298"), osm("w1090455461"), osm("w565373488"), photo("Queensland-Convention-and-Exhibition-Centre.jpg"), photo("Merivale_St_looking_at_the_Convention_Centre.jpg")]);
}
{
  const b = building("w565765970", "Brisbane Convention and Exhibition Centre", [-27.476879, 153.019589], -59.1);
  const outline = [[-94, -24], [94, -24], [94, -10], [48, -10], [48, 5], [5, 5], [5, 24], [-94, 24]];
  b.poly(outline, 13.4, 23.8, pane, roof, "glass");
  b.poly(outline, 23.8, 25, slab, roof);
  for (let x = -90; x < 94; x += 12) b.box(x, x + 1.1, -22, -19, 0, 13.4, cream);
  b.save("The footprint and 25 m height are from OpenStreetMap. The gap over the railway and colors are estimated.", [photo("Queensland-Convention-and-Exhibition-Centre.jpg")]);
}
{
  const b = building("r1122163", "Queensland Conservatorium", [-27.476547, 153.020629], -56);
  b.box(-71, 73, -31, -9, 0, 12, "#c7bba5", roof, "bands");
  b.box(-71, -46, -9, 16, 0, 11, "#aa795e", roof);
  b.box(-46, -28, 4, 16, 0, 10.8, cream, roof, "glass");
  b.box(-28, 59, -9, 13, 0, 13.4, "#a08169", roof);
  b.poly([[-8, 13], [59, 13], [44, 25], [17, 32], [2, 25]], 0, 11.8, cream, roof, "glass");
  b.box(-19, 39, -27, 9, 13.4, 18.6, cream, roof);
  b.box(6, 33, -21, 9, 18.6, 25, "#d5c6aa", roof);
  b.save(estimate, [osm("w461826448"), osm("w1090455464"), photo("AUS_Brisbane,_South_Brisbane,_South_Bank_Parklands_026.jpg"), photo("CityCat_Tugulawa_berthed_at_South_Bank_pier_South_Brisbane_P1420002.jpg")]);
}
{
  const b = building("w147404898", "South Bank Piazza", [-27.47708, 153.021426], -58.75);
  const floor = [[-36, 9], [-26, -17], [0, -27], [26, -17], [36, 9], [0, 45]];
  b.poly(floor, 0, 1.5, slab, "#c3b8a6");
  b.box(-23, 23, -17, -7, 1.5, 9.8, cream, roof, "bands");
  b.box(-18, 18, -7.4, -2, 1.5, 2.77, "#b59b78", "#baa27f");
  b.box(-22, 22, -8, -4, 9.01, 10.04, cream, light);
  b.box(-17, 17, -7.16, -6.94, 2.77, 8.9, dark);
  for (const x of [-24,24]) {
    b.box(x-1.2,x+1.2,-10,-4,0,14.62,cream);
    b.box(x-2,x+2,-7,-3.84,12.36,14.75,light);
  }
  for (const g of [-1, 1]) {
    b.slope([[0, 45, 14], [g * 36, 9, 19], [0, 9, 16.5]], 13.4, "#95999c", light);
    b.slope([[0, 9, 16.5], [g * 36, 9, 19], [g * 26, -17, 14], [0, -27, 12.5]], 12.1, "#95999c", light);
    b.box(g * 33 - 0.49, g * 33 + 0.49, 8, 9, 0, 20.1, light);
    b.box(g * 33 - 0.17, g * 33 + 0.17, 8.3, 8.7, 20.1, 25.6, "#959ca4");
    for (let i = 0; i < 6; i++) {
      const x = g*(16.3 + i*1.73);
      b.box(x-0.91,x+0.91,-1,14.5,1.5,2.14+i*0.56,i%2 ? "#aa967f" : "#b3a38e", "#c8ba9f");
    }
    b.box(g * 22 - 0.7, g * 22 + 0.7, -15, -14, 0, 13.4, light);
  }
  b.box(-0.6, 0.6, 40, 41.3, 0, 14.5, light);
  b.save(estimate, [photo("Courier_Mail_Piazza,_South_Bank_Parklands,_Brisbane,_2025,_01.jpg"), photo("AUS_Brisbane,_South_Brisbane,_South_Bank_Parklands_026.jpg")]);
}
{
  const b = building("w23731495", "Nepalese Peace Pagoda", [-27.475502, 153.021334], -12.8);
  b.box(-5.5, 5.5, -5.5, 5.5, 0, 0.55, "#ad947d");
  for (const [r, e, base, z, top] of [[3.65, 5.85, 0.55, 4.1, 6.6], [2.37, 4.1, 6.1, 8.1, 9.9], [1.45, 2.9, 9.5, 10.9, 12.8]]) {
    b.box(-r, r, -r, r, base, z, "#7c4730");
    b.box(-e, e, -e, e, z - 0.2, z, "#ac7643", "#94592c", "lit");
    b.box(-e, e, -e, e, z, top, "#55382e", "#554743", "none", { roof: "pointed", roofHeight: top - z - 0.06 });
  }
  for (const x of [-4.5, 4.5]) for (const y of [-4.5, 4.5]) b.box(x - 0.15, x + 0.15, y - 0.15, y + 0.15, 0.55, 4, "#6b432f");
  b.box(-0.18, 0.18, -0.18, 0.18, 12.4, 14.3, "#d7b16c");
  b.save(estimate, [photo("Nepalese_Peace_Pagoda_and_Wheel_of_Brisbane_Southbank_Parklands_South_Brisbane_L1180443.jpg")]);
}
