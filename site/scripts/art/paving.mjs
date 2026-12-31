// What every street with paving of its own needs: a line to lay it along, the map's ground under it, and strips that hold people up. seoul-supyo-paving.mjs and rio-copacabana-promenade.mjs are older and do it by themselves.
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { withPictures } from "./masonry.mjs";
import { faceDown, wrongWith } from "./stops.mjs";
import { glb, shape } from "./tools.mjs";

const mix = (a, b, t) => a + (b - a) * t, dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** A line through spots in meters east and north. `at(s, u)` is the spot `s` meters along it and `u` meters to its right. Past an end it goes straight on. */
export function along(points) {
  let long = 0;
  const line = points.map((p, i) => ({ p, s: (long += i ? dist(points[i - 1], p) : 0) })), right = (a, b) => { const l = dist(a.p, b.p); return [(b.p[1] - a.p[1]) / l, -(b.p[0] - a.p[0]) / l]; };
  // At a corner it points between the two sides, and far enough to meet the edge of both.
  line.forEach((q, i) => { const a = right(line[Math.max(0, i - 1)], line[Math.max(1, i)]), b = right(line[Math.min(line.length - 2, i)], line[Math.min(line.length - 1, i + 1)]), l = Math.hypot(a[0] + b[0], a[1] + b[1]), u = [(a[0] + b[0]) / l, (a[1] + b[1]) / l], bend = u[0] * a[0] + u[1] * a[1]; q.n = [u[0] / bend, u[1] / bend]; });
  return { long, at(s, u) { const n = line.findIndex((q) => q.s >= s - 1e-6), i = n < 0 ? line.length - 1 : Math.max(1, n), a = line[i - 1], b = line[i], t = (s - a.s) / (b.s - a.s); return [0, 1].map((k) => mix(a.p[k] + a.n[k] * u, b.p[k] + b.n[k] * u, t)); } };
}

/** Where strips go between two edges, at most `step` meters apart: the first and the last lie `inset` meters inside, and a strip reaches 1.8 m, so nobody sinks in at an edge or floats beside it. */
export function rows(from, to, inset = 1.6, step = 0.9) {
  const [a, b] = [from + inset, to - inset];
  if (b <= a) return [(from + to) / 2];
  const n = Math.ceil((b - a) / step - 1e-6);
  return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
}

/** Whether a strip lies along `strips`, all of it within 1.2 m of their middle lines. Each is its width and then east, north and height, in half meters, as in a scene's `floors`. */
export function replaced([, ...f], strips) {
  const beside = (p, [, ...q]) => { for (let i = 0; i + 5 < q.length; i += 3) { const a = [q[i], q[i + 1]], b = [q[i + 3], q[i + 4]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (dist(a, b) ** 2 || 1))); if (dist(p, [mix(a[0], b[0], t), mix(a[1], b[1], t)]) < 2.4) return true; } return false; };
  for (let i = 0; i + 5 < f.length; i += 3) { const a = [f[i], f[i + 1]], b = [f[i + 3], f[i + 4]], n = Math.max(1, Math.ceil(dist(a, b) / 2)); for (let k = 0; k <= n; k++) { const p = [mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]; if (!strips.some((q) => beside(p, q))) return false; } }
  return true;
}

