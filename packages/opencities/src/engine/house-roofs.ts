import { rollOf } from "./facades.ts";

/** The usual local colors, optionally with a second palette for ceramic
 * house roofs, and with the share of low houses that have a pitched roof. */
export type TilePalette = string[] | { colors: string[]; clay?: string[]; share?: number };
/** `clay` stands beside `tiles` in a style, because apps made with an older
 * version of the package read `tiles` as a list. */
export const tilesOf = ({ tiles, clay, pitched }: { tiles?: string[]; clay?: string[]; pitched?: number }): TilePalette | undefined => tiles && (clay || pitched !== undefined) ? { colors: tiles, ...(clay && { clay }), ...(pitched !== undefined && { share: pitched }) } : tiles;

/** Proportions adapted from the low houses of sampa.world. The outline,
 * wall height and eligibility for a roof still come from the same survey.
 * Use the map id where available so the choice of profile stays fixed. */
export function houseRoof(id: string | 0, index: number, height: number, area: number, length: number, width: number, angle: number, colors: string[]) {
  const narrow = Math.min(length, width), long = Math.max(length, width);
  if (height > 16 || area > 320 || area < 9 || narrow < 2.3 || narrow > 15 || long > 32) return;
  const seed = (id && Number(id.slice(1))) || index, form = rollOf(seed, 783);
  const shed = narrow < 8 && area < 115 && form < 0.23;
  const gable = !shed && form < (long / narrow > 1.45 ? 0.61 : 0.42) && area > length * width * 0.91;
  const roof = shed ? "slope" : gable ? "gable" : "point";
  const pitch = shed ? 0.13 : 0.135 + 0.09 * rollOf(seed, 781);
  const rise = Math.max(1, Math.round(2 * Math.min(shed ? 1.15 : 2.35, 0.14 * height + 0.4, pitch * narrow)));
  // Small shed roofs drain across the narrow side. Some short, broad
  // houses have the ridge across the other pair of walls.
  const turn = shed ? Math.round((width > length ? 450 : 360) - angle * 180 / Math.PI + (seed % 2) * 180) % 360
    : gable && long < 1.4 * narrow && rollOf(seed, 63) < 0.42 ? 1 : 0;
  const color = colors[Math.floor(rollOf(seed, 179) * colors.length)];
  return { roof, rise, turn, color } as const;
}
