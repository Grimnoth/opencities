// The moving lights of San Francisco after dark: lights.json in places/us/san-francisco, and in examples/bay/bridge, the map that joins it to Oakland.
//   BY=your-github-username node site/scripts/art/san-francisco-lights.mjs
// The Bay Lights hang on the vertical cables of the Bay Bridge's north side, and the crown of Salesforce Tower is one round screen.
// Where they stand comes from the map's own bridge and tower in scene.json. The pictures that they play are our own, drawn in code (engine/shows.ts), and not the artists' works.
import { readFileSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const by = process.env.BY, n = (v, k) => Math.round(v * k) / k;
if (!by) throw new Error("Say whose work this is: BY=your-github-username node site/scripts/art/san-francisco-lights.mjs");
const pointsOf = ([, ...l]) => Array.from({ length: l.length / 3 }, (_, i) => l.slice(i * 3, i * 3 + 3));
/** A map's shapes, and how to turn its half meters into a spot. */
const open = (path) => {
  const folder = new URL(`../../../${path}/`, import.meta.url), read = (f) => JSON.parse(readFileSync(new URL(f, folder), "utf8")), { from, to } = project(read("place.json").center);
  return { ...read("scene.json"), to, spot: ([x, y]) => { const { lat, lon } = from([x, y]); return [n(lat, 1e7), n(lon, 1e7)]; }, save: (lights) => writeFileSync(new URL("lights.json", folder), JSON.stringify({ by, ...lights })) };
};

// ---- The Bay Lights ----

/** Meters between two vertical cables: 30 feet, from https://npgallery.nps.gov/NRHP/GetAsset/NRHP/00000525_text */
const APART = 9.14;
/** Half meters from the middle of a cable to its lights, on its outer side. Any less and the cable covers them. */
const OUT = 0.7;
/** The picture on the cables, from San Francisco to Yerba Buena Island. Two maps draw the bridge, each its own part of it, so both hang the same picture on the same spots. */
const film = { from: [37.7859, -122.3912], to: [37.8084, -122.367], low: 45, high: 160, shows: ["tides"], power: 1.8 };
const heightAt = (line, [x, y]) => {
  let best = [Infinity, 0];
  for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))), off = Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t); if (off < best[0]) best = [off, a[2] + (b[2] - a[2]) * t]; }
  return best[1];
};
function bayLights({ decks, beams = [], spot, to }) {
  const [a, b] = [film.from, film.to].map(([lat, lon]) => to({ lat, lon })), way = [b[0] - a[0], b[1] - a[1]], over = ([x, y]) => { const t = ((x - a[0]) * way[0] + (y - a[1]) * way[1]) / (way[0] ** 2 + way[1] ** 2); return t > 0 && t < 1 && Math.hypot(x - a[0] - way[0] * t, y - a[1] - way[1] * t) < 200; };
  const far = Math.hypot(...way), hang = (at, low, high) => [[...spot(at), n(low, 10)], [...spot(at), n(high, 10)]];
  // Where the map draws the vertical cables, the lights hang on them. They are its thin upright beams, in two rows, and the row to the northwest is lit.
  const ropes = beams.filter(([, thick, x, y, , x2, y2]) => thick === 0.18 && x === x2 && y === y2 && over([x, y])).map(([, , x, y, low, , , high]) => [x, y, low / 2, high / 2]), mean = (k) => ropes.reduce((t, r) => t + r[k], 0) / ropes.length;
  const [mx, my] = [mean(0), mean(1)], slope = ropes.reduce((t, r) => t + (r[0] - mx) * (r[1] - my), 0) / ropes.reduce((t, r) => t + (r[0] - mx) ** 2, 0);
  if (ropes.length) return ropes.filter(([x, y, low, high]) => y - my > slope * (x - mx) && high - low > 2).sort((p, q) => p[0] - q[0]).map(([x, y, low, high]) => hang([x - (way[1] / far) * OUT, y + (way[0] / far) * OUT], low, high));
  // Else they hang evenly from the main cable to the northwest, on San Francisco's side.
  const long = (l) => { const p = pointsOf(l); return Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) > 5000; }, near = (l) => over(pointsOf(l)[Math.floor(pointsOf(l).length / 2)]);
  const cable = decks.filter((d) => d[0] < 2 && near(d) && long(d)).map(pointsOf).sort((p, q) => p[0][0] - p[0][1] - (q[0][0] - q[0][1]))[0], road = decks.filter((d) => d[0] > 15 && near(d) && long(d)).map(pointsOf).sort((p, q) => heightAt(p, cable[0]) - heightAt(q, cable[0]))[0], lines = [];
  let left = APART;
  for (let i = 0; i + 1 < cable.length; i++) {
    const [p, q] = [cable[i], cable[i + 1]], d = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
    for (; left < d; left += APART) {
      const t = left / d, at = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], top = (p[2] + (q[2] - p[2]) * t) / 2 - 1, low = heightAt(road, at) / 2 + 1;
      if (top - low > 2) lines.push(hang(at, low, top));
    }
    left -= d;
  }
  return lines;
}
const strings = (map) => bayLights(map).map((line) => ({ line, step: 0.3, size: 0.44, colors: ["#ffffff"], film: 0 }));
const BAY = { sources: ["https://illuminate.org/projects/thebaylights/", "https://www.ktvu.com/news/bay-bridge-light-show-return-dazzling-upgraded-display", "https://en.wikipedia.org/wiki/The_Bay_Lights", "https://npgallery.nps.gov/NRHP/GetAsset/NRHP/00000525_text"], notes: "The Bay Lights came back on March 20, 2026: white lights 30 cm apart on the vertical cables of the north side." };
const city = open("places/us/san-francisco"), { tapers, spot } = city, connector = open("examples/bay/bridge");

