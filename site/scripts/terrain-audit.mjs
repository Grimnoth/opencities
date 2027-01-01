import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";
import { inside, project } from "../../packages/opencities/src/builder/geo.mjs";
import { applyEdits, CONTRIBUTED } from "../../packages/opencities/src/engine/data.ts";
import { pairs } from "../../packages/opencities/src/engine/facades.ts";
import { footing, groundOf } from "../../packages/opencities/src/engine/hills.ts";
import { partGeometry, ROOF } from "../../packages/opencities/src/engine/parts.ts";
import { zeroOf } from "../../packages/opencities/src/engine/sea.mjs";

const DEPTH = 0.5, MIN_CONTACT = 2, WIDESPREAD = 0.35, STEP = 1, OUTSIDE = 0.75;
const round = (n, digits = 2) => Number(n.toFixed(digits));
function roofLine(ring, y) {
  const signedArea = ring.reduce((area, a, i) => {
    const b = ring[(i + 1) % ring.length];
    return area + a.x * b.y - b.x * a.y;
  }, 0);
  return ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const edge = [[a.x, y, -a.y], [b.x, y, -b.y]];
    return signedArea < 0 ? edge.reverse() : edge;
  });
}

/** Exterior roof edges, not triangulation edges, walls, or the underside of an arcade. */
function pitchedLine(part, neighbors, ground, outline) {
  const shape = partGeometry([part], () => 0, ground, undefined, neighbors);
  const { position, normal } = shape.attributes, { index } = shape, edges = new Map();
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (corners.some((p) => normal.getY(p) <= 0)) continue;
    const triangle = corners.map((p) => [position.getX(p), position.getY(p), position.getZ(p)]);
    for (let j = 0; j < 3; j++) {
      const a = triangle[j], b = triangle[(j + 1) % 3], key = [a.join(), b.join()].sort().join(";");
      if (edges.has(key)) edges.set(key, null);
      else edges.set(key, [a, b, triangle[(j + 2) % 3]]);
    }
  }
  shape.dispose();
  const ring = outline.map(({ x, y }) => [x, -y]);
  return [...edges.values()].filter((edge) => {
    if (!edge) return false;
    const [a, b] = edge, x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2;
    if (!inside([x, z], ring)) return true;
    // Float32 mesh positions can move a footprint edge slightly into the polygon.
    return ring.some(([u, v], i) => {
      const [p, q] = ring[(i + 1) % ring.length], dx = p - u, dz = q - v, len = Math.hypot(dx, dz);
      if (!len) return false;
      const along = ((x - u) * dx + (z - v) * dz) / len;
      return along >= -0.01 && along <= len + 0.01 && Math.abs((x - u) * dz - (z - v) * dx) / len < 0.01;
    });
  });
}

function grade(edges, ground, half, covered = () => false) {
  let length = 0, buried = 0, deep = 0, worst = null;
  for (const [a, b, interior] of edges) {
    const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    // Footprints are counterclockwise in map coordinates (north is negative scene Z).
    const side = interior && dx * (interior[2] - a[2]) - dz * (interior[0] - a[0]) > 0 ? -1 : 1;
    const ox = -dz / len * OUTSIDE * side, oz = dx / len * OUTSIDE * side;
    const count = Math.ceil(len / STEP), weight = len / count;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count, x = a[0] + dx * t, z = a[2] + dz * t;
      if (Math.max(Math.abs(x), Math.abs(z), Math.abs(x + ox), Math.abs(z + oz)) >= half) continue;
      const roof = a[1] + (b[1] - a[1]) * t;
      if (covered(x + ox / 15, z + oz / 15, roof)) continue;
      const grade = Math.min(ground(x, z), ground(x + ox, z + oz)), depth = grade - roof;
      if (!Number.isFinite(depth)) throw new Error("Non-finite ground or roof height");
      length += weight;
      if (depth < DEPTH) continue;
      buried += weight;
      if (depth >= 1) deep += weight;
      if (!worst || depth > worst.depth) worst = { x, z, depth, roof, grade };
    }
  }
  if (buried >= MIN_CONTACT && (buried / length >= WIDESPREAD || deep >= MIN_CONTACT)) {
    return { kind: buried / length >= WIDESPREAD ? "widespread" : "localized", length, buried, worst };
  }
  return null;
}

