// Anfield in Liverpool, as sections: four stands around the pitch, each with its own seats, roof and back wall. A simple version and not a replica, because the Main Stand and the Anfield Road Stand are recent.
// The Main Stand, the Sir Kenny Dalglish Stand and the Kop are measured from the Environment Agency's laser scan (LIDAR Composite 2022). The Anfield Road Stand was rebuilt after that scan, so its height comes from the club and its depth from OpenStreetMap.
// Run with: node site/scripts/art/anfield.mjs
import { mkdirSync, writeFileSync } from "node:fs";

// The middle of the pitch, and the direction along it from the Kop to Anfield Road, from the pitch on OpenStreetMap.
const LAT = 53.4308458, LON = -2.9608203, U = [0.6393, 0.769], KY = 111320, KX = KY * Math.cos((LAT * Math.PI) / 180);
const RED = "#a3343a", ROOF = "#c3c6c8", STEEL = "#8b9094", BRICK = "#8a4f41", PALE = "#b9b5ac", GLASS = "#5d6b74", DARK = "#4b4e52";
const round = (v) => Math.round(v * 100) / 100;

/** One stand. `d` is meters away from the middle of the pitch toward the stand, and `t` meters along it. `turn` is how many quarter turns the stand is from the Kop's opposite end, counterclockwise. */
function stand(turn) {
  const [a, b] = U, out = [[a, b], [-b, a], [-a, -b], [b, -a]][turn], side = [-out[1], out[0]], sections = [];
  const spot = ([d, t]) => { const x = out[0] * d + side[0] * t, y = out[1] * d + side[1] * t; return [+(LAT + y / KY).toFixed(7), +(LON + x / KX).toFixed(7)]; };
  const bearing = (v) => Math.round((Math.atan2(v[0], v[1]) * 180) / Math.PI + 360) % 360, toPitch = bearing(out.map((v) => -v)), away = bearing(out);
  const poly = (ring, base, top, look) => sections.push({ outline: ring.map(spot), ...(base > 0 && { base: round(base) }), top: round(top), ...look });
  const box = (d0, d1, t0, t1, base, top, look) => poly([[d0, t0], [d1, t0], [d1, t1], [d0, t1]], base, top, look);
  const plain = (wall, roofColor = wall, windows = "none") => ({ wall, roofColor, windows });
  return {
    sections, poly, box, plain,
    /** Rows of seats that climb from the front to the back. */
    seats: (d0, d1, t0, t1, low, high, under = 0) => box(d0, d1, t0, t1, under, high, { ...plain(DARK, RED), roof: "slope", roofHeight: round(high - low), slopeToward: toPitch }),
    /** A thin roof through heights measured at some distances from the pitch, each as [distance, height]. */
    cover: (line, t0, t1, thick = 1.1, color = ROOF) => line.slice(1).forEach(([d1, h1], i) => {
      const [d0, h0] = line[i], n = Math.max(1, Math.ceil(Math.abs(h1 - h0) / 1.5));
      for (let k = 0; k < n; k++) {
        const at = (v, w) => v + ((w - v) * k) / n, next = (v, w) => v + ((w - v) * (k + 1)) / n, [a0, a1, b0, b1] = [at(d0, d1), next(d0, d1), at(h0, h1), next(h0, h1)], rise = Math.abs(b1 - b0);
        box(a0, a1, t0, t1, Math.min(b0, b1) - thick, Math.max(b0, b1), { ...plain(STEEL, color), ...(rise > 0.05 && { roof: "slope", roofHeight: round(rise), slopeToward: b1 > b0 ? toPitch : away }) });
      }
    }),
  };
}

const EA = "https://environment.data.gov.uk/survey", osm = (id) => `https://www.openstreetmap.org/way/${id}`;
const files = [];
const save = (id, name, s, notes, facts, sources = []) => files.push([id, { id, name, by: "jasoncartwright", ...(facts && { facts }), shapeSources: [EA, osm(id.slice(1)), ...sources], notes, sections: s.sections }]);

