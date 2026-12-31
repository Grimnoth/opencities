// The Avenue of Youth in Seoul and the lanes beside it, by day and after dark, and names on upper floors there and in Myeong-dong: places/kr/seoul/lights.json.
//   BY=your-github-username node site/scripts/art/seoul-lights.mjs            NAMES=only leaves out every board without a name
// A name is written only for a business that OpenStreetMap puts on an upper floor, on that floor and exactly as it is mapped. Every other board is plain light and color.
// The streets, the counts and the colors come from the openly licensed photos in SOURCES. The walls and roofs are the map's own.
import { roll, signs } from "./signs.mjs";

const { hypot, atan2, PI, min, floor } = Math, by = process.env.BY, onlyNames = process.env.NAMES === "only", n = (v, k) => Math.round(v * k) / k;
if (!by) throw new Error("Say whose work this is: BY=your-github-username node site/scripts/art/seoul-lights.mjs");

const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const SOURCES = [
  // The avenue itself, looking north from its south end after dark, by kallerna.
  `${COMMONS}Jonggak_Avenue_of_Youth.jpg`,
  // The street beside it at dusk, by Thomas Roessler, and the same blocks by day, by Fumihiko Ueno and Tim Walker.
  `${COMMONS}4065783895_Jpg_(165456881).jpeg`, `${COMMONS}Gwancheol-dong,_Jongno-gu,_Seoul,_South_Korea_-_panoramio.jpg`, `${COMMONS}Busy_street,_Seoul.jpg`,
  "https://www.openstreetmap.org/way/355884899",
  // Myeong-dong after dark, with signs of businesses on every floor, by Ken Eckert.
  `${COMMONS}Myeongdong_Neon_at_Night,_Seoul.jpg`,
];
// The neighborhoods where names hang: south, west, north, east. The first is Gwancheol-dong, OpenStreetMap's relation 8063761. The second holds the shopping streets of Myeong-dong, and its edges are our own.
const VERTICALS = [
  { name: "Avenue of Youth", box: [37.5681, 126.9829, 37.5703, 126.989], source: SOURCES[0] },
  { name: "Myeong-dong", box: [37.5605, 126.982, 37.564, 126.9868], source: SOURCES.at(-1) },
];

// Lit sheets as the photos show them: white more often than all others together, then blue, yellow and red. The second color is for shapes, bands and edges.
const SHEETS = [["#f2f5ff", 15, ["#2f62d8", "#d8372c", "#1e2a50", "#2a9a5a"]], ["#1f6cf0", 6, ["#f2f5ff", "#a8d8ff"]], ["#ffd84a", 3, ["#d8372c", "#6a3a10"]], ["#ff3a2c", 3, ["#fff0d8", "#ffd84a"]], ["#2456a8", 1, ["#f2f5ff"]], ["#1a1c3c", 2, ["#ff5a48", "#f2f5ff", "#ffcf6a"]], ["#8a4ae8", 1, ["#f0e0ff"]], ["#ffe9c0", 2, ["#b8562c"]]];
const { boards, board, buildings, colorsOf, floorsOf, named, left, off, once, rowOf, spot, wallsOf, write } = await signs({ place: "kr/seoul", box: "37.5675,126.9815,37.5722,126.9895", all: "37.5520,126.9587,37.5970,127.0153", verticals: VERTICALS, files: ["avenue-of-youth.json", "seoul-floors.json"], sheets: SHEETS });
const fronts = [], strings = [], bulbs = [];

// ---- The streets ----

// Meters east and north of the avenue's crossing with its lanes, near the middle of it.
const X = -109.84, Y = -556.6, street = (...l) => l.slice(1).map((p, i) => [l[i], p].map(([x, y]) => [x + X, y + Y]));
const AVENUE = street([0, 70], [0, 7], [-1, -104]);
// The lanes within a short walk of it, and photos of 2009 and 2010 show signs on both sides of the ones just east of it.
const LANES = [...street([-68, 7], [0, 7]), ...street([0, 7], [78, 8]), ...street([-68, -35], [0, -36]), ...street([0, -36], [78, -36]), ...street([-2, -72], [40, -73])];

