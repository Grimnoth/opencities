import { type Hour, HOURS, type Spot, type Time } from "./light.ts";

/** Where the sun stands: degrees above the horizon, and degrees clockwise from north. */
export type Sun = { high: number; way: number };
const RAD = Math.PI / 180, wrap = (d: number) => ((d % 360) + 360) % 360, sin = (d: number) => Math.sin(d * RAD), cos = (d: number) => Math.cos(d * RAD);

/** The sun over a place at a moment, right to a small part of a degree. From the low-precision formulas of the Astronomical Almanac. */
export function sunAt(date: Date, lat: number, lon: number): Sun {
  const days = date.getTime() / 86400000 - 10957.5, mean = wrap(280.46 + 0.9856474 * days), round = wrap(357.528 + 0.9856003 * days);
  const along = mean + 1.915 * sin(round) + 0.02 * sin(2 * round), tilt = 23.439 - 0.0000004 * days;
  const east = Math.atan2(cos(tilt) * sin(along), cos(along)) / RAD, north = Math.asin(sin(tilt) * sin(along)) / RAD;
  return over(days, east, north, lat, lon);
}
/** Turns a spot among the stars into one above a place. */
function over(days: number, east: number, north: number, lat: number, lon: number): Sun {
  const turn = wrap(280.46062 + 360.98564737 * days) + lon - east;
  return { high: Math.asin(sin(lat) * sin(north) + cos(lat) * cos(north) * cos(turn)) / RAD, way: wrap(Math.atan2(-cos(north) * sin(turn), sin(north) * cos(lat) - cos(north) * sin(lat) * cos(turn)) / RAD) };
}
/** The moon over a place at a moment, right to about half a degree, which is its own width. From the same almanac. */
export function moonAt(date: Date, lat: number, lon: number): Sun {
  const days = date.getTime() / 86400000 - 10957.5, t = days / 36525, wave = (much: number, from: number, speed: number) => much * sin(wrap(from + speed * t));
  const along = 218.32 + 481267.881 * t + wave(6.29, 135, 477198.87) - wave(1.27, 259.3, -413335.36) + wave(0.66, 235.7, 890534.22) + wave(0.21, 269.9, 954397.74) - wave(0.19, 357.5, 35999.05) - wave(0.11, 186.5, 966404.03);
  const aside = wave(5.13, 93.3, 483202.02) + wave(0.28, 228.2, 960400.89) - wave(0.28, 318.3, 6003.15) - wave(0.17, 217.6, -407332.21), tilt = 23.439;
  const x = cos(aside) * cos(along), y = cos(tilt) * cos(aside) * sin(along) - sin(tilt) * sin(aside), z = sin(tilt) * cos(aside) * sin(along) + cos(tilt) * sin(aside);
  const moon = over(days, Math.atan2(y, x) / RAD, Math.asin(z) / RAD, lat, lon);
  // It is so close that someone on the ground sees it lower than someone in the middle of the earth would.
  return { high: moon.high - 0.95 * cos(moon.high), way: moon.way };
}
const spot = (high: number, way: number): Spot => [sin(way) * cos(high), sin(high), -cos(way) * cos(high)];
/** How far the sun moved between two moments, in degrees. */
export const moved = (a: Sun, b: Sun) => { const p = spot(a.high, a.way), q = spot(b.high, b.way); return Math.acos(Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])) / RAD; };

/** How much moonlight there is, from a new moon to a full one. */
const shine = (apart: number) => 0.12 + 0.88 * (1 - cos(apart)) / 2;
/** The night that somebody chooses: its moon always hangs where the view shows it, with the phase it has at that moment. */
export function nightAt(date: Date): Hour {
  // The middle of the earth will do: a phase is the same for everyone.
  const sun = sunAt(date, 0, 0), moon = moonAt(date, 0, 0), apart = moved(sun, moon), night = HOURS.night, size = Math.hypot(...night.disc), disc = night.disc.map((v) => v / size);
  // A growing moon follows the sun down in the west, and a shrinking one rises ahead of it in the east. So the light comes from below, on that side.
  const later = new Date(date.getTime() + 3600000), grows = moved(sunAt(later, 0, 0), moonAt(later, 0, 0)) > apart, to = [grows ? -1 : 1, -0.7, 0], along = to[0] * disc[0] + to[1] * disc[1];
  const side = to.map((v, i) => v - along * disc[i]), long = Math.hypot(...side), [x, y, z] = disc.map((v, i) => v * cos(apart) + (side[i] / long) * sin(apart));
  const k = shine(apart);
  return { ...night, lamp: [x, y, z], lit: night.lit * k, glare: night.glare.map((v) => v * k) as unknown as Spot };
}

