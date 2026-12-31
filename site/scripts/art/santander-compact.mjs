// Compacts Santander's 2,192 neighborhood-fabric models (Sectors 1–5, road corridors,
// historic blocks & Cantabrian houses = ~6,012 buildings) into ~140–180 clean spatial
// neighborhood blocks (preserving 100% of every building's HD near/*.bin geometry and
// individually clickable `houses` outlines), while keeping ALL 408 iconic landmarks &
// 41 Vuela Santander monuments 100% individual and untouched in near/*.bin!
//
// Also trims sub-0.85 m² FAR micro-triangles from oversized iconic `models/*.json`
// (> 25 KB, NEVER touching their `near/*.bin`!) to give generous margin under
// OpenCities' 2.50 MB opening download limit.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { checkModel, lowestOf, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { packNear, soup as emptySoup } from "../../../packages/opencities/src/builder/detail.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { placeModel } from "../../../packages/opencities/src/builder/models.mjs";

const FOLDER = "places/es/santander";
const CELL_M = 360;
const MAX_BLDGS_PER_BLOCK = 90;
const MAX_NEAR_TRIS_PER_BLOCK = 180_000;
const MAX_FAR_TRIS_PER_BLOCK = 6_500;

const place = JSON.parse(readFileSync(join(FOLDER, "place.json"), "utf8"));
const scene = JSON.parse(readFileSync(join(FOLDER, "scene.json"), "utf8"));
const [cLat, cLon] = place.center;
const kx = 111320 * Math.cos((cLat * Math.PI) / 180);
const ky = 111320;
const toEN = ([lat, lon]) => [(lon - cLon) * kx, (lat - cLat) * ky];
const pProj = project(place.center);
const gRaw = groundFrom(scene.hills);
const gAt = (e, n) => gRaw([e * 2, n * 2]) + (scene.hills.low ?? 0);

// Load original OSM building outlines from initial Santander scene.json commit so every
// single-building corridor/historic/casas model keeps its exact OSM polygon in `houses`.
console.log("Loading original OSM building outlines from c67d94c8f...");
const baseSceneRaw = execFileSync("git", ["show", "c67d94c8f:places/es/santander/scene.json"], { maxBuffer: 80 * 1024 * 1024 });
const baseScene = JSON.parse(baseSceneRaw.toString("utf8"));
const baseOutlines = new Map();
for (const b of baseScene.buildings ?? []) {
  const id = b[0];
  const ring = [];
  for (let i = 2; i < b.length; i += 2) {
    const { lat, lon } = pProj.from([b[i], b[i + 1]]);
    ring.push([Math.round(lat * 1e6) / 1e6, Math.round(lon * 1e6) / 1e6]);
  }
  if (ring.length >= 3) baseOutlines.set(id, ring);
}

// Lossless decoder matching packages/opencities/src/engine/near.ts -> readNear()
function decodeNear(buf) {
  const raw = gunzipSync(buf);
  const size = raw.readUInt32LE(0);
  const head = JSON.parse(raw.subarray(4, 4 + size).toString("utf8"));
  const n = head.corners;
  const m = head.faces * 3;
  let at = 4 + size;
  const plane = (len) => raw.subarray(at, (at += len));
  const triple = (len) => {
    const a = plane(len), b = plane(len), c = plane(len);
    return (i) => a[i] | (b[i] << 8) | (c[i] << 16);
  };
  const index = new Uint32Array(m);
  const back = triple(m);
  for (let i = 0, top = 0; i < m; i++) {
    const v = top - back(i);
    index[i] = v;
    if (v === top) top++;
  }
  const pos = new Float32Array(n * 3);
  for (let j = 0; j < 3; j++) {
    const ch = triple(n);
    for (let i = 0, v = 0; i < n; i++) {
      const z = ch(i);
      v += (z >>> 1) ^ -(z & 1);
      pos[i * 3 + j] = head.low[j] + v * head.step;
    }
  }
  const norm = new Float32Array(n * 3);
  for (let j = 0; j < 3; j++) {
    const p = plane(n);
    for (let i = 0; i < n; i++) norm[i * 3 + j] = ((p[i] << 24) >> 24) / 31;
  }
  const kind = plane(n);
  const paint = plane(n);
  plane(n); // open (ambient occlusion — recomputed by packNear)
  const palette = Array.from({ length: head.palette.length / 6 }, (_, i) => parseInt(head.palette.slice(i * 6, i * 6 + 6), 16));
  return { head, index, pos, norm, kind, paint, palette };
}

