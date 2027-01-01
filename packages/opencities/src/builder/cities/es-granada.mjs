import { joinNear, levelsOf, readFeature, readHeader } from "../eubucco.mjs";
import { getBytes } from "../net.mjs";
import { unmapped } from "../rio.mjs";
import { SPAIN, spainGround } from "../spain.mjs";

// Granada climbs from its plain to the hills of the Alhambra, the Albaicín and Sacromonte. The ground comes from Spain's national PNOA-LiDAR scan through Mapterhorn.
// OpenStreetMap draws most of the city. EUBUCCO v0.1 (from Spain's Dirección General del Catastro, ODbL) fills in the houses it lacks, with their floors.
const FILE = "https://data.source.coop/abry-tudelft/eubucco/flatgeobuf/country/ESP.fgb";
const NODE = 40;

async function spainBuildings([s, w, n, e], say = () => {}) {
  const read = (from, end) => getBytes(FILE, { range: [from, end - from], timeout: 120_000 });
  const { count, size, columns, end } = readHeader(await read(0, 16_384)), levels = levelsOf(count, size), first = end + levels[0][1] * NODE;
  say("Reading Spanish Cadastre buildings from EUBUCCO...");
  let wanted = [[0, 1]], found = [];
  const inTurn = async (list, work) => { const left = [...list]; await Promise.all(Array.from({ length: 6 }, async () => { for (let q; (q = left.shift()); ) await work(q); })); };
  for (let level = levels.length - 1; level >= 0; level--) {
    const next = [];
    await inTurn(joinNear(wanted, 200), async ([a, b]) => {
      const nodes = await read(end + a * NODE, end + b * NODE);
      for (let i = 0; i < b - a; i++) {
        const at = i * NODE;
        if (nodes.readDoubleLE(at) > e || nodes.readDoubleLE(at + 16) < w || nodes.readDoubleLE(at + 8) > n || nodes.readDoubleLE(at + 24) < s) continue;
        const to = Number(nodes.readBigUInt64LE(at + 32));
        if (level) next.push([to, Math.min(to + size, levels[level - 1][1])]); else found.push(to);
      }
    });
    wanted = next.sort((a, b) => a[0] - b[0]);
  }
  if (!found.length) return [];
  found.sort((a, b) => a - b);
  const out = [], ROOM = 4096;
  await inTurn(joinNear(found.map((f) => [f, f + ROOM]), 100_000), async ([a, b]) => {
    const bytes = await read(first + a, first + b);
    for (const f of found.filter((f) => f >= a && f < b)) {
      const long = bytes.readUInt32LE(f - a) + 4, own = f - a + long <= bytes.length;
      const q = readFeature(own ? bytes : await read(first + f, first + f + long), own ? f - a : 0, columns);
      if (q.ring.length < 4) continue;
      // EUBUCCO encodes Spanish Cadastre floor counts as 2.5 m per floor.
      const m = Number(q.height), floors = m >= 2.5 && m <= 60 ? Math.round(m / 2.5) : 0;
      out.push({ ring: q.ring.slice(0, -1), main: true, own: true, ...(floors && { m: floors * 2.5, floors }) });
    }
  });
  say(`EUBUCCO has ${out.length} buildings in Granada.`);
  return out;
}

// The map gives these churches one or two floors, which would make a nave 4 to 7 m high. Null gives them the usual height for their size.
const NAVES = ["w100271171", "w117369758", "w118170982", "w118249688", "w120444476", "w120581790", "w120840541", "w123581005", "w124079505", "w130532614", "w182401728", "w182781569", "w423971605", "w1118064763", "w1255242560", "w1455510953", "r10371110", "r15524172", "r20450764"];

export default {
  box: [37.12, -3.66, 37.23, -3.53], ground: spainGround, groundSource: SPAIN, mountains: true,
  outlines: spainBuildings, floors: 2.5, houses: unmapped,
  trueFloors: Object.fromEntries(NAVES.map((id) => [id, null])),
  source: { name: "EUBUCCO v0.1 (from Dirección General del Catastro)", license: "ODbL-1.0", url: "https://eubucco.com/", used: "Building outlines and floor counts that OpenStreetMap doesn't have" },
};
