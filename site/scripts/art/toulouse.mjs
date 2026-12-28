// Shapes Toulouse's landmarks from IGN's laser scan (LiDAR HD): the Capitole, the dome of La Grave, the Augustins, Les Abattoirs, the Halle aux Grains, Saint-Aubin, Matabiau station and 20 churches.
//   node site/scripts/art/toulouse.mjs [name]
// Roofs and heights are measured. Fronts, windows and colors are estimated from openly licensed photos on Wikimedia Commons, which each file names.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { round, scanned } from "./scanned.mjs";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "../../../places/fr/toulouse/buildings"), BY = process.env.BY ?? "your-github-username", only = process.argv[2];
const SCAN = "https://www.data.gouv.fr/datasets/mns-lidar-hd", ORTHO = "https://geoservices.ign.fr/bdortho";
const BRICK = "#b8704f", ROSE = "#c08163", BLOND = "#c9a37c", STONE = "#e2d6be", LIME = "#d9cdb3", TILE = "#b5714f", SLATE = "#5f656b", GLASS = "#54707f";
const MEASURED = "Heights and roofs were measured in IGN's laser scan.", GUESS = "Wall colors, windows and ornaments are estimated from photos.";
mkdirSync(OUT, { recursive: true });
const save = (id, name, sections, sources, notes) => { writeFileSync(join(OUT, `${id}.json`), `${JSON.stringify({ id, name, by: BY, shapeSources: [SCAN, ORTHO, ...sources], notes, sections }, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]")}\n`); console.log(id, name, `${sections.length} sections, up to ${Math.max(...sections.map((s) => s.top))} m`); };

/** A front to draw on: `u` runs along it from the left as seen from outside, and `d` outward. */
function front(s, a, b, sections) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], out = [t[1], -t[0]], at = (u, d) => [a[0] + t[0] * u + out[0] * d, a[1] + t[1] * u + out[1] * d];
  const f = {
    long, at,
    block(u0, u1, base, top, d0, d1, wall, more = {}) { sections.push({ outline: [at(u0, d0), at(u1, d0), at(u1, d1), at(u0, d1)].map(s.earth), ...(base > 0.05 && { base: round(base) }), top: round(top), wall, roofColor: wall, windows: "none", ...more }); },
    /** A window with a stone frame, and a flat arch over it. */
    window(u, w, y0, y1, d, { frame = STONE, pane = GLASS, arch = false } = {}) {
      f.block(u - w / 2 - 0.3, u + w / 2 + 0.3, y0 - 0.2, y1 + 0.35, d - 0.1, d + 0.12, frame);
      f.block(u - w / 2, u + w / 2, y0, y1, d, d + 0.2, pane, { windows: "glass" });
      if (arch) f.block(u - w * 0.36, u + w * 0.36, y1 + 0.3, y1 + 0.75, d - 0.1, d + 0.14, frame);
    },
    /** A round arch filled with glass, made of steps. */
    arch(u, w, y0, y1, d, pane = GLASS, n = 5) { const r = w / 2; f.block(u - r, u + r, y0, y1 - r, d, d + 0.2, pane, { windows: "glass" }); for (let i = 0; i < n; i++) { const h = Math.sqrt(1 - ((i + 0.5) / n) ** 2) * r; f.block(u - h, u + h, y1 - r + (i / n) * r, y1 - r + ((i + 1) / n) * r, d, d + 0.2, pane); } },
    /** A triangle of stone or brick, in layers. */
    gable(u, w, y0, y1, d0, d1, wall, n = 8) { for (let i = 0; i < n; i++) { const h = (w / 2) * (1 - (i + 0.5) / n); f.block(u - h, u + h, y0 + ((y1 - y0) * i) / n, y0 + ((y1 - y0) * (i + 1)) / n, d0, d1, wall); } },
  };
  return f;
}
/** Every roof color that isn't slate or a pale deck becomes the same clay. */
const paint = (list, wall, roof = TILE) => list.map((q) => ({ ...q, wall, roofColor: ["#6d7176", "#b3afa5"].includes(q.roofColor) && roof === TILE ? q.roofColor : roof }));