const avenue = buildings.flatMap((b) => wallsOf(b, AVENUE, 13).sort((p, q) => q.long - p.long).slice(0, 1)), lanes = buildings.filter((b) => b.here.length).flatMap((b) => wallsOf(b, LANES, 9).filter((w) => w.long > 3.5));
if (!onlyNames) {
  // The avenue: a row up one end of each building, at most eight, and on walls over 9 m one of at most five floors at the other end.
  avenue.forEach((w, i) => {
    const k = 11 + i * 7.3, first = roll(k) < 0.5, floors = floorsOf(w.b);
    rowOf(w, first ? 0.7 : w.long - 0.7, min(8, floors - 1), k, ["boxes", "tall", "slim", "boxes"][i % 4]);
    if (w.long > 9) rowOf(w, first ? w.long - 0.7 : 0.7, min(5, floors - 1), k + 31, i % 2 ? "boxes" : "tall");
    // A lit band over the ground floor, where the map has a business behind it. The corner building's own are below.
    if (w.b.here.length && w.long > 5 && w.b.id !== "w355884899" && w.b.id !== "w355891989") { const colors = colorsOf(k + 3), long = min(w.long - 2.6, 9); if (long > 2.5) board(w, w.long / 2, 4.75, [long, 0.9], "wall", { look: colors[0] === "#1a1c3c" ? "bulbs" : i % 3 ? "edge" : "plain", colors, glow: 0.9 }); }
  });
  // The lanes: as many boards as the map has businesses in the building and one more, because the map knows about half of the signs in the photos.
  const most = new Map(lanes.map((w) => [w.b.id, min(4, w.b.here.length + 1)])), walls = Map.groupBy(lanes, (w) => w.b.id);
  // A building with walls at two lanes shares them out, so each wall has some.
  lanes.forEach((w, i) => { const k = 301 + i * 5.1, id = w.b.id, rest = walls.get(id), many = Math.ceil(most.get(id) / rest.length); rest.pop(); most.set(id, most.get(id) - rowOf(w, roll(k) < 0.5 ? 0.7 : w.long - 0.7, min(many, floorsOf(w.b) - 1), k, i % 3 ? "blades" : "round")); });

  // The corner at the south end, as in the photo of 2022: a long dark band with rows of colored bulbs and a warm border, then two lit bands along the avenue.
  const corner = buildings.find((b) => b.id === "w355884899"), sides = corner.ring.map((p, i) => [p, corner.ring[(i + 1) % corner.ring.length]]), side = (p, q) => { const long = hypot(q[0] - p[0], q[1] - p[1]), way = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], out = [way[1], -way[0]]; return { b: corner, long, turn: n(((atan2(out[0], out[1]) * 180) / PI + 360) % 360, 10), at: (t, o = 0) => [p[0] + way[0] * t + out[0] * o, p[1] + way[1] * t + out[1] * o] }; };
  const long = sides.map(([p, q]) => side(p, q)).sort((p, q) => q.long - p.long), front = long[0], along = long[1];
  const dark = front.long > 12 ? 11 : front.long - 1, start = front.turn > 90 && front.turn < 200 ? front.long - dark / 2 - 0.4 : dark / 2 + 0.4;
  if (front.turn > 90 && front.turn < 220) {
    board(front, start, 4.6, [dark, 2.6], "wall", { look: "bulbs", colors: ["#1a1830", "#ffb05a"], glow: 0.8 });
    const dots = []; for (let r = 0; r < 5; r++) for (let t = 0.6; t < dark - 0.5; t += 0.42) dots.push([...spot(front.at(start - dark / 2 + t, 0.3)), n(5.05 + r * 0.42, 100)]);
    bulbs.push({ at: dots, colors: ["#ff5a4a", "#5a8cff", "#5fe08a", "#ffd35a", "#e8ecff"], size: 0.1 });
  }
  const face = [front, along].find((w) => w.turn > 60 && w.turn < 120);
  if (face) [[0.36, 8, ["#eef4ff", "#4a56ff"]], [0.76, 7, ["#241a3c", "#b06aff"]]].forEach(([t, l, colors]) => board(face, face.long * t, 4.7, [l, 1.3], "wall", { look: "edge", colors, glow: 0.95 }));
  // The corner across from it: warm lines of light along the top and the bottom of its upper floor, and around three windows.
  const across = buildings.find((b) => b.id === "w355891989"), lines = across.ring.map((p, i) => [p, across.ring[(i + 1) % across.ring.length]]).map(([p, q]) => ({ p, q, long: hypot(q[0] - p[0], q[1] - p[1]) })).filter(({ p, q }) => off([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], AVENUE[1]) < 11 && (p[0] + q[0]) / 2 < X + 12 && (p[0] !== q[0] ? (p[1] + q[1]) / 2 < Y - 80 : true));
  const step = 0.2, size = 0.11, warm = ["#ffd89a"];
  for (const { p, q, long } of lines) {
    const w = { at: (t, o) => { const way = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]; return [p[0] + way[0] * t + way[1] * o, p[1] + way[1] * t - way[0] * o]; } }, line = (...l) => strings.push({ line: l.map(([t, up]) => [...spot(w.at(t, 0.12)), up]), step, size, colors: warm });
    line([0, 4.5], [long, 4.5]); line([0, 9.2], [long, 9.2]);
    if (long > 10) for (const [t, half, a, b] of [[long * 0.2, 1.1, 5.6, 8], [long * 0.5, 1.1, 5.6, 8], [long * 0.8, 1.8, 5.4, 8.4]]) line([t - half, a], [t + half, a], [t + half, b], [t - half, b], [t - half, a]);
  }
}
// Shop windows glow in every building with a mapped business, on the walls at these streets.
const GLASS = ["#ffc983", "#ffdcae", "#ffb96a", "#ffe9cf", "#ffd092"];
for (const [i, w] of [...buildings.filter((b) => b.here.length).flatMap((b) => wallsOf(b, AVENUE, 13)), ...lanes].entries()) {
  // Seen from the street, a wall runs from left to right.
  fronts.push({ from: spot(w.at(w.long - 0.5)), to: spot(w.at(0.5)), high: 3.4, color: GLASS[floor(roll(i + 0.4) * GLASS.length)], glow: n(0.75 + roll(i + 0.6) * 0.3, 100) });
}

