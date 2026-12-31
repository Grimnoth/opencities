// Imports and adapts handcrafted 3D monument GLBs (CC BY 4.0) from
// https://github.com/diegoctal/vuela-santander-mapas into places/es/santander/
// Attribution: Modelos 3D de Vuela Santander (vuelasantander.es) (CC BY 4.0)
//   · © colaboradores de OpenStreetMap (ODbL 1.0) · IGN MDT05/MDT25/PNOA (CC-BY 4.0 scne.es)
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { checkModel, lowestOf, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, moved, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";

const FOLDER = "places/es/santander";
const VUELA = ".cache/vuela-repo";
const OFFSETS = JSON.parse(readFileSync(".cache/vuela-terrain-offsets.json", "utf8"));
const LM = JSON.parse(readFileSync(`${VUELA}/data/landmarks.geojson`, "utf8"));

// Mapping from Vuela landmark id -> OpenCities target configuration.
// Skipped intentionally:
//   - pctcan_bisalia, pctcan_salia: outside 4.5 km map reach & commercial logos
//   - los_raqueros: third-party sculpture called out in Vuela LICENSE
//   - centro_botin, palacio_festivales, palacio_deportes, estadio_sardinero, estacion_maritima, dique_gamazo:
//     recent architecture, so the map shows plain shapes from OpenStreetMap outlines instead
// The map leaves out the lettering of hotel_chiqui, gran_hotel_sardinero, balneario_magdalena, maremondo (and its mural)
// and banco_santander, and scales faro_cabo_mayor to its published 30 m on the plateau. Import them again only with those changes.
//   - neptuno_nino: third-party sculpture called out in Vuela LICENSE
//   - hospital_valdecilla: keep our richer 14-building Valdecilla ensemble (5 towers/wings + 9 historic 1929 pavilions)
const PLAN = [
  { vid: "grua_de_piedra", id: "grua-de-piedra", mode: "terrain" },
  { vid: "palacio_magdalena", id: "palacio-de-la-magdalena", mode: "terrain" },
  { vid: "gran_casino_sardinero", id: "gran-casino-sardinero", mode: "terrain" },
  { vid: "isla_mouro_faro", id: "mouro-island-lighthouse", mode: "abs" },
  { vid: "faro_cabo_mayor", id: "cabo-mayor-lighthouse", mode: "abs" },
  { vid: "catedral_santander", id: "santander-cathedral", mode: "custom", yAbs: 11.5 },
  { vid: "banco_santander", id: "faro-santander", mode: "terrain" },
  { vid: "ayuntamiento_santander", id: "ayuntamiento-de-santander", mode: "terrain" },
  { vid: "hotel_real", id: "eurostars-hotel-real", mode: "terrain" },
  { vid: "palacete_embarcadero", id: "palacete-del-embarcadero", mode: "terrain" },
  { vid: "club_maritimo", id: "real-club-maritimo-de-santander", mode: "abs" },
  { vid: "jardines_piquio", id: "mirador-de-los-jardines-de-piquio", mode: "terrain" },
  { vid: "funicular_rio_pila", id: "funicular-y-mirador-del-rio-de-la-pila", mode: "custom", yAbs: 37.5 },
  { vid: "gran_hotel_sardinero", id: "gran-hotel-sardinero", mode: "terrain" },
  { vid: "hotel_rhin", id: "hotel-rhin", name: "Hotel Rhin", building: "w802897469", drop: ["avenida-de-la-reina-victoria-frente-5"], mode: "terrain" },
  { vid: "balneario_magdalena", id: "balneario-de-la-magdalena", mode: "abs" },
  { vid: "maremondo_rhin", id: "maremondo", mode: "abs" },
  { vid: "plaza_toros", id: "plaza-de-toros-de-santander", mode: "terrain" },
  { vid: "edificio_correos", id: "delegacion-de-correos-en-santander", mode: "terrain" },
  { vid: "mercado_esperanza", id: "mercado-de-la-esperanza", mode: "terrain" },
  { vid: "hotel_chiqui", id: "hotel-chiqui", mode: "terrain" },
  { vid: "faro_la_cerda", id: "faro-de-la-punta-de-la-cerda", mode: "abs" },
  {
    vid: "plaza_porticada",
    id: "plaza-porticada",
    name: "Plaza Porticada",
    building: "w705232935",
    drop: [
      "delegacion-de-hacienda-en-santander",
      "delegacion-del-gobierno-en-cantabria",
      "delegacion-del-ministerio-de-defensa-en-cantabria",
      "plaza-porticada-norte-antigua-sede-caja-cantabria",
      "monumento-a-pedro-velarde",
    ],
    mode: "terrain",
  },
  { vid: "biblioteca_menendez_pelayo", id: "biblioteca-de-menendez-pelayo", mode: "terrain" },
  {
    vid: "estacion_ferrocarril",
    id: "estacion-de-ferrocarril-de-santander",
    drop: [
      "marquesina-de-la-estacion-de-ferrocarril-de-santander",
      "gran-nave-de-andenes-estacion-de-santander",
    ],
    mode: "terrain",
  },
  { vid: "iglesia_santa_lucia", id: "iglesia-de-santa-lucia", mode: "terrain" },
  { vid: "caballerizas_magdalena", id: "caballerizas-reales-de-la-magdalena", mode: "terrain" },
  { vid: "carabelas_magdalena", id: "museo-el-hombre-y-la-mar-carabelas-de-vital-alsar", mode: "terrain" },
  { vid: "monumento_pereda", id: "monumento-a-jose-maria-de-pereda", mode: "terrain" },
  { vid: "iglesia_san_roque", id: "iglesia-de-san-roque", mode: "terrain" },
  { vid: "templete_pereda", id: "templete-de-los-jardines-de-pereda", mode: "terrain" },
  { vid: "mercado_del_este", id: "mercado-del-este", mode: "terrain" },
  {
    vid: "minizoo_magdalena",
    id: "minizoo-de-la-magdalena",
    name: "Minizoo de La Magdalena",
    building: "r18528815",
    mode: "terrain",
  },
  {
    vid: "roca_camello",
    id: "roca-del-camello",
    name: "Roca del Camello",
    building: "n6797089292",
    mode: "custom",
    yAbs: 1.8,
  },
  {
    vid: "salesianos_santander",
    id: "colegio-salesianos-e-iglesia-de-maria-auxiliadora",
    drop: ["salesport"],
    mode: "terrain",
  },
];

const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const place = json(join(FOLDER, "place.json"));
let scene = json(join(FOLDER, "scene.json"));
const facts = existsSync(join(FOLDER, "facts.json")) ? json(join(FOLDER, "facts.json")) : {};

const [cLat, cLon] = place.center;
const kx = 111320 * Math.cos((cLat * Math.PI) / 180);
const ky = 111320;
const toEN = ([lat, lon]) => [(lon - cLon) * kx, (lat - cLat) * ky];
const gRaw = groundFrom(scene.hills);
const gAt = (e, n) => gRaw([e * 2, n * 2]) + (scene.hills.low ?? 0);

const bboxOf = (pos) => {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  return { minX, maxX, minY, maxY, minZ, maxZ };
};

// Stretches ONLY the bottom skirt ring (vertices within 0.20m of minY) down to targetMinY
// so sloped cliffs/streets never reveal a gap underneath the foundation.
function anchorSkirt(soup, targetMinY) {
  const b = bboxOf(soup.position);
  if (b.minY <= targetMinY) return soup;
  const pos = [...soup.position];
  const cutoff = b.minY + 0.2;
  for (let i = 1; i < pos.length; i += 3) {
    if (pos[i] <= cutoff) pos[i] = targetMinY;
  }
  return { ...soup, position: pos };
}

function removeOldModel(modelId) {
  const mp = join(FOLDER, "models", `${modelId}.json`);
  let meta = null;
  if (existsSync(mp)) {
    meta = json(mp);
    rmSync(mp, { force: true });
  }
  rmSync(join(FOLDER, "near", `${modelId}.bin`), { force: true });
  rmSync(join(FOLDER, "near", `${modelId}-small.bin`), { force: true });
  scene.models = (scene.models ?? []).filter((m) => m.name !== modelId);
  return meta;
}

const outlines = outlinesOf(scene);
const force = process.argv.includes("--force");
let imported = 0;
let droppedCount = 0;

for (const item of PLAN) {
  const feat = LM.features.find((f) => f.properties.id === item.vid);
  if (!feat) throw new Error(`Missing Vuela landmark: ${item.vid}`);
  const p = feat.properties;
  const [lon, lat] = feat.geometry.coordinates;
  const at = [Math.round(lat * 1e6) / 1e6, Math.round(lon * 1e6) / 1e6];
  const [e, n] = toEN(at);
  const ocG = gAt(e, n);
  const off = OFFSETS[item.vid];

  // Collect metadata from existing model (if upgrading) and dropped composite models
  const existingPath = join(FOLDER, "models", `${item.id}.json`);
  const existing = existsSync(existingPath) ? json(existingPath) : null;
  const droppedMetas = (item.drop ?? []).map((did) => {
    const m = removeOldModel(did);
    if (m) droppedCount++;
    return m;
  }).filter(Boolean);

  // Fast resume: if already imported from Vuela and near/*.bin exists, just re-attach to scene.json
  if (
    !force &&
    existing &&
    existing.license === "CC-BY-4.0" &&
    (existing.source ?? "").startsWith("https://github.com/diegoctal/vuela-santander-mapas/") &&
    existsSync(join(FOLDER, "near", `${item.id}.bin`))
  ) {
    scene.models = (scene.models ?? []).filter((m) => m.name !== item.id);
    scene = addToScene(scene, existing, place.center);
    if (!existing.building.startsWith("n_")) {
      facts[existing.building] = { ...(facts[existing.building] ?? {}), name: existing.name };
    }
    imported++;
    console.log(`[${String(imported).padStart(2)}/${PLAN.length}] ${item.id.padEnd(46)} (cached Vuela import re-attached)`);
    continue;
  }

  // Merge replaces & building ID cleanly
  const building = item.building ?? existing?.building ?? `n_vuela_${item.vid}`;
  const repSet = new Set([...(existing?.replaces ?? [])]);
  for (const dm of droppedMetas) {
    if (dm.building && !dm.building.startsWith("n_")) repSet.add(dm.building);
    for (const r of dm.replaces ?? []) repSet.add(r);
  }
  // Remove self from replaces
  repSet.delete(building);
  const replaces = [...repSet];

  // Determine vertical offset dy relative to OpenCities ground ocG
  let dy = 0;
  if (item.mode === "abs") {
    dy = p.base_alt_m - ocG;
  } else if (item.mode === "custom") {
    dy = item.yAbs - ocG;
  } else {
    // Inland terrain-relative: preserve Vuela's intentional internal Y-offset (vAlt - vTerr)
    dy = off.internalOffset;
  }

  // Load high-detail GLB (or single GLB) and optional low-poly plain GLB
  const hiRel = p.model_hi && existsSync(join(VUELA, p.model_hi)) ? p.model_hi : p.model;
  const loRel = p.model && existsSync(join(VUELA, p.model)) ? p.model : hiRel;
  const turn = -(p.rotation_y_deg ?? 0);

  const { soup: rawHi, ...hiPics } = await readGlb(readFileSync(join(VUELA, hiRel)));
  const turnedHi = moved(rawHi, { turn });
  const boxHi = bboxOf(turnedHi.position);

  // Sample OpenCities ground across 5x5 footprint grid to guarantee ZERO floating corners
  let gMin = ocG, gMax = ocG;
  for (let ix = 0; ix <= 4; ix++) {
    for (let iz = 0; iz <= 4; iz++) {
      const lx = boxHi.minX + ((boxHi.maxX - boxHi.minX) * ix) / 4;
      const lz = boxHi.minZ + ((boxHi.maxZ - boxHi.minZ) * iz) / 4;
      const gg = gAt(e + lx, n - lz);
      if (gg < gMin) gMin = gg;
      if (gg > gMax) gMax = gg;
    }
  }

  let sHi = moved(turnedHi, { by: [0, dy, 0] });
  const requiredMinY = gMin - ocG - 1.6;
  const preMinY = bboxOf(sHi.position).minY;
  const extended = preMinY > requiredMinY;
  if (extended) sHi = anchorSkirt(sHi, requiredMinY);

  let sLo;
  if (loRel !== hiRel) {
    const { soup: rawLo } = await readGlb(readFileSync(join(VUELA, loRel)));
    sLo = moved(moved(rawLo, { turn }), { by: [0, dy, 0] });
    if (extended) sLo = anchorSkirt(sLo, requiredMinY);
  } else {
    sLo = sHi;
  }

  const { corners, faces } = await lightShape(sLo);
  const name = item.name ?? existing?.name ?? p.name;
  const sourceUrl = `https://github.com/diegoctal/vuela-santander-mapas/blob/main/${hiRel}`;
  const model = {
    id: item.id,
    name,
    building,
    by: "diegoctal",
    at,
    source: sourceUrl,
    license: "CC-BY-4.0",
    near: true,
    terrainFit: true,
    replaces,
    notes: `Adapted from Vuela Santander 3D monument (${hiRel}, CC BY 4.0) by diegoctal/vuela-santander-mapas (vuelasantander.es), based on OpenStreetMap (ODbL) and IGN PNOA/MDT05 (CC-BY 4.0 scne.es).`,
    corners,
    faces,
  };

  if (!outlines.has(building)) outlines.set(building, []);
  const bad = checkModel(model, `${item.id}.json`, {
    center: place.center,
    reach: scene.reach,
    outlines,
    low: lowestOf(scene.hills),
  });
  if (bad.length) {
    console.error(`CHECK FAILED for ${item.id}:\n  ${bad.join("\n  ")}`);
    process.exit(1);
  }

  const { full, small, faces: nearFaces } = await packNear(sHi, hiPics);
  for (const dir of ["models", "near"]) mkdirSync(join(FOLDER, dir), { recursive: true });
  writeFileSync(join(FOLDER, "near", `${item.id}.bin`), full);
  writeFileSync(join(FOLDER, "near", `${item.id}-small.bin`), small);
  saveModel(FOLDER, model);

  // Remove old scene.models entry with same id before addToScene so no duplicates remain
  scene.models = (scene.models ?? []).filter((m) => m.name !== item.id);
  scene = addToScene(scene, model, place.center);

  // Update facts name if building exists in scene or facts
  if (!building.startsWith("n_vuela_")) {
    facts[building] = { ...(facts[building] ?? {}), name };
  }

  imported++;
  const finalBox = bboxOf(sHi.position);
  const farTris = faces.reduce((a, r) => a + (r.length - 2) / 3, 0);
  console.log(
    `[${String(imported).padStart(2)}/${PLAN.length}] ${item.id.padEnd(46)} dy=${dy.toFixed(1).padStart(6)} minY=${finalBox.minY.toFixed(1).padStart(6)} (gMin-ocG=${(gMin - ocG).toFixed(1).padStart(6)})${extended ? " SKIRT" : "      "} far=${String(farTris).padStart(4)} near=${String(nearFaces).padStart(5)} (${Math.round(full.length / 1024)}KB)`
  );
}

// Add Vuela Santander attribution source cleanly to place.json
const vuelaSourceUrl = "https://github.com/diegoctal/vuela-santander-mapas";
if (!place.sources.some((s) => s.url === vuelaSourceUrl)) {
  place.sources.push({
    name: "Vuela Santander (diegoctal/vuela-santander-mapas)",
    license: "CC-BY-4.0",
    url: vuelaSourceUrl,
    used: "Handcrafted 3D monument models (CC BY 4.0) and PNOA/MDT05 building roof & gallery metadata (ODbL / IGN CC-BY 4.0 scne.es)",
  });
}

writeFileSync(join(FOLDER, "place.json"), `${JSON.stringify(place, null, 2)}\n`);
writeFileSync(join(FOLDER, "facts.json"), `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
writeFileSync(join(FOLDER, "scene.json"), JSON.stringify(scene));

console.log(`\nDONE: imported ${imported} Vuela Santander landmarks, removed ${droppedCount} superseded composite models.`);
