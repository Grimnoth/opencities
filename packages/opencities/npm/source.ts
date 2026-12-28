// Reads a place from opencities.dev and cuts out the part someone asked for. It uses no three.js.
import type { SceneData } from "../src/engine/build.ts";
import type { Edits, Facts, Place } from "../src/engine/data.ts";
import type { Area, Credit, LatLon, Point } from "./types.ts";

export const HOME = "https://opencities.dev/places";
const PER_DEGREE = 111320;

export async function read(id: string, { base = HOME, at, radius }: Area) {
  const get = async <T>(url: string, fallback?: T): Promise<T> => {
    const r = await fetch(url);
    if (r.ok) return r.json() as Promise<T>;
    if (fallback !== undefined && r.status === 404) return fallback;
    throw new Error(`${id} could not be loaded (${r.status}).`);
  };
  if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(id)) throw new Error(`"${id}" is not a place. Use an id such as "us/chicago".`);
  if (radius !== undefined && !(radius > 0)) throw new Error("radius must be more than 0 meters.");
  const folder = `${base}/${id}`, place = await get<Place>(`${folder}/place.json`), files = place.files ?? folder;
  const [scene, edits, facts, trees] = await Promise.all([
    get<SceneData>(`${files}/scene.json`), get<Edits>(`${folder}/edits.json`, { buildings: {}, businesses: [] }), get<Record<string, Facts>>(`${folder}/facts.json`, {}),
    fetch(`${files}/trees.bin`).then((r) => (r.ok ? r.arrayBuffer() : new ArrayBuffer(0))),
  ]);
  const [lat0, lon0] = place.center, wide = PER_DEGREE * Math.cos((lat0 * Math.PI) / 180), middle: LatLon = at ?? [lat0, lon0];
  /** The zero point in meters from the map's own center. */
  const zero: Point = [(middle[1] - lon0) * wide, (middle[0] - lat0) * PER_DEGREE], reach = radius ?? place.reach;
  if (Math.max(Math.abs(zero[0]), Math.abs(zero[1])) - reach >= place.reach) throw new Error(`That spot is outside the map of ${place.name}.`);
  /** The square in the map's own half meters: west, south, east and north. */
  const box = [zero[0] - reach, zero[1] - reach, zero[0] + reach, zero[1] + reach].map((v) => v * 2) as Box;
  return {
    place, scene, edits, facts, trees: new Int16Array(trees), zero, reach, box, middle, credit: creditOf(place),
    toMeters: ([lat, lon]: LatLon): Point => [(lon - lon0) * wide - zero[0], (lat - lat0) * PER_DEGREE - zero[1]],
    toLatLon: ([east, north]: Point): LatLon => [lat0 + (north + zero[1]) / PER_DEGREE, lon0 + (east + zero[0]) / wide],
  };
}
export type Read = Awaited<ReturnType<typeof read>>;
export type Box = [west: number, south: number, east: number, north: number];

/** The names and links come from contributors, so nothing in them may turn into HTML. */
const safe = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
function creditOf({ sources }: Place): Credit {
  const seen = new Set<string>(), listed = sources.filter((s) => !/public domain/i.test(s.license) && !seen.has(s.name) && seen.add(s.name));
  const link = (text: string, url: string) => (/^https?:\/\//i.test(url) ? `<a href="${safe(url)}" target="_blank" rel="noopener">${safe(text)}</a>` : safe(text));
  const ODBL = "https://opendatacommons.org/licenses/odbl/1-0/";
  return {
    text: `Map: OpenCities (opencities.dev), ${listed.map((s) => `© ${s.name}`).join(", ")}, data under the ODbL (${ODBL})`,
    html: `Map: ${[link("OpenCities", "https://opencities.dev"), ...listed.map((s) => link(`© ${s.name}`, s.url))].join(", ")}, data under the ${link("ODbL", ODBL)}`,
  };
}

/** Whether the middle of a flat list of corners is in the square, so a building is in or out as a whole. */
export function inside(list: number[], [west, south, east, north]: Box, step = 2) {
  let x = 0, y = 0, n = 0;
  for (let i = 0; i + 1 < list.length; i += step, n++) { x += list[i]; y += list[i + 1]; }
  return n > 0 && x / n >= west && x / n <= east && y / n >= south && y / n <= north;
}

/** Cuts an outline off at the sides of the square. */
export function clip(ring: number[], [west, south, east, north]: Box) {
  let out = ring;
  for (const [axis, limit, sign] of [[0, west, 1], [0, east, -1], [1, south, 1], [1, north, -1]] as const) {
    const from = out, next: number[] = [];
    for (let i = 0; i < from.length; i += 2) {
      const j = (i + 2) % from.length, a = (from[i + axis] - limit) * sign, b = (from[j + axis] - limit) * sign;
      if (a >= 0) next.push(from[i], from[i + 1]);
      if (a >= 0 !== b >= 0) { const t = a / (a - b); next.push(from[i] + (from[j] - from[i]) * t, from[i + 1] + (from[j + 1] - from[i + 1]) * t); }
    }
    out = next;
    if (out.length < 6) return null;
  }
  return out;
}
export const clipAll = (rings: number[][] | undefined, box: Box) => (rings ?? []).flatMap((ring) => { const own = clip(ring, box); return own ? [own] : []; });

/** Cuts a line of 2 or 3 numbers for each point off at the sides of the square. It may leave and come back. */
export function clipLine(line: number[], [west, south, east, north]: Box, step: 2 | 3) {
  const out: number[][] = [];
  let own: number[] = [];
  const end = () => { if (own.length > step) out.push(own); own = []; };
  for (let i = 0; i + step < line.length; i += step) {
    let t0 = 0, t1 = 1;
    for (const [axis, low, high] of [[0, west, east], [1, south, north]]) {
      const a = line[i + axis], d = line[i + step + axis] - a;
      if (!d) { if (a < low || a > high) t1 = -1; continue; }
      const [p, q] = [(low - a) / d, (high - a) / d];
      t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
    }
    if (t0 >= t1) { end(); continue; }
    const at = (t: number) => Array.from({ length: step }, (_, k) => line[i + k] + (line[i + step + k] - line[i + k]) * t);
    if (t0 > 0) end();
    if (!own.length) own.push(...at(t0));
    own.push(...at(t1));
    if (t1 < 1) end();
  }
  end();
  return out;
}

/** A model's corners in meters from the map's center: east, north, up. In the file each is the change from the one before, in decimeters, with up in the middle. */
export function cornersIn(corners: number[]) {
  const out: number[] = [], sum = [0, 0, 0];
  for (let i = 0; i < corners.length; i += 3) { for (const k of [0, 1, 2]) sum[k] += corners[i + k]; out.push(sum[0] / 10, sum[2] / 10, sum[1] / 10); }
  return out;
}

/** The trees in the square: meters from the map's center, height, and which shape each has in tree-shapes.mjs. */
export function treesIn(list: Int16Array, box: Box) {
  const out: { x: number; y: number; height: number; shape: number }[] = [];
  for (let i = 0; i + 2 < list.length; i += 3) if (list[i] >= box[0] && list[i] <= box[2] && list[i + 1] >= box[1] && list[i + 1] <= box[3]) out.push({ x: list[i] / 2, y: list[i + 1] / 2, height: (list[i + 2] % 1000) / 10, shape: Math.floor(list[i + 2] / 1000) });
  return out;
}