// The Main Stand. The roof falls gently away from the pitch to the great truss, and climbs behind it.
{
  const s = stand(1), brick = s.plain(BRICK, ROOF);
  s.seats(36, 61, -54, 54, 1, 11.5);
  s.box(58, 62, -62, 62, 11.5, 15.5, s.plain(GLASS, PALE, "glass"));
  s.seats(60, 100, -62, 62, 15.5, 35.5);
  s.cover([[36.5, 38.9], [48, 37.5], [62, 36.4]], -65, 63);
  s.cover([[62, 36.4], [74, 39.3], [90, 42.2], [105.5, 45]], -63, 60);
  // The truss carries the front of the roof, on a tower at each end.
  s.box(65, 67.5, -68, 68, 41.5, 48, s.plain("#d5d7d7"));
  for (const t of [-1, 1]) s.box(63.5, 69, t * 68 - 2, t * 68 + 2, 0, 48, s.plain("#d5d7d7"));
  for (const t of [-1, 1]) { s.box(62, 104, Math.min(t * 61, t * 63), Math.max(t * 61, t * 63), 0, 35.5, brick); s.box(62, 104, Math.min(t * 61, t * 63), Math.max(t * 61, t * 63), 35.5, 38, s.plain(GLASS, ROOF, "glass")); }
  s.poly([[100, -62], [106.5, -55], [106.5, 55], [100, 61]], 0, 43.4, s.plain(GLASS, ROOF, "glass"));
  s.box(106.5, 111, -46, 46, 0, 28.3, { ...brick, windows: "separate" });
  s.box(111, 120, -56, 48, 0, 6.4, brick);
  save("w188699284", "Anfield Main Stand", s, "Heights of the roof, the truss (48 m) and the back wall are measured from the laser scan. The seats under the roof, the glass and the colors are estimated.");
}
// The Sir Kenny Dalglish Stand.
{
  const s = stand(3);
  s.seats(35, 56, -53, 51, 1, 8.5);
  s.box(54, 57, -53, 51, 8.5, 11.5, s.plain(GLASS, PALE, "glass"));
  s.seats(55, 70, -53, 51, 11.5, 20.5);
  s.cover([[36.5, 24.9], [48, 23.8], [61, 22.7], [72.5, 24.4]], -56, 53);
  s.box(60.5, 62.5, -56, 53, 24, 29.5, s.plain(STEEL));
  s.box(70, 73, -55, 52, 0, 23, { ...s.plain(BRICK, ROOF), windows: "separate" });
  for (const t of [-55, 51]) s.box(40, 72, t, t + 1.5, 0, 21.8, s.plain(PALE, ROOF));
  save("w188699282", "Sir Kenny Dalglish Stand", s, "The roof is measured from the laser scan. The seats under it and the colors are estimated.");
}
// The Kop, one single tier.
{
  const s = stand(2);
  s.seats(54, 101, -46, 50, 1, 17.5);
  s.cover([[58, 19.1], [66, 18.4], [82, 19.2], [106.5, 22.3]], -46, 50);
  s.box(71.5, 73.5, -46, 50, 19, 25.5, s.plain(STEEL));
  s.box(101, 106.5, -45, 49, 0, 20.8, { ...s.plain(BRICK, ROOF), windows: "separate" });
  for (const t of [-46, 48.5]) s.box(60, 104, t, t + 1.5, 0, 17.8, s.plain(PALE, ROOF));
  save("w188699283", "The Kop", s, "The roof is measured from the laser scan. The seats under it and the colors are estimated.");
}
// The Anfield Road Stand, with the upper tier that opened in 2024.
{
  const s = stand(0);
  s.seats(56, 80, -52, 38, 1, 12);
  s.box(78, 81, -56, 50, 12, 16, s.plain(GLASS, PALE, "glass"));
  s.seats(80, 110, -56, 56, 16, 33);
  s.cover([[60, 33], [82, 34.5], [115, 37]], -57, 57);
  s.box(81, 83.5, -57, 57, 34, 39, s.plain("#d5d7d7"));
  s.box(110, 115, -52, 56, 0, 35.5, { ...s.plain(BRICK, ROOF), windows: "separate" });
  for (const t of [-57, 55]) { s.box(81, 112, t, t + 2, 0, 33, s.plain(BRICK, ROOF)); }
  save("w188699281", "Anfield Road Stand", s, "Rebuilt after the laser scan. The club said its roof would be 39 m high, and its depth is the outline on OpenStreetMap. The slope of its roof, the seats and the colors are estimated.",
    { height: { value: 39, source: "https://www.liverpoolfc.com/news/anfield-road-expansion-update-300-tonne-roof-truss-be-installed", checked: "2026-12-26" } }, ["https://www.liverpoolfc.com/news/anfield-road-expansion-update-300-tonne-roof-truss-be-installed"]);
}

const folder = "places/gb/liverpool/buildings";
mkdirSync(folder, { recursive: true });
for (const [id, b] of files) writeFileSync(`${folder}/${id}.json`, JSON.stringify(b, null, 1) + "\n");
console.log(files.map(([id, b]) => `${id} ${b.name}: ${b.sections.length} sections`).join("\n"));
