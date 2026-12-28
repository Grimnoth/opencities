// Tools for drawing the park around the Museum of Islamic Art in Doha: flat areas, bands, walls and posts, and saving them as a model.
// Everything is in meters east and north of the museum, and up from the ground.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";

const FOLDER = "places/qa/doha", LAT = 25.29549, LON = 51.539029, KY = 111320, KX = KY * Math.cos((LAT * Math.PI) / 180);
const json = (f) => JSON.parse(readFileSync(`${FOLDER}/${f}`, "utf8"));

/** The lines from OpenStreetMap. */
export const map = JSON.parse(readFileSync(new URL("doha-park.json", import.meta.url), "utf8"));

/** A line moved sideways by some meters, to its left when `by` is above zero. Its corners are widened, so it stays parallel. */
export function beside(line, by) {
  const way = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, end = line.length - 1;
  return line.map((p, i) => {
    const before = way(line[Math.max(i - 1, 0)], line[Math.max(i, 1)]), after = way(line[Math.min(i, end - 1)], line[Math.min(i + 1, end)]);
    const sum = [before[0] + after[0], before[1] + after[1]], l = Math.hypot(...sum) || 1, on = [sum[0] / l, sum[1] / l], out = by / Math.max(0.6, on[0] * after[0] + on[1] * after[1]);
    return [p[0] - on[1] * out, p[1] + on[0] * out];
  });
}
/** A line without corners that almost touch. */
export const tidy = (line) => line.filter((p, i) => !i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 0.3);

/** Spots along a line, some meters apart, each with the direction of the line there. */
export function spots(line, apart) {
  const out = [];
  let left = apart / 2;
  line.slice(1).forEach((b, i) => {
    const a = line[i], long = Math.hypot(b[0] - a[0], b[1] - a[1]), on = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    for (; left < long; left += apart) out.push({ at: [a[0] + on[0] * left, a[1] + on[1] * left], on });
    left -= long;
  });
  return out;
}

/** A model to draw in. A color is written as "#cdc3b1", or "#cdc3b1 lit" when it glows after dark. */
export function sheet() {
  const points = [], groups = new Map();
  /** One triangle. With `up`, it looks up whichever way round its corners are given. */
  function tri(color, a, b, c, up) {
    if (up && (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b];
    const first = points.length;
    points.push(a, b, c);
    if (!groups.has(color)) groups.set(color, []);
    groups.get(color).push(first, first + 1, first + 2);
  }
  const s = {
    tri,
    /** A flat area inside an outline. */
    area(ring, color, height) { for (const t of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), [])) tri(color, ...t.map((i) => [...ring[i], height]), true); },
    /** A flat band along a line. */
    band(line, width, color, height) {
      const l = beside(tidy(line), width / 2), r = beside(tidy(line), -width / 2);
      for (let i = 0; i + 1 < l.length; i++) { tri(color, [...l[i], height], [...r[i], height], [...r[i + 1], height], true); tri(color, [...l[i], height], [...r[i + 1], height], [...l[i + 1], height], true); }
    },
    /** The sides of a block over an outline. */
    sides(ring, color, low, high) {
      const turning = ring.reduce((n, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return n + x * b - a * y; }, 0), r = turning < 0 ? [...ring].reverse() : ring;
      r.forEach((p, i) => { const q = r[(i + 1) % r.length]; tri(color, [...p, low], [...q, low], [...q, high]); tri(color, [...p, low], [...q, high], [...p, high]); });
    },
    /** A block over an outline, with a top. */
    block(ring, color, low, high) { s.sides(ring, color, low, high); s.area(ring, color, high); },
    /** A low wall along a line. */
    wall(line, width, color, high) { const t = tidy(line); s.sides([...beside(t, width / 2), ...beside(t, -width / 2).reverse()], color, 0, high); s.band(t, width, color, high); },
    /** A square post. */
    post([x, y], thick, color, low, high) { const h = thick / 2; s.block([[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]], color, low, high); },
    /** Saves the model and puts it on the map. `spot` is its own spot. */
    save({ id, name, way, spot, notes, used, ...rest }) {
      const place = json("place.json"), facts = json("facts.json"), seen = new Map(), corners = [], last = [0, 0, 0], source = `https://www.openstreetmap.org/way/${way}`;
      // Corners are saved in whole decimeters, each as the difference from the one before, and equal ones only once.
      const index = points.map(([x, y, up]) => {
        const at = [x - spot[0], up, y - spot[1]].map((v) => Math.round(v * 10)), key = at.join();
        if (!seen.has(key)) { seen.set(key, seen.size); at.forEach((v, j) => { corners.push(v - last[j]); last[j] = v; }); }
        return seen.get(key);
      });
      const faces = [...groups].map(([color, list]) => { const [hex, kind = "plain"] = color.split(" "); return [hex, kind, ...list.map((i) => index[i])]; });
      const model = { id, name, building: `w${way}`, by: "vamsi736", at: [+(LAT + spot[1] / KY).toFixed(6), +(LON + spot[0] / KX).toFixed(6)], source, license: "ODbL-1.0", replaces: [], ...rest, notes, corners, faces };
      if (!existsSync(`${FOLDER}/models`)) mkdirSync(`${FOLDER}/models`);
      saveModel(FOLDER, model);
      writeFileSync(`${FOLDER}/scene.json`, JSON.stringify(addToScene(json("scene.json"), model, place.center)));
      facts[model.building] = { ...facts[model.building], name };
      writeFileSync(`${FOLDER}/facts.json`, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
      if (!place.sources.some((q) => q.url === source)) place.sources.push({ name: "OpenStreetMap contributors", license: "ODbL-1.0", url: source, used });
      writeFileSync(`${FOLDER}/place.json`, `${JSON.stringify(place, null, 2)}\n`);
      console.log(`${name}: ${index.length / 3} triangles.`);
    },
  };
  return s;
}
