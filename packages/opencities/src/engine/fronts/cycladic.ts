import { type House, type Kit, rgb, shade } from "./kit.ts";
import { pick } from "./parts.ts";

/** Doors, shutters and frames, as they are painted most often: blues first, then greens, browns and a dark red. */
const PAINT = ["#2a5c9f", "#2a5c9f", "#3d7fbd", "#5f93b8", "#3f6f5c", "#6b3c26", "#6b3c26", "#7c2d27", "#8a97a0", "#f1efe8"], DARK = rgb("#272b30"), PANE = rgb("#4a5a68"), WHITE = rgb("#fbfaf6"), STEP = rgb("#e6e2d8"), STONE = rgb("#8a7462"), PARASOL = ["#f6f1e4", "#f6f1e4", "#e9dcc0", "#c9c2b2"], FLOWERS = rgb("#c0286e"), LEAVES = rgb("#4c6b34");

/** A door under a round top, set in the thick wall. */
function door(k: Kit, u: number, h: number, w: number, high: number, v: number, paint: readonly number[], far: boolean, fine: boolean) {
  const spring = h + high - w / 2;
  k.panel(u - w / 2, u + w / 2, h, far ? h + high : spring, v, paint);
  if (far) return;
  k.arch(u, w, spring, v, DARK);
  k.panel(u - w / 2, u + w / 2, spring - 0.05, spring + 0.03, v + 0.02, paint);
  if (fine) { k.panel(u - 0.02, u + 0.02, h, spring - 0.05, v + 0.02, shade(paint, 0.6)); for (const s of [-1, 1]) k.panel(u + s * w * 0.25 - w * 0.15, u + s * w * 0.25 + w * 0.15, h + high * 0.42, spring - 0.2, v + 0.02, DARK); }
}

/** A small window with a painted frame, sometimes with shutters or a round top. */
function pane(k: Kit, u: number, h: number, w: number, high: number, v: number, paint: readonly number[], shut: boolean, arched: boolean, far: boolean) {
  if (far) return k.panel(u - w / 2, u + w / 2, h, h + high, v, shut ? paint : DARK);
  k.window(u, w, h, h + high, v, paint, "upright");
  // The round top keeps the frame's color all around, or it looks like a loose piece above the window.
  if (arched) { k.arch(u, w + 0.18, h + high + 0.09, v + 0.06, paint); k.arch(u, w - 0.04, h + high + 0.09, v + 0.07, PANE); }
  if (shut) for (const s of [-1, 1]) k.panel(u + s * (w * 0.75 + 0.1) - w * 0.25, u + s * (w * 0.75 + 0.1) + w * 0.25, h - 0.03, h + high + 0.03, v + 0.05, paint);
}

