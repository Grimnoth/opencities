// Every fence and wall in OpenCities: what the map calls it, how large it usually is and what it looks like. The builder, the checks, the viewer and the fences of building sites all use this list, so a new kind is one more line here.
import { PAINTS } from "./postbox-kinds.mjs";

/** How a kind is drawn. The numbers are the patterns in `explore/fences.ts`. Those from 20 on have gaps to look through, and those from 30 on are so thin that they blend with what is behind them. */
export const LOOKS = { plain: 0, stone: 1, brick: 2, block: 3, concrete: 4, sheet: 5, boards: 6, pickets: 20, planks: 21, beam: 22, mesh: 30, bars: 31, wires: 32, grid: 33 };

/** `high` and `wide` are meters, for a fence whose size isn't on the map. `size` is a stone, a board or a mesh in meters. `every` is how far apart its posts stand, and `post` their color. `cap` is a color for the top, and `joint` for the lines between stones.
 * @type {Record<string, { look: keyof typeof LOOKS; high: number; wide: number; colors: string[]; size?: number; every?: number; post?: string; cap?: string; joint?: string }>} */
export const KINDS = {
  // Walls.
  plaster: { look: "plain", high: 1.6, wide: 0.22, colors: ["#d9d1c0", "#cfc6b4", "#e0dacd", "#c9bda6"], cap: "#b9b1a2" },
  stone: { look: "stone", high: 1.3, wide: 0.4, size: 0.34, colors: ["#a39c8d", "#978f80", "#aba697"], joint: "#6f695e", cap: "#b1ab9e" },
  dry: { look: "stone", high: 1.1, wide: 0.5, size: 0.24, colors: ["#8f8b80", "#9a958a", "#858176"], joint: "#45433d" },
  lava: { look: "stone", high: 1.2, wide: 0.45, size: 0.3, colors: ["#56504b", "#4d4844", "#5e5650"], joint: "#2b2826", cap: "#69625c" },
  brick: { look: "brick", high: 1.6, wide: 0.23, colors: ["#9a5b45", "#a5654c", "#8c523f"], joint: "#b5aa9b", cap: "#b3a999" },
  block: { look: "block", high: 1.8, wide: 0.2, colors: ["#aaa79f", "#b3aea2", "#a19f98"], joint: "#8a8780", cap: "#b9b6ae" },
  concrete: { look: "concrete", high: 1.8, wide: 0.2, colors: ["#a9a69e", "#b0ada6", "#9f9d96"], cap: "#b8b5ad" },
  gabion: { look: "stone", high: 1, wide: 0.8, size: 0.16, colors: ["#97938a", "#8c8880"], joint: "#4b4944" },
  barrier: { look: "concrete", high: 0.85, wide: 0.45, colors: ["#b5b2aa", "#aaa79f"] },
  // Fences that nobody sees through.
  boards: { look: "boards", high: 1.7, wide: 0.06, size: 0.14, every: 2.4, colors: ["#96785a", "#8b7259", "#a08567", "#857566"], post: "#75604a" },
  sheet: { look: "sheet", high: 2, wide: 0.05, size: 0.2, every: 2.5, colors: ["#8d9594", "#7f8a86", "#98978f"], post: "#6d7371" },
  hoarding: { look: "sheet", high: 2.3, wide: 0.12, size: 0.25, every: 2.5, colors: ["#587478", "#688487"], post: "#4a5f62", cap: "#dcd7c7" },
  // Fences with gaps.
  pickets: { look: "pickets", high: 1, wide: 0.05, size: 0.13, every: 2.4, colors: ["#e9e6de", "#e2ded3"], post: "#dedace" },
  rail: { look: "planks", high: 1.2, wide: 0.08, size: 0.42, every: 2.5, colors: ["#8d7a63", "#9a886f", "#7f7060"], post: "#75654f" },
  guard: { look: "beam", high: 0.8, wide: 0.1, every: 2, colors: ["#a9adad"], post: "#8b8f8f" },
  bars: { look: "bars", high: 1.4, wide: 0.04, size: 0.12, every: 2.5, colors: ["#2c2e2f", "#323534", "#26302b"], post: "#2a2c2d" },
  chain: { look: "mesh", high: 1.8, wide: 0.05, size: 0.06, every: 3, colors: ["#a4a9a8", "#9ba1a0"], post: "#8f9594" },
  grid: { look: "grid", high: 1.6, wide: 0.04, size: 0.05, every: 2.5, colors: ["#3f5a49", "#4a5250", "#37503f"], post: "#3a5244" },
  panel: { look: "mesh", high: 2, wide: 0.05, size: 0.05, every: 3.4, colors: ["#b0b5b4"], post: "#a5abaa" },
  wire: { look: "wires", high: 1.2, wide: 0.04, size: 0.24, every: 3, colors: ["#8a8d8a"], post: "#7a6a56" },
};
/** What the map calls just a wall or a fence. `LOCAL` says what that is where it stands. A `field` is a fence with no house near it. */
export const PLAIN = ["wall", "fence", "field", "retaining"];
export const LIMITS = { high: [0.3, 12], wide: [0.05, 6] };
/** A retaining wall shows this much above the ground behind it, when the map has no height. */
export const RETAINS = 0.7;

