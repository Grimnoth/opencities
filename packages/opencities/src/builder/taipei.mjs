// Building outlines and floors from Taipei City's plan of building permits, which anyone may use if they name the source (Taiwan's Open Government Data License). It holds about 10,000 buildings, mostly from 2001 on, so it has the new towers that the map lacks.
import { inflateRawSync } from "node:zlib";
import { getBytes } from "./net.mjs";
import { FLOOR, fromGrid } from "./taichung.mjs";

/** October 5, 2026, "臺北市建物TWD97" from the list at https://data.taipei/dataset/detail?id=af067fb6-9e47-4f4c-a484-e72eba161319. */
const FILE = "https://data.taipei/api/dataset/af067fb6-9e47-4f4c-a484-e72eba161319/resource/ccdfe8df-ef54-4c13-a93d-ba42968ced3b/download";

/** One file out of a zip archive, by the end of its name. */
export function unzip(zip, ending) {
  for (let i = zip.readUInt32LE(zip.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6])) + 16); zip.readUInt32LE(i) === 0x02014b50; ) {
    const [name, more, note] = [28, 30, 32].map((o) => zip.readUInt16LE(i + o)), at = zip.readUInt32LE(i + 42), start = at + 30 + zip.readUInt16LE(at + 26) + zip.readUInt16LE(at + 28), data = zip.subarray(start, start + zip.readUInt32LE(i + 20));
    if (zip.toString("utf8", i + 46, i + 46 + name).endsWith(ending)) return zip.readUInt16LE(i + 10) === 8 ? inflateRawSync(data) : data;
    i += 46 + name + more + note;
  }
  throw new Error(`The archive has no ${ending} file`);
}

/** The floors in a permit's number, such as "111.0056.14F", or 0. Some numbers lack the last dot: "107.005312F" is permit 0053 with 12 floors, not 5,312. */
export const floorsIn = (number) => Number((number.match(/\.(\d{1,2})F/) ?? number.match(/\.\d{4}(\d{1,2})F/))?.[1] ?? 0);

/** The year and serial number of a permit. */
const permitOf = (number) => number.match(/^\d+\D+\d{4}/)?.[0] ?? number;

/**
 * How many floors each outline has, or 0 where nobody knows. The plan's own column holds the most floors of the whole permit, also for its lower wings and gatehouses, and sometimes counts basements. So the number of the outline's own permit goes first.
 * An outline whose number has no floors while others of its permit have some is an annex. Where no outline of a permit comes near the column, its largest one is the main building, and has the column's floors. A sliver of 45 m or more that is 6.5 times as tall as it is wide is an annex too: nothing like that stands on its own in Taipei.
 */
export function floorsOf(list) {
  const permits = new Map();
  for (const q of list) { const id = permitOf(q.number), now = permits.get(id) ?? { top: 0, main: q }; permits.set(id, { top: Math.max(now.top, floorsIn(q.number)), main: q.size > now.main.size ? q : now.main }); }
  return list.map((q) => {
    const own = floorsIn(q.number), { top, main } = permits.get(permitOf(q.number)), floors = q === main && top < q.column / 2.5 ? q.column : own ? (q.column ? Math.min(own, q.column) : own) : top ? 0 : q.column, up = floors * FLOOR;
    return up > 45 && up > 6.5 * Math.sqrt(q.size) ? 0 : floors;
  });
}

/** Whether a building stands already. A permit of 2019 (year 108) or later gets the plan's column of floors only once it is finished, so one where no outline has it is still a building site or an empty plot. */
export const standsIn = (list) => { const done = new Set(list.filter((q) => q.column).map((q) => permitOf(q.number))); return (q) => done.has(permitOf(q.number)) || !(Number.parseInt(q.number, 10) >= 108); };

/** The finished buildings of the plan, each with its floors where they are known. */
export function permits(shp, dbf) {
  const start = dbf.readUInt16LE(8), long = dbf.readUInt16LE(10), columns = {}, out = [];
  for (let i = 32, at = 1; dbf[i] !== 13; i += 32) { columns[dbf.toString("latin1", i, i + 11).replace(/\0.*$/s, "")] = [at, at + dbf[i + 16]]; at += dbf[i + 16]; }
  for (let i = 100, n = 0; i + 8 <= shp.length; n++) {
    const b = i + 8, size = shp.readInt32BE(i + 4) * 2, value = (name) => { const [from, to] = columns[name]; return dbf.toString("utf8", start + n * long + from, start + n * long + to).trim(); };
    i = b + size;
    // An empty shape has only its type.
    if (size < 44) continue;
    // The first ring is the outside, and its last corner repeats the first.
    const rings = shp.readInt32LE(b + 36), first = b + 44 + rings * 4, corners = rings > 1 ? shp.readInt32LE(b + 48) : shp.readInt32LE(b + 40);
    const ring = Array.from({ length: corners - 1 }, (_, k) => [shp.readDoubleLE(first + k * 16), shp.readDoubleLE(first + k * 16 + 8)]);
    const [ox, oy] = ring[0] ?? [], area = Math.abs(ring.reduce((t, [a, b], k) => { const [c, d] = ring[(k + 1) % ring.length]; return t + (a - ox) * (d - oy) - (c - ox) * (b - oy); }, 0)) / 2;
    if (ring.length > 2) out.push({ ring, size: area, number: value("budatt_no"), column: Number(value("bud_floor")) || 0 });
  }
  const built = out.filter(standsIn(out)), floors = floorsOf(built);
  return built.map(({ ring }, i) => ({ ring, floors: floors[i] }));
}

/** The plan can hold a building again for a later permit. Of outlines with the same middle and nearly the same size, this keeps the one with the most floors. Corners are in meters. */
export function once(list) {
  const kept = [], cells = new Map(), spot = (x, y) => `${Math.floor(x / 10)},${Math.floor(y / 10)}`;
  for (const q of [...list].sort((a, b) => b.floors - a.floors)) {
    const [ox, oy] = q.ring[0]; let twice = 0, x = 0, y = 0;
    q.ring.forEach(([a, b], i) => { const [c, d] = q.ring[(i + 1) % q.ring.length], k = (a - ox) * (d - oy) - (c - ox) * (b - oy); twice += k; x += (a + c - 2 * ox) * k; y += (b + d - 2 * oy) * k; });
    const at = twice ? [ox + x / 3 / twice, oy + y / 3 / twice] : [ox, oy], size = Math.abs(twice) / 2, near = [-10, 0, 10].flatMap((i) => [-10, 0, 10].flatMap((j) => cells.get(spot(at[0] + i, at[1] + j)) ?? []));
    if (near.some((o) => Math.hypot(o.at[0] - at[0], o.at[1] - at[1]) < Math.max(1, Math.sqrt(size) / 20) && Math.min(o.size, size) > 0.75 * Math.max(o.size, size))) continue;
    kept.push(q); const key = spot(...at); cells.set(key, [...(cells.get(key) ?? []), { at, size }]);
  }
  return kept;
}

/** Every building inside a box of [south, west, north, east] from the city's plan. */
export async function taipeiPieces(box, say = () => {}) {
  const [s, w, n, e] = box, zip = await getBytes(FILE);
  const own = once(permits(unzip(zip, ".shp"), unzip(zip, ".dbf"))).map(({ ring, floors }) => ({ ring: ring.map(([x, y]) => fromGrid(x, y)), ...(floors > 0 && { floors, m: floors * FLOOR }), main: true, own: true })).filter((q) => q.ring.some(([lon, lat]) => lon > w && lon < e && lat > s && lat < n));
  say(`Taipei's plan of building permits has ${own.length} buildings here.`);
  return own;
}
