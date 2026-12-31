import type { SceneData } from "./build.ts";
import type { Ground } from "./hills.ts";
import { chicagoBuffers } from "./chicago-buffers.ts";
import { chicagoAtGrade, chicagoCrossings, crossingStreets } from "./chicago-crossings.ts";
import { chicagoPlatforms } from "./chicago-platforms.ts";
import { chicagoSignals } from "./chicago-signals.ts";
import { crossingLights } from "./crossing-lights.ts";
import { pavedTracks } from "./embedded-rails.ts";
import { lineOf, type Coach, type Rails } from "./rails.ts";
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
    buffers, platforms, signals, paved,
    streets: crossingStreets(roads, chicagoCrossings(center)),
    crossingLights, pickTrain,
  };
}
