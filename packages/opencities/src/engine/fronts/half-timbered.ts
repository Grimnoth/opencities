import { type House, rgb, shade } from "./kit.ts";

/** Dark timbers with plaster between them, over a stone ground floor. */
export function halfTimbered({ k, len, eaves, wall, roll, front, street, gap, shop, gable }: House) {
  if (len < 0.4 || eaves < 2.4) return;
  const wood = rgb(["#4a2f20", "#3a271c", "#5a3a26", "#6a2f22"][Math.floor(roll(51) * 4)]), frame = rgb("#e9e2d2"), shutter = rgb(["#6d3b2a", "#3f5a44", "#46586b", "#7c5a3a", "#5a6e4a"][Math.floor(roll(52) * 5)]), stone = rgb(["#b59a80", "#c2ad92", "#a98d78"][Math.floor(roll(53) * 3)]), beam = 0.2;
  const ground = eaves > 4.6 ? 2.75 : 0, floors = Math.max(1, Math.round((eaves - ground) / 2.6)), storey = (eaves - ground) / floors, jetty = street && gap > 1 ? 0.16 : 0, bays = Math.max(1, Math.round(len / 1.25)), wide = len / bays;
  // Windows stand in every other bay, and in pairs on a front with a shop below.
  const lit = (i: number) => wide > 0.9 && (front ? i % 3 !== (bays % 3 === 1 ? 0 : 2) || bays < 3 : i % 3 === 1);
  if (ground) {
    k.panel(0, len, 0, ground, 0.08, stone);
    if (front && !shop) {
      const door = Math.floor(roll(54) * bays), n = Math.max(1, Math.round(len / 2.4));
      for (let i = 0; i < n; i++) {
        const u = (len * (i + 0.5)) / n;
        if (i === door % n) { k.box(u - 0.72, u + 0.72, 0, 2.4, 0.08, 0.16, shade(stone, 1.15)); k.panel(u - 0.52, u + 0.52, 0.1, 2.2, 0.19, wood); k.glass(u - 0.3, u + 0.3, 1.5, 2, 0.21); }
        else { k.window(u, 0.95, 0.95, 2.15, 0.08, shade(stone, 1.2), "upright"); for (const s of [-1, 1]) k.panel(u + s * 0.8 - 0.24, u + s * 0.8 + 0.24, 0.92, 2.2, 0.15, shutter); }
      }
    }
  }
  for (let f = 0; f < floors; f++) {
    const h0 = ground + storey * f, h1 = h0 + storey, v = 0.1 + jetty * (f + (ground ? 1 : 0)), t = v + 0.035;
    if (jetty) k.box(0, len, h0, h1, 0, v, wall); else k.panel(0, len, h0, h1, v, wall);
    // The sill beam is thicker, because the floor above rests on it.
    k.box(0, len, h0, h0 + beam * 1.25, v, v + 0.06, wood);
    k.panel(0, len, h1 - beam, h1, t, wood);
    const rail = h0 + storey * 0.36;
    k.panel(0, len, rail - 0.06, rail + 0.06, t, wood);
    for (let i = 0; i <= bays; i++) { const u = Math.max(beam / 2, Math.min(len - beam / 2, i * wide)); k.panel(u - beam / 2, u + beam / 2, h0 + beam, h1 - beam, t, wood); }
    for (let i = 0; i < bays; i++) {
      const u0 = i * wide + beam / 2, u1 = (i + 1) * wide - beam / 2, u = (u0 + u1) / 2;
      if (lit(i)) {
        k.window(u, Math.min(0.78, wide - 0.4), rail + 0.08, h1 - beam - 0.12, v, frame, "both");
        // Crossed timbers under the window.
        k.strip(u0, h0 + beam, u1, rail, 0.12, t, wood);
        if (roll(55) < 0.6) k.strip(u1, h0 + beam, u0, rail, 0.12, t + 0.005, wood);
        else if (front) k.box(u - 0.45, u + 0.45, rail - 0.02, rail + 0.2, v, v + 0.24, shutter);
      } else {
        const up = i % 2 === 0;
        k.strip(up ? u0 : u1, h0 + beam, up ? u1 : u0, h1 - beam, 0.15, t, wood);
      }
    }
  }
  if (!gable) return;
  // The gable: plaster up to the roof, a beam for each attic floor, short posts and one or two small windows.
  const v = 0.1 + jetty * (floors - (ground ? 0 : 1)), t = v + 0.035, top = Math.max(...gable.map((p) => p[1])), tip = gable.find((p) => p[1] === top)![0];
  if (top - eaves < 0.8) return;
  for (let i = 0; i + 1 < gable.length; i++) {
    const [u0, h0] = gable[i], [u1, h1] = gable[i + 1];
    if (h0 > eaves) k.triangle([u0, eaves, v], [u1, h1, v], [u0, h0, v], wall);
    if (h1 > eaves) k.triangle([u0, eaves, v], [u1, eaves, v], [u1, h1, v], wall);
    k.strip(u0, h0 - 0.1, u1, h1 - 0.1, 0.26, t + 0.02, wood);
  }
  /** From where to where the wall is higher than this. */
  const above = (h: number) => {
    let l = len, r = 0;
    for (let i = 0; i + 1 < gable.length; i++) {
      const [u0, h0] = gable[i], [u1, h1] = gable[i + 1];
      if (h0 >= h) { l = Math.min(l, u0); r = Math.max(r, u0); }
      if (h1 >= h) { l = Math.min(l, u1); r = Math.max(r, u1); }
      if (h0 >= h !== h1 >= h) { const u = u0 + ((u1 - u0) * (h - h0)) / (h1 - h0); l = Math.min(l, u); r = Math.max(r, u); }
    }
    return [l, r];
  };
  for (let h = eaves; h < top - 1; h += 2.3) {
    const [l, r] = above(h), next = Math.min(top - 0.5, h + 2.3), [l1, r1] = above(next);
    k.panel(l, r, h, h + beam, t, wood);
    if (r1 - l1 > 1.1) {
      k.window((l1 + r1) / 2, 0.68, h + 0.75, Math.min(next - 0.25, h + 1.8), v, frame, "both");
      for (const s of [-1, 1]) { const x = (l1 + r1) / 2 + s * 0.56; k.panel(x - 0.08, x + 0.08, h + beam, next, t, wood); }
      if (r1 - l1 > 3) { k.strip(l1 + 0.1, next, l1 + 1, h + beam, 0.14, t, wood); k.strip(r1 - 0.1, next, r1 - 1, h + beam, 0.14, t, wood); }
    } else { const x = Math.max(0.08, Math.min(len - 0.08, tip)); k.panel(x - 0.08, x + 0.08, h + beam, top - 0.4, t, wood); }
  }
}
