// Run from the project root with node site/scripts/art/brisbane-southbank-wheel.mjs
// A generic observation wheel. No maker's details, decoration or signage.
import { rect } from "./tools.mjs";
import { building, osm, photo, put, structure } from "./brisbane-southbank-kit.mjs";

const at = [-27.475323, 153.020895], id = "n2512789117", name = "The Wheel of Brisbane";
const source = "https://thewheelofbrisbane.com.au/visitors-information/";
const white = "paint #f3f4f0", steel = "metal #ced3d4", pane = "paint #344755", light = "neon #f5f1e5";
const hub = 31.7, radius = 28.13, count = 42;
function draw(far) {
  const s = structure();
  // The cabin tops rotate around the hub. Their floors always stay level.
  const rim = (i, r, z) => { const a = i * 2 * Math.PI / count; return [r * Math.sin(a), hub + r * Math.cos(a), z]; };
  for (const side of [-1, 1]) {
    const z = side * 1.42;
    for (let i = 0; i < count; i++) {
      s.bar(light, rim(i, radius, z), rim(i + 1, radius, z), far ? 0.46 : 0.36);
      if (i % 2 === 0) {
        s.bar(light, rim(i, 1.4, side * 2.15), rim(i, radius, z), far ? 0.28 : 0.21);
        if (!far) {
          s.bar(white, rim(i, 1.4, side * 1.65), rim(i, radius, z - side * 0.35), 0.13);
          s.bar(steel, rim(i, 18, z), rim(i + 2, 18, z), 0.065);
          s.bar(light, rim(i, 1.45, side * 2.16), rim(i + 0.27, radius - 0.14, z), 0.11);
          s.bar(white, rim(i, 1.45, side * 2.16), rim(i - 0.27, radius - 0.14, z), 0.12);
        }
      }
    }
    for (const x of [-14, -7, 7, 14]) {
      const foot = side * (Math.abs(x) === 14 ? 5.8 : 7.1);
      s.bar(light, [x, 0.14, foot], [0, hub, side * 2.7], 0.79);
      s.box("concrete #b1ada5", x, foot, 1.45, 1.45, -1.2, 0.55);
    }
    if (!far) s.bar(steel, [-13, 2.6, side * 5.55], [13, 2.6, side * 5.55], 0.25);
  }
  s.bar(steel, [0, hub, -3.15], [0, hub, 3.15], 2.4);
  for (const side of [-1, 1]) {
    const disc = (z) => Array.from({ length: 12 }, (_, i) => rim(i * count / 12, 2.04, z));
    s.skin(light, [disc(side * 2.6), disc(side * 3.35)].map((r) => side > 0 ? r.reverse() : r));
  }
  for (let i = 0; i < count; i++) {
    const [x, y] = rim(i, radius, 0);
    if (!far) {
      s.bar(steel, [x, y, -1.55], [x, y, 1.55], 0.17);
      s.bar(white, rim(i,radius,1.42), rim(i+1,radius,-1.42), 0.11);
    }
    const tier = (dy, w, d) => rect(x, 0, w, d, y + dy);
    if (far) {
      s.box(pane, x, 0, 1.98, 2.4, y - 1.82, y - 0.23);
      s.skin(white, [tier(-2.32, 1.67, 2.04), tier(-1.82, 1.98, 2.4)], { cap: false });
    } else {
      s.skin(light, [tier(-2.33, 1.58, 1.87), tier(-1.86, 2.04, 2.39)], { base: true, cap: false });
      s.skin(pane, [tier(-1.86, 2.04, 2.39), tier(-0.46, 1.92, 2.26)], { cap: false });
      s.skin(white, [tier(-0.46, 1.92, 2.26), tier(-0.1, 1.34, 1.55)]);
      for (const sign of [-1,1]) s.bar(steel, [x,y-1.86,sign*1.2], [x,y-0.46,sign*1.13], 0.05);
      for (const a of [-1, 1]) for (const b of [-1, 1]) s.bar(white, [x + a * 1.02, y - 1.86, b * 1.2], [x + a * 0.96, y - 0.46, b * 1.13], 0.095);
    }
  }
  s.box("concrete #aca49a", 0, 0, 18, 10.2, -0.95, 1.15);
  if (!far) for (const side of [-1, 1]) for (let i = 1; i <= 6; i++) s.box("concrete #c7c4b8", 0, side * (5 + 0.33 * i), 6.4, 0.36, -0.8, 1.15 - i * 0.16);
  // Along the long edge of the boarding shelter on the map, towards the south-east.
  return s.turn(-58.5);
}
const notes = "The operator gives a height of 60 m and 42 gondolas. This is a plain wheel with its direction estimated from the boarding shelter and its supports, cabins and lighting estimated from photos.";
await put("brisbane-southbank-wheel", draw, { id: "wheel-of-brisbane", building: id, name, at, notes, open: true });
building(id, name, at).save(notes, [source, osm("w1457041360"), photo("Wheel_of_Brisbane,_June_2019,_01.jpg"), photo("The_Wheel_of_Brisbane_at_night,_2026.jpg")], { value: 60, source });
