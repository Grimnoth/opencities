// Dotonbori in Osaka, its street and its canal, by day and after dark, and names on upper floors there and in Namba and Sennichimae: places/jp/osaka/lights.json.
//   BY=your-github-username node site/scripts/art/osaka-lights.mjs            NAMES=only leaves out every board without a name
// A name is written only for a business that OpenStreetMap puts on an upper floor, on that floor and exactly as it is mapped. Every other board is plain light and color, and none of them copies an advertisement.
// The streets, the counts and the colors come from the openly licensed photos in SOURCES. The walls and roofs are the map's own.
import { roll, signs } from "./signs.mjs";

const { min, max, floor } = Math, by = process.env.BY, onlyNames = process.env.NAMES === "only", n = (v, k) => Math.round(v * k) / k;
if (!by) throw new Error("Say whose work this is: BY=your-github-username node site/scripts/art/osaka-lights.mjs");

const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const SOURCES = [
  // The street and the canal after dark, both by Joli Rumi.
  `${COMMONS}A_street_in_Dotonbori,_Osaka,_Japan.jpg`, `${COMMONS}A_view_of_Dotonbori_canal,_Osaka.jpg`,
  // The quieter canal further east, by そらみみ, and the shop fronts on the street, by Dick Thomas Johnson.
  `${COMMONS}Dotombori_at_night_1.jpg`, `${COMMONS}Dotonbori_2022-04-24.jpg`,
  // Sennichimae after dark, with the sign of a restaurant upstairs, by Mr.ちゅらさん.
  `${COMMONS}Hatsuse_Sennichimae.jpg`,
];
// The neighborhoods where names hang: south, west, north, east. Their edges are our own. The first holds both banks of the canal.
const VERTICALS = [
  { name: "Dotonbori", box: [34.668, 135.5003, 34.67, 135.506], source: SOURCES[0] },
  { name: "Namba and Sennichimae", box: [34.665, 135.5, 34.667, 135.5045], source: SOURCES.at(-1) },
];

// White most often, then yellow, red and blue, as in the photos.
const SHEETS = [["#f4f6ff", 10, ["#d8261c", "#2f62d8", "#1e2a50", "#e0701a"]], ["#ffd21f", 5, ["#d8261c", "#5a2a10"]], ["#f0281c", 5, ["#fff0d8", "#ffd84a"]], ["#1f5ce0", 4, ["#f4f6ff", "#ff8a1c"]], ["#1a1c30", 2, ["#ff5a48", "#ffcf6a"]], ["#ff8a2a", 1, ["#fff0d8"]]];
// The big panels of the canal are mostly white, blue, yellow and green in the 2025 photo, with a little red.
const PANEL = [["#eef2ff", "#9db8e8"], ["#2a63c8", "#e8eeff"], ["#ffc12e", "#fff0c8"], ["#eef2ff", "#d8402c"], ["#5fae3c", "#e4f0b0"], ["#d8e4ff", "#3a6cd0"], ["#ff9a2e", "#ffe0a8"]];
const { boards, board, buildings, colorsOf, floorsOf, highOf, inside, meters, named, left, once, open, rowOf, spot, startOf, wallsOf, water, write } = await signs({ place: "jp/osaka", box: "34.6678,135.4989,34.6699,135.5047", all: "34.6640,135.4960,34.6760,135.5080", verticals: VERTICALS, files: ["dotonbori.json", "dotonbori-floors.json"], sheets: SHEETS });
const fronts = [], bulbs = [], lakes = [];

const line = (...l) => l.slice(1).map((p, i) => [meters(...l[i]), meters(...p)]);
// The street from Ebisubashi-suji to Sakaisuji, and the two banks of the canal beside it.
const STREET = line([34.66871, 135.50034], [34.66872, 135.50287], [34.66875, 135.50426]);
const CANAL = line([34.66900, 135.49960], [34.66904, 135.50426]);
// Between these two bridges the 2025 photo of the canal shows a big panel on nearly every building. The photo further east shows small ones.
const PANELS = [135.5004, 135.5012].map((lon) => meters(34.669, lon)[0]);