/** A box of [south, west, north, east] around something on OpenStreetMap. */
async function boxOf(id) { const r = await fetch(`https://api.openstreetmap.org/api/0.6/${id[0] === "w" ? "way" : "relation"}/${id.slice(1)}/full.json`, { headers: { "User-Agent": "opencities-builder" } }).then((q) => q.json()), n = r.elements.filter((e) => e.type === "node"), a = n.map((q) => q.lat), o = n.map((q) => q.lon), m = 0.00025; return [Math.min(...a) - m, Math.min(...o) - m, Math.max(...a) + m, Math.max(...o) + m]; }
/** Every church: its measured roofs, with tall arched windows and buttresses on each wall that stands free in the scan. */
const CHURCHES = { w260990993: ["Église Sainte-Thérèse-de-l'Enfant-Jésus"], w64849689: ["Église Saint-François-d'Assise"], w23315210: ["Église Notre-Dame de la Dalbade", { y: [0.4, 0.8] }], w60535162: ["Église Notre-Dame-du-Taur"], w36707791: ["Église Saint-Jérôme", { wall: ROSE }], w28132042: ["Église Saint-Nicolas"], r11381438: ["Église Saint-Pierre des Chartreux", { wall: ROSE }], w46661963: ["Auditorium Saint-Pierre des Cuisines"], w70540645: ["Chapelle Notre-Dame-de-Nazareth"], w70540654: ["Église du Gésu", { y: [0.35, 0.8] }], w60544436: ["Chapelle des Carmélites"], w38652837: ["Chapelle Sainte-Anne", { wall: ROSE }], w74996396: ["Église Saint-Joseph"], w133909123: ["Église Saint-Exupère", { wall: ROSE }], w63570737: ["Église Saint-François-Xavier"], w76331248: ["Église Saint-François-de-Paule"], w36706997: ["Chapelle Saint-Jean-Baptiste", { wall: ROSE }], w46711884: ["Ruines de l'église des Cordeliers"], w76329830: ["Église Saint-Vincent-de-Paul"], w76328696: ["Église de l'Immaculée-Conception"] };
async function church(id, name, { wall = BRICK, w = 1.5, y: [lo, hi] = [0.42, 0.8], pitch = 6, deep = 1 } = {}) {
  const s = await scanned(await boxOf(id)), ring = s.ringOf(id), foot = s.footOf(ring), all = s.shape(id, { most: 60, gain: 25, wall }).sections.map((q) => ({ ...q, wall, roofColor: TILE, windows: "none" })), left = ring.reduce((t, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return t + x * b - a * y; }, 0) > 0, line = left ? ring : [...ring].reverse(), up = (p) => s.heightAt(p) - foot;
  // Corners that hardly turn don't end a wall.
  const corners = line.filter((p, i) => { const a = line.at(i - 1), b = line[(i + 1) % line.length], u = Math.atan2(p[1] - a[1], p[0] - a[0]), v = Math.atan2(b[1] - p[1], b[0] - p[0]); return Math.abs(Math.sin(v - u)) > 0.12 || Math.cos(v - u) < 0; });
  let walls = 0; for (const [i, a] of corners.entries()) { const b = corners[(i + 1) % corners.length], f = front(s, a, b, all); if (f.long < 3.6) continue; const n = Math.max(1, Math.floor(f.long / pitch)), step = f.long / n; let free = 0;
    for (let j = 0; j < n; j++) { const u = step * (j + 0.5), eave = [1, 1.5, 2.2].map((d) => up(f.at(u, -d))).sort((p, q) => p - q)[1], next = Math.max(up(f.at(u, 2)), up(f.at(u, 3.5))); if (!(eave > 5.5) || next > eave * lo) continue; free++; const y0 = eave * lo, y1 = Math.min(eave - 1.3, eave * hi), wide = Math.min(w, step * 0.45); f.block(u - wide / 2 - 0.3, u + wide / 2 + 0.3, y0 - 0.3, y1 - wide * 0.2, -0.1, 0.1, STONE); f.arch(u, wide, y0, y1, 0, GLASS, 4); f.block(u - step / 2, u + step / 2, eave - 0.6, eave - 0.15, -0.1, 0.35, STONE); if (j && n > 1) f.block(u - step / 2 - 0.5, u - step / 2 + 0.5, 0, eave * 0.84, -0.1, deep, wall); }
    walls += free > 0; }
  save(id, name, all, [], `${MEASURED} Tall windows and buttresses are spaced evenly along the walls that stand free, and are estimated from photos, as the colors are.`); console.log("  ", walls, "free walls");
}

const WORK = {
  async capitole() {
    const s = await scanned([43.6036, 1.4434, 43.6052, 1.4451]), id = "r367073", { sections } = s.shape(id, { most: 90, gain: 40, wall: BRICK });
    // One long section cut straight across the hollow in the back wall. It follows the outline there instead, so the back's own front isn't hidden.
    { const at = [43.6044383, 1.4439354], kx = 111320 * Math.cos((at[0] * Math.PI) / 180), c = Math.cos(0.15464), n = Math.sin(0.15464), to = ([la, lo]) => { const x = (lo - at[1]) * kx, y = (la - at[0]) * 111320; return [x * c + y * n, y * c - x * n]; }, back = ([x, y]) => [+(at[0] + (x * n + y * c) / 111320).toFixed(7), +(at[1] + (x * c - y * n) / kx).toFixed(7)];
      const HOLLOW = [[51.2, -21.6], [51, -11.7], [51.4, -11.5], [51.4, 2.2], [50.9, 2.4], [50.7, 21.1], [52.5, 23.3]];
      for (const q of sections) { const p = q.outline.map(to), i = p.findIndex(([x, y], j) => { const [u, v] = p[(j + 1) % p.length]; return x > 51 && u > 51 && Math.abs(v - y) > 40; }); if (i < 0) continue; const up = p[(i + 1) % p.length][1] > p[i][1], low = up ? p[i] : p[(i + 1) % p.length]; low[0] = Math.min(low[0], 51.2); q.outline = p.flatMap((v, j) => (j === i ? [v, ...(up ? HOLLOW : [...HOLLOW].reverse())] : [v])).map(back); } }
    const all = sections.map((q) => ({ ...q, wall: BRICK, roofColor: TILE }));
    save(id, "Capitole", all, [], `${MEASURED} The front on the square is a model of its own, in models/facade-du-capitole.json. ${GUESS}`);
  },
  async churches() { const list = Object.entries(CHURCHES), next = async () => { for (let q; (q = list.shift()); ) await church(q[0], ...q[1]).catch((e) => console.log(q[1][0], e.message)); }; await Promise.all([next(), next(), next(), next()]); },
};
for (const [name, make] of Object.entries(WORK)) if (!only || only === name) await make();