const nameless = boards.filter((b) => !b.name).length, lights = {
  by, sources: SOURCES, verticals: VERTICALS,
  notes: `Names: ${named.length} in the neighborhoods listed under verticals, each a shop or a place to eat, drink or go out that OpenStreetMap puts on an upper floor, on that floor and as it is mapped (base of 2026-12-28). The floor on each board holds the tags that say so: level counts from 0, addr:floor from 1. Level 1 alone is left out, because mappers use it for two floors, and so are tags that disagree. Where on its wall a name hangs, how and in what color is typical. The other ${nameless} boards are all on the avenue and its lanes, and carry no writing, only light, bands and blurred shapes: the map gives no floor for any business on the avenue itself. How many there are is estimated. On the avenue there is a row up one end of each wall, with one or two boards to an upper floor for at most eight floors, and one of at most five floors at the other end of walls over 9 m, because the 2022 photo shows rows up both edges of the street. In the lanes a building has at most one more than its mapped businesses, up to four on its walls there. That number is an estimate: the photos of 2009 and 2010 show at least as many signs, but on lanes just east of the avenue, which may not be these ones. A corner building has its boards on the avenue as well. Buildings in the lanes without a mapped business have none, and where two would touch, one is left out. The bands and bulbs of w355884899 and the lines of w355891989 follow the 2022 photo. Where the other boards hang, their colors and which are dim are typical, not recorded. Shop windows glow where the map has a business. The roof over the middle of the avenue, its stalls and the signs that stand on the pavement are left out, because the map doesn't have them.`,
  ...(fronts.length && { fronts: once(fronts) }), boards, ...(strings.length && { strings }), ...(bulbs.length && { bulbs }),
};
write(lights);
console.log(`${boards.length} boards, ${named.length} with a name (${named.join(", ")}), ${once(fronts).length} shop windows, ${strings.length} strings. Left out: ${left.join(", ") || "none"}`);