const flatRoof = (roof) => !roof || roof === ROOF.arcade || roof === ROOF.terrace;

export function auditTerrain({ scene, place, buildings = {}, buried = [] }) {
  if (!Array.isArray(scene.buildings) || !Array.isArray(place.center) || place.center.length !== 2 || !place.center.every(Number.isFinite)) {
    throw new Error("Expected scene buildings and a place center");
  }
  const findings = [];
  if (!scene.hills) return { terrain: false, skippedUnderground: 0, findings };
  const drawn = applyEdits(scene, { buildings, businesses: [] }, place.center);
  const { from, exact } = project(place.center), underground = new Set(buried);
  const { half } = scene.hills;
  let hills = scene.hills;
  if (place.pits?.length) {
    const zero = zeroOf(hills, place), mm = (n) => round(n, 3);
    const spot = ([lat, lon, up]) => {
      const [x, north] = exact({ lat, lon });
      return [mm(x / 2), mm(-north / 2), ...(up === undefined ? [] : [mm(up - zero)])];
    };
    hills = { ...hills, pits: place.pits.map(({ edge, floor }) => ({ edge: edge.map(spot), floor: floor.map((ring) => ring.map(spot)) })) };
  }
  const ground = groundOf(hills);
  let skippedUnderground = 0;
  const record = (hit, source) => {
    if (!hit) return;
    const { x, z, depth, roof, grade } = hit.worst, { lat, lon } = from([2 * x, -2 * z]);
    findings.push({
      ...source, kind: hit.kind, at: [round(lat, 6), round(lon, 6)],
      buriedMeters: round(hit.buried), perimeterMeters: round(hit.length),
      depthMeters: round(depth), roofMeters: round(roof), terrainMeters: round(grade),
    });
  };
  const sourceRows = new Map(scene.buildings.map((p, i) => [p, i]));
  for (const row of drawn.buildings) {
    const [id, top] = row;
    if (underground.has(id)) { skippedUnderground++; continue; }
    const ring = pairs(row.slice(2)), { foot, rise } = footing(ground, ring);
    record(grade(roofLine(ring, foot + rise + top / 2), ground, half), { layer: "buildings", row: sourceRows.get(row), id: id || null });
  }
  const groups = new Map(), partRows = new Map((scene.parts ?? []).map((p, i) => [p, i])), editRows = new Map();
  for (const p of drawn.parts ?? []) {
    const rows = groups.get(p[8]);
    if (rows) rows.push(p); else groups.set(p[8], [p]);
  }
  for (const [group, rows] of groups) {
    const rings = rows.map((p) => pairs(p.slice(10)));
    // Match partGeometry: elevated contributed sections do not move the base.
    const feet = rings.filter((_, i) => group < CONTRIBUTED || !rows[i][1]);
    const { foot, rise } = footing(ground, feet.length ? feet.flat() : rings[0]), level = foot + rise;
    const flat = rows.flatMap(([top, base, roof, , , , , , , id], i) =>
      flatRoof(roof) && !underground.has(id) && !(base < 0 && top <= 0)
        ? [{ i, top: level + top / 2, base: base ? level + base / 2 : foot, ring: rings[i].map(({ x, y }) => [x, -y]) }]
        : []);
    for (const [i, p] of rows.entries()) {
      const [top, base, roof] = p, id = p[9];
      const source = partRows.has(p) ? { layer: "parts", row: partRows.get(p) } : { layer: "sections", row: editRows.get(id) ?? 0 };
      if (source.layer === "sections") editRows.set(id, source.row + 1);
      if (underground.has(id) || (base < 0 && top <= 0)) { skippedUnderground++; continue; }
      const ring = rings[i], height = level + top / 2;
      const covered = rows.length > 1 ? (x, z, y) =>
        flat.some((side) => side.i !== i && y >= side.base - 0.01 && y <= side.top + 0.01 && inside([x, z], side.ring)) : undefined;
      // Flat wall tops and the outer coping of a terrace are the roofline, not the recessed deck.
      if (flatRoof(roof)) record(grade(roofLine(ring, height), ground, half, covered), { ...source, group, id: id || null });
      else {
        // Renderer uses the first available ring if a contributed group has no base section.
        const neighbors = rows.filter((_, j) => j !== i);
        const floor = feet.length ? ground : () => level;
        record(grade(pitchedLine(p, neighbors, floor, ring), ground, half, covered), { ...source, group, id: id || null });
      }
    }
  }
  findings.sort((a, b) => b.depthMeters - a.depthMeters);
  return { terrain: true, skippedUnderground, findings };
}

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const git = (args, input) => execFileSync("git", args, { cwd: ROOT, input, maxBuffer: 256 * 1024 * 1024, stdio: ["pipe", "pipe", "pipe"] });
const placePattern = /^[a-z0-9-]+\/[a-z0-9-]+$/;

