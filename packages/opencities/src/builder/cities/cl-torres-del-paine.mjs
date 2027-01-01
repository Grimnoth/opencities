import { METERS } from "../geo.mjs";
import { GLO30, glo30 } from "../glo30.mjs";

// Torres del Paine, in Patagonia: granite towers over lakes that glaciers color.
// The world's usual heights cut the Cuernos off 575 m too low and have a hole below the sea on Monte Almirante Nieto, so the ground comes from Copernicus GLO-30. Radar sees thin towers and icy walls badly, so two things are mended here.

/** Around Cerro Paine Grande, GLO-30 has a flat patch where its radar saw nothing. The world's usual heights are higher there, and fill it: [latitude, longitude], all of it within `full` meters and none beyond `none`. */
const PATCH = { at: [-50.9925, -73.098], full: 1300, none: 2000 };

/** Summits that GLO-30 cuts off: where the map has them, their height in meters above the sea, GLO-30's own height there, and how far the mend reaches in meters. A `tower` has upright walls and a small flat top, and the others keep the ridge they stand on. The shapes between are estimates.
 * Heights: the Torres from https://en.wikipedia.org/wiki/Cordillera_Paine, the Cuernos from https://www.andeshandbook.org/montanismo/cerro/130/cuerno_principal, and Cerro Paine Grande as measured in 2011, https://publications.americanalpineclub.org/articles/12201217102 (all read December 31, 2026). */
export const SUMMITS = [
  { name: "Torre Sur", at: [-50.953, -72.9893], up: 2500, foot: 185, tower: 1650 },
  { name: "Torre Central", at: [-50.9497, -72.9875], up: 2460, foot: 175, tower: 1650 },
  { name: "Torre Norte", at: [-50.945, -72.985], up: 2260, foot: 175, tower: 1600 },
  { name: "Cuerno Principal", at: [-51.0028, -73.0109], up: 2110, seen: 2006, foot: 260 },
  { name: "Cuerno Norte", at: [-50.9981, -73.0195], up: 2200, seen: 1884, foot: 330 },
  { name: "Cuerno Este", at: [-51.002, -73.0009], up: 2000, seen: 1802, foot: 260 },
  { name: "Cerro Paine Grande", at: [-51.0001, -73.095], up: 2884, seen: 2652, foot: 850 },
];

/** Meters from a spot, and the compass direction in radians. */
const away = ([a, b], lat, lon) => { const y = (lat - a) * METERS, x = (lon - b) * METERS * Math.cos((a * Math.PI) / 180); return { r: Math.hypot(x, y), turn: Math.atan2(x, y) }; };
/** No summit is round, so the foot of each reaches up to a quarter less far in some directions. */
const reach = (s, turn, i) => s.foot * (0.875 + 0.08 * Math.sin(3 * turn + i * 1.7) + 0.045 * Math.sin(5 * turn + i * 2.9));

/** The ground at a spot, from GLO-30's height `z` and the usual one `usual` there. It is only ever raised. */
export function mended(lat, lon, z, usual) {
  const much = Math.max(0, Math.min(1, (PATCH.none - away(PATCH.at, lat, lon).r) / (PATCH.none - PATCH.full)));
  let up = z + Math.max(0, usual - z) * much;
  const flat = up;
  SUMMITS.forEach((s, i) => {
    const { r, turn } = away(s.at, lat, lon), t = r / reach(s, turn, i);
    if (t >= 1) return;
    // A tower's wall is steepest at its foot. Another summit is lifted with its ridge, most at the top.
    if (s.tower) up = Math.max(up, s.tower + (s.up - s.tower) * (1 - t ** 3));
    else up = Math.max(up, Math.min(s.up, flat + (s.up - s.seen) * (1 - t) ** 2 * (1 + 2 * t)));
  });
  return up;
}

export default {
  box: [-51.13, -73.24, -50.91, -72.89],
  ground: async (box, say) => { const at = await glo30(box, say); return (lat, lon, usual) => mended(lat, lon, at(lat, lon), usual); },
  groundSource: { ...GLO30, used: "Ground heights. Seven summits that it cuts off are raised to their published heights" }, whole: true,
};
