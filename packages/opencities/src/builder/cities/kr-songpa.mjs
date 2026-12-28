import { METERS } from "../geo.mjs";
import { GEDTM, townGround } from "../gedtm.mjs";

// Even the bare ground model kept these two wide roofs, up to 17 m high: Lotte World's indoor park and the Olympic Swimming Pool. Jamsil is flat there.
const roofs = [[37.5113, 127.0982, 280], [37.5209, 127.1271, 130]];

/** The ground under a roof, never higher than the streets around it. */
async function ground(...args) {
  const at = await townGround(...args);
  const caps = roofs.map(([lat, lon, r]) => {
    const kx = METERS * Math.cos((lat * Math.PI) / 180), away = (a, b) => Math.hypot((a - lat) * METERS, (b - lon) * kx);
    const around = Array.from({ length: 24 }, (_, i) => at(lat + (r * Math.sin((i * Math.PI) / 12)) / METERS, lon + (r * Math.cos((i * Math.PI) / 12)) / kx)).filter((z) => z !== null).sort((a, b) => a - b);
    return { r, away, street: around[around.length >> 1] ?? Infinity };
  });
  return (lat, lon) => {
    const z = at(lat, lon), cap = caps.find((c) => c.away(lat, lon) < c.r);
    return z === null || !cap ? z : Math.min(z, cap.street);
  };
}

// The world's usual heights read Jamsil's towers as hills.
export default { box: [37.46, 127.066, 37.545, 127.162], ground, groundSource: GEDTM, bare: true };