/** How gray a sky is when clouds cover this much of it. Up to three quarters, the sun still finds its way through. */
export const overcast = (clouds: number | null) => { const t = Math.min(1, Math.max(0, ((clouds ?? 0) - 0.75) / 0.25)); return 0.8 * t * t * (3 - 2 * t); };

/** The blue minutes after the sun is gone, when the lamps are on and the sky still glows. */
const DUSK: Hour = { sky: "#17274d", mid: "#4a5478", horizon: "#94757f", storm: "#363a48", sun: [0, 1, 0], disc: [0, 0, 0], beam: [0.24, 0.24, 0.34], shade: [0.4, 0.42, 0.58], ground: [0.4, 0.4, 0.54], glare: [0.42, 0.26, 0.2], dark: 0.12, night: 0.7, lit: 0.6 };
const STEPS = (low: Hour): [high: number, hour: Hour][] => [[-12, HOURS.night], [-6, DUSK], [4, low], [21, HOURS.afternoon], [50, HOURS.noon]];
const blend = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => { const x = parseInt(a.slice(i, i + 2), 16); return Math.round(x + (parseInt(b.slice(i, i + 2), 16) - x) * k).toString(16).padStart(2, "0"); }).join("")}`;

/** The time of day that somebody could choose which comes closest. */
export const nameOf = ({ high, way }: Sun): Time => (high < -6 ? "night" : high < 10 ? (way < 180 ? "sunrise" : "sunset") : high < 42 ? "afternoon" : "noon");

/** The light for any height of the sun, between the times of day that somebody can choose. */
export function hourAt({ high, way }: Sun, /** Without one, the night keeps the full moon it is drawn with. */ real?: Sun): Hour {
  if (high <= -12 && !real) return HOURS.night;
  const morning = way < 180, steps = STEPS(morning ? HOURS.sunrise : HOURS.sunset), i = Math.max(1, steps.findIndex(([h]) => high < h)), last = high >= 50;
  const [[from, a], [to, b]] = last ? [steps[3], steps[4]] : [steps[i - 1], steps[i]], k = last ? 1 : Math.max(0, (high - from) / (to - from));
  const n = (x: number, y: number) => x + (y - x) * k, three = (x: Spot, y: Spot): Spot => [n(x[0], y[0]), n(x[1], y[1]), n(x[2], y[2])];
  // Once the last light is nearly gone, the moon of the night takes over. When it isn't up, the city keeps the same soft light, or nobody could see the streets.
  const moon = high < -6, up = real && real.high > 0, bright = !real ? 1 : up ? shine(moved({ high, way }, real)) : 0;
  const glow = moon ? 1 + (bright - 1) * Math.min(1, (-6 - high) / 6) : 1, glare = three(a.glare, b.glare).map((v) => v * glow) as unknown as Spot;
  return {
    sky: blend(a.sky, b.sky, k), mid: blend(a.mid, b.mid, k), horizon: blend(a.horizon, b.horizon, k), storm: blend(a.storm, b.storm, k),
    // The light never comes from very low, or shadows would cross the whole city, and never from straight above, where the shadow's picture has no up.
    sun: moon ? (up ? spot(Math.min(80, Math.max(24, real.high)), real.way) : HOURS.night.sun) : spot(Math.min(80, Math.max(24, high)), way), disc: moon ? (real ? spot(real.high, real.way) : HOURS.night.disc) : spot(high, way),
    beam: three(a.beam, b.beam), shade: three(a.shade, b.shade), ground: three(a.ground, b.ground), glare, ...(moon && real && { lamp: spot(high, way) }),
    dark: n(a.dark, b.dark), night: n(a.night, b.night), lit: moon ? HOURS.night.lit * bright : n(a.lit, b.lit), morning, ...(moon && { moon, rise: Math.max(-9, high) }),
  };
}
