// Ground heights for Cape Town, where a dense downtown stands at the foot of a cliff 700 m high.
import sharp from "sharp";
import { GEDTM, townGround } from "./gedtm.mjs";
import { getBytes } from "./net.mjs";

/** The credit for the ground downtown. The mountain keeps the world's heights. */
export const TOWN = { ...GEDTM, used: "Ground heights in the city, below about 100 m" };

/** How high the bare ground is where the change to the world's heights begins and ends, in meters. */
const FROM = 60, TO = 120;
/** How much of the world's height counts where the bare ground is `z` meters high: none in the city, all of it on the mountain. */
export const upslope = (z) => { const t = Math.min(1, Math.max(0, (z - FROM) / (TO - FROM))); return t * t * (3 - 2 * t); };

/** Bare ground in the city, where the world's heights hold part of the towers and lift Adderley Street by 10 m and more. On the mountain it is the other way around: the bare ground cuts up to 60 m off the edge of the cliffs, so the world's heights stay. The two are blended on the slopes between. */
export async function capeGround(box, say, ways) {
  const town = await townGround(box, say, ways);
  return (lat, lon, world) => { const z = town(lat, lon); if (z === null) return null; const t = upslope(z); return z * (1 - t) + world * t; };
}

/** Table Mountain and the range behind it, and then Lion's Head, without the towns below, as [latitude, longitude] corners. */
const CLIFFS = [[[-33.9475, 18.4], [-33.9475, 18.437], [-33.985, 18.425], [-34.05, 18.4], [-34.05, 18.37], [-33.985, 18.383], [-33.962, 18.3925]], [[-33.931, 18.3845], [-33.931, 18.3935], [-33.9395, 18.3935], [-33.9395, 18.3845]]];
const within = (lat, lon, ring) => ring.reduce((on, [a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; return b > lon !== d > lon && lat < ((c - a) * (lon - b)) / (d - b) + a ? !on : on; }, false);
const onCliffs = (lat, lon) => CLIFFS.some((ring) => within(lat, lon, ring));
/** The reservoirs on top lie across the map's edge, where no water is painted, so their black water gets the color of water here. */
const LAKES = [[-33.9735, 18.398], [-33.9735, 18.412], [-33.985, 18.412], [-33.985, 18.398]], WATER = [62, 86, 95];
const ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How far a spot this bright, from 0 to 255, is from any rock or plant there: 0 for an ordinary one, 1 for pure black or white. */
export const falseLight = (l) => Math.max(1 - ease(22, 48, l), ease(150, 190, l));

/** Evens out the cliffs. The satellite's correction for steep slopes turns those in shade pure black or white. They take the color around them, a little darker or lighter. `box` is [west, south, east, north]. */
export async function evenCliffs(data, size, [w, s, e, n]) {
  const cell = ((n - s) * 111320) / size, off = new Float32Array(size * size), plain = Buffer.alloc(size * size * 3), share = Buffer.alloc(size * size * 3), out = Buffer.from(data), raw = { raw: { width: size, height: size, channels: 3 } };
  const place = (i) => [n - ((Math.floor(i / size) + 0.5) / size) * (n - s), w + (((i % size) + 0.5) / size) * (e - w)];
  let any = false;
  for (let i = 0; i < size * size; i++) {
    const k = i * 3, light = data[k] * 0.3 + data[k + 1] * 0.59 + data[k + 2] * 0.11, f = falseLight(light);
    if (f && onCliffs(...place(i))) { off[i] = f; any = true; }
    for (let c = 0; c < 3; c++) { plain[k + c] = data[k + c] * (1 - f); share[k + c] = 255 * (1 - f); }
  }
  if (!any) return out;
  const soft = (b) => sharp(b, raw).blur(Math.max(1, 90 / cell)).raw().toBuffer(), [near, much] = await Promise.all([soft(plain), soft(share)]);
  for (let i = 0; i < size * size; i++) if (off[i]) {
    const lake = data[i * 3 + 1] < 60 && within(...place(i), LAKES);
    for (let c = 0; c < 3; c++) {
      const k = i * 3 + c, around = Math.min(255, (near[k] * 255) / Math.max(8, much[k])), dark = data[k] < around;
      out[k] = Math.min(255, Math.round(data[k] * (1 - off[i]) + (lake ? WATER[c] : around * (dark ? 0.8 : 1.15)) * off[i]));
    }
  }
  return out;
}
/** One square photo between two corners, [west, south, east, north]. `space` gives the addresses of the satellite's layers. */
export async function capePhoto(box, size, space, net = { timeout: 90_000 }) {
  const layers = await Promise.all(space(box, size).map((a) => getBytes(a, net))), day = await sharp({ create: { width: size, height: size, channels: 4, background: "#0000" } }).composite(layers.map((input) => ({ input }))).removeAlpha().raw().toBuffer();
  return sharp(await evenCliffs(day, size, box), { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}