function readBlobs(paths, ref) {
  const data = git(["cat-file", "--batch"], paths.map((path) => `${ref}:${path}\n`).join(""));
  let at = 0;
  return paths.map((path) => {
    const end = data.indexOf(10, at), match = end < 0 ? null : /^[0-9a-f]+ blob (\d+)$/.exec(data.toString("utf8", at, end));
    if (!match) throw new Error(`Cannot read ${path} at ${ref}`);
    const start = end + 1, next = start + Number(match[1]);
    if (data[next] !== 10) throw new Error(`Incomplete blob for ${path} at ${ref}`);
    at = next + 1;
    try { return JSON.parse(data.toString("utf8", start, next)); }
    catch (error) { throw new Error(`${path}: ${error.message}`); }
  });
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true, options: { ref: { type: "string", default: "HEAD" }, json: { type: "boolean" }, help: { type: "boolean" } },
  });
  if (values.help) {
    console.log("Usage: node --experimental-strip-types site/scripts/terrain-audit.mjs [--ref REV] [--json] [country/place ...]");
    return;
  }
  for (const place of positionals) if (!placePattern.test(place)) throw new Error(`Expected country/place, got: ${place}`);
  const ref = git(["rev-parse", "--verify", "--end-of-options", `${values.ref}^{commit}`]).toString().trim();
  const names = git(["ls-tree", "-rz", "--name-only", ref, "--", ...(positionals.length ? positionals.map((p) => `places/${p}/`) : ["places/"])]).toString().split("\0");
  const files = new Map();
  for (const path of names) {
    const [, id, file] = /^places\/([^/]+\/[^/]+)\/((?:scene|place|street)\.json|buildings\/[^/]+\.json)$/.exec(path) ?? [];
    if (!id) continue;
    if (!files.has(id)) files.set(id, []);
    files.get(id).push(file);
  }
  const places = positionals.length ? [...new Set(positionals)] : [...files.keys()].filter((id) => files.get(id).includes("scene.json"));
  const reports = places.map((id) => {
    try {
      const filesHere = files.get(id) ?? [];
      if (!filesHere.includes("scene.json")) throw new Error("No tracked scene.json");
      const extras = filesHere.filter((file) => file.startsWith("buildings/")), hasStreet = filesHere.includes("street.json");
      const [scene, place, ...rest] = readBlobs(["scene.json", "place.json", ...(hasStreet ? ["street.json"] : []), ...extras].map((file) => `places/${id}/${file}`), ref);
      const buried = hasStreet ? rest.shift().buried : undefined;
      const buildings = Object.fromEntries(rest.map((edit) => [edit.id, edit]));
      return { place: id, ...auditTerrain({ scene, place, buildings, buried }) };
    } catch (error) {
      process.exitCode = 1;
      return { place: id, error: error.message };
    }
  });
  if (values.json) console.log(JSON.stringify({ ref, places: reports }, null, 2));
  else {
    for (const report of reports) {
      if (report.error) { console.error(`${report.place}: ${report.error}`); continue; }
      console.log(`${report.place}: ${report.terrain ? `${report.findings.length} candidates (${report.skippedUnderground} underground rows skipped)` : "no terrain grid"}`);
      for (const f of report.findings) console.log(`  ${f.kind}: ${f.layer}[${f.row}]${f.id ? ` ${f.id}` : ""} at ${f.at.join(", ")}: ${f.depthMeters} m deep, ${f.buriedMeters}/${f.perimeterMeters} m of roofline`);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
