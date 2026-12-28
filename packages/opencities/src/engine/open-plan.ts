import type { SceneData } from "./build.ts";
import { flatten } from "./data.ts";
import { worldOf } from "./explore/collide.ts";
import { readHours, type Week } from "./explore/hours.ts";
import { roadsOf } from "./explore/roads.ts";
import { hang, type Shop } from "./explore/shops.ts";
import { groundOf } from "./hills.ts";
import { type Lights, sortOf, WEEK } from "./open.ts";
import { solidsOf } from "./pick.ts";

/** Below this many shops with known hours, a town would only lose light, so it keeps the light it always had. */
export const ENOUGH = 50;

/** A week as pairs of opening and closing minutes since Monday began. What touches or overlaps is one pair, and Sunday's late hours go past the end of the week. */
export function spansOf(week: Week): number[] {
  const out: number[] = [];
  for (const [open, shut] of week.flatMap((spans, day) => spans.map(([a, b]) => [a + day * 1440, b + day * 1440])).sort((a, b) => a[0] - b[0])) {
    if (out.length && open <= out[out.length - 1]) out[out.length - 1] = Math.max(out[out.length - 1], shut); else out.push(open, shut);
  }
  // Nothing needs more than a full week.
  return out.length === 2 && out[1] - out[0] >= WEEK ? [0, WEEK] : out;
}

/**
 * Where every shop with known hours lights the street, and when. The site works this out once for each place, from its map and `street.json`.
 * The wall is found the same way as for its sign.
 */
export function planLights(data: SceneData, { timeZone, shops }: { timeZone: string; shops: Shop[] }, center: [number, number]): Lights | null {
  const known = shops.flatMap((shop) => { const week = readHours(shop.hours); return week ? [{ shop, spans: spansOf(week) }] : []; });
  if (known.length < ENOUGH) return null;
  const ground = groundOf(data.hills), world = worldOf(solidsOf(data, ground, true), ground, data.decks ?? []), roads = roadsOf(data.roads), to = flatten(center), taken = new Map(), weeks = new Map<string, number>(), rows: number[][] = [];
  for (const { shop, spans } of known) {
    const [east, north] = to(shop.at), sign = hang(world, roads, shop, [east / 2, -north / 2], taken);
    if (!sign) continue;
    const text = spans.join();
    if (!weeks.has(text)) weeks.set(text, weeks.size);
    rows.push([Math.round(sign.x * 10), Math.round(sign.z * 10), Math.round((Math.atan2(sign.nx, sign.nz) * 180) / Math.PI), sortOf(shop.kind), weeks.get(text)!]);
  }
  return rows.length < ENOUGH ? null : { zone: timeZone, weeks: [...weeks.keys()].map((text) => text.split(",").map(Number)), shops: rows.flat() };
}
