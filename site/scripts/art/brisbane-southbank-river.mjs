// Brick buildings along the river, Newstead House and the summit.
// Run with node site/scripts/art/brisbane-southbank-river.mjs
import { building, near, osm, photo, rad, register, terrain } from "./brisbane-southbank-kit.mjs";
const brick = "#965947", red = "#8b4837", dark = "#574442", tan = "#b07d5e", lintel = "#d4bf9c";
const zinc = "#a7a6a1", pale = "#eee7d9", pane = "#465960", grey = "#777e7e";
const estimate = "The footprint follows OpenStreetMap. Heights, windows and colors are estimated from photos.";
const gable = (roofHeight) => ({ roof: "gable", roofHeight });
const ridge = (roofHeight) => ({ roof: "pointed", roofHeight });

function piers(b, a, z, width, low, high, count, color) {
  const dx = (z[0] - a[0]) / count, dy = (z[1] - a[1]) / count;
  for (let i = 0; i <= count; i++) {
    const x = a[0] + dx * i, y = a[1] + dy * i;
    b.box(x - width / 2, x + width / 2, y - width / 2, y + width / 2, low, high, color);
  }
}

{
  const b = building("w819655569", "Brisbane Powerhouse", [-27.4690949, 153.0543937], 49.24);
  // The open river side looks south-east. The old boiler house wall backs the park.
  b.box(-38, 31, -17, 17, 0, 4.8, dark, grey, "separate");
  b.box(-38, 31, -7, 16.8, 4.8, 22.7, brick, grey, "separate");
  b.box(-38.4, 7.4, 16.8, 18, 0, 24.1, red, red);
  b.box(-37.5, 7.4, 16.6, 18.2, 18.4, 21.6, "#95634d", red, "separate");
  b.box(-38.5, 7.6, 16.6, 18.2, 23.6, 24.16, tan, zinc);
  piers(b, [-38,17.94], [7.2,17.94], 0.88, 0, 24.6, 6, brick);
  b.box(-38, -33, -5, 16.6, 9, 24.2, red, grey);
  b.box(-14, 8, -4, 11, 22.6, 24.4, brick, grey);
  for (const [a, z, h, count] of [[-38,-18.8,18.5,4],[-18.8,9,20.7,5],[9,31,17.5,4]]) {
    b.box(a,z,-17,-6.94,4.8,h,brick,grey,"bands");
    b.box(a,z,-17.25,-16.89,7.04,h-2.68,pane,pane,"glass");
    b.box(a,z,-17.6,-16.61,h-1.94,h-1.23,lintel);
    b.box(a,z,-17.39,-16.6,h-0.27,h,red);
    for (const y of [8.6,13.5]) b.box(a,z,-17.6,-16.62,y,y+0.36,lintel);
    piers(b, [a,-17.24], [z,-17.24], 0.81, 4.7, h, count, brick);
  }
  b.box(-34,-6,-21.69,-16.9,0,5.8,dark,grey,"glass");
  b.box(-34.4,-5.6,-21.92,-16.8,5.79,6.24,zinc);
  b.box(31,38,-3,17,0,21.7,pane,grey,"glass");
  b.box(22.4,38,17,23,0,16.2,pane,zinc,"glass");
  b.box(-8,-1,17,26,0,10,tan,zinc,"glass");
  b.save(estimate, ["https://heritage.brisbane.qld.gov.au/heritage-places/1163", photo("New_Farm_Powerhouse_(As_viewed_from_the_Brisbane_River).JPG"), photo("Rear_of_Brisbane_Powerhouse,_2021.jpg")]);
}

