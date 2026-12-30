// What every street with paving of its own needs: a line to lay it along, the map's ground under it, and strips that hold people up. seoul-supyo-paving.mjs and rio-copacabana-promenade.mjs are older and do it by themselves.
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { withPictures } from "./masonry.mjs";
import { glb, shape } from "./tools.mjs";

const mix = (a, b, t) => a + (b - a) * t, dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** A line through spots in meters east and north. `at(s, u)` is the spot `s` meters along it and `u` meters to its right. */
export function along(points) {
  let long = 0;
  const line = points.map((p, i) => ({ p, s: (long += i ? dist(points[i - 1], p) : 0) })), right = (a, b) => { const l = dist(a.p, b.p); return [(b.p[1] - a.p[1]) / l, -(b.p[0] - a.p[0]) / l]; };
  // At a corner it points between the two sides, and far enough to meet the edge of both.
  line.forEach((q, i) => { const a = right(line[Math.max(0, i - 1)], line[Math.max(1, i)]), b = right(line[Math.min(line.length - 2, i)], line[Math.min(line.length - 1, i + 1)]), l = Math.hypot(a[0] + b[0], a[1] + b[1]), u = [(a[0] + b[0]) / l, (a[1] + b[1]) / l], bend = u[0] * a[0] + u[1] * a[1]; q.n = [u[0] / bend, u[1] / bend]; });
  return { long, at(s, u) { const i = Math.max(1, line.findIndex((q) => q.s >= s - 1e-6)), a = line[i - 1], b = line[i], t = (s - a.s) / (b.s - a.s); return [0, 1].map((k) => mix(a.p[k] + a.n[k] * u, b.p[k] + b.n[k] * u, t)); } };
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
     * `draw` gets the detailed shape, the light one, a list for pictures, and `put(x, y, h)`: a spot `h` meters over the ground.
     */
    async model({ at: [ox, oy], ...o }, draw) {
      named[o.building] = o.name;
      const near = shape(), far = shape(), pictures = [], 
        // The map stands a model on the builder's ground, in whole decimeters, which can differ from the ground it draws by a few of them.
        foot = Math.round(10 * builder([ox * 2, oy * 2])) / 10, file = `.cache/${o.id}.glb`, plain = `.cache/${o.id}-far.glb`;
      draw({ near, far, pictures, put: (x, y, h) => [x - ox, up(x, y) - foot + h, oy - y] });
      mkdirSync(".cache", { recursive: true });
      writeFileSync(file, pictures.length ? withPictures(glb(near), pictures) : glb(near)); writeFileSync(plain, glb(far));
      try { await addLandmark(folder, file, { plain, open: true, partly: true, terrainFit: true, at: [center[0] + oy / KY, center[1] + ox / KX], by, source: url, credit: by, license: "MIT", ...o }, console.log); } finally { for (const f of [file, plain]) unlinkSync(f); }
    },
    /** Holds people up between two distances along a line, `h` meters over the ground. It reaches `half` meters to both sides of `u`, and also past its two ends. */
    hold({ at }, from, to, u, half, h) {
      const n = Math.max(1, Math.ceil((to - from) / 2)), all = Array.from({ length: n + 1 }, (_, i) => { const [x, y] = at(mix(from, to, i / n), u); return [x, y, up(x, y) + h]; }), keep = [0];
      // A spot every 2 m, without those that a straight line between their neighbors replaces.
      for (let a = 0; a < n; keep.push(a)) {
        const fits = (e) => all.slice(a + 1, e).every((p, i) => { const t = (i + 1) / (e - a), q = [0, 1, 2].map((k) => mix(all[a][k], all[e][k], t)); return Math.abs(q[2] - p[2]) < 0.015 && dist(q, p) < 0.1; });
        let b = a + 1;
        while (b < n && b - a < 30 && fits(b + 1)) b++;
        a = b;
      }
      floors.push([+(2 * (half - 0.8)).toFixed(1), ...keep.flatMap((i) => all[i].map((v, k) => +(v * 2).toFixed(k < 2 ? 1 : 2)))]);
    },
    /** Saves what `hold` laid, and puts place.json and facts.json back as they were laid out, with one more source and the new names. A strip from an earlier run starts at the same spot, and makes way. */
    finish(used) {
      const now = scene(), old = (f) => floors.some((q) => dist([f[1], f[2]], [q[1], q[2]]) < 1);
      writeFileSync(`${folder}/scene.json`, JSON.stringify({ ...now, ...((now.floors || floors.length) && { floors: [...(now.floors ?? []).filter((f) => !old(f)), ...floors] }) }));
      const source = JSON.stringify({ name: by, license: "MIT", url, used });
      writeFileSync(`${folder}/place.json`, text.includes(url) ? text : text.replace(/(\n {2}"sources": \[[\s\S]*?)(\n {2}\])/, (_, list, end) => `${list},\n    ${source}${end}`));
      const fresh = Object.entries(named).filter(([id]) => !known[id]);
      if (Object.entries(named).every(([id, name]) => !known[id] || known[id].name === name)) writeFileSync(`${folder}/facts.json`, fresh.reduce((all, [id, name]) => all.replace(/\s*\}\s*$/, `,\n${/^\{\s*\n( *)/.exec(all)?.[1] ?? ""}${JSON.stringify(id)}: ${JSON.stringify({ name })}\n}\n`), factText));
    },
  };
}
