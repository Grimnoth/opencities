// Two landmarks of Albi whose roofs are read from IGN's laser scan: the Palais de la Berbie, home of the Musée Toulouse-Lautrec, and the Grand Théâtre des Cordeliers.
//   BY=your-github-username node site/scripts/art/albi-roofs.mjs
// Outlines from OpenStreetMap, heights and roofs from LiDAR HD and BD ORTHO (IGN, Licence Ouverte 2.0). Wall colors are estimated from openly licensed photos, which SOURCES.md lists.
import fs from "node:fs";
import { scanned } from "./scanned.mjs";

const BY = process.env.BY; if (!BY) { console.error("Set BY to your GitHub username"); process.exit(1); }
/** The Grand Théâtre in simple sections. Spots are read from IGN's aerial photo, in meters east and north of [43.92386, 2.14427]. */
function theatre(scan) {
  const o = scan.local(43.92386, 2.14427), at = (list) => list.map(([x, y]) => scan.earth([o[0] + x, o[1] + y]));
  const GLASS = "#a8482c", ROOF = "#7a4a3f", MESH = "#a08a5c", bow = [[-8.7, 24.4], [1.2, 29.4], [8.7, 22.5], [17.5, 16.2], [27.5, 11.9], [36, 9.4]];
  const sections = [
    { outline: at([[2.1, 40.6], ...[...bow].reverse()]), top: 20.2, wall: GLASS, roofColor: "#5c5a57", windows: "glass" },
    { outline: at([...bow, [-10, -43.5], [-43.7, -15]]), top: 21.4, wall: GLASS, roofColor: ROOF, windows: "glass" },
    { outline: at([[-7.5, 20.2], [20.6, -3.1], [-16.2, -38.1], [-38.1, -20]]), base: 21.2, top: 24.2, wall: "#6b4a40", roofColor: ROOF, windows: "none" },
  ];
  // The mesh hangs in front of each side in a slow curve and meets the next one in a sharp corner. It starts above the street.
  const N = [8.2, 49.5], E = [43, 13.6], S = [-11, -48.5], W = [-48, -15.8], sides = [[N, [16.2, 40], [26.2, 28.7], [35, 20], E], [E, [30, 1.2], [13.8, -18], [0, -35.6], S], [S, [-28.7, -33.1], W], [W, [-28.7, 6.2], [-10, 27.5], N]];
  for (const line of sides) for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(-0.35 * (b[1] - a[1])) / l, (0.35 * (b[0] - a[0])) / l];
    sections.push({ outline: at([a, b, [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]), base: 5, top: 25.6, wall: MESH, roofColor: MESH, windows: "none" });
  }
  return { sections, foot: 171, left: 0 };
}
const LANDMARKS = [
  // The keep and the towers are nearly blind walls of brick.
  { id: "r3243408", name: "Palais de la Berbie", box: [43.9285, 2.1412, 43.9303, 2.1442], how: { most: 90, gain: 45, wall: "#a9674e", windows: "separate", tiled: true }, blind: 24, photo: "https://commons.wikimedia.org/w/index.php?curid=83679451", said: "The windows are the site's own." },
  { id: "w266854937", name: "Grand Théâtre des Cordeliers", box: [43.9231, 2.1432, 43.9246, 2.1453], draw: theatre, photo: "https://api.panoramax.xyz/api/search?ids=4c2abaae-062d-4ec8-8dd8-1c7900714d2b", said: "The architect's design is protected, so this is a few simple sections: halls with colored glass, and flat screens for the metal mesh. How high the screens reach is estimated from the photo." },
];
for (const { id, name, box, how, blind = Infinity, draw, photo, said } of LANDMARKS) {
  const scan = await scanned(box), { sections, foot, left } = draw ? draw(scan) : scan.shape(id, how);
  for (const s of sections) if (s.top > blind) s.windows = "none";
  fs.writeFileSync(new URL(`../../../places/fr/albi/buildings/${id}.json`, import.meta.url), `${JSON.stringify({ id, name, by: BY, facts: {}, shapeSources: ["https://geoservices.ign.fr/lidarhd", `https://www.openstreetmap.org/${id[0] === "w" ? "way" : "relation"}/${id.slice(1)}`, photo],
    notes: `Made by site/scripts/art/albi-roofs.mjs. ${draw ? "Heights of the roofs are measured in IGN's laser scan, LiDAR HD, and the plan is read from IGN's aerial photo." : "Each roof is read from IGN's laser scan, LiDAR HD, and the walls stand on the outline from OpenStreetMap."} The color of the walls is estimated from an open photo. ${said}`, sections }, null, 1)}\n`);
  console.log(name, sections.length, "sections, street at", foot.toFixed(1), "m, usual error", left.toFixed(2), "m, tallest", Math.max(...sections.map((s) => s.top)));
}