{
  const id = "w819659094", b = building(id, "Newstead House", [-27.4426683, 153.0461813], -75.96);
  const peach = "#d6a791", roof = "#5e5150", wood = "#805644";
  b.box(-16.49,16.49,-5.14,5.14,0,4.41,peach,roof,"separate");
  b.box(-16.8,16.8,-5.55,5.55,4.29,6.21,peach,roof,"none",ridge(1.78));
  for (const side of [-1,1]) {
    const a = side < 0 ? -7.8 : 5.1, z = side < 0 ? -5.1 : 7.8;
    // Leave the wooden veranda clear from end to end. The low wall
    // runs along the outside edge, below the posts.
    b.box(-15.2,14.8,side*7.7-0.14,side*7.7+0.14,0,1.6,pale,pale,"separate");
    b.slope([[-15.52,a,side < 0 ? 3.52 : 4.29],[15.1,a,side < 0 ? 3.52 : 4.29],[15.1,z,side < 0 ? 4.29 : 3.52],[-15.52,z,side < 0 ? 4.29 : 3.52]],3.37,wood,roof);
    piers(b, [-15.01,side*7.52], [14.52,side*7.52], 0.19, 1.48, 3.48, 10, wood);
  }
  for (const x of [-10.6,5.1]) b.box(x,x+0.81,-1,0,5.1,6.21,peach,lintel);
  b.save("The footprint and height are from OpenStreetMap. Veranda depth, roof pitch and colors are estimated from photos.", [register,osm("w1384488047"),photo("Newstead_House_-_side_view-less-sky.jpg"),photo("Newstead_House_in_the_Park,_Queensland,_2025.jpg")], { value:6.21, source:osm(id) });
}

// Clip a horizontal band across each convex part of a plan. This keeps the
// sawteeth running east-west, even where the streets turn diagonally.
function teeth(b, outline, angle, step, high) {
  const north = ([x,y]) => x * Math.sin(angle * rad) + y * Math.cos(angle * rad);
  function clip(ring, limit, sign) {
    const out = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], z = ring[(i+1)%ring.length], u = sign * (north(a) - limit), v = sign * (north(z) - limit);
      if (u >= 0) out.push(a);
      if (u * v < 0) out.push(a.map((x,j) => x + (z[j] - x) * u / (u - v)));
    }
    return out;
  }
  for (let y = -100; y < 105; y += step) {
    const ring = clip(clip(outline, y, 1), y + step, -1);
    if (ring.length < 3) continue;
    const low = Math.min(...ring.map(north)), top = Math.max(...ring.map(north));
    if (top - low < 0.49) continue;
    b.poly(ring, high - 2.81, high - 2.4 * (low - y) / step, "#70939d", "#a7a39b", "none", { roof:"slope", roofHeight:+(2.4 * (top - low) / step).toFixed(2), slopeToward:0 });
  }
}

// Queensland Heritage Register 600326 and 600327.
for (const [id, name, at, angle, plan, parts, color, file] of [
  ["w19314370","Winchcombe Carson Wool Stores",[-27.4543466,153.0486926],48.81,
    [[-69,14],[-69,-34],[-66,-39],[44,-39],[69,39],[-22,38],[-22,15]],
    [[[-69,14],[-69,-34],[-66,-39],[-22,-39],[-22,15]],[[-22,38],[-22,-39],[44,-39],[69,39]]],
    brick,"Dath_Street_side_of_Winchcombe_Carson_Woolstores,_Teneriffe,_Queensland_02.jpg"],
  ["w19366480","Mercantile Land and Finance Woolstore",[-27.4549015,153.0493085],-67.6,
    [[49,18],[-49,18],[-31,-18],[49,-18]],null,"#b17855","Australian_Mercantile_Land_%26_Finance_Woolstores_in_July_2018,_Brisbane.jpg"]
]) {
  const b = building(id,name,at,angle);
  b.poly(plan,0,22.35,color,zinc,"separate");
  for (const z of [4.1,18.9,22.05]) b.poly(plan.map(([x,y])=>[x*1.005,y*1.008]),z,z+0.38,lintel,"#c8b597");
  for (let i=0;i<plan.length;i++) {
    const a=plan[i], z=plan[(i+1)%plan.length], l=Math.hypot(z[0]-a[0],z[1]-a[1]);
    piers(b,a,z,1.02,0,22.61,Math.max(1,Math.round(l/6.8)),i%2 ? "#9f654d" : color);
  }
  for (const ring of parts ?? [plan]) teeth(b,ring,angle,9,25);
  b.save("The plan and height come from OpenStreetMap. The roof slopes, brick piers and colors are estimated.", [photo(file), register, ...(parts ? ["https://heritage.brisbane.qld.gov.au/heritage-places/1267"] : [])], {value:25,source:osm(id)});
}

