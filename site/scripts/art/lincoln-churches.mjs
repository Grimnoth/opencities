// Four old churches in the lower town, drawn for the map of Lincoln: St Mary-le-Wigford, St Peter at Gowts and St Benedict with their plain old towers, and St Swithin's with its spire.
// Usage, from the main folder: node site/scripts/art/lincoln-churches.mjs places/gb/lincoln [wigford|gowts|benedict|swithin]
// Plans follow OpenStreetMap where it agrees with the Environment Agency's laser scan, and heights are the scan's. Windows and colors are typical for each church and not measured.
// Each church lies along x, from its tower in the west to its chancel in the east, and is then turned. Heights are meters above the street.
import { BLACK, East, LEAD, North, PALE, RUBBLE, SLATE, STONE, South, TILE, TRIM, West, box, put, sides, stonework } from "./lincoln-kit.mjs";

const [where = "lincoln-churches.glb", only] = process.argv.slice(2), F = -2;
const draw = async (name, { at, turn, building, title }, shape) => { if (only && only !== name) return; const k = stonework(); shape(k); k.turn(turn); console.log(name, k.count()); await put(k.save(), where.endsWith(".glb") ? where.replace(/(\.glb)$/, `-${name}$1`) : where, { building, id: `lincoln-church-${name}`, name: title, at, notes: "Drawn in site/scripts/art/lincoln-churches.mjs. The parts and their heights are measured from the Environment Agency's laser scan, on OpenStreetMap's outline. The windows and the colors are estimated." }); };
const spread = (long, pitch) => { const n = Math.max(1, Math.round(long / pitch)); return Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * long); };
/** A part with a gabled roof along x, and pointed windows in the walls that `show` names: n, e, s or w. */
function hall(k, [x0, x1, y0, y1], eave, ridge, { wall = STONE, roof = SLATE, show = "nesw", low = 1.8, wide = 1.3, pitch = 4, big = 2.6 } = {}) {
  for (const [i, f] of sides(box(x0, x1, y0, y1)).entries()) {
    const c = "senw"[i], end = c === "e" || c === "w", holes = !show.includes(c) ? [] : end ? [k.pointed(f, 0, big, low + 0.6, Math.min(ridge - 1.6, low + 0.6 + big * 1.7), { lights: 3 })] : spread(f.long - 1, pitch).map((u) => k.pointed(f, u, wide, low, eave - 0.7, { lights: 2 }));
    k.wall(wall, f, -f.long / 2, f.long / 2, F, eave, 0, holes); if (!end) for (const u of [-f.long / 2 + 0.4, ...spread(f.long - 1, pitch).slice(1).map((v) => v - (f.long - 1) / spread(f.long - 1, pitch).length / 2), f.long / 2 - 0.4]) k.buttress(wall, TRIM, f, u, 0.6, F, [[eave * 0.45, 0.9], [eave * 0.82, 0.5]]);
  }
  k.roof(roof, wall, "x", x0, x1, (y0 + y1) / 2, (y1 - y0) / 2, eave, ridge, { over: 0.2 });
}
/** An aisle whose roof leans on a higher wall at y `to`. */
function aisle(k, [x0, x1], to, out, high, eave, { wall = STONE, roof = LEAD, pitch = 4 } = {}) {
  const [y0, y1] = to < out ? [to, out] : [out, to], s = k.s, p = (x, y, h) => [x, h, -y];
  for (const [i, f] of sides(box(x0, x1, y0, y1)).entries()) { const outer = (i === 0 && out < to) || (i === 2 && out > to); if (i % 2 === 0 && !outer) continue;
    k.wall(wall, f, -f.long / 2, f.long / 2, F, eave, 0, outer ? spread(f.long - 1, pitch).map((u) => k.pointed(f, u, 1.5, 1.6, eave - 0.6, { lights: 2 })) : [k.pointed(f, 0, 1.4, 1.7, eave - 0.6, { lights: 2 })]); }
  const e = out > to ? 0.2 : -0.2, q = [p(x0 - 0.1, out + e, eave), p(x1 + 0.1, out + e, eave), p(x1 + 0.1, to, high), p(x0 - 0.1, to, high)]; s.quad(roof, ...(out < to ? q : q.reverse()));
  for (const x of [x0, x1]) { const t = [p(x, out, eave), p(x, to, eave), p(x, to, high)]; s.tri(wall, ...((x === x1) === (out < to) ? t : t.reverse())); }
}
/** A square tower with bell openings near the top. */
function tower(k, [x0, x1, y0, y1], top, { wall = RUBBLE, bell = 4.2, crown = true, strings = [0.45, 0.72], twin = true } = {}) {
  for (const [i, f] of sides(box(x0, x1, y0, y1)).entries()) {
    const w = f.long / 2, y = top - bell; k.wall(wall, f, -w, w, F, top, 0, [...(twin ? [-0.55, 0.55].map((u) => k.pointed(f, u, 0.75, y, y + 2.3, { lights: 1, glass: BLACK, rise: 0.4, mould: 0.12 })) : [k.pointed(f, 0, 1.7, y - 0.6, y + 2.8, { lights: 2, glass: BLACK })]), ...(i === 3 ? [k.pointed(f, 0, 1.3, F, 2.4, { lights: 1, glass: BLACK, rise: 0.7 })] : [])]);
    for (const t of strings) k.string(f, -w, w, top * t, 0.14, 0.24); k.string(f, -w, w, top - 0.1, 0.2, 0.3); if (crown) k.battlement(wall, f, -w, w, top, { low: 0.4, high: 0.6, wide: 0.7, pitch: (2 * w) / Math.round(w * 1.5), thick: 0.35, cap: TRIM });
  }
  k.lid(LEAD, box(x0, x1, y0, y1), top + 0.02);
}