/** The usual wall and fence where the map doesn't say what they are made of, from the narrowest answer to the widest. A key is a place's id, its country and region, or its country. Where enough walls of a place do say it, the place's own map comes before its region and country: see `usualOf`.
 * A country's walls follow what OpenStreetMap said about its cities on 2026-12-21. Its fences are estimates, because people hardly ever map what a garden fence is made of, and mostly map railings. Add a line for a place where another one is usual, with where you saw it.
 * @type {Record<string, { wall?: string; fence?: string; field?: string; retaining?: string }>} */
export const LOCAL = {
  // Walls of volcanic stone, often stacked without mortar: https://imagesofoldhawaii.com/rock-walls/ (checked 2026-12-30). That page doesn't give their color, which is an estimate.
  "us/Hawaii": { wall: "lava", retaining: "lava", fence: "chain" },
  // Dry stone holds up the fields: https://www.santorini.gr/?p=2286 (checked 2026-12-31). That page doesn't give its color. Dark volcanic stone is an estimate, as for the footings of the houses.
  "gr/santorini": { retaining: "lava" },
  "us/Arizona": { wall: "block" }, "us/Nevada": { wall: "block" }, "us/New Mexico": { wall: "plaster" }, "us/California": { wall: "plaster" },
  us: { wall: "concrete", retaining: "concrete", fence: "chain" },
  ca: { wall: "concrete", retaining: "concrete", fence: "chain" },
  "gb/Scotland": { wall: "stone" }, "gb/Wales": { wall: "stone" },
  gb: { wall: "brick", retaining: "brick", fence: "boards", field: "wire" },
  ie: { wall: "stone", retaining: "stone", fence: "bars" },
  nl: { wall: "brick", retaining: "brick", fence: "boards", field: "wire" },
  be: { wall: "brick", retaining: "brick", fence: "grid" },
  dk: { wall: "brick", retaining: "concrete", fence: "boards", field: "wire" },
  de: { retaining: "concrete", fence: "grid" },
  at: { retaining: "concrete", fence: "grid" },
  fr: { fence: "grid" },
  pl: { retaining: "concrete", fence: "grid" },
  cz: { retaining: "concrete", fence: "grid" },
  sk: { retaining: "concrete", fence: "grid" },
  il: { wall: "stone" }, jo: { wall: "stone" }, tr: { wall: "stone" },
  au: { wall: "brick", retaining: "concrete", fence: "sheet", field: "wire" },
  nz: { wall: "block", retaining: "concrete", fence: "boards", field: "wire" },
  jp: { wall: "block", retaining: "concrete", fence: "grid" },
  "": { wall: "plaster", retaining: "stone", fence: "bars" },
};
/** What a wall or fence is here, by the place's id and region. `usual` is what the place's own map says most often. @param {string} kind @param {string} [id] @param {string} [region] @param {Record<string, string>} [usual] */
export function kindHere(kind, id = "", region = "", usual = {}) {
  if (!PLAIN.includes(kind)) return kind;
  const country = id.split("/")[0], key = /** @type {"wall" | "fence" | "field" | "retaining"} */ (kind), is = LOCAL[id]?.[key] ?? usual[kind] ?? LOCAL[`${country}/${region}`]?.[key] ?? LOCAL[country]?.[key] ?? LOCAL[""][key];
  return is ?? (kind === "field" ? kindHere("fence", id, region) : "plaster");
}
/** What most of a place's walls are made of, if at least 30 of them say so and most of those agree. Noise barriers don't count, because the map nearly always says what they are, and no garden has one. Fences don't count either: people map what a railing is made of, and leave it out for the fence of a garden. @param {Record<string, string>[]} tags */
export function usualOf(tags) {
  /** @type {Record<string, string>} */
  const usual = {};
  for (const [plain, barrier] of [["wall", "wall"], ["retaining", "retaining_wall"]]) {
    const count = new Map();
    let all = 0;
    for (const t of tags) if (t.barrier === barrier && !/noise|sound|flood|sea.?wall|castle|jersey/.test(`${t.wall} ${t.historic}`)) { const k = kindOf(t); if (k && !PLAIN.includes(k)) { all++; count.set(k, (count.get(k) ?? 0) + 1); } }
    for (const [k, n] of count) if (all >= 30 && n > all / 2) usual[plain] = k;
  }
  return usual;
}