// Milton. The receiving hall, production buildings flank the mapped tanks.
const sources = [osm("w28683172"), photo("Castlemaine_Perkins_Brewery_Milton_Rd_Milton_P1050328.jpg"), photo("Main_Railway_Line_and_Castlemaine_Perkins_brewery_in_Milton,_Queensland.jpg"), photo("Castlemaine_Perkins_Brewery,_Milton,_Queensland_02.jpg")];
{
  const b=building("w1227365043","Milton Brewery",[-27.467702,153.006318],20.14);
  b.box(-37,24,-43,-23,0,24.3,brick,zinc,"bands");
  b.box(8,24,-23,-8,0,25.7,brick,grey,"bands");
  b.box(-20,24,-8,46,0,17.2,"#b46e4d",zinc,"bands");
  b.box(-16,22,-7,28,17.2,22.7,brick,zinc,"bands");
  b.box(-36.3,-15.7,-43,-27,24.3,27.16,brick,zinc);
  b.box(-18,-8,-43.69,-36,0,29.8,"#a36c53",zinc);
  for (const x of [-16.36,-13.71,-11.06]) b.box(x,x+1.18,-43.94,-43.48,2.6,26.49,dark);
  for (const h of [3.9,8.1,12.84,17.65,22.14]) {
    for (const [a,z] of [[-37,-18],[-8,24]]) b.box(a,z,-43.44,-42.83,h,h+0.39,lintel);
    b.box(23.83,24.32,-43,-9,h,h+0.44,lintel);
  }
  b.save(estimate,sources);
}
{
  const b=building("w214283929","Milton Brewery production halls",[-27.466886,153.005256],20.1);
  b.box(-47,3,6,62,0,10.4,red,zinc,"bands");
  b.poly([[-47,-10],[-18,-43],[76,-44],[76,-8],[40,-8],[40,6],[-47,6]],0,12.6,brick,zinc,"bands");
  b.box(-58,-47,1,30,0,5.6,tan,zinc,"bands");
  b.box(3,40,6,13,0,13.4,brick,grey,"bands");
  for (let i=0;i<6;i++) {
    b.box(-45+i*7.9,-37.2+i*7.9,7,61,10.4,11.7,grey,zinc,"none",gable(1.22));
  }
  b.save(estimate,sources);
}
{
  const b=building("w1227365042","Milton Brewery stores",[-27.467496,153.004764],23.65);
  const plan=[[-20,16],[-21,12],[-31,13],[-33,-14],[42,-14],[18,17]];
  b.poly(plan,0,12.6,brick,zinc,"bands");
  for (const h of [3.8,8.03,12.39]) b.poly(plan.map(([x,y])=>[x*1.008,y*1.018]),h,h+0.43,lintel);
  b.save(estimate,sources);
}
// The cafe and the restaurant on Mount Coot-tha. Heights are meters above the foot of the lookout model beside them
// (brisbane-southbank-frame.mjs), because each building alone would stand on the mean height of its own slope.
{
  const summit = [-27.485005, 152.958952], g = terrain(summit), cream = "#e9e0c8", board = "#5d3b30", white = "#efece2";
  const settle = (b) => {
    const walls = b.sections.filter((s) => !s.base).flatMap((s) => s.outline);
    const zero = walls.reduce((t, [lat, lon]) => t + g((lon - summit[1]) * 111320 * Math.cos(summit[0] * rad), (lat - summit[0]) * 111320), 0) / walls.length;
    for (const s of b.sections) for (const k of ["base", "top"]) if (k in s) s[k] = near(s[k] - zero);
  };
  // A tiled hip roof over its eaves. Each end named in `ends` has a small gable on top of the hip.
  function tiled(b, [x0, x1, y0, y1], eaves, ridge, tile, ends = [-1, 1], face = cream) {
    const half = (y1 - y0) / 2, y = (y0 + y1) / 2, rise = ridge - eaves, part = 0.52;
    b.box(x0, x1, y0, y1, eaves - 0.16, ridge, board, tile, "none", { roof: "pointed", roofHeight: near(rise) });
    for (const e of ends) {
      const end = e < 0 ? x0 : x1, a = end - e * half * (1 - part), c = end - e * (half + 0.7), long = half + 0.7 - half * (1 - part);
      b.box(Math.min(a, c), Math.max(a, c), y - half * part, y + half * part, ridge - rise * part - 0.1, ridge + 0.05, face, tile, "none",
        { ...gable(near(rise * part + 0.15)), ...(long < 2 * half * part && { ridge: "short" }) });
    }
  }
  {
    const b = building("w345261464", "Mount Coot-tha Summit Cafe", [-27.4848372, 152.959118], -12.09), tile = "#ad5c46";
    for (const [x, y, deep] of [[-3.1, -2.9, 5.35], [3, 3.9, 4.75]]) {
      b.box(x - 6.6, x + 6.6, y - deep + 1.05, y + deep - 1.05, 0, 3.2, "#a59a84", tile, "glass");
      tiled(b, [x - 7.5, x + 7.5, y - deep, y + deep], 3.2, 6.05, tile, [-1, 1], white);
    }
    settle(b);
    b.save(estimate, [register, photo("Caf%C3%A9_at_Mount_Coot-tha_Lookout,_Brisbane,_2021.jpg"), photo("Caf%C3%A9_at_Mount_Coot-tha_Lookout.jpg")]);
  }
  {
    // x runs along the front towards the city, y to the back. The front corner nearest to the round platform is 0, 0.
    const b = building("w345263018", "The Summit Restaurant", [-27.4847562, 152.9593631], -34.2), tile = "#b4583c", eaves = 0.2;
    b.poly([[-30, 0], [0, 0], [0, 15], [-2.7, 15], [-2.7, 20.4], [4, 20.4], [3.6, 29], [-14.7, 28.7], [-14.6, 14.5], [-30, 14.1]], 0, eaves - 0.05, cream, tile, "separate");
    tiled(b, [-30.4, 0.5, -0.5, 7.2], eaves, 2.75, tile);
    tiled(b, [-30.4, 0.5, 7.2, 14.9], eaves, 2.8, tile);
    tiled(b, [-15.1, -2.2, 14.9, 20.2], eaves, 2, tile, []);
    tiled(b, [-15.1, 4.6, 20.2, 29.4], eaves, 2.8, tile);
    // The gable over the entrance, and the lower front room beside it. Their windows belong to the lookout model, because the ground
    // stands a few steps above the floor there.
    b.box(-13.05, 0.02, -0.08, 0.3, 0, eaves - 0.05, cream);
    b.box(-10, -2, -1.5, 1, 0, eaves - 0.05, cream);
    b.box(-10.5, -1.5, -1.9, 3.6, eaves - 0.16, 2.65, "#d8cba8", tile, "none", { ...gable(2.45), ridge: "short" });
    b.box(-23, -13, -3.4, 0, 0, -0.5, cream);
    b.slope([[-23.4, -3.9, -0.35], [-12.6, -3.9, -0.35], [-12.6, 0.5, 0.86], [-23.4, 0.5, 0.86]], -0.5, cream, tile);
    // A white ventilator with a spire, and the chimney with its clay pot.
    b.box(-8.5, -7.1, 10.3, 11.7, 1.9, 4.05, white, white);
    b.box(-8.8, -6.8, 10, 12, 3.95, 5.5, white, "#c4c6c0", "none", ridge(1.5));
    b.box(-7.88, -7.72, 10.92, 11.08, 5.3, 6.8, "#b9bbb5");
    b.box(-20.2, -18.9, 5.4, 6.7, 1.3, 4.2, white);
    b.box(-20.4, -18.7, 5.2, 6.9, 4.2, 4.55, white);
    b.box(-19.75, -19.35, 5.85, 6.25, 4.55, 5.2, "#a9583c");
    // The open corner pavilion stands on a deck. Its posts belong to the lookout model.
    const deck = [[45, 27.1], [51.6, 28.2], [50.7, 34.7], [44.1, 33.6]].map(([e, n]) => {
      const c = Math.cos(34.2 * rad), s = Math.sin(34.2 * rad), [x, y] = [e - 40.6, n - 27.7];
      return [x * c - y * s, x * s + y * c];
    });
    const middle = [0, 1].map((k) => deck.reduce((t, p) => t + p[k] / 4, 0)), inset = (d) => deck.map((p) => p.map((v, k) => middle[k] + (v - middle[k]) * d));
    b.poly(inset(0.9), 0, -2.6, "#6b5546", "#8f745c");
    b.poly(deck, -0.1, 2.14, board, tile, "none", ridge(2.06));
    settle(b);
    b.save(estimate + " The owner's own photos (jernejk) helped with the roofs.", [photo("Mt_Coot-Tha._Summit_Restaurant._-_panoramio.jpg"), photo("Mt_Coot-tha_Kiosk.jpg")]);
  }
}
