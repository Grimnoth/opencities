// Draws the 3D models of the MDM quarter in Warsaw and puts them on the map again: both, or the ones you name.
//   node site/scripts/art/mdm-models.mjs [holiest-saviour-church constitution-candelabra]
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const W = "places/pl/warsaw/", LASER = "https://www.geoportal.gov.pl/pl/dane/numeryczny-model-pokrycia-terenu-nmpt/", COMMONS = "https://commons.wikimedia.org/wiki/File:", OUT = mkdtempSync(join(tmpdir(), "glb-"));
const MODELS = {
  "holiest-saviour-church": { building: "w30241250", name: "Church of the Holiest Saviour", notes: `Drawn by site/scripts/art/holiest-saviour-church.mjs. The plan follows OpenStreetMap, and roofs and heights follow GUGiK's open surface model of 2025. The front, windows, gables and spires are drawn by eye from openly licensed photos, such as ${COMMONS}Kościół_Najświętszego_Zbawiciela_w_Warszawie_2019.jpg. The tips of the crosses are too thin for the survey, so their height is estimated. Scaffolding, statues and carved scenes are left out.` },
  "constitution-candelabra": { building: "n1412975465", name: "Candelabra of Constitution Square", open: true, notes: `Drawn by site/scripts/art/constitution-candelabra.mjs. All three stand where OpenStreetMap has them. Their height of 22.7 m and the size of the crown follow GUGiK's open surface model of 2025. The rest is drawn by eye from openly licensed photos, such as ${COMMONS}3_Konstytucji_Square_in_Warsaw,_2021.jpg.` },
};
const place = readFileSync(`${W}place.json`, "utf8"), run = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8" }).trim();
try {
  for (const f of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(MODELS)) {
    const m = MODELS[f], glb = join(OUT, `${f}.glb`), js = `site/scripts/art/${f}.mjs`;
    const put = () => run("npm", ["run", "-s", "landmark", "--", W.slice(0, -1), glb, "--building", m.building, "--name", m.name, "--by", "pablo-mano", "--at", run("node", [js, "--at"]), "--license", "ODbL-1.0", "--source", LASER, "--notes", m.notes, ...(m.open ? ["--open"] : [])]);
    run("node", [js, glb]); console.log(put());
    // The far version comes from a plainer drawing, which the command makes last. The close-up files stay as they were.
    const id = JSON.parse(readFileSync(`${W}scene.json`, "utf8")).models.find((q) => q.id === m.building).name, near = [`${id}.bin`, `${id}-small.bin`];
    for (const n of near) copyFileSync(`${W}near/${n}`, join(OUT, n));
    run("node", [js, glb, "--light"]); put();
    for (const n of near) copyFileSync(join(OUT, n), `${W}near/${n}`);
  }
  // The command writes place.json again in another layout and adds each source once more, so the file goes back to how it was.
} finally { writeFileSync(`${W}place.json`, place); }