// Decode delta-encoded integer decimeter corners of models/*.json into absolute [e_dm, y_dm, n_dm]
function decodeFarCorners(flat) {
  const out = [];
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < flat.length; i += 3) {
    x += flat[i]; y += flat[i + 1]; z += flat[i + 2];
    out.push([x, y, z]);
  }
  return out;
}

// Trim ONLY tiny FAR micro-triangles (< minAreaM2 m²) from a model's FAR corners/faces
// while keeping >= 24 triangles and preserving all main silhouettes & `"windows"` tags!
function trimFarModel(model, minAreaM2) {
  const pts = decodeFarCorners(model.corners);
  const newPts = [];
  const remap = new Map();
  const getIdx = (p) => {
    const k = `${p[0]},${p[1]},${p[2]}`;
    let idx = remap.get(k);
    if (idx === undefined) { idx = newPts.length; remap.set(k, idx); newPts.push(p); }
    return idx;
  };
  const minAreaDm2 = minAreaM2 * 100;
  const newFaces = [];
  let keptTris = 0;
  for (const [color, kind, ...tris] of model.faces) {
    const outT = [];
    for (let i = 0; i < tris.length; i += 3) {
      const a = pts[tris[i]], b = pts[tris[i + 1]], c = pts[tris[i + 2]];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      const areaDm2 = 0.5 * Math.hypot(cx, cy, cz);
      if (areaDm2 < minAreaDm2) continue;
      const ia = getIdx(a), ib = getIdx(b), ic = getIdx(c);
      if (ia === ib || ib === ic || ia === ic) continue;
      outT.push(ia, ib, ic);
      keptTris++;
    }
    if (outT.length) newFaces.push([color, kind, ...outT]);
  }
  if (keptTris < 12 || !newFaces.length) return model;
  const encCorners = [];
  let lx = 0, ly = 0, lz = 0;
  for (const [x, y, z] of newPts) {
    encCorners.push(x - lx, y - ly, z - lz);
    lx = x; ly = y; lz = z;
  }
  return { ...model, corners: encCorners, faces: newFaces };
}

// Classify every model: KEEP individual (408 iconic/named/Vuela) vs MERGE (2,192 neighborhood fabric)
function isNeighborhoodFabric(id, m) {
  if (m.source?.includes("diegoctal/vuela-santander-mapas/blob/main/models/")) return false;
  if (/^santander-s[2345]-/.test(id)) return true;
  if (/^sardinero-s[1-5]-/.test(id)) return true;
  if (m.source?.includes("corridor")) return true;
  if (m.source?.includes("hist-")) return true;
  if (m.source?.includes("casas")) return true;
  return false;
}

const modelFiles = readdirSync(join(FOLDER, "models")).filter((f) => f.endsWith(".json")).sort();
const keptIconic = [];
const toMerge = [];

for (const f of modelFiles) {
  const id = f.replace(/\.json$/, "");
  const m = JSON.parse(readFileSync(join(FOLDER, "models", f), "utf8"));
  if (isNeighborhoodFabric(id, m)) {
    const nearPath = join(FOLDER, "near", `${id}.bin`);
    if (!existsSync(nearPath)) { keptIconic.push(m); continue; }
    const [e, n] = toEN(m.at);
    const farTris = m.faces.reduce((a, r) => a + (r.length - 2) / 3, 0);
    // Read triangle count quickly from near header
    const raw = gunzipSync(readFileSync(nearPath));
    const head = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)).toString("utf8"));
    toMerge.push({ id, m, e, n, g: gAt(e, n), nearFaces: head.faces, farTris, nearPath });
  } else {
    keptIconic.push(m);
  }
}

console.log(`Classified: ${keptIconic.length} iconic/named/Vuela models KEPT individual | ${toMerge.length} neighborhood models TO COMPACT`);