const has = (t, re) => t !== undefined && re.test(t);
/** What a line on the map is, by its tags, or null for something that isn't a fence or a wall. */
export function kindOf(t) {
  const b = t.barrier, type = t["fence_type"] ?? t["fence:type"], made = `${t.material ?? ""} ${t.wall ?? ""} ${t["wall:type"] ?? ""}`.toLowerCase();
  if (b === "jersey_barrier") return "barrier";
  if (b === "guard_rail") return "guard";
  if (b === "cable_barrier" || b === "wire_fence") return "wire";
  if (b === "handrail" || b === "railing") return "bars";
  if (b === "chain_link") return "chain";
  if (b === "wood_fence") return "boards";
  if (b === "hoarding" || b === "construction") return "hoarding";
  if (/^(wall|retaining_wall|city_wall|stone_wall|dry_stone_wall)$/.test(b ?? "")) {
    if (b === "dry_stone_wall" || /dry.?stone/.test(made)) return "dry";
    if (/lava|basalt|volcanic/.test(made)) return "lava";
    if (/gabion/.test(made)) return "gabion";
    if (/jersey/.test(made)) return "barrier";
    if (/brick/.test(made)) return "brick";
    if (/block|cinder/.test(made)) return "block";
    if (/stone|flint|granite|rock|masonry|castle|rubble|slate|marble|cobble/.test(made)) return "stone";
    if (/concrete|cement|noise|sound/.test(made)) return "concrete";
    if (/plaster|pebbledash|stucco|adobe|mud|clay|earth|render|limewash/.test(made)) return "plaster";
    if (/wood|timber|log/.test(made)) return "boards";
    if (/metal|steel|corrugat/.test(made)) return "sheet";
    if (/flood|sea.?wall/.test(made)) return "concrete";
    if (/glass|hedge|ha-ha|facade/.test(made) || t.wall === "no") return null;
    return b === "city_wall" || b === "stone_wall" ? "stone" : b === "retaining_wall" ? "retaining" : "wall";
  }
  if (b !== "fence" && !/fence/.test(b ?? "")) return null;
  const s = `${type ?? ""} ${t.material ?? ""}`.toLowerCase();
  if (/glass|plexi|perspex|hedge/.test(s)) return null;
  if (/construction|hoarding/.test(s)) return "hoarding";
  if (/temporary|heras/.test(s) && !/wire/.test(s)) return "panel";
  if (/security/.test(s) || /chain.?link|cyclone|mesh.*construction/.test(s)) return "chain";
  if (/picket/.test(s)) return "pickets";
  if (/split.?rail|post.?and.?rail|\brails?\b|pole|post_|knee/.test(s) && !/metal/.test(s)) return "rail";
  if (/barbed|electric|\bwires?\b|cable|rope|chain|temporary_wire/.test(s)) return "wire";
  if (/mesh|panel|grid|weld|netting|\bnet\b/.test(s)) return "grid";
  if (/corrugat|sheet|colou?rbond|roundup/.test(s)) return "sheet";
  if (/railing|balustrade|spiked|wrought|metal_bars|bars|iron|palisade|metal|steel|alumin/.test(s)) return "bars";
  if (/brick/.test(s)) return "brick";
  if (/stone|rock|granite/.test(s)) return "stone";
  if (/concrete|block/.test(s)) return "concrete";
  if (/wood|timber|board|slat|plank|bamboo|vinyl|plastic|pvc|composite|privacy|panels|paling|trellis|wattle|reed/.test(s)) return "boards";
  return "fence";
}

const MORE = { ...PAINTS, brown: "#7a5c43", beige: "#d6c8a8", silver: "#a9adad", darkgreen: "#2f4a38", dark_green: "#2f4a38", tan: "#c2a67e", cream: "#e4dcc6" };
/** A color that the map gives, as #rrggbb, or undefined. */
export function paintOf(t) {
  const c = String(t.colour ?? t.color ?? "").trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(c)) return c;
  if (/^#[0-9a-f]{3}$/.test(c)) return `#${[...c.slice(1)].map((v) => v + v).join("")}`;
  return Object.hasOwn(MORE, c) ? MORE[c] : undefined;
}
