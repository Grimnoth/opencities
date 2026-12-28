import { GEDTM, townGround } from "../gedtm.mjs";
import { insideOf, METERS, project } from "../geo.mjs";
import { overpass } from "../net.mjs";
import { landFrom } from "../shapes.mjs";

const unit = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const t = unit(v); return t * t * (3 - 2 * t); };

// RWY 14/32 pavement ends and displaced thresholds, in EGM2008 meters.
// AAI eAIP VOTV AD 2.12: https://aim-india.aai.aero/eaip/eaip-v2-04-2026/eAIP/IN-AD%202.1VOTV-en-GB.html
// AAI Type B survey: https://aim-india.aai.aero/eaip/eaip-v2-05-2025/eAIP/VOTV-AOCTB.pdf
const RUNWAY = [
  [8.49319444, 76.90915833, 5.27],
  [8.49055833, 76.91172778, 5.19],
  [8.47217778, 76.92965000, 4.88],
  [8.47130000, 76.93050278, 4.83],
];

function runwayAt(to) {
  const levels = RUNWAY.map(([lat, lon, z]) => [...to({ lat, lon }).map((v) => v / 2), z]);
  const [x, y] = levels[0], [endX, endY] = levels.at(-1);
  const length = Math.hypot(endX - x, endY - y), dx = (endX - x) / length, dy = (endY - y) / length;
  const stations = levels.map(([e, n, z]) => [(e - x) * dx + (n - y) * dy, z]);
  return (east, north, height) => {
    const e = east - x, n = north - y, along = e * dx + n * dy;
    const off = Math.max(Math.abs(e * dy - n * dx), -along, along - length);
    // Keep the pavement and one terrain cell around it at the surveyed grade.
    if (off >= 100) return height;
    const i = along < stations[1][0] ? 1 : along < stations[2][0] ? 2 : 3;
    const [a, za] = stations[i - 1], [b, zb] = stations[i];
    const level = za + (zb - za) * unit((along - a) / (b - a));
    return height + (level - height) * smooth((100 - off) / 53);
  };
}

async function coastalGround(box, say, ways) {
  const ground = await townGround(box, say, ways);
  const [s, w, n, e] = box, projection = project([(s + n) / 2, (w + e) / 2]);
  const edge = Math.round((n - s) * METERS) + 400;
  const bounds = [s - 0.003, w - 0.003, n + 0.003, e + 0.003].map((v) => v.toFixed(5));
  const coast = await overpass(`[out:json][timeout:30];way["natural"="coastline"](${bounds.join(",")});out geom;`, { rounds: 2 })
    .catch((error) => (say(`Trivandrum's shoreline could not be read: ${error.message}`), []));
  const lines = coast.map((way) => (way.geometry ?? []).filter(Boolean).map(projection.to));
  const land = (landFrom(lines, edge) ?? []).map((ring) => insideOf(ring));
  const segments = lines.flatMap((line) => line.slice(1).flatMap(([x, y], i) => {
    const [a, b] = line[i], dx = x - a, dy = y - b, length2 = dx * dx + dy * dy;
    return length2 ? [[a, b, dx, dy, length2]] : [];
  }));
  const runway = runwayAt(projection.to);
  return (lat, lon) => {
    const q = projection.to({ lat, lon }), [x, y] = q;
    if (land.length && !land.some((on) => on(q))) return 0;
    const height = ground(lat, lon);
    if (height === null) return null;
    const adjusted = runway(x / 2, y / 2, height);
    // Taper the shore into the first two inland grid cells, without a step at their edge.
    let nearest = 128 ** 2;
    for (const [a, b, dx, dy, length2] of segments) {
      if (x < Math.min(a, a + dx) - 128 || x > Math.max(a, a + dx) + 128 ||
          y < Math.min(b, b + dy) - 128 || y > Math.max(b, b + dy) + 128) continue;
      const t = unit(((x - a) * dx + (y - b) * dy) / length2);
      nearest = Math.min(nearest, (x - a - t * dx) ** 2 + (y - b - t * dy) ** 2);
    }
    const distance = Math.sqrt(nearest);
    const shore = Math.min(adjusted, 0.04 * distance);
    return adjusted + (shore - adjusted) * smooth((128 - distance) / 32);
  };
}

// Trivandrum, low laterite hills between the sea and the Western Ghats, with houses under coconut palms and garden trees that the map mostly lacks.
export default {
  box: [8.42, 76.86, 8.575, 77.03], ground: coastalGround, hilly: true, calm: true,
  groundSource: { ...GEDTM, used: "Bare ground, adjusted at OpenStreetMap water edges and along the airport runway using Airports Authority of India survey elevations" },
  // The map has over three times as many buildings here as can be drawn, so they are joined into blocks. Leaving the small ones out emptied the fishing villages on the coast.
  joins: true, square: true,
  // Most recorded heights are towers, so houses aren't compared with them.
  towers: true,
  // Coconut palms stand in most gardens. The share of the typical trees is a guess, because no open survey counts them here.
  palms: () => 0.45,
  // On December 27, 2026, the map gave these heights that don't fit their floors, such as 50 m for two. The first list keeps the map's floors.
  // The second has the floors that a better source gives: https://cordialproperty.com/about-us/, https://nikunjambuilders.com/Projects/nikunjam_meridian, and page 14 of https://cag.gov.in/uploads/download_audit_report/2016/Kerala_LSGIs_Report_5_2016_Chapter_3.pdf.
  // Nobody knows the third: 22 floors on a tuition center of 17 by 9 m, 11 on a small temple, and 60 m on the roofs around Padmanabhaswamy Temple.
  trueFloors: {
    w1463682944: 10, w798419406: 4, w1203981213: 2, w1203981450: 2, w1210281238: 2, w798419377: 2, w798769074: 2, w798769090: 2, w1203981912: 1, w1573854682: 3, w798419375: 2, w735310588: 2, w1575533870: 1, w1203981651: 1,
    w803581687: 21, w1189897851: 21, w801371956: 12,
    w802531710: null, w749392045: null, r19399686: null,
  },
  // February 11, 2025, was clear over nearly the whole city.
  greenery: { day: "S2C_MSIL2A_20250211T051001_R019_T43PGK_20250211T102211", cover: "ESA_WorldCover_10m_2021_v200_N06E075", source: { name: "Contains modified Copernicus Sentinel data 2025; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
};
