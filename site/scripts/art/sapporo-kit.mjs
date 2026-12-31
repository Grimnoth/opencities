// What Sapporo's drawing scripts share: a building from PLATEAU, the government's open 3D city model (CC BY 4.0), in the building's own directions.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { cross, dot, plus, sub, unit } from "./tools.mjs";

const { PI, cos, sin, max, min, abs } = Math, CACHE = ".cache", CATALOG = "https://api.plateauview.mlit.go.jp/datacatalog/citygml/";
/** One building's detailed surfaces, as [kind, corners] with corners as [lat, lon, height above the sea]. */
async function surfacesOf(id, [lat, lon]) {
  const file = join(CACHE, `plateau-shape-${id}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const d = 0.0003, { cities } = await (await fetch(`${CATALOG}r:${lon - d},${lat - d},${lon + d},${lat + d}`)).json();
  for (const url of new Set(cities.flatMap((c) => (c.files.bldg ?? []).map((f) => f.url)))) {
    const read = new TextDecoder();
    let rest = "";
    for await (const piece of (await fetch(url)).body) {
      rest += read.decode(piece, { stream: true });
      for (let end; (end = rest.indexOf("</bldg:Building>")) >= 0; rest = rest.slice(end + 16)) {
        const text = rest.slice(max(0, rest.indexOf("<bldg:Building ")), end);
        if (!text.slice(0, 120).includes(`bldg_${id}`)) continue;
        const out = [...text.matchAll(/<bldg:(Wall|Roof|Ground|OuterCeiling|OuterFloor|Closure)Surface[ >]([\s\S]*?)<\/bldg:\1Surface>/g)].flatMap(([, kind, body]) => [...body.matchAll(/<gml:posList[^>]*>([^<]+)</g)].map(([, list]) => { const n = list.trim().split(/\s+/).map(Number), r = []; for (let i = 0; i + 5 < n.length; i += 3) r.push(n.slice(i, i + 3)); return [kind, r]; }));
        mkdirSync(CACHE, { recursive: true });
        writeFileSync(file, JSON.stringify(out));
        return out;
      }
    }
  }
  throw new Error(`PLATEAU has no building ${id} there any more.`);
}
/** The surfaces in meters east, up and south of `at`, turned back by `turn` degrees, so the building's walls run along the axes. */
export async function surveyed(id, at, turn) {
  const all = await surfacesOf(id, at), low = min(...all.flatMap(([, r]) => r.map((p) => p[2]))), a = (turn * PI) / 180, c = cos(a), d = sin(a), kx = 111320 * cos((at[0] * PI) / 180);
  return all.map(([kind, r]) => [kind, r.map(([lat, lon, h]) => { const x = (lon - at[1]) * kx, y = (lat - at[0]) * 111320; return [x * c + y * d, h - low, x * d - y * c]; })]);
}
export const facing = (r) => unit(r.reduce((t, p, i) => plus(t, cross(p, r[(i + 1) % r.length])), [0, 0, 0]));
/** One flat face with any number of corners. Its front follows the order of the corners. */
export function face(s, m, r) {
  const n = facing(r);
  if (!Number.isFinite(n[0]) || !n.some((v) => abs(v) > 0.5)) return;
  const u = unit(abs(n[1]) < 0.75 ? [n[2], 0, -n[0]] : cross(n, [0, 0, 1])), v = cross(n, u), flat = r.map((p) => new Vector2(dot(p, u), dot(p, v)));
  for (const t of ShapeUtils.triangulateShape(flat, [])) { const [a, b, c] = t.map((i) => r[i]); dot(cross(sub(b, a), sub(c, a)), n) < 0 ? s.tri(m, a, c, b) : s.tri(m, a, b, c); }
}