// ---- Salesforce Tower ----

// The screen is the tower's own top, from the last floor that people use, 30 cm outside its glass.
const levels = tapers.find((t) => t.levels.at(-1)[0] > 640).levels.filter(([up]) => up >= 556), rings = levels.map(([, ...ring]) => pointsOf([0, ...ring.flatMap((v, i) => (i % 2 ? [v, 0] : [v]))]));
const middle = rings[0].reduce((m, p) => [m[0] + p[0] / rings[0].length, m[1] + p[1] / rings[0].length], [0, 0]);
const around = (ring) => [...ring, ring[0]].map(([x, y]) => { const d = Math.hypot(x - middle[0], y - middle[1]); return [x + ((x - middle[0]) / d) * 0.6, y + ((y - middle[1]) / d) * 0.6]; });
const whole = around(rings[0]).reduce((sum, p, i, all) => (i ? sum + Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) / 2 : 0), 0);
const crown = { points: levels.flatMap(([up], i) => around(rings[i]).map((p) => [...spot(p), n(up / 2, 10)])), cols: rings[0].length + 1, wide: n(whole, 1), high: (levels.at(-1)[0] - levels[0][0]) / 2, shows: ["surf", "flock"], hold: 40, power: 0.85, add: true, night: true, foot: spot(middle) };

const drawn = "What the lights play here is drawn for this map in the same spirit, and is not a copy of";
const mine = strings(city), theirs = strings(connector);
city.save({
  sources: [...BAY.sources, "https://salesforcetower.com/artwork/", "https://www.jimcampbell.tv/portfolio/day-for-night"],
  notes: `${BAY.notes} Where the cables hang is worked out from their spacing, 30 feet. Salesforce Tower shows low, soft moving pictures in color on its top six floors, made from the day's films of the city. ${drawn} Leo Villareal's or Jim Campbell's work.`,
  films: [film], strings: mine, panels: [crown],
});
// The joining map draws the bridge from its first tower on, as soon as it has loaded beside the city.
connector.save({ sources: BAY.sources, notes: `${BAY.notes} ${drawn} Leo Villareal's work.`, films: [film], strings: theirs });
console.log(`${mine.length} and ${theirs.length} cables with lights, and a crown ${crown.wide} m around and ${crown.high} m high`);
