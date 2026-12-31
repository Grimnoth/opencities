import { existsSync, readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { getBytes } from "../net.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Archena. The map lacks most buildings. The Cadastre has every part of every building in the town, with its floors.
// Outlines from Overture fill in the neighbouring towns that stand inside the map.
const NAME = "A.ES.SDGC.BU.30009";
const URL_ZIP = `https://www.catastro.hacienda.gob.es/INSPIRE/Buildings/30/30009-ARCHENA/${NAME}.zip`;
const FLOOR = 3; // metres for each floor above ground

/** One file out of a zip, found through the list at its end. */
export function unzip(zip, wanted) {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  if (end < 0) throw new Error("Not a valid zip file (download may have failed or been cut short)");
  for (let i = 0, at = zip.readUInt32LE(end + 16); i < zip.readUInt16LE(end + 10); i++) {
    const packed = zip.readUInt32LE(at + 20), length = zip.readUInt16LE(at + 28), local = zip.readUInt32LE(at + 42);
    const name = zip.toString("latin1", at + 46, at + 46 + length);
    if (name.endsWith(wanted)) {
      const from = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28), data = zip.subarray(from, from + packed);
      return zip.readUInt16LE(at + 10) ? inflateRawSync(data) : data;
    }
    at += 46 + length + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  throw new Error(`The zip has no ${wanted}`);
}

/** UTM zone 30 north (EPSG:25830) to [longitude, latitude]. */
export function toLonLat(x, y) {
  const a = 6378137, e2 = 0.00669438002290, ep = e2 / (1 - e2), k = 0.9996;
  const mu = y / k / (a * (1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256));
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const p = mu + ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) + ((21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) + ((151 * e1 ** 3) / 96) * Math.sin(6 * mu);
  const s = Math.sin(p), c = Math.cos(p), t = Math.tan(p) ** 2, cc = ep * c * c, w = 1 - e2 * s * s;
  const n = a / Math.sqrt(w), r = (a * (1 - e2)) / w ** 1.5, d = (x - 500000) / (n * k);
  const lat = p - ((n * Math.tan(p)) / r) * (d ** 2 / 2 - ((5 + 3 * t + 10 * cc - 4 * cc ** 2 - 9 * ep) * d ** 4) / 24 + ((61 + 90 * t + 298 * cc + 45 * t ** 2 - 252 * ep - 3 * cc ** 2) * d ** 6) / 720);
  const lon = (d - ((1 + 2 * t + cc) * d ** 3) / 6 + ((5 - 2 * cc + 28 * t - 3 * cc ** 2 + 8 * ep + 24 * t ** 2) * d ** 5) / 120) / c;
  const deg = 180 / Math.PI;
  return [+(-3 + lon * deg).toFixed(7), +(lat * deg).toFixed(7)];
}

/** Each building part with a floor above ground and at least 12 square metres. */
export function partsOf(gml) {
  const out = [];
  for (const part of gml.split("<bu-ext2d:BuildingPart ").slice(1)) {
    const floors = Number(part.match(/numberOfFloorsAboveGround>(\d+)</)?.[1]);
    if (!floors) continue;
    for (const [, list] of part.matchAll(/<gml:exterior>[\s\S]*?<gml:posList[^>]*>([^<]+)</g)) {
      const v = list.trim().split(/\s+/).map(Number), xy = [];
      for (let i = 0; i + 3 < v.length; i += 2) xy.push([v[i], v[i + 1]]); // the last corner repeats the first
      const area = Math.abs(xy.reduce((sum, [x, y], i) => { const [u, w] = xy[(i + 1) % xy.length]; return sum + (x - xy[0][0]) * (w - xy[0][1]) - (u - xy[0][0]) * (y - xy[0][1]); }, 0)) / 2;
      if (xy.length >= 3 && area >= 12) out.push({ ring: xy.map(([x, y]) => toLonLat(x, y)), m: floors * FLOOR, floors, main: true, found: "Catastro" });
    }
  }
  return out;
}

async function outlines(box, say) {
  const local = `.cache/${NAME}.zip`;
  const zip = existsSync(local) ? readFileSync(local) : await getBytes(URL_ZIP);
  const parts = partsOf(unzip(zip, ".buildingpart.gml").toString("latin1"));
  if (parts.length < 1000) throw new Error(`Expected thousands of Cadastre parts in Archena, got ${parts.length}`);
  say(`The Cadastre has ${parts.length} building parts in Archena.`);
  const others = unmapped(await overturePieces(box, say), parts.map((q) => q.ring));
  return [...parts, ...others];
}

export default {
  box: [38.08, -1.33, 38.135, -1.26], floors: FLOOR, outlines, houses: unmapped, hilly: true,
  source: {
    name: "Dirección General del Catastro (accessed December 29, 2026); Overture Maps Foundation, from Microsoft Global ML Building Footprints",
    license: "Cadastre: its INSPIRE license, which allows transformed works that credit it. Overture: ODbL-1.0; CC BY 4.0",
    url: "https://www.catastro.hacienda.gob.es/webinspire/documentos/Licencia.pdf",
    used: "Buildings and floors that OpenStreetMap doesn't have",
  },
};
