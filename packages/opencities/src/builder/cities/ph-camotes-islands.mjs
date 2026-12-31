import { METERS } from "../geo.mjs";
import { WORLDCOVER, woodsFrom } from "../landcover.mjs";
import { overpass } from "../net.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// The Camotes Islands: Pacijan and Poro, two islands joined by a causeway through mangroves. The map lacks many of the houses, and most of the forest, coconut groves and mangroves around them, which `woods` adds.
// The strait between the islands, as [south, west, north, east]. OpenStreetMap's coastline runs behind its mangroves, so the map had open sea there, and nothing under the causeway.
const STRAIT = [10.629, 124.380, 10.6625, 124.4045];
/** The part of the strait that is mangroves and water, between the two shores. */
const inStrait = (lat, lon) => lat > 10.636 && lat < 10.6535 && lon > 124.3845 && lon < 124.3975;
/** Half the width of the causeway's low bank, in meters. Estimated: a two-lane concrete road with narrow shoulders. */
const BANK = 7;

/** A ring as a coastline with its land on the left, in the form OpenStreetMap gives them. */
function shoreOf(id, ring) {
  const turn = ring.reduce((sum, a, i) => { const b = ring[(i + 1) % ring.length]; return sum + a.lon * b.lat - b.lon * a.lat; }, 0), way = turn > 0 ? ring : [...ring].reverse();
  return { type: "way", id, tags: { natural: "coastline" }, geometry: [...way, way[0]] };
}

/** The bank under a road: its line, widened to both sides. */
function bankOf(line) {
  const wide = METERS * Math.cos((line[0].lat * Math.PI) / 180), side = (sign) => line.map((q, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], x = (b.lon - a.lon) * wide, y = (b.lat - a.lat) * METERS, long = Math.hypot(x, y) || 1;
    return { lat: q.lat + (sign * BANK * x) / long / METERS, lon: q.lon - (sign * BANK * y) / long / wide };
  });
  return [...side(1), ...side(-1).reverse()];
}

// Small houses that OpenStreetMap has over the sea, by way. Their low decks are estimated, like the ones on the mapped pier beside the causeway.
const OVER_WATER = [245684549, 245771711, 245782925, 245782945, 245798011, 245867225, 245867234, 246087329, 246087343, 246087371, 246087389, 246087398, 246087405, 246087429, 407167632, 630126503, 1225576713];
/** A deck under a house, about 1.5 m wider on every side. */
function deckOf({ id, geometry }) {
  const ring = geometry.slice(0, -1), wide = METERS * Math.cos((ring[0].lat * Math.PI) / 180), lat = ring.reduce((n, q) => n + q.lat, 0) / ring.length, lon = ring.reduce((n, q) => n + q.lon, 0) / ring.length;
  const out = ring.map((q) => { const x = (q.lon - lon) * wide, y = (q.lat - lat) * METERS, more = 1 + 2 / (Math.hypot(x, y) || 1); return { lat: lat + (y * more) / METERS, lon: lon + (x * more) / wide }; });
  return { type: "way", id: `${id}-deck`, tags: { man_made: "pier", area: "yes" }, geometry: [...out, out[0]] };
}

/** The forest and mangroves, with ground under those in the strait and under the causeway, which the map marks as an embankment. The gaps under its short bridges stay open. Houses over the sea get their decks. */
async function woods(box, say, rock) {
  const all = await woodsFrom(box, say, rock), swamp = await woodsFrom(STRAIT, () => {}, rock);
  const roads = await overpass(`[out:json][timeout:30];way["highway"="primary"]["embankment"="yes"](${STRAIT.join(",")});out geom;`), houses = await overpass(`[out:json][timeout:30];way(id:${OVER_WATER.join(",")})["building"];out geom;`);
  if (!roads.length) throw new Error("the causeway wasn't on the map");
  return [...all, ...swamp.map((w) => shoreOf(`${w.id}-shore`, w.geometry.slice(0, -1))), ...roads.map((w) => shoreOf(`${w.id}-bank`, bankOf(w.geometry))), ...houses.map(deckOf)];
}

// Ground heights 60 m apart, so this wide map stays about as light as Koh Samui's.
export default {
  step: 60,
  // Coconut palms stand all over both islands, and hardly any tree on the map says what it is. The share is an estimate from openly licensed photos. None grow among the mangroves.
  palms: (lat, lon) => (inStrait(lat, lon) ? 0 : 0.5),
  // Most homes are one low story, and nobody has recorded a height here. The map counts the floors of only 25 buildings, mostly two. Estimated from openly licensed photos.
  usual: [4.2, 5.5, 7],
  // The shores of Lake Danao, Santiago Bay, Buho Rock and Bukilat Cave, so the woods are full at every stop of the tour. The last three are along the causeway.
  fuller: [[10.6874, 124.3295], [10.6662, 124.3624], [10.6700, 124.3380], [10.5897, 124.3057], [10.6285, 124.4013], [10.6597, 124.5146], [10.6457, 124.3860], [10.6448, 124.3905], [10.6437, 124.3955]],
  // The map gives its main roads two lanes at most. 9 m is the narrowest road that has cars.
  widest: 9,
  box: [10.46, 124.25, 10.74, 124.54], outlines: overturePieces, houses: unmapped, woods, woodsSource: WORLDCOVER,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
