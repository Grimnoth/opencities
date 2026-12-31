import { flatten, type Place } from "./data.ts";
import { fileOf } from "./pack.ts";
import { turnOf } from "./squares.ts";

/** Where the camera starts: the place's own opening view. */
export const homeOf = (place: Place) => {
  const [x, y] = place.view?.at ? flatten(place.center)(place.view.at) : [0, 0];
  return { angle: (-(place.view?.facing ?? 0) * Math.PI) / 180, rise: place.view?.rise ?? 0.34, distance: place.view?.distance ?? Math.min(2400, place.reach * 0.55), x: x / 2, z: -y / 2 };
};
/** How wide the camera sees up and down, in degrees. Tall screens get more. */
export const fovFor = (width: number, height: number) => (width < 640 && width / height < 0.8 ? 54 : 38);
/** Where the camera is over the ground, for choosing which squares come first. */
export const eyeOf = (at: ReturnType<typeof homeOf>, width: number, height: number) => ({ x: at.x + Math.sin(at.angle) * Math.cos(at.rise) * at.distance, z: at.z + Math.cos(at.angle) * Math.cos(at.rise) * at.distance, angle: at.angle, half: Math.atan((Math.tan((fovFor(width, height) * Math.PI) / 360) * width) / height) });

/** The narrowest screen. Whatever it shows of a place, every wider one shows too. */
const NARROW = [360, 800] as const;
/** The files every visitor needs before a place opens, the first one first, without `.json`. The page asks for them while its scripts still load, so the names must be exactly those the viewer asks for in `start`. Places that stream their squares choose for themselves. */
export function firstFiles(place: Place, base: string): { folder: string; at: string; names: string[] } | null {
  const plan = place.squares;
  if (!plan || plan.stream) return null;
  const from = eyeOf(homeOf(place), ...NARROW);
  const seen = plan.spots.map((s) => [turnOf(s, from), s] as const).filter(([turn]) => turn < 0).sort((a, b) => a[0] - b[0]);
  const folder = `${base}/${place.id}`;
  return { folder, at: `${place.files ?? folder}/squares/${plan.made}`, names: [plan.packed ? "base-packed" : "base", ...seen.map(([, s]) => fileOf(s))] };
}