const street = buildings.flatMap((b) => wallsOf(b, STREET, 11).sort((p, q) => q.long - p.long).slice(0, 1)).filter((w) => w.long > 3.5);
const banks = buildings.flatMap((b) => wallsOf(b, CANAL, 30).filter((w) => w.turn < 30 || w.turn > 330 || (w.turn > 150 && w.turn < 210)).sort((p, q) => q.long - p.long).slice(0, 1)).filter((w) => w.long > 3.5);
const look = (k, dark) => (dark ? "edge" : ["plain", "soft", "soft", "halves", "edge"][floor(roll(k) * 5)]);

if (!onlyNames) {
  street.forEach((w, i) => {
    const k = 17 + i * 6.1, floors = floorsOf(w.b), first = roll(k) < 0.5, colors = colorsOf(k + 2);
    // A big sign flat on the wall over the ground floor, where the map has a business behind it.
    const tall = floors > 2 ? 2.2 + roll(k + 4) * 2.2 : 1.6, long = min(w.long - 1.6, 9);
    if (w.b.here.length && long > 2) board(w, w.long / 2, 4.6, [long, tall], "wall", { look: look(k + 1, colors[0] === "#1a1c30"), colors, glow: 0.95 });
    // A tall blade at one end, over two or three floors, and at the other end one board to a floor.
    if (w.b.here.length && floors > 3) { const t = first ? 0.7 : w.long - 0.7, high = highOf(w.b) * (floors > 5 && roll(k + 5) < 0.5 ? 3 : 2) - 0.3, storey = 3, c = colorsOf(k + 7); if (open(w, t, 1.7)) board(w, t, startOf(w.b, storey) + 0.2, [1.25, high], "blade", { look: look(k + 8, c[0] === "#1a1c30"), colors: c, glow: 1 }); }
    if (w.b.here.length) rowOf(w, first ? w.long - 0.7 : 0.7, min(4, w.b.here.length, floors - 1), k + 21, i % 2 ? "boxes" : "blades");
  });
  banks.forEach((w, i) => {
    const k = 211 + i * 4.7, floors = floorsOf(w.b), [x] = w.at(w.long / 2), colors = colorsOf(k + 2), panel = PANEL[i % PANEL.length];
    if (x > PANELS[0] && x < PANELS[1] && floors > 3) {
      // One panel from the third floor up to the roof, at most 20 m high.
      const low = startOf(w.b, 3), high = min(w.b.top - low - 1, 20), long = min(w.long - 1.2, 14);
      if (long > 2.4 && high > 4) board(w, w.long / 2, low, [long, high], "wall", { look: ["screen", "soft", "plain", "halves", "plain"][floor(roll(k) * 5)], colors: panel, glow: 0.7 });
    } else if (w.b.here.length) rowOf(w, roll(k) < 0.5 ? 0.7 : w.long - 0.7, min(3, w.b.here.length, floors - 1), k, "blades");
  });
  // The canal mirrors the lights on its banks, and blue lamps bend over the walk on both sides of it, as in the photo of the canal.
  const [X, Y] = meters(34.6687, 135.502), at = (x, y) => spot([x + X, y + Y]);
  // Brightest at the walls and fading to dark in the middle, in steps too small to see. The low and the high bank are 0.2 m inside the canal of the map.
  const EDGES = [[-216, 30.9, 42.5], [-189, 30.9, 42.5], [-124, 32.3, 45.5], [-18, 34.4, 46.4], [174, 34.4, 46.4]], STEPS = 16;
  const band = (from, to, colors) => lakes.push({ outline: [...EDGES.map(([x, low, high]) => at(x, low + (high - low) * from)), ...EDGES.toReversed().map(([x, low, high]) => at(x, low + (high - low) * to))], colors });
  for (const [wall, colors] of [[0, ["#ffb050", "#7f9cff"]], [1, ["#6f94ff", "#dfe6ff"]]]) for (let i = 0; i < STEPS; i++) {
    const [from, to] = [i, i + 1].map((k) => wall + (1 - 2 * wall) * 0.5 * (k / STEPS)), k = 0.85 * (1 - (i + 0.5) / STEPS) ** 0.7;
    band(from, to, colors.map((c) => "#" + c.slice(1).match(/../g).map((v) => Math.round(parseInt(v, 16) * k).toString(16).padStart(2, "0")).join("")));
  }
  for (const { outline } of lakes) for (const [i, a] of outline.entries()) { const b = outline[(i + 1) % outline.length]; for (let t = 0; t < 1; t += 0.02) if (!water.some((r) => inside(meters(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), r))) throw new Error("The light on the water runs onto land. The canal of the map has changed, so change EDGES."); }
  const dots = [];
  for (let x = -128; x <= -76; x += 8) for (const side of [-1, 1]) {
    const foot = side < 0 ? 31 + (x + 124) * 0.034 - 0.9 : 46.6;
    for (let up = 0.4; up < 3.4; up += 0.2) dots.push([...at(x, foot), n(up, 100)]);
    for (let a = 0; a <= 1.6; a += 0.2) dots.push([...at(x, foot + side * 1.1 * (1 - Math.cos(a))), n(3.4 + 0.8 * Math.sin(a), 100)]);
  }
  bulbs.push({ at: dots, colors: ["#3a4cff"], size: 0.1 });
}
const GLASS = ["#ffc983", "#ffdcae", "#ffb96a", "#ffe9cf", "#ffd092"];
// Shop windows glow in every building with a mapped business.
for (const [i, w] of street.filter((w) => w.b.here.length).entries()) fronts.push({ from: spot(w.at(w.long - 0.4)), to: spot(w.at(0.4)), high: 3.4, color: GLASS[floor(roll(i + 0.4) * GLASS.length)], glow: n(0.8 + roll(i + 0.6) * 0.3, 100) });

