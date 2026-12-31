import { bareGround, GEDTM } from "../gedtm.mjs";
import { insideOf, METERS, project } from "../geo.mjs";
import { overpass } from "../net.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";
import { landFrom } from "../shapes.mjs";

const unit = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const t = unit(v); return t * t * (3 - 2 * t); };

/** How far a cliff's blur reaches to each side of its line in the 30 m heights, and where the ground above it is level again, in meters. */
const BLUR = 80, TOP = [50, 75, 100];
/** Where the map's own ground climbs, in meters from the line toward the sea. Cafés and guesthouses stand right at the rim, and this puts them all on the clifftop. Then site/scripts/art/varkala-cliffs.mjs draws the real cliff and lowers the ground behind its face. */
const RIM = 3, FACE = 4;

/** The level court of Janardanaswamy Temple, whose heights every 30 m slope: its middle, how far it reaches east, west, north and south, and how far the ground around it takes to meet it, in meters. */
const COURT = { at: [8.73202, 76.70999], reach: [44, 46, 28, 46], fade: 14 };

/** How steeply sand rises from the sea, and how high it gets at the foot of the cliff. */
const SAND = 0.06, FOOT = 4;
/** The 30 m heights blur the shore, so the ground climbs from the sea by this much at most. The limit ends between these two distances from the water, in meters, and the hills inland keep their heights. */
const SHORE = 0.25, INLAND = [60, 120];

/** The pieces of some lines, as [x, y, dx, dy, length, meters from the line's start, meters of the whole line, which line], in meters from the center. */
const piecesOf = (lines) => lines.flatMap((line, k) => {
  const long = line.slice(1).map(([x, y], i) => Math.hypot(x - line[i][0], y - line[i][1])), whole = long.reduce((s, v) => s + v, 0);
  let before = 0;
  return long.flatMap((length, i) => {
    const [x, y] = line[i], [a, b] = line[i + 1], from = before;
    before += length;
    return length ? [[x, y, a - x, b - y, length, from, whole, k]] : [];
  });
});

/** Lines that go on where another ends, as one. North Cliff is two on the map, and each would sink into the ground at its own end. */
function joined(lines) {
  const left = lines.filter((l) => l.length > 1), same = (p, q) => p.lat === q.lat && p.lon === q.lon;
  for (let i = 0; i < left.length; i++) for (let k; (k = left.findIndex((l, j) => j !== i && same(left[i].at(-1), l[0]))) >= 0; ) {
    left[i] = [...left[i], ...left[k].slice(1)];
    left.splice(k, 1);
    if (k < i) i--;
  }
  return left;
}

/** The nearest spot on some pieces: its distance, the side (above 0 is right of the line, the low side of a cliff), which line it is on, how far along it and how far from its nearer end. */
function nearestOn(pieces, x, y, far) {
  let best = null, least = far;
  for (const [a, b, dx, dy, length, from, whole, line] of pieces) {
    if (x < Math.min(a, a + dx) - least || x > Math.max(a, a + dx) + least + 1e-6 || y < Math.min(b, b + dy) - least || y > Math.max(b, b + dy) + least) continue;
    const t = unit(((x - a) * dx + (y - b) * dy) / length ** 2), px = a + t * dx, py = b + t * dy, distance = Math.hypot(x - px, y - py);
    // Two pieces meet in a bend, and there only the one that faces the spot more squarely knows its side.
    const side = (dy * (x - a) - dx * (y - b)) / length, tied = best && Math.abs(distance - least) < 1e-6;
    if (tied ? Math.abs(side) <= Math.abs(best.side) : distance >= least) continue;
    least = distance;
    best = { distance, side, line, along: from + t * length, end: Math.min(from + t * length, whole - from - t * length) };
  }
  return best;
}

/** The clifftop's height every 10 m along each line: the highest ground just inland, evened out with its neighbors, so a bend in the line doesn't leave a rib across the top. */
function topsOf(pieces, heightAt) {
  const lines = [];
  for (const [a, b, dx, dy, length, from, , line] of pieces) for (let k = Math.ceil(from / 10); k * 10 < from + length; k++) {
    const t = (k * 10 - from) / length, ux = dx / length, uy = dy / length;
    (lines[line] ??= [])[k] = Math.max(...TOP.map((d) => heightAt(a + t * dx - uy * d, b + t * dy + ux * d) ?? 0));
  }
  return lines.map((list) => list.map((_, k) => { const near = list.slice(Math.max(0, k - 4), k + 5); return near.reduce((sum, v) => sum + v, 0) / near.length; }));
}