/** Opens a place to pave. `script` is the name of the file that calls it, for the credit. */
export function paver(folder, script) {
  const by = process.env.BY;
  if (!by) throw new Error(`Say whose work this is: BY=your-github-username node --experimental-strip-types site/scripts/art/${script}`);
  const text = readFileSync(`${folder}/place.json`, "utf8"), factText = readFileSync(`${folder}/facts.json`, "utf8"), known = JSON.parse(factText), named = {}, { center } = JSON.parse(text), scene = () => JSON.parse(readFileSync(`${folder}/scene.json`, "utf8")), ground = groundOf(scene().hills), url = `https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/${script}`;
  const KY = 111320, KX = KY * Math.cos((center[0] * Math.PI) / 180), up = (x, y) => ground(x, -y), builder = groundFrom(scene().hills), floors = [];
  return {
    scene: scene(), up,
    /** Meters east and north of the place's center. */
    flat: ([lat, lon]) => [(lon - center[1]) * KX, (lat - center[0]) * KY],
    /**
     * Makes one model around `[x, y]`. Detail loads near a model's middle, so a street longer than about 500 m takes several.
     * It follows the ground by itself. Without `terrainFit` the builder would bury the light version, as the foot of a building.
     * `draw` gets the detailed shape, the light one, a list for pictures, `put(x, y, h)`: a spot `h` meters over the ground, and `stop(outline)`.
     * Give `stop` the outline of everything that people bump into, about 10 cm inside its edge, and draw it at least 85 cm over the ground in the light version. The rest of the paving stays free.
     */
    async model({ at: [ox, oy], ...o }, draw) {
      named[o.building] = o.name;
      const near = shape(), far = shape(), pictures = [], stops = [],
        // The map stands a model on the builder's ground, in whole decimeters, which can differ from the ground it draws by a few of them.
        foot = Math.round(10 * builder([ox * 2, oy * 2])) / 10, file = `.cache/${o.id}.glb`, plain = `.cache/${o.id}-far.glb`;
      draw({ near, far, pictures, put: (x, y, h) => [x - ox, up(x, y) - foot + h, oy - y], stop: (outline) => stops.push(outline) });
      const corners = (s) => [...s.sets.values()].flatMap((p) => Array.from({ length: p.length / 3 }, (_, i) => { const [x, y] = [ox + p[3 * i], oy - p[3 * i + 2]]; return [x, y, p[3 * i + 1] + foot - up(x, y)]; })), wrong = faceDown([...corners(near), ...pictures.flatMap((p) => corners({ sets: new Map([[p, p.position]]) }))]) ?? wrongWith(corners(near), corners(far), stops);
      if (wrong) throw new Error(`${o.id}: ${wrong}`);
      mkdirSync(".cache", { recursive: true });
      writeFileSync(file, pictures.length ? withPictures(glb(near), pictures) : glb(near)); writeFileSync(plain, glb(far));
      try { await addLandmark(folder, file, { plain, open: !stops.length, partly: true, terrainFit: true, paving: true, at: [center[0] + oy / KY, center[1] + ox / KX], by, source: url, credit: by, license: "MIT", ...o }, console.log); } finally { for (const f of [file, plain]) unlinkSync(f); }
      if (!stops.length) return;
      const model = JSON.parse(readFileSync(`${folder}/models/${o.id}.json`, "utf8")), whole = (n) => Math.round(n * 1e6) / 1e6;
      model.houses = stops.map((P) => ({ building: o.building, outline: P.map(([x, y]) => [whole(center[0] + y / KY), whole(center[1] + x / KX)]) }));
      saveModel(folder, model);
      writeFileSync(`${folder}/scene.json`, JSON.stringify(addToScene(scene(), model, center)));
    },
    /** Holds people up between two distances along a line, `h` meters over the ground. It reaches `half` meters to both sides of `u`, and also past its two ends. `h` can also be a function of the distance. */
    hold({ at }, from, to, u, half, h) {
      const n = Math.max(1, Math.ceil((to - from) / 2)), all = Array.from({ length: n + 1 }, (_, i) => { const [x, y] = at(mix(from, to, i / n), u); return [x, y, up(x, y) + (typeof h === "function" ? h(mix(from, to, i / n)) : h)]; }), keep = [0];
      // A spot every 2 m, without those that a straight line between their neighbors replaces.
      for (let a = 0; a < n; keep.push(a)) {
        const fits = (e) => all.slice(a + 1, e).every((p, i) => { const t = (i + 1) / (e - a), q = [0, 1, 2].map((k) => mix(all[a][k], all[e][k], t)); return Math.abs(q[2] - p[2]) < 0.015 && dist(q, p) < 0.1; });
        let b = a + 1;
        while (b < n && b - a < 30 && fits(b + 1)) b++;
        a = b;
      }
      floors.push([+(2 * (half - 0.8)).toFixed(1), ...keep.flatMap((i) => all[i].map((v, k) => +(v * 2).toFixed(k < 2 ? 1 : 2)))]);
    },
    /**
     * Holds people up on a whole paving `h` meters over the ground, also where it tilts sideways. Strips lie `rows` apart between `from` and `to` meters to the right of a line, and `runs(u)` says between which distances the paving lies there.
     * Each reaches 1.8 m to both sides, and the highest one counts. So where the ground tilts across them, they lie as much lower as it rises in the 0.9 m to the next. Along a higher edge there is no next one, so it lies just 0.2 m of the tilt lower.
     */
    tread(line, from, to, runs, h) {
      const all = rows(from, to), tilt = (s, u) => (up(...line.at(s, u + 1)) - up(...line.at(s, u - 1))) / 2, low = (t, edge) => (t > 0 === edge > 0 && edge ? 0.2 : 0.9) * Math.abs(t);
      for (const [i, u] of all.entries()) for (const [a, b] of runs(u)) if (b - a > 1) this.hold(line, Math.min((a + b) / 2, a + 1.6), Math.max((a + b) / 2, b - 1.6), u, 1.8, (s) => h - low(tilt(s, u), i === 0 ? -1 : i === all.length - 1 ? 1 : 0));
    },
    /** Saves what `hold` laid, and puts place.json and facts.json back as they were laid out, with one more source and the new names. A strip from an earlier run lies wholly under the new ones, and makes way. */
    finish(used) {
      const now = scene(), old = (f) => replaced(f, floors);
      writeFileSync(`${folder}/scene.json`, JSON.stringify({ ...now, ...((now.floors || floors.length) && { floors: [...(now.floors ?? []).filter((f) => !old(f)), ...floors] }) }));
      const source = JSON.stringify({ name: by, license: "MIT", url, used });
      writeFileSync(`${folder}/place.json`, text.includes(url) ? text : text.replace(/(\n {2}"sources": \[[\s\S]*?)(\n {2}\])/, (_, list, end) => `${list},\n    ${source}${end}`));
      const fresh = Object.entries(named).filter(([id]) => !known[id]);
      if (Object.entries(named).every(([id, name]) => !known[id] || known[id].name === name)) writeFileSync(`${folder}/facts.json`, fresh.reduce((all, [id, name]) => all.replace(/\s*\}\s*$/, `,\n${/^\{\s*\n( *)/.exec(all)?.[1] ?? ""}${JSON.stringify(id)}: ${JSON.stringify({ name })}\n}\n`), factText));
    },
  };
}
