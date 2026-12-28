// The stone walls around Osaka Castle, from PLATEAU, the government's open 3D city model (CC BY 4.0), which has every face of them.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { solid } from "./osaka-kit.mjs";
import { cross, dot, plus, sub, unit } from "./tools.mjs";

const { PI, abs, cos, hypot, max, min } = Math;
export const CACHE = ".cache", CATALOG = "https://api.plateauview.mlit.go.jp/datacatalog/citygml/";
/** The middle of the walls' model, in the yard south of the main tower. */
export const AT = [34.6866, 135.5259], KX = 111320 * cos((AT[0] * PI) / 180), KY = 111320;
/** Where the model stands, in meters east and north of AT, on the same level yard. */
export const SPOT = [-25, 0];
const STONE = "ashlar #8d8575", CAP = "stone #857e6f", TOP = "earth #77734f";

/** Every face of the walls, as { kind, ring } with corners in meters: east, north, and above the sea. */
export async function facesOf() {
  const file = join(CACHE, "plateau-osaka-castle-walls.json");
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const [lat, lon] = AT, { cities } = await (await fetch(`${CATALOG}r:${lon - 0.001},${lat - 0.001},${lon + 0.001},${lat + 0.001}`)).json(), out = [];
  for (const url of new Set(cities.flatMap((c) => (c.files.cons ?? []).map((f) => f.url)))) {
    const text = await (await fetch(url)).text();
    for (const [, kind, body] of text.matchAll(/<uro:(Wall|Roof|OuterFloor)Surface[ >]([\s\S]*?)<\/uro:\1Surface>/g)) for (const [, list] of body.matchAll(/<gml:exterior>[\s\S]*?<gml:posList[^>]*>([^<]+)</g)) {
      const n = list.trim().split(/\s+/).map(Number), ring = [];
      for (let i = 0; i + 5 < n.length; i += 3) ring.push([(n[i + 1] - lon) * KX, (n[i] - lat) * KY, n[i + 2]].map((v) => Math.round(v * 100) / 100));
      if (ring.length > 2) out.push({ kind, ring });
    }
  }
  if (!out.length) throw new Error("PLATEAU has no castle walls there any more.");
  mkdirSync(CACHE, { recursive: true }); writeFileSync(file, JSON.stringify(out));
  return out;
}
export const normal = (r) => r.reduce((t, p, i) => plus(t, cross(sub(p, r[0]), sub(r[(i + 1) % r.length], r[0]))), [0, 0, 0]);