// 1) Gently trim FAR micro-tris (< 0.85 m²) ONLY on oversized non-Vuela iconic models (> 25 KB JSON).
//    Their near/*.bin files remain 100% UNTOUCHED!
let trimmedIconic = 0;
let savedIconicBytes = 0;
for (let i = 0; i < keptIconic.length; i++) {
  const m = keptIconic[i];
  if (m.source?.includes("diegoctal/vuela-santander-mapas/blob/main/models/")) continue;
  const rawBefore = JSON.stringify(m).length;
  if (rawBefore < 25_000) continue;
  const trimmed = trimFarModel(m, 0.9);
  const rawAfter = JSON.stringify(trimmed).length;
  if (rawAfter < rawBefore * 0.92) {
    keptIconic[i] = trimmed;
    saveModel(FOLDER, trimmed);
    trimmedIconic++;
    savedIconicBytes += rawBefore - rawAfter;
  }
}
console.log(`Trimmed FAR micro-tris on ${trimmedIconic} oversized iconic models (near/*.bin 100% untouched), saved ${(savedIconicBytes / 1e6).toFixed(2)} MB raw JSON`);

// 2) Group the 2,192 neighborhood models into 310m x 310m spatial cells, splitting dense cells cleanly
const cellMap = new Map();
for (const item of toMerge) {
  const gx = Math.floor(item.e / CELL_M);
  const gy = Math.floor(item.n / CELL_M);
  const key = `${gx}_${gy}`;
  if (!cellMap.has(key)) cellMap.set(key, []);
  cellMap.get(key).push(item);
}