await draw("wigford", { at: [53.226602, -0.540954], turn: -20, building: "w136077225", title: "St Mary-le-Wigford" }, (k) => {
  tower(k, [-21.2, -15.4, 0, 5.8], 21.6); hall(k, [-15.4, 8, 0.6, 8.4], 7.4, 11.8); hall(k, [-10, 8, -5.1, 0.6], 6.8, 10, { pitch: 4.4, show: "sew", big: 2 });
  for (const [b, y] of [[box(-1.8, 17.4, -9.6, -5.1), 3.6], [box(8, 17.4, -5.1, 3), 3.9]]) { for (const f of sides(b)) k.wall(PALE, f, -f.long / 2, f.long / 2, F, y); k.lid(LEAD, b, y); }
});
await draw("gowts", { at: [53.22179, -0.5439], turn: -16.7, building: "w71746513", title: "St Peter at Gowts" }, (k) => {
  tower(k, [-12.4, -7.2, -3, 2.2], 21.8); hall(k, [-7.2, 8, -5.6, 1.6], 7.6, 11, { show: "" }); hall(k, [8, 20, -5.6, 1.6], 7, 11, { show: "se" }); hall(k, [8, 19, 1.6, 7], 6.8, 10.4, { show: "ne", big: 1.8 });
  aisle(k, [-9, 6.2], -5.6, -9.4, 7, 5); aisle(k, [-7.2, 8], 1.6, 8, 7.2, 4.6);
});
await draw("benedict", { at: [53.228176, -0.541241], turn: -10.5, building: "w238363707", title: "St Benedict" }, (k) => {
  tower(k, [-7.7, -2.7, -2.8, 2.4], 12.6, { bell: 3.6 }); hall(k, [-4.5, 8.1, -9.9, -4], 5.6, 9.4, { roof: TILE, show: "sew", pitch: 4 }); aisle(k, [-2.7, 8.1], -4, 2.4, 6.8, 4.4, { roof: TILE });
});
await draw("swithin", { at: [53.229096, -0.537225], turn: -10, building: "w725200251", title: "St Swithin's Church" }, (k) => {
  const T = [-24.4, -17.6, -0.8, 6], c = [-21, 2.6]; tower(k, T, 26, { wall: STONE, twin: false, bell: 5.4, crown: false, strings: [0.36, 0.66] });
  for (const f of sides(box(...T))) for (const u of [-2.9, 2.9]) k.buttress(STONE, TRIM, f, u, 0.9, F, [[9, 1.3], [17, 0.9], [24, 0.5]]);
  for (const [i, f] of sides(box(...T)).entries()) { k.openwork(TRIM, f, -3.4, 3.4, 26.1, 1.2); const [x, y] = [[T[0], T[2]], [T[1], T[2]], [T[1], T[3]], [T[0], T[3]]][i]; k.square(TRIM, x + (i === 0 || i === 3 ? 0.4 : -0.4), y + (i < 2 ? 0.4 : -0.4), [[0.5, 26], [0.5, 28.2], [0.62, 28.3], [0.05, 32]]); }
  k.spire(PALE, c, 2.75, 26.2, 52); for (const f of sides(k.ngon8(c, 2.6)).filter((_, i) => i % 2)) { k.solid(TRIM, f, -0.5, 0.5, 27, 30.2, -1.2, 0.12); k.face(BLACK, f, k.arched(0, 0.62, 27.5, 29.9, 0.45, 6), 0.14); }
  hall(k, [-17.6, 13, -2.6, 7.6], 11.4, 17.6, { low: 8.6, wide: 1.5, pitch: 5, show: "nsw" }); hall(k, [13, 30, -2.4, 7.4], 10.4, 16, { low: 4, wide: 1.6, pitch: 5, show: "nse", big: 4.4 });
  aisle(k, [-16.6, 13], -2.6, -8.4, 8.2, 5.8, { roof: SLATE, pitch: 5 }); aisle(k, [-16.6, 13], 7.6, 12.2, 8.2, 5.8, { roof: SLATE, pitch: 5 }); hall(k, [13.4, 28, 7.4, 12], 6, 8.4, { show: "ne", big: 2 });
});