/** Adds one flat face, given as [east, north, height], to a shape. */
export function face(s, m, ring, base = 0) {
  const n = unit(normal(ring)), u = unit(cross(abs(n[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1], n)), v = cross(n, u), flat = ring.map((p) => new Vector2(dot(p, u), dot(p, v))), at = ([x, y, z]) => [x, z - base, -y];
  for (const [a, b, c] of ShapeUtils.triangulateShape(flat, [])) { const t = [ring[a], ring[b], ring[c]]; if (dot(cross(sub(t[1], t[0]), sub(t[2], t[0])), n) < 0) t.reverse(); s.tri(m, ...t.map(at)); }
}
/** Turrets and gates that stand on the edge of a wall, as [map id, latitude, longitude]. The ground is low there, so they are part of this model. */
export const TURRETS = [["w48123162", 34.68566, 135.5229], ["w48123165", 34.68413, 135.52416], ["w48229768", 34.68434, 135.528], ["w360013203", 34.68795, 135.52151], ["w48123164", 34.685118, 135.523453], ["w48123163", 34.68508, 135.52305], ["w303446402", 34.68862, 135.52818], ["w303446367", 34.68521, 135.5257]];
/** Those with wooden walls, not white plaster. */
const GATES = ["w48123163", "w303446402", "w303446367"];
async function turrets() {
  const file = join(CACHE, "plateau-osaka-castle-turrets.json");
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const box = [135.5205, 34.683, 135.529, 34.6895], { cities } = await (await fetch(`${CATALOG}r:${box}`)).json(), out = [];
  for (const url of new Set(cities.flatMap((c) => (c.files.bldg ?? []).map((f) => f.url)))) for (const [text] of (await (await fetch(url)).text()).matchAll(/<bldg:Building [\s\S]*?<\/bldg:Building>/g)) {
    const flat = text.match(/<bldg:lod0(?:RoofEdge|FootPrint)>[\s\S]*?<gml:posList[^>]*>([^<]+)/)?.[1].trim().split(/\s+/).map(Number);
    if (!flat || flat[0] < box[1] || flat[0] > box[3] || flat[1] < box[0] || flat[1] > box[2]) continue;
    const plan = Array.from({ length: flat.length / 3 }, (_, i) => [(flat[i * 3 + 1] - AT[1]) * KX, (flat[i * 3] - AT[0]) * KY]), held = TURRETS.filter(([, a, b]) => inside([(b - AT[1]) * KX, (a - AT[0]) * KY], plan)).map(([id]) => id);
    if (!held.length) continue;
    const faces = [...text.matchAll(/<bldg:(Wall|Roof|OuterFloor|OuterCeiling)Surface[ >]([\s\S]*?)<\/bldg:\1Surface>/g)].flatMap(([, kind, body]) => [...body.matchAll(/<gml:exterior>[\s\S]*?<gml:posList[^>]*>([^<]+)</g)].map(([, list]) => { const n = list.trim().split(/\s+/).map(Number), ring = []; for (let i = 0; i + 5 < n.length; i += 3) ring.push([(n[i + 1] - AT[1]) * KX, (n[i] - AT[0]) * KY, n[i + 2]].map((v) => Math.round(v * 100) / 100)); return { kind, ring }; }));
    out.push({ held, faces });
  }
  mkdirSync(CACHE, { recursive: true }); writeFileSync(file, JSON.stringify(out));
  return out;
}

/** The part of a flat ring inside a four-sided one, both counterclockwise. */
function clip(ring, quad) {
  for (let i = 0; i < 4 && ring.length; i++) {
    const [a, b] = [quad[i], quad[(i + 1) % 4]], left = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    ring = ring.flatMap((p, k) => { const q = ring[(k + 1) % ring.length], u = left(p), v = left(q), cut = u * v < 0 ? [[0, 1, 2].map((j) => p[j] + ((q[j] - p[j]) * u) / (u - v))] : []; return u >= 0 ? [p, ...cut] : cut; });
  }
  return ring;
}
const flatArea = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** The walls, with a strip of ground behind the top of each, and the stone banks across the outer moats. `ground` is levels() of osaka-ground.mjs. Heights count from `base` meters above the sea. */
export async function walls(ground, base) {
  const s = solid(), { level, bare, moats, floorAt, foot } = ground, WIDE = 6.4, own = (p) => { const [x, y] = [p[0] + 4.7, p[1] - 86], a = (-5.36 * PI) / 180; return abs(x * cos(a) + y * Math.sin(a)) < 20.6 && abs(y * cos(a) - x * Math.sin(a)) < 22.9; };
  for (const { kind, ring } of await facesOf()) {
    // The main tower's model has its own base.
    if (ring.every(own)) continue;
    // The survey also has curbs of a few centimeters, and one long line across the inner yard.
    if (kind === "Wall" && Math.max(...ring.map((p) => p[2])) - Math.min(...ring.map((p) => p[2])) < 0.3) continue;
    if (kind === "Wall") { face(s, STONE, ring, base); continue; }
    const r = flatArea(ring) < 0 ? ring.toReversed() : ring, round = r.reduce((t, p, i) => t + hypot(p[0] - r[(i + 1) % r.length][0], p[1] - r[(i + 1) % r.length][1]), 0), raised = r.map(([x, y, z]) => [x, y, z + 0.06]);
    if (kind === "Roof" || flatArea(r) / round < 3.5) { face(s, kind === "Roof" ? CAP : TOP, raised, base); continue; }
    r.forEach((a, i) => {
      const b = r[(i + 1) % r.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.3) return;
      const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-t[1], t[0]], z = (a[2] + b[2]) / 2, falls = [0.1, 0.3, 0.5, 0.7, 0.9].some((e) => [1, 2.5].some((d) => { const v = level([a[0] + t[0] * l * e - n[0] * d, a[1] + t[1] * l * e - n[1] * d]); return v !== null && v < z - 1; }));
      if (!falls) return;
      const p = (u, d) => [a[0] + t[0] * u + n[0] * d, a[1] + t[1] * u + n[1] * d], part = clip(raised, [p(-WIDE, -0.01), p(l + WIDE, -0.01), p(l + WIDE, WIDE), p(-WIDE, WIDE)]);
      if (part.length > 2 && abs(flatArea(part)) > 0.05) face(s, TOP, part, base);
    });
  }
  for (const { ring, level: low } of moats) {
    // Walks along the edge in steps, and looks at the ground outside.
    const r = flatArea(ring) < 0 ? ring.toReversed() : ring, line = [];
    r.forEach((a, i) => { const b = r[(i + 1) % r.length], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(l / 5)); if (l > 0.05) for (let j = 0; j < n; j++) line.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); });
    const spots = line.map((p, i) => { const a = line.at(i - 1), b = line[(i + 1) % line.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, o = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], out = (d) => [p[0] + o[0] * d, p[1] + o[1] * d], stone = [0.5, 1.5, 3, 5].some((d) => floorAt(out(d), ["OuterFloor", "Roof"]) !== null || foot(out(d)) !== null), h = bare(out(7)); return { out, h: stone || h === null || h < low + 0.7 ? null : h }; });
    const tops = spots.map((q, i) => { const list = [-1, 0, 1].map((d) => spots.at((i + d) % spots.length).h).filter((v) => v !== null); return q.h === null || !list.length ? null : list.reduce((a, b) => a + b, 0) / list.length; });
    spots.forEach((q, i) => {
      const j = (i + 1) % spots.length, w = spots[j]; if (tops[i] === null || tops[j] === null) return;
      const p = (o, d, z) => [...o.out(d), z], [y, z] = [tops[i], tops[j]], lean = (v) => 0.3 + (v - low) * 0.18, u = [p(q, 0.3, low - 0.6), p(w, 0.3, low - 0.6), p(w, lean(z), z), p(q, lean(y), y)], v = [u[3], u[2], p(w, 7, (bare(w.out(7)) ?? z) + 0.05), p(q, 7, (bare(q.out(7)) ?? y) + 0.05)], at = ([a, b, c]) => [a, c - base, -b];
      // Seen from the water, the wall runs from right to left.
      s.quad(STONE, at(u[1]), at(u[0]), at(u[3]), at(u[2])); s.quad(TOP, at(v[1]), at(v[0]), at(v[3]), at(v[2]));
    });
  }
  for (const { held, faces } of await turrets()) for (const { kind, ring } of faces) { const n = unit(normal(ring)); if (Number.isFinite(n[0])) face(s, kind === "Roof" || abs(n[2]) > 0.3 ? "tile #666b6d" : GATES.includes(held[0]) ? "paint #5f544a" : "paint #e8e4d9", ring, base); }
  // The model's own spot is near the middle of all this, so no part is more than 500 m from it.
  for (const list of s.sets.values()) for (let i = 0; i < list.length; i += 3) { list[i] -= SPOT[0]; list[i + 2] += SPOT[1]; }
  return s;
}
