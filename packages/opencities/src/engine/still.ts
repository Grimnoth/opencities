import type * as THREE from "three";
import type { Ground } from "./hills.ts";

/** A picture of the city as it looks right now, without anyone who roams there, and what is at each spot of it. */
export type Still = {
  /** A JPEG with the credit on it. */
  picture: Blob; width: number; height: number;
  /** Where it was taken from: the height is above the sea, and `facing` is an angle, both as in an invitation. `tilt` is how far up it looks, in radians. */
  eye: { lat: number; lon: number; y: number; facing: number; tilt: number };
  /** What is at a spot of the picture, from 0 to 1 each way: a building or a sight with its map id, or just a place on the ground. Null for the sky. */
  under(x: number, y: number): { id: string | null; at: [lat: number, lon: number] } | null;
};
export type Crop = { x: number; y: number; width: number; height: number };
/** The longest side of a still, in pixels, and the most bytes it may take. */
export const LONGEST = 1280, HEAVIEST = 500_000;

/** The middle of a picture, never taller than 3:4 and never wider than 3:2. */
export function cropOf(width: number, height: number): Crop {
  const w = Math.min(width, Math.floor(height * 1.5)), h = Math.min(height, Math.floor(width / 0.75));
  return { x: Math.floor((width - w) / 2), y: Math.floor((height - h) / 2), width: w, height: h };
}
/** Where a spot of the cut picture is on the whole screen, from -1 to 1 each way as a camera counts. */
export const onScreen = (c: Crop, width: number, height: number, x: number, y: number): [number, number] => [((c.x + x * c.width) / width) * 2 - 1, 1 - ((c.y + y * c.height) / height) * 2];

/** Does something while these are out of sight. Whatever was visible is back afterwards, also when it fails. */
export function without<T>(parts: THREE.Object3D[], run: () => T): T {
  const shown = parts.filter((p) => p.visible);
  for (const p of shown) p.visible = false;
  try { return run(); } finally { for (const p of shown) p.visible = true; }
}

/** Where a look first meets the ground, or null when it ends in the sky. */
export function groundUnder({ origin: o, direction: d }: THREE.Ray, ground: Ground, far: number): THREE.Vector3 | null {
  const below = (k: number) => ground(o.x + d.x * k, o.z + d.z * k) >= o.y + d.y * k;
  for (let near = 0; near < far;) {
    let k = Math.min(far, near + Math.max(1, near * 0.01));
    if (below(k)) {
      for (let i = 0; i < 12; i++) { const middle = (near + k) / 2; if (below(middle)) k = middle; else near = middle; }
      return o.clone().addScaledVector(d, k);
    }
    near = k;
  }
  return null;
}

/** A copy of the picture on the screen, with the credit that the map licenses require. It must be made right after the picture is drawn. */
export function credited(view: HTMLCanvasElement, credit: string, crop: Crop = { x: 0, y: 0, width: view.width, height: view.height }, longest = Infinity) {
  const out = document.createElement("canvas"), c = out.getContext("2d"), scale = Math.min(1, longest / Math.max(crop.width, crop.height));
  if (!c) return null;
  out.width = Math.round(crop.width * scale); out.height = Math.round(crop.height * scale);
  c.imageSmoothingQuality = "high";
  c.drawImage(view, crop.x, crop.y, crop.width, crop.height, 0, 0, out.width, out.height);
  const size = Math.max(11, Math.round(out.width / 90)), pad = size / 2, lines: string[] = [];
  c.font = `500 ${size}px system-ui,sans-serif`;
  for (const part of credit.split(" | ")) {
    const longer = lines.length ? `${lines[lines.length - 1]} | ${part}` : part;
    if (lines.length && c.measureText(longer).width <= out.width - pad * 2) lines[lines.length - 1] = longer; else lines.push(part);
  }
  const wide = Math.max(...lines.map((l) => c.measureText(l).width)) + pad * 2, tall = lines.length * size * 1.4 + pad;
  c.fillStyle = "rgba(10,10,10,.6)";
  c.fillRect(out.width - wide, out.height - tall, wide, tall);
  c.fillStyle = "#fff"; c.textAlign = "right"; c.textBaseline = "top";
  lines.forEach((l, i) => c.fillText(l, out.width - pad, out.height - tall + pad / 2 + i * size * 1.4));
  return out;
}
/** A JPEG that isn't heavier than it may be. A city full of detail loses a little sharpness for that. */
export async function lightJpeg(from: HTMLCanvasElement, heaviest = HEAVIEST) {
  let picture: Blob | null = null;
  for (const quality of [0.86, 0.72, 0.5]) {
    picture = await new Promise<Blob | null>((done) => from.toBlob(done, "image/jpeg", quality));
    if (!picture || picture.size <= heaviest) break;
  }
  return picture;
}
