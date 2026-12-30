import type { Deck } from "../hills.ts";
import { sidesOf } from "../freeways.ts";
import type { Sides } from "../road-facts.ts";
import { laneCenter } from "../traffic.ts";
import { roadsOf } from "./roads.ts";
import { nearRoad, sidewalkEnds, sidewalkWidth } from "./sidewalk-width.ts";

type Arrival = { x: number; z: number; y?: number; along: number; far: number };
type Sidewalk = (i: number) => Sides | undefined;
const INSET = 1.6;

// Only index streets within reach of the chosen arrival. A narrow sidewalk
// gets a spot halfway across, leaving room on either side of the person.
function walkingOffset(roads: number[][], road: number, x: number, z: number, nx: number, nz: number, read: Sidewalk) {
  const width = roads[road][0], curb = width / 2, half = curb + sidewalkWidth(width);
  const local: [number, ...number[]][] = [], indices: number[] = [];
  for (let i = 0; i < roads.length; i++) {
    const line = roads[i];
    // Allow for the opposite sidewalk and a road that crosses at a slight angle.
    if (!nearRoad(line, x, z, half + sidewalkWidth(line[0]) + line[0])) continue;
    local.push(line);
    indices.push(i);
  }
  const ends = sidewalkEnds(indices.indexOf(road), width, x, z, nx, nz, roadsOf(local).pieces, i => sidesOf(roads[indices[i]][0], read(indices[i])));
  const sides = sidesOf(width, read(road)), left = ends.left - curb, right = ends.right - curb;
  const useLeft = sides?.left !== false && (sides?.right === false || (right < INSET && left > right));
  return useLeft ? -(curb + Math.min(INSET, left / 2)) : curb + Math.min(INSET, right / 2);
}

/** The spot beside the closest street, or for a car, in the lane for the way it faces. On a bridge it is on the road itself, with its height. */
export function streetNear(roads: number[][], decks: Deck[], px: number, pz: number, lane?: { left: boolean; facing: number }, walk?: number[][], sidewalk?: Sidewalk) {
  let near = Infinity, best: () => Arrival | null = () => null;
  const look = ([width, ...l]: number[], step: 2 | 3, pedestrian = false, road = -1) => {
    for (let i = 0; i + 2 * step - 1 < l.length; i += step) {
      const ax = l[i] / 2, az = -l[i + 1] / 2, dx = l[i + step] / 2 - ax, dz = -l[i + step + 1] / 2 - az, long = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / long)), x = ax + dx * t, z = az + dz * t, d = Math.hypot(x - px, z - pz);
      if (d >= near) continue;
      // On foot, prefer a nearby street with room to walk. Limit the detour
      // to one road width so an isolated road still gives a local arrival.
      const sides = !lane && road >= 0 ? sidesOf(width, sidewalk?.(road)) : undefined;
      const rank = sides?.left === false && sides.right === false ? d + width : d;
      if (rank >= near) continue;
      near = rank;
      best = () => {
        const length = Math.sqrt(long), along = Math.atan2(-dx, -dz);
        // The other lane, for someone who faces the other way or drives on the left.
        const other = lane && Math.cos(along - lane.facing) < 0 !== lane.left ? -1 : 1;
        const offset = pedestrian ? 0 : lane ? other * laneCenter(width) : step === 3 ? Math.max(0, width / 2 - 0.8)
          : sidewalk ? walkingOffset(roads, road, x, z, dz / length, -dx / length, sidewalk) : width / 2 + INSET;
        const k = offset / length;
        return { x: x - dz * k, z: z + dx * k, y: step === 3 ? (l[i + 2] + (l[i + 5] - l[i + 2]) * t) / 2 : undefined, along, far: d };
      };
    }
  };
  for (let i = 0; i < roads.length; i++) look(roads[i], 2, false, i);
  if (!lane && walk) for (const path of walk) look(path, 2, true);
  for (const d of decks) if (d[0] >= (!lane && walk ? 2 : 4)) look(d, 3);
  return best();
}
