// Run once on a fresh Valencia build, before making further local changes.
// See places/es/valencia/LESSONS.md for the inputs.
import { readFileSync, writeFileSync } from "node:fs";
import { measureRoofs } from "../../packages/opencities/src/builder/cities/es-valencia.mjs";

const [extract, asc, directory, flag] = process.argv.slice(2);
if (!directory || directory.startsWith("--") || (flag && flag !== "--write")) throw new Error("Expected an OSM extract, a .asc grid and a directory of NPC02 tiles, optionally followed by --write");
const folder = "places/es/valencia/", read = (file) => JSON.parse(readFileSync(folder + file + ".json"));
const place = read("place"), scene = read("scene"), facts = read("facts");
const { changes, checks, differences } = await measureRoofs(place, scene, facts, extract, asc, directory);
checks.sort((a, b) => a - b);
console.error({ matched: changes.length, changed: changes.filter((q) => q.height !== q.before).length, controls: checks.length, medianError: checks[checks.length >> 1] });
console.log(JSON.stringify(changes));
differences.sort((a, b) => a - b);
const latest = changes.filter((r) => r.survey === 2023).length;
console.error({ latest, overlap: differences.length, medianDifference: differences[differences.length >> 1] });
if (flag === "--write") {
  const url = "https://pnoa.ign.es/pnoa-lidar/modelo-digital-de-superficie-normalizado";
  if (place.sources.some((s) => s.url === url)) throw new Error("Run on a fresh build so heights are counted only once");
  if (!changes.length || changes.length > place.counts.guessed) throw new Error("Check the extract, grid and scene");
  place.counts.guessed -= changes.length;
  place.counts.recorded += changes.length;
  place.heights = `${latest} roof heights from the 2023 PNOA laser survey and ${changes.length - latest} from 2009. Other buildings use recorded heights, floor counts or estimates from nearby buildings`;
  place.sources.splice(0, 0,
    { name: "Obra derivada de LiDAR-PNOA-cob3 2022-2025 CC BY 4.0 scne.es", license: "CC BY 4.0", url: "https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3", used: "2023 building and ground returns for roof heights" },
    { name: "Obra derivada de PNOA-LiDAR MDSn Edificaciones 2009, CC BY 4.0 scne.es", license: "CC BY 4.0", url, used: "Typical roof heights above ground on plain buildings" },
    { name: "Dirección General del Catastro, INSPIRE Buildings", license: "CC BY 4.0", url: "https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&request=GetCapabilities", used: "Cross-checks against above-ground floor counts" }
  );
  writeFileSync(folder + "scene.json", JSON.stringify(scene));
  // Match the compact list of private map IDs in this place's manifest.
  const text = JSON.stringify(place, null, 2).replace(/"private": \[[^\]]*\]/, `"private": ${JSON.stringify(place.private).replaceAll(",", ", ")}`);
  writeFileSync(folder + "place.json", text + "\n");
}
