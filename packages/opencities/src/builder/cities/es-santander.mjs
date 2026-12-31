import { SPAIN, spainGround } from "../spain.mjs";
import { rowOf } from "../sections.mjs";

const roll = (s) => {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32;
};

// Authentic architectural palettes by northern Santander neighborhood (used only when OpenStreetMap lacks wall/roof tags):
// - El Sardinero: bright sunlit coastal whites & pale creams under dark Cantabrian slate or terracotta roofs.
// - Valdenoja: 1990s-2010s Cantabrian red/ochre face-brick & pale stone residential blocks under pitched slate/clay roofs.
// - Cueto & Mataleñas: coastal village whitewashed & sandstone low-rise homes and adosados under steep red clay tile roofs.
const SARDINERO_WALLS = ["#f2f0ea", "#ebe6db", "#e7e1d4", "#f5f3ed", "#e3dac8"];
const SARDINERO_SLATE = ["#4b525c", "#565d67", "#434a54"];
const VALDENOJA_WALLS = ["#b86c50", "#c78260", "#dfd3be", "#e8e1d4", "#ad6149", "#d6c8b2"];
const VALDENOJA_ROOFS = ["#a75d41", "#b46b4c", "#4d545e", "#9a543c", "#585f68"];
const CUETO_WALLS = ["#f1ede4", "#e6decb", "#d9cdb6", "#f4f2ec", "#cfc0a4"];
const CLAY_TILES = ["#a95c40", "#b66848", "#9c533a", "#b06244"];

function typicalRoof({ t, n, size, box: [x, y, u, v], ring, how, height }, projection) {
  if (size < 16 || size > 3200 || t.min_height || t["building:min_level"] || t.layer) return;
  if (/^(industrial|warehouse|greenhouse|garage|garages|shed|roof|carport|transformer_tower)$/.test(t.building ?? "")) return;
  if (t["roof:shape"] && t["roof:shape"] !== "flat") return;

  const { lat, lon } = projection.from([(x + u) / 2, (y + v) / 2]);
  const r = roll(n);

  // 1. El Sardinero coastal strip (Primera & Segunda Playa, Piquío, Mesones, Reina Victoria north)
  if (lat >= 43.4682 && lat <= 43.4825 && lon >= -3.7920 && lon <= -3.7740) {
    if (height > 26) return;
    const isVilla = height <= 11.5 && size <= 500;
    const shape = isVilla ? (r < 0.55 ? "hipped" : "gabled") : "hipped";
    const rise = isVilla ? "2.4" : "2.8";
    const row = rowOf({ ...t, "roof:shape": shape, "roof:height": t["roof:height"] ?? rise }, ring, height);
    row[6] ||= SARDINERO_WALLS[Math.floor(r * SARDINERO_WALLS.length)];
    row[7] ||= isVilla
      ? CLAY_TILES[Math.floor(roll(`${n}r`) * CLAY_TILES.length)]
      : SARDINERO_SLATE[Math.floor(roll(`${n}r`) * SARDINERO_SLATE.length)];
    return row;
  }

  // 2. Valdenoja (Av. de Cantabria, Av. de los Infantes, Calle La Pereda, Av. del Faro south)
  if (lat >= 43.4765 && lat <= 43.4865 && lon >= -3.8065 && lon <= -3.7885) {
    if (height > 29) return;
    const isRow = height <= 11.5 && size <= 420;
    const shape = isRow ? (r < 0.6 ? "gabled" : "hipped") : "hipped";
    const rise = isRow ? "2.4" : "3.0";
    const row = rowOf({ ...t, "roof:shape": shape, "roof:height": t["roof:height"] ?? rise }, ring, height);
    row[6] ||= VALDENOJA_WALLS[Math.floor(r * VALDENOJA_WALLS.length)];
    row[7] ||= isRow
      ? CLAY_TILES[Math.floor(roll(`${n}r`) * CLAY_TILES.length)]
      : VALDENOJA_ROOFS[Math.floor(roll(`${n}r`) * VALDENOJA_ROOFS.length)];
    return row;
  }

  // 3. Cueto, Mataleñas & Cabo Mayor (Inés Diego del Noval, Barrio de Cueto, Mataleñas)
  if (lat >= 43.4790 && lat <= 43.4950 && lon >= -3.8220 && lon <= -3.7860) {
    if (height > 20) return;
    const shape = size <= 240 ? (r < 0.7 ? "gabled" : "hipped") : "hipped";
    const rise = height <= 9 ? "2.4" : "2.8";
    const row = rowOf({ ...t, "roof:shape": shape, "roof:height": t["roof:height"] ?? rise }, ring, height);
    row[6] ||= CUETO_WALLS[Math.floor(r * CUETO_WALLS.length)];
    row[7] ||= CLAY_TILES[Math.floor(roll(`${n}r`) * CLAY_TILES.length)];
    return row;
  }
}

