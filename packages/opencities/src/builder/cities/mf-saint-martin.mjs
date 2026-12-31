import { GEDTM } from "../gedtm.mjs";
import { match } from "../france.mjs";
import { METERS } from "../geo.mjs";
import { roofColors } from "../hachijo.mjs";
import { formOf } from "../lazio.mjs";
import { recordsIn, risesOf, roofTile, SAINT_MARTIN, saintMartinGround } from "../saintmartin.mjs";

/** What the photo shows for black shade and for white paint, measured in four towns. */
const PHOTO = { address: roofTile, veil: [14, 26, 32], white: [246, 250, 249] };
const hex = (rgb) => `#${rgb.map((v) => Math.round(66 + v * 182).toString(16).padStart(2, "0")).join("")}`;
/** Trees hang over many small roofs. And in 2018 some roofs still had a bright blue sheet on them, a year after Hurricane Irma, which is gone by now. */
const leafy = ([r, g, b]) => g > r * 1.12 && g > b * 1.12, sheet = ([r, g, b]) => b > 0.4 && b > r * 1.9 && b > g * 1.3;
/** Nothing the planes saw in 2017 says how high these are. */
const unsure = (t) => /^(ruins|construction|roof|carport)$/.test(t.building ?? "") || Boolean(t.ruins || t.historic === "ruins") || parseInt(t.start_date?.match(/\d{4}/)?.[0] ?? "0", 10) >= 2017;

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);
/** Heights, and typical roofs in the color of the photo. North of the border, France's records say how high the gutter is. South of it, the planes' model does. Neither says what shape a roof has: painted ones and most small ones are low hips and gables of metal or tile, and large pale ones are flat concrete. */
async function roofs(buildings, box, { say = () => {} } = {}) {
  const [s, w, n, e] = box, lat0 = (s + n) / 2, lon0 = (w + e) / 2, kx = METERS * Math.cos((lat0 * Math.PI) / 180), to = (lon, lat) => [(lon - lon0) * kx, (lat - lat0) * METERS];
  const homes = buildings.map((b) => ({ b, ring: lineOf(b) })).filter(({ ring }) => ring.length > 3), rings = homes.map((h) => h.ring);
  match(buildings, await recordsIn(box, to), to);
  const rises = await risesOf(rings, box, say), colors = await roofColors(rings, say, PHOTO);
  let added = 0;
  homes.forEach(({ b, ring }, k) => {
    const t = (b.tags ??= {}), record = b.official?.eaves, color = colors[k], { size, full, wide } = formOf([...ring, ring[0]]), id = Math.abs(b.id ?? k);
    delete b.official;
    const plain = color && Math.max(...color) - Math.min(...color) < 0.09, m = unsure(t) ? null : record ?? rises[k];
    const low = !(m > 11) && size > 24 && full > 0.6 && (plain ? size < 260 && id % 10 < 6 : size < 700), rise = low ? Math.round(Math.min(2.4, Math.max(0.6, wide * 0.17)) * 10) / 10 : 0;
    const seen = color && !leafy(color) && !sheet(color);
    // Under a tree or a sheet the photo shows no roof, so the site draws its usual one.
    if (!t["roof:shape"] && (seen || !low)) { t["roof:shape"] = low ? (id % 5 < 3 ? "hipped" : "gabled") : "flat"; if (low) t["roof:height"] ??= String(rise); }
    if (seen && !t["roof:material"]) t["roof:colour"] ??= hex(color);
    if (m === null || parseFloat(t.height) > 0) return;
    t.height = (m + (seen || t["roof:shape"] ? rise : 0)).toFixed(1);
    b.middle = "rough";
    added++;
  });
  return { added, also: [{ ...GEDTM, used: "Bare ground in the south, together with IGN's model of the surface" }] };
}

/** Coconut palms stand along the beaches and around the hotels. Each is a spot and how far they reach, in meters. The shares are guesses, because no open survey counts them. */
const BEACHES = [[18.0235, -63.049, 700], [18.0365, -63.094, 900], [18.0395, -63.121, 700], [18.052, -63.133, 1000], [18.062, -63.112, 900], [18.069, -63.088, 600], [18.103, -63.056, 700], [18.082, -63.018, 900], [18.056, -63.018, 700], [18.043, -63.024, 600], [18.117, -63.041, 400]];
const palms = (lat, lon) => (BEACHES.some(([a, b, far]) => Math.hypot((lat - a) * METERS, (lon - b) * METERS * 0.951) < far) ? 0.45 : 0.06);

const IGN = { name: "IGN, RGE ALTI, BD TOPO and MNS, edited by OpenCities", license: "Licence Ouverte 2.0", url: "https://geoservices.ign.fr/catalogue", used: "Ground heights, and heights of buildings" };

// Saint Martin, an island of green hills around a lagoon, with one country in the north and another in the south. Nothing on the map shows where the one ends.
// Its outlines on the map were drawn from the same photo, so they lie right on it. The land doesn't go on past the edge of the map, so it has no `mountains`.
export default {
  box: SAINT_MARTIN, roofs, ground: saintMartinGround, whole: true, hilly: true, step: 20, palms, source: IGN, groundSource: IGN,
  // December 9, 2025: no cloud over the land, but some over the sea.
  greenery: { day: "S2C_MSIL2A_20251209T145731_R039_T20QMF_20251209T163910", cover: "ESA_WorldCover_10m_2021_v200_N18W066", dry: true,
    source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where wild trees stand" } },
};
