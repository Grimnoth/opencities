// Ground heights every 30 m from Copernicus GLO-30, an open model of the whole world from radar satellites of 2011 to 2015. On cliffs it is sharper than the world's terrain tiles: at Santorini's rim those cut off up to 15 m.
// It is the surface, with roofs and treetops on it, so it suits low towns and bare hills. For a city of towers, read GEDTM30 instead.
import { inflateSync } from "node:zlib";
import { unpack } from "./gedtm.mjs";
import { getBytes } from "./net.mjs";
import { levelsOf } from "./newzealand.mjs";

/** The credit, in the words that its license asks for. */
export const GLO30 = { name: "Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved. Edited by OpenCities", license: "Copernicus DEM license (free, full and open, with the source named)", url: "https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM", used: "Ground heights" };

const two = (n, long) => String(Math.abs(n)).padStart(long, "0");
/** One square degree, as a height at a column and row counted from its northwest corner. Null where the file doesn't exist, because that square is all sea. */
async function degree(south, west) {
  const name = `Copernicus_DSM_COG_10_${south < 0 ? "S" : "N"}${two(south, 2)}_00_${west < 0 ? "W" : "E"}${two(west, 3)}_00_DEM`, url = `https://copernicus-dem-30m.s3.amazonaws.com/${name}/${name}.tif`, piece = (at, long) => getBytes(url, { range: [at, long], timeout: 60_000 });
  const head = await piece(0, 65536).catch((e) => { if (/answered 404/.test(e.message)) return null; throw e; });
  if (!head) return null;
  const [l] = await levelsOf(head, piece), row = Math.ceil(l.width / l.tile), tiles = new Map();
  if (l.packing !== 8 || l.height !== 3600) throw new Error("The ground file is packed in a way that can't be read here.");
  return {
    wide: l.width,
    async load(c, r) { const k = Math.floor(r / l.tile) * row + Math.floor(c / l.tile); if (!tiles.has(k)) tiles.set(k, l.sizes[k] ? unpack(inflateSync(await piece(l.starts[k], l.sizes[k])), l.tile, { predictor: 3, bytes: 4, float: true }) : null); },
    read: (c, r) => tiles.get(Math.floor(r / l.tile) * row + Math.floor(c / l.tile))?.[(r % l.tile) * l.tile + (c % l.tile)] ?? 0,
  };
}

/** Heights inside a box of [south, west, north, east], as a function of latitude and longitude, never below the sea. */
export async function glo30([south, west, north, east], say = () => {}) {
  say("Reading ground heights from Copernicus GLO-30...");
  const files = new Map(), PAD = 0.002;
  // Which file, column and row holds a spot. A height is at the northwest corner of its square.
  const cell = (row, lon) => { const top = 90 - Math.floor(row / 3600), a = top - 1, b = Math.floor(lon), f = files.get(`${a}/${b}`); return f ? [f, Math.min(f.wide - 1, (lon - b) * f.wide), row % 3600] : null; };
  for (let a = Math.floor(south - PAD); a <= Math.floor(north + PAD); a++) for (let b = Math.floor(west - PAD); b <= Math.floor(east + PAD); b++) files.set(`${a}/${b}`, await degree(a, b));
  const wide = Math.max(1, ...[...files.values()].map((f) => f?.wide ?? 1));
  // One spot in every 64 finds each tile, and the last one finds those at the far edges.
  const along = (from, to, step) => [...Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => from + i * step), to];
  for (const r of along(Math.floor((90 - north - PAD) * 3600), Math.ceil((90 - south + PAD) * 3600), 64)) for (const lon of along(west - PAD, east + PAD, 64 / wide)) { const c = cell(r, lon); if (c) await c[0].load(Math.floor(c[1]), c[2]); }
  const read = (row, lon) => { const c = cell(row, lon); return c ? c[0].read(Math.floor(c[1]), c[2]) : 0; };
  return (lat, lon) => {
    const y = (90 - lat) * 3600, j = Math.floor(y), v = y - j, x = lon * wide, i = Math.floor(x + 1e-6), u = Math.max(0, x - i), at = (m, n) => Math.max(0, read(j + n, (i + m + 1e-4) / wide));
    return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
  };
}
