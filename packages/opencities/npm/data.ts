import type { Part } from "../src/engine/parts.ts";
import { zeroOf } from "../src/engine/sea.mjs";
import { clipAll, clipLine, cornersIn, inside, read, type Read, treesIn } from "./source.ts";
import type { Block, Building, CityData, LoadCityData, Point } from "./types.ts";

const ROOFS = ["flat", "pointed", "dome", "gable", "slope", "mansard", "flat"] as const;

/** Every building in the square, with contributors' shapes in place of the map's. */
export function buildingsOf({ scene, edits, facts, box, zero, toLatLon, toMeters }: Read) {
  const out: Building[] = [];
  const points = (flat: number[]) => { const ring: Point[] = []; for (let i = 0; i + 1 < flat.length; i += 2) ring.push([flat[i] / 2 - zero[0], flat[i + 1] / 2 - zero[1]]); return ring; };
  const add = (id: string | 0, height: number, corners: Point[], shape: Pick<Building, "blocks" | "mesh">) => {
    const [e, n] = [0, 1].map((k) => { let low = Infinity, high = -Infinity; for (const p of corners) { low = Math.min(low, p[k]); high = Math.max(high, p[k]); } return (low + high) / 2; });
    const name = id ? edits.buildings[id]?.name ?? facts[id]?.name : undefined, use = id ? facts[id]?.use : undefined;
    out.push({ id: id || null, ...(name && { name }), ...(use && { use }), height, at: toLatLon([e, n]), center: [e, n], ...shape });
  };
  const shaped = Object.values(edits.buildings).filter((b) => b.sections?.length), taken = new Set<string | 0>(shaped.map((b) => b.id));
  for (const [id, tall, ...ring] of scene.buildings) if (!taken.has(id) && inside(ring, box)) { const outline = points(ring); add(id, tall / 2, outline, { blocks: [{ bottom: 0, top: tall / 2, outline, roof: "flat", roofHeight: 0 }] }); }
  const groups = new Map<number, Part[]>();
  for (const p of scene.parts ?? []) if (!taken.has(p[9])) { const own = groups.get(p[8]); if (own) own.push(p); else groups.set(p[8], [p]); }
  for (const parts of groups.values()) {
    if (!inside(parts.flatMap((p) => p.slice(10) as number[]), box)) continue;
    const blocks = parts.map((p): Block => ({ bottom: p[1] / 2, top: p[0] / 2, outline: points(p.slice(10) as number[]), roof: ROOFS[p[2]] ?? "flat", roofHeight: p[3] / 2, ...(p[6] && { color: p[6] }), ...(p[7] && { roofColor: p[7] }) }));
    add(parts[0][9], Math.max(...blocks.map((b) => b.top)), blocks.flatMap((b) => b.outline), { blocks });
  }
  for (const b of shaped) {
    const blocks = b.sections!.map((s): Block => ({ bottom: s.base ?? 0, top: s.top, outline: s.outline.map(toMeters), roof: s.roof ?? "flat", roofHeight: s.roofHeight ?? 0, ...(s.wall && { color: s.wall }), ...(s.roofColor && { roofColor: s.roofColor }) }));
    if (inside(blocks.flatMap((x) => x.outline.flatMap(([e, n]) => [(e + zero[0]) * 2, (n + zero[1]) * 2])), box)) add(b.id, Math.max(...blocks.map((x) => x.top)), blocks.flatMap((x) => x.outline), { blocks });
  }
  for (const m of scene.models ?? []) {
    if (m.id && taken.has(m.id)) continue;
    const corners = cornersIn(m.corners);
    if (!inside(corners.map((v) => v * 2), box, 3)) continue;
    const spots: Point[] = [];
    let high = -Infinity;
    for (let i = 0; i < corners.length; i += 3) { corners[i] -= zero[0]; corners[i + 1] -= zero[1]; spots.push([corners[i], corners[i + 1]]); high = Math.max(high, corners[i + 2]); }
    // One number after another, because a detailed landmark has more triangles than a call can take arguments.
    const indices: number[] = [];
    for (const face of m.faces) for (let i = 2; i < face.length; i++) indices.push(face[i] as number);
    add(m.id ?? 0, Math.round((high - m.foot / 10) * 10) / 10, spots, { blocks: [], mesh: { positions: corners, indices } });
  }
  // A tower that narrows smoothly has no map id, so nobody can look up its name yet.
  for (const { color, levels } of scene.tapers ?? []) {
    const [, ...ring] = levels[0], top = levels.at(-1)![0] / 2, outline = points(ring);
    if (inside(ring, box)) add(0, top, outline, { blocks: [{ bottom: 0, top, outline, roof: "flat", roofHeight: 0, color }] });
  }
  return out;
}

export const loadCityData: LoadCityData = async (id, area = {}) => {
  const all = await read(id, area), { place, scene, box, zero, reach, middle, credit, toMeters, toLatLon } = all;
  const points = (flat: number[]) => { const ring: Point[] = []; for (let i = 0; i + 1 < flat.length; i += 2) ring.push([flat[i] / 2 - zero[0], flat[i + 1] / 2 - zero[1]]); return ring; };
  const rings = (list?: number[][]) => clipAll(list, box).map(points);
  // Only a place with hills needs the code that reads them.
  const up = scene.hills ? (await import("../src/engine/hills.ts")).groundOf({ ...scene.hills, pits: undefined }) : null;
  return {
    id: place.id, name: place.name, at: middle, radius: reach,
    buildings: buildingsOf(all),
    roads: scene.roads.flatMap(([width, ...line]) => clipLine(line, box, 2).map((own) => ({ width, line: points(own) }))),
    bridges: (scene.decks ?? []).flatMap(([width, ...line]) => clipLine(line, box, 3).map((own) => { const out: CityData["bridges"][number]["line"] = []; for (let i = 0; i < own.length; i += 3) out.push([own[i] / 2 - zero[0], own[i + 1] / 2 - zero[1], own[i + 2] / 2]); return { width, line: out }; })),
    parks: rings(scene.green), water: rings(scene.water), islands: rings(scene.islands),
    land: !scene.inland && scene.land.length ? rings(scene.land) : null,
    trees: treesIn(all.trees, box).map(({ x, y, height }) => ({ center: [x - zero[0], y - zero[1]], height })),
    elevation: zeroOf(scene.hills, place),
    ground: (east, north) => (up ? up(east + zero[0], -(north + zero[1])) : 0),
    toMeters, toLatLon, credit,
  };
};