/** Bare ground with the sea cliffs put back. A height every 30 m spreads a cliff of 25 to 40 m over 100 m, so the beach became a hillside. OpenStreetMap has the line of each cliff, and it runs through the middle of that slope, so the ground goes from sand to the clifftop just behind it. */
async function cliffGround(box, say) {
  say("Reading bare ground from GEDTM30...");
  // Not `townGround`: it lowers the ground until no road is steep, and here it cut up to 23 m off real hillsides. Varkala has no tall buildings that could leave false hills.
  const bare = await bareGround(box), ground = (lat, lon) => { const z = bare(lat, lon); return z === null ? null : Math.max(0, z); }, [s, w, n, e] = box, { to, back } = metersFrom([(s + n) / 2, (w + e) / 2]);
  const bounds = [s - 0.003, w - 0.003, n + 0.003, e + 0.003].map((v) => v.toFixed(5));
  const lines = await overpass(`[out:json][timeout:30];way["natural"~"^(coastline|cliff)$"](${bounds.join(",")});out tags geom;`);
  const of = (kind) => lines.filter((way) => way.tags?.natural === kind).map((way) => (way.geometry ?? []).filter(Boolean));
  const projection = project([(s + n) / 2, (w + e) / 2]), edge = Math.round((n - s) * METERS) + 400;
  const land = (landFrom(of("coastline").map((l) => l.map(projection.to)), edge) ?? []).map((ring) => insideOf(ring));
  const coast = piecesOf(of("coastline").map((l) => l.map(to))), cliffs = piecesOf(joined(of("cliff")).map((l) => l.map(to)));
  const tops = topsOf(cliffs, (x, y) => ground(...back(x, y)));
  const court = metersFrom(COURT.at), level = [-30, -10, 10, 30].flatMap((x) => [-30, -10, 10].map((y) => ground(...court.back(x, y)))).sort((a, b) => a - b)[6];
  return (lat, lon) => {
    const [east, north] = court.to({ lat, lon }), [right, left, up, down] = COURT.reach, off = Math.hypot(Math.max(0, east - right, -left - east), Math.max(0, north - up, -down - north));
    const whole = 1 - smooth(off / COURT.fade), height = coastal(lat, lon);
    return height === null ? null : height + (level - height) * whole;
  };
  function coastal(lat, lon) {
    // The sea is flat. Not `fromSea`, which lets no ground be higher than its distance from the water: North Cliff stands 10 m from it, and lost its top.
    if (land.length && !land.some((on) => on(projection.to({ lat, lon })))) return 0;
    const height = ground(lat, lon);
    if (height === null) return null;
    const [x, y] = to({ lat, lon }), shore = nearestOn(coast, x, y, 200)?.distance ?? 200;
    const near = smooth((INLAND[1] - shore) / (INLAND[1] - INLAND[0])), open = height + (Math.min(height, SHORE * shore) - height) * near, cliff = nearestOn(cliffs, x, y, BLUR);
    if (!cliff) return open;
    const list = tops[cliff.line], k = Math.min(list.length - 1, cliff.along / 10), i = Math.floor(k), top = list[i] + ((list[i + 1] ?? list[i]) - list[i]) * (k - i);
    const sand = Math.min(height, FOOT, SAND * shore);
    const out = cliff.side > 0 ? cliff.distance : -cliff.distance, climb = unit((RIM + FACE - out) / FACE), real = climb < 1 ? sand + (top - sand) * climb : Math.max(height, top);
    // The blur fades out toward the edge of its reach and toward the ends of the line, so nothing jumps there.
    const share = smooth((BLUR - cliff.distance) / 25) * smooth(cliff.end / 60);
    return open + (real - open) * share;
  }
}

/** Meters east and north of a spot, both ways. */
function metersFrom([lat0, lon0]) {
  const kx = METERS * Math.cos((lat0 * Math.PI) / 180);
  return { to: ({ lat, lon }) => [(lon - lon0) * kx, (lat - lat0) * METERS], back: (x, y) => [lat0 + y / METERS, lon0 + x / kx] };
}

/** Overture's outlines, without a strip that stands in the temple's north hall, which the map already has. */
async function outsideTemple(box, say) {
  const { to } = metersFrom(COURT.at);
  return (await overturePieces(box, say)).filter(({ ring }) => !ring.every(([lon, lat]) => { const [x, y] = to({ lat, lon }); return x > -20 && x < 14 && y > 8 && y < 23; }));
}

// Varkala, whose beaches lie under laterite cliffs that run along most of the shore. The map lacks most of the houses among the palms.
export default {
  box: [8.685, 76.66, 8.79, 76.775],
  ground: cliffGround,
  groundSource: { ...GEDTM, used: "Bare ground, with the sea cliffs drawn along their lines on OpenStreetMap" },
  mountains: true, step: 10, calm: true,
  // The world's heights have pits of up to 3.5 m in the sea here, and the lowest spot counts as zero, so they lifted all the land. No land on this map lies below the sea.
  settle: (up) => up.map((v) => Math.max(v, 0)),
  outlines: outsideTemple, houses: unmapped, joins: true, square: true,
  // Coconut palms stand in most gardens. The share of the typical trees is a guess, because no open survey counts them here.
  palms: () => 0.5,
  source: {
    name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings",
    license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)",
    url: "https://docs.overturemaps.org/attribution/",
    used: "Houses that OpenStreetMap doesn't have",
  },
  // February 6, 2025 was almost cloud-free (0.5%) over tile 43PFK, which covers the whole map.
  greenery: {
    day: "S2B_MSIL2A_20250206T050909_R019_T43PFK_20250206T071445",
    cover: "ESA_WorldCover_10m_2021_v200_N06E075",
    source: {
      name: "Contains modified Copernicus Sentinel data 2025; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium",
      license: "CC BY 4.0",
      url: "https://esa-worldcover.org/en/data-access",
      used: "Where the ground is green and trees stand, and where there is farmland",
    },
  },
};
