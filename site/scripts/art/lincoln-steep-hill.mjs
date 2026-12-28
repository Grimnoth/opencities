// The Jew's House and Jew's Court, two stone houses at the foot of Steep Hill, drawn for the map of Lincoln.
// Usage, from the main folder: node site/scripts/art/lincoln-steep-hill.mjs places/gb/lincoln [house|court]
// Plans follow OpenStreetMap, and heights are measured from the Environment Agency's laser scan. Fronts are read from openly licensed photos on Wikimedia Commons.
// Each house is drawn with its street front toward the south and then turned to face the street. Heights are meters above the sea.
import { BLACK, BRICK, East, GLASS, North, RUBBLE, STONE, South, TRIM, WHITE, West, box, put, sides, stonework } from "./lincoln-kit.mjs";

const [where = "lincoln-steep-hill.glb", only] = process.argv.slice(2), F = 24, TURN = 59.5, JOINERY = "paint #2b2f2e";
const draw = async (name, { at, ground, building, title }, shape) => { if (only && only !== name) return; const k = stonework(); shape(k); k.move(0, -ground, 0); k.turn(TURN); console.log(name, k.count()); await put(k.save(), where.endsWith(".glb") ? where.replace(/(\.glb)$/, `-${name}$1`) : where, { building, id: `lincoln-jews-${name}`, name: title, at, notes: "Drawn in site/scripts/art/lincoln-steep-hill.mjs. The outline follows OpenStreetMap and the heights are measured from the Environment Agency's laser scan. The street front follows open photos, and the back is estimated." }); };
/** A wide window with white bars, or a dark door. */
const sash = (k, f, u, w, y0, y1) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.22, fill: (_, d) => { k.pane(GLASS, f, u - w / 2, u + w / 2, y0, y1, d); const n = Math.max(2, Math.round(w / 0.42)), h = Math.max(2, Math.round((y1 - y0) / 0.48)); for (let i = 0; i <= n; i++) k.block(WHITE, f, u - w / 2 + (i * w) / n - 0.03, u - w / 2 + (i * w) / n + 0.03, y0, y1, d, d + 0.07); for (let i = 0; i <= h; i++) k.block(WHITE, f, u - w / 2, u + w / 2, y0 + (i * (y1 - y0)) / h - 0.03, y0 + (i * (y1 - y0)) / h + 0.03, d, d + 0.07); } });
const door = (k, f, u, w, y0, y1) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.3, fill: (_, d) => { k.pane(JOINERY, f, u - w / 2, u + w / 2, y0, y1, d); k.block(BLACK, f, u - 0.03, u + 0.03, y0, y1, d, d + 0.03); } });
/** A small window that stands up from the roof, `d` behind the front. */
const dormer = (k, f, u, y, d, w = 1.05, h = 1.35) => { k.solid(WHITE, f, u - w / 2, u + w / 2, y, y + h, -d - 1.6, -d); k.pane(GLASS, f, u - w / 2 + 0.12, u + w / 2 - 0.12, y + 0.12, y + h - 0.12, -d + 0.01); for (const q of [-0.13, 0.13]) k.pane(WHITE, f, u + q - 0.025, u + q + 0.025, y + 0.12, y + h - 0.12, -d + 0.02); for (const q of [0.45, 0.85]) k.pane(WHITE, f, u - w / 2 + 0.12, u + w / 2 - 0.12, y + q, y + q + 0.05, -d + 0.02); };
const stack = (k, x, y, foot, top, pots, wide = 0.55) => { k.square(BRICK, x, y, [[wide, foot], [wide, top], [wide + 0.1, top + 0.08], [wide + 0.1, top + 0.3]]); for (let i = 0; i < pots; i++) k.turned("brick #a8623f", x, y + (i - (pots - 1) / 2) * 0.5, [[0.15, top + 0.3], [0.12, top + 0.85]], 6); };
const shell = (k, m, p, top, front = []) => { for (const [i, f] of sides(p).entries()) k.wall(m, f, -f.long / 2, f.long / 2, F, top, 0, i ? [] : front); };

