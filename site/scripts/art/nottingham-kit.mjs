// What Nottingham's landmarks share: windows with frames, stone railings, columns, the Environment Agency's laser scan, and putting a model on the map.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EA, heights } from "../../../packages/opencities/src/builder/england.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { masonry } from "./masonry.mjs";

const { max, round, PI, cos, sin } = Math;
/** England's scan for crags.mjs. Its "top" is the first echo. */
export const englandLevels = (layer, home, half) => heights(layer === "top" ? "first" : layer, home, half, 1);

export function kit() {
  const k = masonry(), { s } = k;
  const t = {
    ...k,
    /** An opening for `wall` with glass, a sash bar in the middle and crossbars. */
    hole(f, u, w, y0, y1, { deep = 0.35, arch = false, glass = "glass #3a434a", bar = "paint #d9d4c6", cross = 1, lights = 2, rise } = {}) {
      return { u0: u - w / 2, u1: u + w / 2, y0, y1, deep, arch, rise, fill: (h, e) => {
        k.pane(glass, f, h.u0, h.u1, y0, y1, e);
        const top = arch ? y1 - (rise ?? w / 2) * 0.35 : y1;
        for (let i = 1; i < lights; i++) { const v = u - w / 2 + (w * i) / lights; k.pane(bar, f, v - 0.05, v + 0.05, y0, i * 2 === lights ? y1 : top, e + 0.06); }
        for (let i = 1; i <= cross; i++) { const y = y0 + ((y1 - y0) * i) / (cross + 1); k.pane(bar, f, h.u0, h.u1, y - 0.04, y + 0.04, e + 0.06); }
      } };
    },
    /** A raised stone frame around a straight opening, with a ledge under it. */
    frame(m, f, u, w, y0, y1, wide = 0.22, d = 0.12) {
      k.block(m, f, u - w / 2 - wide, u - w / 2, y0, y1, 0, d); k.block(m, f, u + w / 2, u + w / 2 + wide, y0, y1, 0, d);
      k.block(m, f, u - w / 2 - wide, u + w / 2 + wide, y1, y1 + wide, 0, d); k.block(m, f, u - w / 2 - wide - 0.1, u + w / 2 + wide + 0.1, y0 - 0.2, y0, 0, d + 0.12);
    },
    /** A small gable over an opening, straight or round. */
    pediment(m, f, u, wide, y, tall, d, curved = false) {
      const n = curved ? 8 : 2, top = Array.from({ length: n + 1 }, (_, i) => { const q = i / n; return [u + wide / 2 - wide * q, y + 0.12 + tall * (curved ? sin(q * PI) : 1 - Math.abs(2 * q - 1))]; });
      k.block(m, f, u - wide / 2, u + wide / 2, y, y + 0.14, 0, d);
      k.slab(m, f, [[u - wide / 2, y + 0.12], [u + wide / 2, y + 0.12], ...top.slice(1, -1)], 0, d);
    },
    /** A stone railing along a side: rails, piers, and balusters between them. */
    balustrade(m, f, u0, u1, y, tall = 1.2, { d = 0, pier = 5, thick = 0.4, step = 0.5, wide = 0.7 } = {}) {
      const n = max(1, round((u1 - u0) / pier)), part = (u1 - u0) / n;
      k.block(m, f, u0, u1, y, y + 0.22, d - thick, d); k.block(m, f, u0, u1, y + tall - 0.2, y + tall, d - thick - 0.04, d + 0.04);
      for (let i = 0; i <= n; i++) { const u = Math.min(u1 - wide / 2, max(u0 + wide / 2, u0 + part * i)); k.block(m, f, u - wide / 2, u + wide / 2, y, y + tall + 0.12, d - thick - 0.06, d + 0.06); }
      for (let i = 0; i < n; i++) { const a = u0 + part * i + wide / 2, b = u0 + part * (i + 1) - wide / 2, c = max(1, round((b - a) / step)); for (let j = 0; j < c; j++) { const u = a + ((b - a) * (j + 0.5)) / c; for (const e of [d - thick * 0.3, d - thick * 0.7]) k.pane(m, f, u - 0.12, u + 0.12, y + 0.22, y + tall - 0.2, e); const g = { at: (v, h, o) => f.at(u - 0, h, d - thick * 0.5 + v) }; k.pane(m, g, -thick * 0.3, thick * 0.3, y + 0.22, y + tall - 0.2, 0); } }
    },
    /** A half column on a wall, with a base and a capital. */
    column(m, f, u, y0, y1, r, d = 0.1, n = 10) {
      const [x, , z] = f.at(u, 0, d);
      k.turned(m, x, -z, [[r * 1.35, y0], [r * 1.35, y0 + r * 0.5], [r, y0 + r * 0.9], [r * 0.86, y1 - r * 2], [r * 0.95, y1 - r * 1.9], [r * 1.4, y1 - r * 0.5], [r * 1.4, y1]], n);
    },
    /** Moves the whole shape so that its own zero lies `up` meters over the map's ground. */
    raise(up) { k.move(0, up, 0); },
    count() { let n = 0; for (const p of s.sets.values()) n += p.length / 9; return n; },
  };
  return t;
}

/** Saves a shape as .glb and puts it on the map. */
export async function put(folder, file, o) {
  const dir = mkdtempSync(join(tmpdir(), "nottingham-")), path = join(dir, "model.glb");
  try { writeFileSync(path, file); return await addLandmark(folder, path, { by: "jasoncartwright", source: EA.url, license: "ODbL-1.0", credit: EA.name, ...o }, console.log); } finally { rmSync(dir, { recursive: true }); }
}
export const ringOf = (r, n = 24, from = 0) => Array.from({ length: n }, (_, i) => { const a = ((i / n) + from) * 2 * PI; return [r * cos(a), r * sin(a)]; });
