// Checks that people stand on the paving that a landmark's model draws, and don't sink into it or float over it.
//   node --experimental-strip-types site/scripts/art/feet.mjs places/jp/kyoto ninenzaka
// It looks at every half meter of flat stone that lies up to 60 cm over the map's ground, and asks the viewer's own code how high someone stands there. It counts only the strips that a script laid with `hold`, not the sidewalks that the viewer adds, so a few spots along the edges are normal.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
const root = new URL("../../../", import.meta.url).pathname, from = (p) => import(`${root}/packages/opencities/src/${p}`);
const { groundOf } = await from("engine/hills.ts"), { pavedOn } = await from("engine/explore/collide.ts"), { readNear } = await from("engine/near.ts");

const [folder, ...ids] = process.argv.slice(2), read = (f) => JSON.parse(readFileSync(`${folder}/${f}`, "utf8")), scene = read("scene.json");
const ground = groundOf(scene.hills), feet = pavedOn(ground, scene.floors);
if (!ids.length) throw new Error("Name the models to check, such as ninenzaka.");
let bad = false;
for (const id of ids) {
  const { near: [ox, oy], foot } = scene.models.find((m) => m.name === id), raw = gunzipSync(readFileSync(`${folder}/near/${id}.bin`)), { head, index, place, normal } = readNear(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  const tops = new Map(), O = [ox / 10, foot / 10, -oy / 10], spot = (i) => [0, 1, 2].map((k) => O[k] + head.low[k] + place[i * 4 + k] * head.step);
  for (let i = 0; i < index.length; i += 3) {
    if (Math.abs(normal[index[i] * 4 + 1]) < 110) continue;
    const [a, b, c] = [0, 1, 2].map((k) => spot(index[i + k])), all = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (!all) continue;
    for (let X = Math.ceil(Math.min(a[0], b[0], c[0]) * 2); X <= Math.max(a[0], b[0], c[0]) * 2; X++) for (let Z = Math.ceil(Math.min(a[2], b[2], c[2]) * 2); Z <= Math.max(a[2], b[2], c[2]) * 2; Z++) {
      const x = X / 2, z = Z / 2, u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / all, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / all;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const y = a[1] * u + b[1] * v + c[1] * (1 - u - v), over = y - ground(x, z);
      if (over > 0.6 || over < -0.3) continue;
      const key = `${X} ${Z}`; if (!(tops.get(key) > y)) tops.set(key, y);
    }
  }
  const off = [...tops].map(([k, y]) => { const [x, z] = k.split(" ").map((v) => v / 2); return [feet(x, z) - y, x, -z]; }), sink = off.filter(([d]) => d < -0.05).sort((p, q) => p[0] - q[0]), float = off.filter(([d]) => d > 0.12).sort((p, q) => q[0] - p[0]), part = (l) => `${((100 * l.length) / off.length).toFixed(1)}%`, worst = (l) => (l.length ? `, at most ${Math.abs(l[0][0] * 100).toFixed(0)} cm at ${l[0][1].toFixed(1)},${l[0][2].toFixed(1)}` : "");
  if (sink.length > off.length * 0.05) bad = true;
  console.log(`${id}: ${off.length} spots. Shoes sink more than 5 cm at ${part(sink)}${worst(sink)}. They float more than 12 cm at ${part(float)}${worst(float)}.`);
}
if (bad) { console.error("Lay more strips with `hold` there."); process.exitCode = 1; }