/** A lime-washed cube of the Cyclades. The round end of a vault has its door in the middle, a window on each side and a small one above. Other walls have few and small openings, because rubble walls are thick and the sun is strong. */
export function cycladic(house: House) {
  const { k, len, eaves, wall, front, walk: up, roll, gable, round, fine, far = false, gap } = house, v = far ? 0.12 : 0.03;
  const paint = rgb(pick(PAINT, roll(401))), shut = roll(402) < 0.35, tall = eaves - up, own = (salt: number) => roll(salt + (house.nth ?? 0) * 53);
  if (tall < 2 || len < 1.6) return;
  // A white court in front of the door, held up by a wall where the ground falls away.
  if (front && !up && gap > 1.3) {
    const deep = Math.min(2.6, gap - 0.4), below = own(412) < 0.35 ? wall : STONE, more = 0.9;
    k.box(-more, len + more, -3.6, 0.04, 0, deep, below);
    k.quad([-more, 0.05, deep], [len + more, 0.05, deep], [len + more, 0.05, 0], [-more, 0.05, 0], STEP, [0, 1, 0]);
    if (!far && gap < 6) { const gate = own(413) * Math.max(0, len - 1.4); if (gate > 0.4) k.box(-0.1, gate, 0, 0.55, deep - 0.22, deep, wall); if (gate + 1.3 < len) k.box(gate + 1.2, len + 0.1, 0, 0.55, deep - 0.22, deep, wall); }
  }
  if (gable) {
    const mid = len / 2, crown = Math.max(...gable.map((p) => p[1])), w = Math.min(1.05, len * 0.3), high = Math.min(2.25, crown - up - 0.5);
    if (!front && own(403) < 0.5) return;
    // Two floors where the wall is high enough.
    const two = crown - up > 5, low = two ? up : Math.max(up, crown - 4.2);
    if (front) door(k, mid, low, w, high, v, paint, far, fine); else pane(k, mid, low + 1.1, 0.7, 0.9, v, paint, false, true, far);
    if (front && len > 3) for (const s of [-1, 1]) pane(k, mid + s * Math.min(1.5, len * 0.33), low + 0.95, 0.62, 0.95, v, paint, false, false, far);
    if (two) { pane(k, mid, low + 3.5, 0.8, Math.min(1.1, crown - low - 4.1), v, paint, false, true, far); }
    else if (crown - low > 3.4) pane(k, mid, crown - 0.95, 0.42, 0.42, v, paint, false, false, far);
    return;
  }
  const floors = Math.max(1, Math.round(tall / 3)), storey = tall / floors, bays = Math.max(1, Math.round(len / 2.7)), step = len / bays, entry = Math.floor(own(404) * bays);
  for (let f = 0; f < floors; f++) for (let i = 0; i < bays; i++) {
    const u = step * (i + 0.5) + (own(410 + i + f * 7) - 0.5) * step * 0.25, h = up + storey * f, dice = own(430 + i * 3 + f * 11);
    if (front && !f && i === entry) { door(k, u, h, 1, Math.min(2.2, storey - 0.35), v, paint, far, fine); continue; }
    // A window over a door is common. A side wall is mostly bare.
    if (dice > (front ? 0.78 : 0.42)) continue;
    const small = dice < 0.12, w = small ? 0.45 : 0.72, high = small ? 0.45 : 1.05;
    pane(k, u, h + (small ? 1.6 : 1), w, Math.min(high, storey - 1.4), v, paint, shut && !small, !small && dice > 0.5, far);
  }
  if (!front) return;
  // Steps lead up the wall to the terrace on the roof.
  const climb = !round && floors === 1 && len > 4 && gap > 1.2 && own(405) < 0.4;
  if (climb) {
    const count = far ? 4 : 11, run = Math.min(len - 0.3, 3.4) / count, left = own(406) < 0.5;
    for (let i = 0; i < count; i++) { const u = left ? 0.1 + run * i : len - 0.1 - run * (i + 1); k.box(u, u + run, 0, up + (tall * (i + 1)) / count, 0, 0.95, i % 2 ? wall : shade(wall, 0.96)); }
  }
  if (far || round) return;
  if (own(407) < 0.16 && len > 3) {
    // A parasol over the terrace.
    const u = len * (0.3 + 0.4 * own(408)), at = -1.9, top = eaves + 2.5, r = 1.25, cloth = rgb(pick(PARASOL, own(409))), n = 0.92;
    k.box(u - 0.03, u + 0.03, eaves, top, at - 0.03, at + 0.03, STEP);
    k.quad([u - r, top - 0.35, at + r], [u + r, top - 0.35, at + r], [u, top, at], [u, top, at], cloth, [0, n, 0.39]);
    k.quad([u + r, top - 0.35, at - r], [u - r, top - 0.35, at - r], [u, top, at], [u, top, at], cloth, [0, n, -0.39]);
    k.quad([u + r, top - 0.35, at + r], [u + r, top - 0.35, at - r], [u, top, at], [u, top, at], cloth, [0.39, n, 0]);
    k.quad([u - r, top - 0.35, at - r], [u - r, top - 0.35, at + r], [u, top, at], [u, top, at], cloth, [-0.39, n, 0]);
  } else if (own(407) > 0.8) {
    // A square chimney, narrower at its top.
    const u = len * own(408) * 0.8 + 0.3, h = eaves + 1.5;
    k.box(u, u + 0.55, eaves, h, -1.4, -0.85, WHITE); k.quad([u + 0.55, eaves, -1.4], [u, eaves, -1.4], [u, h, -1.4], [u + 0.55, h, -1.4], WHITE, [0, 0, -1]); k.panel(u + 0.14, u + 0.41, h - 0.5, h - 0.15, -0.84, DARK);
  }
  if (fine && !climb && own(411) < 0.14) { const u = entry * step + step * 0.1; k.box(u, u + 0.5, up, up + 2.3, 0.02, 0.3, LEAVES); k.box(u - 0.15, u + 1.1, up + 2, up + 2.6, 0.02, 0.42, FLOWERS); }
}
