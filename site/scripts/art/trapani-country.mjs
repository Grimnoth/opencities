// The hills, the coast and the islands around Trapani's map, in the colors of one clear day.
//   node site/scripts/art/trapani-country.mjs     writes beyond.webp and beyond-small.webp. Run it again only if the center or the reach changes
import { country } from "./country.mjs";

/** April 6, 2026 had no clouds over any of it. Two passes of that morning, 5 minutes apart, cover it together. */
const DAYS = ["S2B_MSIL2A_20260406T095029_R079_T33STB_20260406T144303", "S2A_MSIL2A_20260406T100051_R122_T33SUC_20260406T165917", "S2A_MSIL2A_20260406T100051_R122_T32SQH_20260406T165917", "S2A_MSIL2A_20260406T100051_R122_T33STC_20260406T165917"];
await country("it/trapani", DAYS);
