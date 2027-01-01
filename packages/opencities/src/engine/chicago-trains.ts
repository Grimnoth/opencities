import type { SceneData } from "./build.ts";
import type { Ground } from "./hills.ts";
import { chicagoBuffers } from "./chicago-buffers.ts";
import { chicagoAtGrade, chicagoCrossings, crossingStreets } from "./chicago-crossings.ts";
import { chicagoPlatforms } from "./chicago-platforms.ts";
import { chicagoSignals } from "./chicago-signals.ts";
import { crossingLights } from "./crossing-lights.ts";
import { darkness, type Edge } from "./cuttings.ts";
import { flatten } from "./data.ts";
import { pavedTracks } from "./embedded-rails.ts";
import { lineOf, ROOFED, type Coach, type Point, type Rails } from "./rails.ts";
import { trainDoors } from "./train-doors.ts";
import { pickTrain } from "./train-follow.ts";

type Fleet = "5000" | "3200" | "7000";

const FLEET: Record<string, Fleet> = {
  "#009b3a": "5000", // Green
  "#522398": "5000", // Purple
  "#c60c30": "5000", // Red
  "#e27ea6": "5000", // Pink
  "#62361b": "3200", // Brown
  "#f9461c": "3200", // Orange
  "#00a1de": "7000", // Blue
};

const STEEL: Record<Fleet, Coach["paint"]> = {
  "5000": ["#bfc4c7", "#adb5b8", "#3b4147", "#9da3a7"],
  "3200": ["#b4bbbe", "#969fa3", "#3b4147", "#929b9e"],
  "7000": ["#bbc5cb", "#a7b4bc", "#3b4147", "#9da3a7"],
};
const DOORS: Record<Fleet, string> = { "5000": "#aab0b4", "3200": "#a9b1b3", "7000": "#b3bec3" };

/** CTA line colors belong on destination signs, not as full-length stripes on the stainless-steel cars. */
export function chicagoCoach(kind: string, coach: Coach): Coach {
  const match = /^metro (#[0-9a-f]{6}) (cab|mid)$/.exec(kind);
  const fleet = match && FLEET[match[1]];
  if (!fleet) return coach;
  return {
    ...coach,
    paint: [...STEEL[fleet]],
    low: undefined,
    doors: DOORS[fleet],
    front: fleet === "7000" && match[2] === "cab" ? "#1889c9" : undefined,
  };
}

// At Canal the switches go under one east-west retaining wall (OSM w685519763)
// at an angle. A separate bank normal to each lead runs through the next bore.
function canalCover(tracks: number[][], center: [number, number]) {
  const [east, north] = flatten(center)([41.887098, -87.63964]);
  const leads = tracks.filter(([kind, x, y]) => kind >= ROOFED && Math.abs(x / 10 - east / 2) < 7 && Math.abs(y / 10 - north / 2) < 0.5);
  if (leads.length < 2) return;
  const paths = leads.map((t) => lineOf(t, 1));
  if (paths.some((path) => path.some((p, i) => i && p.z <= path[i - 1].z))) return;
  const start = Math.min(...paths.map(([p]) => p.z)), end = Math.max(...paths.map((l) => l.at(-1)!.z));
  const line: Point[] = [], edges: [Edge, Edge][] = [], floor: number[] = [];
  const steps = Math.ceil((end - start) / 4);
  for (let i = 0; i <= steps; i++) {
    const z = start + (end - start) * i / steps;
    const row = paths.filter((path) => path.at(-1)!.z >= z || path.at(-1)!.z >= end - 6).map((path) => {
      const j = path.findIndex((p) => p.z >= z);
      if (j <= 0) return j === 0 ? path[0] : path.at(-1)!;
      const a = path[j - 1], b = path[j], t = (z - a.z) / (b.z - a.z);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    });
    const xs = row.map((p) => p.x), ys = row.map((p) => p.y);
    const left = Math.min(...xs), right = Math.max(...xs);
    line.push({ x: (left + right) / 2, y: Math.max(...ys), z });
    floor.push(Math.min(...ys) - 0.25);
    const edge = { wide: (right - left) / 2 + 3, shared: false, up: 0 };
    edges.push([edge, edge]);
  }
  const mouths: [boolean, boolean] = [true, false];
  return { leads, piece: { line, edges, floor, sides: line.map(() => [-1, 0]), mouths, dark: darkness(line, mouths) } };
}

/** Only the Chicago map loads the local survey and CTA rolling stock. */
export async function chicagoRailway(data: Rails, ground: Ground, center: [number, number], roads: SceneData["roads"], rest: () => Promise<void>) {
  const buffers = chicagoBuffers(data, center);
  await rest();
  const platforms = chicagoPlatforms(data, center);
  await rest();
  const signals = chicagoSignals(data, center);
  await rest();
  const paved = pavedTracks(data, roads, ground, chicagoAtGrade(center) ?? []);
  await rest();
  return {
    coach: chicagoCoach,
    doors: trainDoors(data.platforms.map((flat) => lineOf(flat))),
    buffers, platforms, signals, paved, cover: canalCover(paved.tracks, center),
    streets: crossingStreets(roads, chicagoCrossings(center)),
    crossingLights, pickTrain,
  };
}
