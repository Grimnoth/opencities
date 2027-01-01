import { joinNear, levelsOf, readFeature, readHeader } from "../eubucco.mjs";
import { getBytes } from "../net.mjs";
import { unmapped } from "../rio.mjs";
import { SPAIN, spainGround } from "../spain.mjs";

// Huéscar sits at ~950 m on the Altiplano de Granada, framed by Sierra de la Sagra and surrounding ranges. The ground comes from Spain's national PNOA-LiDAR scan through Mapterhorn.
// OpenStreetMap has only its main civic and historic buildings, so EUBUCCO v0.1 (from Spain's Dirección General del Catastro, ODbL) fills in the rest of the town's houses and floor counts.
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
  say(`EUBUCCO has ${out.length} buildings in Huéscar.`);
  return out;
}

export default {
  box: [37.75, -2.61, 37.87, -2.47], ground: spainGround, groundSource: SPAIN, mountains: true,
  outlines: spainBuildings, floors: 2.5, houses: unmapped,
  source: { name: "EUBUCCO v0.1 (from Dirección General del Catastro)", license: "ODbL-1.0", url: "https://eubucco.com/", used: "Building outlines and floor counts that OpenStreetMap doesn't have" },
};