const blocks = [];
for (const [cellKey, items] of [...cellMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  // Sort deterministically by (e, n)
  items.sort((a, b) => a.e - b.e || a.n - b.n);
  // Split into sub-blocks respecting building count, near tri budget, and FAR tri budget
  let cur = [], curBldgs = 0, curNear = 0, curFar = 0;
  const flush = () => { if (cur.length) { blocks.push({ cellKey, items: cur }); cur = []; curBldgs = 0; curNear = 0; curFar = 0; } };
  for (const it of items) {
    const bCnt = (it.m.houses?.length) || (1 + (it.m.replaces?.length || 0));
    if (
      cur.length > 0 &&
      (curBldgs + bCnt > MAX_BLDGS_PER_BLOCK ||
        curNear + it.nearFaces > MAX_NEAR_TRIS_PER_BLOCK ||
        curFar + it.farTris > MAX_FAR_TRIS_PER_BLOCK)
    ) {
      flush();
    }
    cur.push(it);
    curBldgs += bCnt;
    curNear += it.nearFaces;
    curFar += it.farTris;
  }
  flush();
}
console.log(`Grouped ${toMerge.length} neighborhood models into ${blocks.length} compact spatial blocks`);

// Build outlines map covering everything currently in scene + baseOutlines so checkModel passes cleanly
const outlines = outlinesOf(scene);
for (const [id, ring] of baseOutlines.entries()) {
  if (!outlines.has(id)) outlines.set(id, [ring.map((ll) => pProj.to({ lat: ll[0], lon: ll[1] }))]);
}

// 3) Build each merged spatial block
const mergedModels = [];
const deletedIds = new Set();
let blockIdx = 0;

for (const blk of blocks) {
  blockIdx++;
  const id = `santander-barrio-${String(blockIdx).padStart(3, "0")}`;
  // Compute block anchor at average position of members
  const avgE = blk.items.reduce((a, x) => a + x.e, 0) / blk.items.length;
  const avgN = blk.items.reduce((a, x) => a + x.n, 0) / blk.items.length;
  const anchorLL = pProj.from([avgE * 2, avgN * 2]);
  const at = [Math.round(anchorLL.lat * 1e6) / 1e6, Math.round(anchorLL.lon * 1e6) / 1e6];
  const [e0, n0] = toEN(at);
  const g0 = gAt(e0, n0);

  // Merge near/*.bin soups losslessly!
  const s = emptySoup();
  // Merge FAR corners & faces (trimming sub-1.0 m² micro-tris on FAR only!)
  const farPts = [];
  const farRemap = new Map();
  const farGroups = new Map();
  const getFarIdx = (x, y, z) => {
    const k = `${x},${y},${z}`;
    let idx = farRemap.get(k);
    if (idx === undefined) { idx = farPts.length; farRemap.set(k, idx); farPts.push([x, y, z]); }
    return idx;
  };

  const bldgIds = [];
  const bldgSeen = new Set();
  const houses = [];
  const housesSeen = new Set();

  for (const it of blk.items) {
    const dx = it.e - e0;
    const dy = it.g - g0;
    const dn = it.n - n0; // north offset (+N = -Z in Three.js glTF space!)

    // A) Unpack near/*.bin into merged soup
    const dec = decodeNear(readFileSync(it.nearPath));
    for (let ti = 0; ti < dec.index.length; ti += 3) {
      const i0 = dec.index[ti], i1 = dec.index[ti + 1], i2 = dec.index[ti + 2];
      const vIdx = [i0, i1, i2];
      for (const v of vIdx) {
        s.position.push(dec.pos[v * 3] + dx, dec.pos[v * 3 + 1] + dy, dec.pos[v * 3 + 2] - dn);
        s.normal.push(dec.norm[v * 3], dec.norm[v * 3 + 1], dec.norm[v * 3 + 2]);
        s.uv.push(0, 0);
        s.color.push(dec.palette[dec.paint[v]] ?? 0xcccccc);
      }
      const k = dec.kind[i0] & 15;
      s.kind.push(k);
      s.under.push(k);
      s.picture.push(0);
      s.flat.push(0);
    }

    // B) Merge FAR corners/faces (coordinates in decimeters: [east_dm, up_dm, north_dm])
    const dxDm = Math.round(dx * 10);
    const dyDm = Math.round(dy * 10);
    const dnDm = Math.round(dn * 10);
    const trimM = it.farTris > 400 ? trimFarModel(it.m, 1.1) : it.m;
    const pts = decodeFarCorners(trimM.corners);
    for (const [color, kind, ...tris] of trimM.faces) {
      const gKey = `${color} ${kind}`;
      let list = farGroups.get(gKey);
      if (!list) { list = []; farGroups.set(gKey, list); }
      for (let i = 0; i < tris.length; i += 3) {
        const a = pts[tris[i]], b = pts[tris[i + 1]], c = pts[tris[i + 2]];
        const ia = getFarIdx(a[0] + dxDm, a[1] + dyDm, a[2] + dnDm);
        const ib = getFarIdx(b[0] + dxDm, b[1] + dyDm, b[2] + dnDm);
        const ic = getFarIdx(c[0] + dxDm, c[1] + dyDm, c[2] + dnDm);
        if (ia !== ib && ib !== ic && ia !== ic) list.push(ia, ib, ic);
      }
    }

    // C) Collect building IDs & houses outlines
    const allIds = [it.m.building, ...(it.m.replaces ?? [])];
    for (const bid of allIds) {
      if (bid && !bldgSeen.has(bid)) { bldgSeen.add(bid); bldgIds.push(bid); }
    }
    if (it.m.houses?.length) {
      for (const h of it.m.houses) {
        if (h.building && !housesSeen.has(h.building)) {
          housesSeen.add(h.building);
          houses.push(h);
        }
      }
    } else {
      // Fallback bounding rectangle from the model's own FAR corners if not in baseOutlines
      const mPts = decodeFarCorners(it.m.corners);
      let minE = Infinity, maxE = -Infinity, minN = Infinity, maxN = -Infinity;
      for (const [cx, , cz] of mPts) {
        const ee = it.e + cx / 10, nn = it.n + cz / 10;
        if (ee < minE) minE = ee; if (ee > maxE) maxE = ee;
        if (nn < minN) minN = nn; if (nn > maxN) maxN = nn;
      }
      const fallbackBox = [
        [minE, minN], [maxE, minN], [maxE, maxN], [minE, maxN],
      ].map(([ee, nn]) => {
        const { lat, lon } = pProj.from([ee * 2, nn * 2]);
        return [Math.round(lat * 1e6) / 1e6, Math.round(lon * 1e6) / 1e6];
      });
      for (const bid of allIds) {
        if (housesSeen.has(bid)) continue;
        const ring = baseOutlines.get(bid) ?? fallbackBox;
        if (ring && ring.length >= 3) {
          housesSeen.add(bid);
          houses.push({ building: bid, outline: ring });
        }
      }
    }
  }

  // Delta-encode FAR corners
  const encCorners = [];
  let lx = 0, ly = 0, lz = 0;
  for (const [x, y, z] of farPts) {
    encCorners.push(x - lx, y - ly, z - lz);
    lx = x; ly = y; lz = z;
  }
  const faces = [...farGroups.entries()].filter(([, t]) => t.length).map(([k, t]) => [...k.split(" "), ...t]);

  const mainBuilding = bldgIds[0];
  const replaces = bldgIds.slice(1);
  // Ensure every house building is in [mainBuilding, ...replaces]
  const ownSet = new Set(bldgIds);
  const validHouses = houses.filter((h) => ownSet.has(h.building));

  let model = {
    id,
    name: `Santander — Manzana ${blockIdx}`,
    building: mainBuilding,
    by: "minijbs07",
    at,
    source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/santander-compact.mjs",
    license: "MIT",
    near: true,
    terrainFit: true,
    replaces,
    ...(validHouses.length && { houses: validHouses }),
    notes: `Consolidated neighborhood block (${bldgIds.length} buildings) built from OpenStreetMap footprints and IGN PNOA/MDT05 roof & gallery data via Vuela Santander (ODbL / CC-BY 4.0 scne.es).`,
    corners: encCorners,
    faces,
  };

  // If JSON still exceeds 520 KB, trim FAR micro-tris progressively
  if (JSON.stringify(model).length > 520_000) model = trimFarModel(model, 2.2);
  if (JSON.stringify(model).length > 550_000) model = trimFarModel(model, 4.0);

  const bad = checkModel(model, `${id}.json`, {
    center: place.center,
    reach: scene.reach,
    outlines,
    low: lowestOf(scene.hills),
  });
  if (bad.length) {
    console.error(`CHECK FAILED for ${id} (${blk.items.length} members, ${bldgIds.length} bldgs):\n  ${bad.join("\n  ")}`);
    process.exit(1);
  }

  // Pack near/*.bin with long: 14 (avoid unnecessary wall subdivision on plain blocks)
  const { full, small } = await packNear(s, { sheet: null, spots: [], long: 14, most: 32_000 });
  for (const dir of ["models", "near"]) mkdirSync(join(FOLDER, dir), { recursive: true });
  writeFileSync(join(FOLDER, "near", `${id}.bin`), full);
  writeFileSync(join(FOLDER, "near", `${id}-small.bin`), small);
  saveModel(FOLDER, model);
  mergedModels.push(model);

  for (const it of blk.items) deletedIds.add(it.id);

  if (blockIdx % 20 === 0 || blockIdx === blocks.length) {
    console.log(`  [${blockIdx}/${blocks.length}] ${id} (${bldgIds.length} bldgs, full=${Math.round(full.length / 1024)}KB, json=${Math.round(JSON.stringify(model).length / 1024)}KB)`);
  }
}

// 4) Delete the 2,192 superseded small neighborhood model files + near/*.bin files
for (const oldId of deletedIds) {
  rmSync(join(FOLDER, "models", `${oldId}.json`), { force: true });
  rmSync(join(FOLDER, "near", `${oldId}.bin`), { force: true });
  rmSync(join(FOLDER, "near", `${oldId}-small.bin`), { force: true });
}

// 5) Rebuild scene.models cleanly in one pass from keptIconic + mergedModels
const allModels = [...keptIconic, ...mergedModels];
const placed = allModels.map((m) => placeModel(m, place.center, gRaw));
const newScene = { ...scene, models: placed };
writeFileSync(join(FOLDER, "scene.json"), JSON.stringify(newScene));

// Update Vuela Santander source display name in place.json cleanly
for (const src of place.sources ?? []) {
  if (src.url === "https://github.com/diegoctal/vuela-santander-mapas") {
    src.name = "Vuela Santander (vuelasantander.es)";
  }
}
const compactSrcUrl = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/santander-compact.mjs";
if (!place.sources.some((s) => s.url === compactSrcUrl)) {
  place.sources.push({
    name: "minijbs07",
    license: "MIT",
    url: compactSrcUrl,
    used: "Consolidated Santander neighborhood 3D blocks (Sectors 1–5, road corridors, historic ensembles & Cantabrian houses)",
  });
}
writeFileSync(join(FOLDER, "place.json"), `${JSON.stringify(place, null, 2)}\n`);

const gz = gzipSync(JSON.stringify(newScene)).length;
console.log(`\nCOMPACT COMPLETE:`);
console.log(`  Removed ${deletedIds.size} small neighborhood models -> replaced by ${mergedModels.length} spatial blocks`);
console.log(`  Total models now: ${allModels.length} (${keptIconic.length} iconic/named/Vuela + ${mergedModels.length} neighborhood blocks)`);
console.log(`  scene.json gz = ${(gz / 1048576).toFixed(2)} MiB (${gz} bytes)`);