// The Jew's House: two round-headed windows, a carved door under a chimney breast, and a shop on each side of it
await draw("house", { at: [53.232138, -0.53879], ground: 27.4, building: "w730333625", title: "Jew's House" }, (k) => {
  const X = 6.15, P = [-X, X, -3.1, 3.1], f = South(-3.1), EAVE = 33.8;
  const round = (u, w, y0, y1) => sash(k, f, u, w, y0, y1);
  shell(k, STONE, box(...P), EAVE, [round(-3.7, 0.8, 31.05, 32.35), sash(k, f, -0.6, 0.8, 31.05, 32.4), sash(k, f, 4.05, 0.85, 31.05, 32.4), sash(k, f, -4.3, 1.7, 27.6, 29.4), door(k, f, -2.65, 0.9, 26.7, 29.1), sash(k, f, -1.2, 1.5, 27.7, 29.4), door(k, f, 1.75, 1.05, 27.1, 29.3), door(k, f, 3.6, 0.75, 27.3, 29.5), sash(k, f, 4.95, 1.6, 28, 29.8)]);
  // Round arches over the two old windows, the left one still with its pair of small openings
  for (const u of [-3.7, 4.05]) { k.arch(TRIM, f, u, 0.72, 32.4, 0.16, 0.1); k.arch(TRIM, f, u, 0.95, 32.4, 0.16, 0.2); k.face("stone #a18a5e", f, k.arched(u, 1.4, 32.39, 33.1, 0.7, 10), 0.03); }
  for (const e of [-0.2, 0.2]) k.face(BLACK, f, k.arched(-3.7 + e, 0.3, 32.4, 32.8, 0.15, 6), 0.05);
  k.string(f, -X, 1, 30.95, 0.12, 0.16); k.string(f, 2.7, X, 30.95, 0.12, 0.16);
  // The door's round arch carries a chimney breast
  k.arch(TRIM, f, 1.75, 0.72, 29.35, 0.2, 0.18); k.arch(TRIM, f, 1.75, 0.95, 29.35, 0.24, 0.34); for (const e of [-1, 1]) k.solid(STONE, f, 1.75 + e * 0.98 - 0.16, 1.75 + e * 0.98 + 0.16, F, 29.4, 0, 0.32); k.solid(STONE, f, 1.1, 2.4, 30.55, 33.5, 0, 0.24); k.solid("paint #26241f", f, 1.4, 2.1, 31.95, 32.2, 0.3, 0.34);
  for (const [a, b, y] of [[-5.35, -0.25, 29.5], [3.1, 5.95, 29.9]]) { k.solid(JOINERY, f, a, b, y, y + 0.16, 0, 0.45); for (const u of [a + 0.1, b - 0.1]) k.solid(JOINERY, f, u - 0.1, u + 0.1, y - 2.2, y, 0, 0.1); }
  k.roof("brick #a2553a", STONE, "x", ...P.slice(0, 2), 0, 3.1, EAVE, 36.6, { over: 0.25 }); dormer(k, f, 2.8, 34.35, 0.55);
  stack(k, -5.5, 0, 35.5, 37.7, 2, 0.6); stack(k, 5.75, 0, 35.5, 38.4, 2);
  const back = box(-X, X, 3.1, 6.95); for (const [i, g] of sides(back).entries()) if (i) k.wall(RUBBLE, g, -g.long / 2, g.long / 2, F, 32.4, 0, i === 2 ? [-3, 0.5, 4].map((u) => sash(k, g, u, 1, 29.6, 31)) : []);
  k.solid("brick #8f5540", North(6.95), -X, X, 32.4, 32.6, -3.9, 0.15);
});

// Jew's Court next door: three floors of rubble, and a wing behind
await draw("court", { at: [53.232227, -0.538715], ground: 28, building: "w730333626", title: "Jew's Court" }, (k) => {
  const X = 4.8, P = [-X, X, -3.8, 3.8], f = South(-3.8), EAVE = 35.1;
  shell(k, RUBBLE, box(...P), EAVE, [sash(k, f, -2.5, 1.5, 33.4, 34.5), sash(k, f, 2.3, 1.45, 33.5, 34.6), sash(k, f, -2.5, 1.55, 31, 32.1), sash(k, f, 2.3, 1.45, 31.2, 32.3), sash(k, f, -3.2, 1.8, 28.6, 29.8), door(k, f, -1.6, 0.95, 27.6, 29.8), door(k, f, 0.1, 1.15, 28, 30.8), door(k, f, 1.9, 0.9, 28.3, 30.2), sash(k, f, 3.4, 1.4, 29, 30.2)]);
  for (const [a, b, y] of [[-4.3, -0.9, 30], [-0.6, 0.8, 30.85], [1.2, 4.5, 30.45]]) k.solid(JOINERY, f, a, b, y, y + 0.18, 0, 0.18); for (const u of [-2.5, 2.3]) k.solid("paint #40352b", f, u - 0.95, u + 0.95, 32.35, 32.5, 0, 0.06);
  k.roof("brick #6b4a3d", RUBBLE, "x", -X, X, 0, 3.8, EAVE, 38.7, { over: 0.2 }); for (const u of [-2.2, 2.4]) dormer(k, f, u, 35.9, 0.9, 1.1, 1.45);
  stack(k, -4.5, 0.5, 37.5, 39.3, 1, 0.4); stack(k, 4.3, 0, 37.5, 40, 0, 0.75);
  const wing = box(-0.8, X, 3.8, 11); for (const [i, g] of sides(wing).entries()) if (i) k.wall(RUBBLE, g, -g.long / 2, g.long / 2, F, 34.6, 0, [-1.4, 1.4].map((u) => sash(k, g, u, 1, 32.2, 33.6)));
  k.roof("brick #7d5040", RUBBLE, "y", 3, 11, 2, 2.8, 34.6, 37.6, { over: 0.15 });
});