// Smooth isolated false PNOA-LiDAR building-bleed spikes on flat reclaimed waterfront/port plains
// (e.g. Biblioteca Central / Castilla-Hermida / Barrio Pesquero / Estaciones) while preserving real hills and cliffs.
function settleUrbanSpikes(up, across, half, center) {
  const out = Float32Array.from(up);
  const cell = (2 * half) / (across - 1);
  const cosLat = Math.cos((center[0] * Math.PI) / 180);
  const localStreet = (r, c, R) => {
    const vals = [];
    for (let dr = -R; dr <= R; dr++) {
      const rr = r + dr;
      if (rr < 0 || rr >= across) continue;
      for (let dc = -R; dc <= R; dc++) {
        const cc = c + dc;
        if (cc < 0 || cc >= across || dr * dr + dc * dc > R * R) continue;
        const v = up[rr * across + cc];
        if (v > 5.8) vals.push(v);
      }
    }
    if (vals.length < 6) return null;
    vals.sort((a, b) => a - b);
    return vals[Math.floor(vals.length * 0.25)];
  };
  for (let r = 0; r < across; r++) {
    for (let c = 0; c < across; c++) {
      const idx = r * across + c, v = up[idx];
      if (v < 9.5 || v > 18.5) continue;
      const lat = center[0] + (half - r * cell) / 2 / 111320;
      const lon = center[1] + (-half + c * cell) / 2 / (111320 * cosLat);
      if (lat > 43.479 || lon > -3.778) continue;
      const st = localStreet(r, c, 4);
      if (st !== null && st <= 9.6 && v - st > 1.0) {
        const lowSides = [
          r >= 4 ? up[(r - 4) * across + c] : v,
          r + 4 < across ? up[(r + 4) * across + c] : v,
          c >= 4 ? up[r * across + (c - 4)] : v,
          c + 4 < across ? up[r * across + (c + 4)] : v,
        ].filter((x) => x <= 9.8).length;
        if (lowSides >= 2) out[idx] = Math.min(v, st + 0.35);
      }
    }
  }
  for (let r = 1; r < across - 1; r++) {
    for (let c = 1; c < across - 1; c++) {
      const idx = r * across + c;
      if (out[idx] === up[idx]) continue;
      out[idx] = Math.min(out[idx], (out[idx - 1] + out[idx + 1] + out[idx - across] + out[idx + across] + out[idx] * 2) / 6);
    }
  }
  // Two factories whose roofs were read as ground (w377631642 and w377631658). The boxes are meters east and north of
  // the center, then the height above which ground is false, and the height of the yard around it.
  for (const [west, east, south, north, over, yard] of [[-4051, -3832, -2937, -2754, 8, 4], [-4061, -3930, -2713, -2586, 8, 7]]) {
    for (let r = 0; r < across; r++) {
      for (let c = 0; c < across; c++) {
        const x = c * cell - half, y = half - r * cell, idx = r * across + c;
        if (x > west && x < east && y > south && y < north && out[idx] > over) out[idx] = yard;
      }
    }
  }
  return out;
}

// Santander climbs steeply from the bay and El Sardinero beaches up to General Dávila and the cliffs of Cabo Mayor & Mataleñas.
// Using a 16 m bare-earth terrain grid from IGN PNOA-LiDAR keeps coastal cliffs, Piquío and Magdalena crisp.
export default {
  box: [43.40, -3.90, 43.54, -3.68],
  ground: spainGround,
  groundSource: SPAIN,
  settle: settleUrbanSpikes,
  hilly: true,
  whole: true,
  step: 16,
  typicalRoof,
};