const nameless = boards.filter((b) => !b.name).length;
write({
  by, sources: SOURCES, verticals: VERTICALS,
  notes: `Names: ${named.length} in the neighborhoods listed under verticals, each a shop or a place to eat, drink or go out that OpenStreetMap puts on an upper floor, on that floor and as it is mapped (read on 2026-12-29). The floor on each board holds the tags that say so: level counts from 0, addr:floor from 1. Level 1 alone is left out, because mappers use it for two floors, and so are tags that disagree. Where on its wall a name hangs, how and in what color is typical. The other ${nameless} boards are all on the street and the canal and carry no writing and no picture, only light, bands and blurred shapes. How many there are is estimated. On the street, only buildings with a mapped business have any: a big sign over the ground floor, one tall blade if they have four floors or more, and at most as many small ones as they have mapped businesses, up to four. The shapes follow the 2025 photo of the street. On the canal between 135.5004 and 135.5012, buildings of four floors or more have one panel from the third floor to near the roof, as the 2025 photo of the canal shows on most of them, whether or not the map has a business there. Elsewhere on the canal, where a photo of 2013 shows small signs, a building has at most as many as its mapped businesses, up to three. Where two would touch, one is left out. Which building has which color is typical, not recorded. The famous running man, the crab and the advertisements of the canal are left out. Shop windows glow where the map has a business. The blue lamps beside the canal follow the 2025 photo, and their number and exact spots are estimated. The light on the water fades toward the middle of the canal, and its colors are typical.`,
  ...(fronts.length && { fronts: once(fronts) }), boards, ...(bulbs.length && { bulbs }), ...(lakes.length && { lakes }),
});
console.log(`${boards.length} boards, ${named.length} with a name (${named.join(", ")}), ${once(fronts).length} shop windows. Street ${street.length}, canal ${banks.length}. Left out: ${left.length}: ${left.join(", ")}`);
