// Gives Montpellier's recent landmarks, Antigone, the banks of the Lez, the campuses and the hospitals simple sections: the outline and height of each main roof in the city's 3D model, with one color and one kind of window.
// Their designers are living or died less than 70 years ago, so nothing more detailed is drawn. See "A building can be protected by its architect's copyright" in BUILDING.md.
//   node site/scripts/art/montpellier-recent.mjs      after montpellier-read.mjs. It writes places/fr/montpellier/buildings
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { franceGround, lambert93 } from "../../../packages/opencities/src/builder/france.mjs";
import { ANTIGONE, LEZ, NEW, OLD } from "./montpellier-list.mjs";
import { inAntigone, onLez, inside, kept, middle, outlines } from "./montpellier-read.mjs";

const PLACE = join(dirname(fileURLToPath(import.meta.url)), "../../../places/fr/montpellier"), MODEL = "https://data.montpellier3m.fr/dataset/batiments-3d-de-la-ville-et-metropole-de-montpellier";
const facts = JSON.parse(readFileSync(join(PLACE, "facts.json"), "utf8")), found = kept(), outline = outlines(), round = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
/** Leaves out corners that a straight line passes within `far` meters of. */
function straight(r, far) {
  const cut = (list) => { if (list.length < 3) return list; const [a, b] = [list[0], list.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; let top = 0, at = 0; for (let i = 1; i + 1 < list.length; i++) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6 ? Math.hypot(list[i][0] - a[0], list[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - list[i][1]) - (a[0] - list[i][0]) * (b[1] - a[1])) / l; if (d > top) [top, at] = [d, i]; } return top > far ? [...cut(list.slice(0, at + 1)).slice(0, -1), ...cut(list.slice(at))] : [a, b]; };
  return cut([...r, r[0]]).slice(0, -1);
}
/** From France's grid back to [lat, lon], around a spot nearby. */
function back([lat, lon]) { const o = lambert93(lat, lon), d = 1e-4, a = lambert93(lat + d, lon), b = lambert93(lat, lon + d), n = [(a[0] - o[0]) / d, (a[1] - o[1]) / d], e = [(b[0] - o[0]) / d, (b[1] - o[1]) / d], det = e[0] * n[1] - e[1] * n[0]; return ([x, y]) => { const u = x - o[0], v = y - o[1]; return [round(lat + (v * e[0] - u * e[1]) / det, 7), round(lon + (u * n[1] - v * n[0]) / det, 7)]; }; }

/** Meters from a spot to a straight line between two others. */
const away = ([x, y], a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };

const jobs = [...Object.entries(NEW), ...Object.entries(outline).filter(([id, r]) => !NEW[id] && !OLD[id] && inAntigone(r[0][0]) && found[id]).map(([id]) => [id, { wall: ANTIGONE.wall, windows: "separate", name: facts[id]?.name ?? "Antigone" }]),
  ...Object.entries(outline).filter(([id, r]) => !NEW[id] && !OLD[id] && onLez(r[0][0]) && found[id]).map(([id], i) => [id, { wall: LEZ.walls[i % LEZ.walls.length], windows: "separate", name: facts[id]?.name ?? "Rives du Lez", tall: 9 }])];
const d = 0.001;
mkdirSync(join(PLACE, "buildings"), { recursive: true });
let count = 0;
for (const [id, o] of jobs) {
  const rings = outline[id];
  if (!rings || !found[id]) { console.log(id, facts[id]?.name ?? "", "isn't in the city's model"); continue; }
  const p = rings.flat(), at = [0, 1].map((k) => p.reduce((t, q) => t + q[k], 0) / p.length), to = back(at), flat = rings.map((r) => r.map((q) => lambert93(...q)));
  const near = (await franceGround([Math.min(...p.map((q) => q[0])) - d, Math.min(...p.map((q) => q[1])) - d, Math.max(...p.map((q) => q[0])) + d, Math.max(...p.map((q) => q[1])) + d])), street = p.reduce((t, q) => t + near(...q), 0) / p.length;
  const roofs = found[id].flatMap((b) => b.surfaces.filter(([k, r]) => k === "Roof" && r[0]?.length > 2).map(([, r]) => ({ ring: r[0], mid: middle(r[0]), top: r[0].reduce((t, q) => t + q[2], 0) / r[0].length - street }))).filter((r) => r.top > 2 && flat.some((g) => inside(r.mid, g)) && r.ring.every((q) => flat.some((g) => inside(q, g) || g.some((a, i) => away(q, a, g[(i + 1) % g.length]) < 14))));
  const whole = roofs.reduce((t, r) => t + r.mid[2], 0), big = roofs.filter((r) => r.mid[2] >= Math.max(10, whole * 0.006)).sort((a, b) => b.mid[2] - a.mid[2]).slice(0, 60);
  // A small tower can be the highest point.
  const peak = roofs.filter((r) => r.mid[2] > 4).sort((a, b) => b.top - a.top)[0];
  if (peak && !big.includes(peak) && peak.top > Math.max(...big.map((r) => r.top)) + 0.5) big.push(peak);
  if (o.tall && !(big[0]?.top >= o.tall)) continue;
  if (!big.length) { console.log(id, "has no roof big enough"); continue; }
  const color = { wall: o.wall, windows: o.windows, ...(o.roofColor && { roofColor: o.roofColor }) }, low = Math.min(...big.filter((r) => r.mid[2] > whole * 0.03).map((r) => r.top), big[0].top);
  // The map's own outline, up to the lowest main roof, fills the gaps that small roofs leave.
  const sections = [...rings.filter((r) => r.length > 2).map((r) => ({ outline: r.map((q) => q.map((v) => round(v, 7))).slice(0, 200), top: round(Math.max(2.5, low - 0.4), 1), ...color })), ...big.map((r) => ({ outline: straight(r.ring.map(([x, y]) => [x, y]), 0.35).slice(0, 200).map(to), top: round(r.top, 1), ...color })).filter((s) => s.outline.length > 2)];
  const high = round(Math.max(...sections.map((s) => s.top)), 1);
  writeFileSync(join(PLACE, "buildings", `${id}.json`), `${JSON.stringify({ id, name: o.name ?? facts[id]?.name ?? o.campus ?? "Antigone", by: "valentinplanes", facts: { height: { value: o.height && Math.abs(o.height - high) < 2.5 ? o.height : high, source: o.height && Math.abs(o.height - high) < 2.5 ? o.source : MODEL, checked: "2026-12-27" } }, shapeSources: [MODEL], notes: "Simple sections on purpose, because the design may still be protected. Outlines and heights of the main roofs are from the city's official 3D model of 2020. The color and the kind of window are estimated from photos.", sections }, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]")}\n`);
  count++;
  if (NEW[id] && !o.campus) console.log(id, o.name ?? facts[id]?.name, `${sections.length} sections, ${high} m, map says ${facts[id]?.height ?? "nothing"}`);
}
console.log(count, "buildings");
