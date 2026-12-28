// Four churches in the middle of York, drawn in code. Run: node site/scripts/art/york-churches.mjs places/gb/york [name,name]
// Plans are from OpenStreetMap, and the towers, spires and roofs are measured from the Environment Agency's laser scan.
import { M, around, bays, box, ring, york } from "./york-kit.mjs";

const { max, round } = Math, { stone, trim, worn, dark } = M, SLATE = "slate #5b6066", LEAD = M.lead;
/** One part of a church: walls with pointed windows between buttresses. `skip` lists sides without windows: 0 is the front along -v, then +u, +v and -u. */
function body(d, u0, u1, v0, v1, h, { foot = 0, bay = 4.2, low = 1.8, top = h - 0.9, wide = 2.2, lights = 3, skip = [], props = true, crown = true, wall = stone, head = "bars" } = {}) {
  const { k } = d;
  around(box(u0, u1, v0, v1)).forEach((f, i) => {
    const n = max(1, round(f.long / bay)), mids = bays(0, f.long, n), w = Math.min(wide, (f.long / n) * 0.62), holes = skip.includes(i) || top - low < 1 ? [] : mids.map((c) => d.gothic(f, c, w, low, top, { lights, head, rise: w * 0.6 }));
    k.wall(wall, f, 0, f.long, foot, h, 0, holes); if (!foot) k.block(worn, f, 0, f.long, 0, 0.7, 0, 0.15);
    for (const q of holes) d.hood(f, q, trim, 0.2, 0.12);
    if (props && !skip.includes(i)) for (let j = 0; j <= n; j++) d.buttress(wall, f, Math.min(f.long - 0.35, max(0.35, (j * f.long) / n)), 0.6, [[h * 0.5, 0.75], [h * 0.82, 0.4]]);
    if (crown) { d.band(trim, f, 0, f.long, h, 0.25, 0.15); d.battlements(wall, f, 0, f.long, h, { low: 0.35, h: 0.5, w: 0.9, gap: 0.65 }); }
  });
}
const churches = {
  "st-michael-le-belfrey": { home: [53.9619, -1.0826], turn: -36.7, building: "w28752855", name: "St Michael le Belfrey", draw(d) {
    const { k } = d; body(d, -14.6, 15.3, -31.7, -10.6, 8.6, { bay: 5, wide: 3.2, lights: 4, low: 2, skip: [3] }); k.lid(LEAD, box(-14.6, 15.3, -31.7, -10.6), 8.6);
    body(d, -14.6, 15.3, -24.9, -15.6, 11.8, { foot: 8.6, bay: 5, wide: 3, lights: 4, low: 9.3, top: 11.2, props: false, skip: [1, 3] }); d.ridged(LEAD, -14.6, 15.3, -24.7, -15.8, 11.9, 12.9);
    // The west front, with a large window, a door and a small bell turret.
    const f = around(box(-16, -14.6, -31.7, -10.6))[3], m = f.long / 2; k.wall(stone, f, 0, f.long, 0, 9.6, 0, [d.gothic(f, m, 1.9, 0, 3.1, { fill: (g) => (q, e) => k.pane(M.oak, g, q.u0, q.u1, q.y0, q.y1, e) }), d.gothic(f, m, 5, 4.2, 9.3, { lights: 5, rise: 2.4, head: "bars" }), ...[3.2, f.long - 3.2].map((c) => d.gothic(f, c, 2.8, 2.6, 7.6, { lights: 3, rise: 1.5, head: "bars" }))]);
    d.prism(stone, LEAD, box(-16, -14.7, -31.7, -10.6), 0, 9.6); k.wall(stone, f, m - 5, m + 5, 9.6, 12.4); d.back(stone, f, m - 5, m + 5, 9.6, 12.4, -1.3); k.lid(LEAD, box(-16, -14.7, -26.15, -16.15), 12.4);
    for (const c of [0.6, m - 5, m + 5, f.long - 0.6]) { const [u, v] = f.plan(c, 0.1), y = Math.abs(c - m) < 6 ? 12.4 : 9.6; k.turned(stone, u, v, [[0.75, 0], [0.75, y + 0.4]], 8); d.pinnacle(trim, [u, v], y + 0.4, y + 3.4, 0.42); }
    const c = [-15.3, -21.15]; d.prism(stone, null, ring(c, 1.15, 8, 22.5), 12.4, 14); for (let i = 0; i < 8; i++) k.square(trim, ...ring(c, 1.05, 8, 22.5)[i], [[0.14, 14], [0.14, 15.6]]); d.slopes(LEAD, ring(c, 1.3, 8, 22.5), 15.6, c, 17.2);
  } },
  "all-saints-pavement": { home: [53.95817, -1.0811], turn: 31.3, building: "w56078848", name: "All Saints Pavement", draw(d) {
    const { k } = d; body(d, 16.6, 32.9, -21.7, -6.1, 5.8, { bay: 4, wide: 2.3, low: 1.6 }); k.lid(LEAD, box(16.6, 32.9, -21.7, -6.1), 5.8); body(d, 16.6, 32.9, -16.4, -9.2, 9.9, { foot: 5.8, bay: 4, wide: 1.9, low: 6.6, top: 9.2, props: false }); d.ridged(LEAD, 16.6, 32.9, -16.2, -9.4, 10, 11.1); d.prism(stone, LEAD, box(9.7, 16.6, -21.5, -17), 0, 5.8);
    // The square tower and its open eight-sided lantern, which once held a light for travelers.
    const c = [13.4, -12.9], T = box(9.8, 17, -16.5, -9.3); around(T).forEach((f) => { const m = f.long / 2; k.wall(stone, f, 0, f.long, 0, 16, 0, [d.gothic(f, m, 2.4, 9.8, 14.4, { lights: 3, rise: 1.4, head: "bars" }), d.gothic(f, m, 2.2, 2.2, 6.6, { lights: 3, rise: 1.3, head: "bars" })]); for (const y of [8.2, 16]) d.band(trim, f, 0, f.long, y, 0.3, 0.2); d.battlements(trim, f, 0, f.long, 16, { low: 0.5, h: 0.7, w: 0.8, gap: 0.6 }); for (const q of [0.45, f.long - 0.45]) d.buttress(stone, f, q, 0.8, [[6, 0.9], [11, 0.6], [15.2, 0.35]]); });
    k.lid(LEAD, T, 16); for (const p of T) d.pinnacle(trim, p.map((x, i) => x + (c[i] - x) * 0.08), 16, 20, 0.4);
    const R = 3.05, O = ring(c, R, 8, 22.5); around(O).forEach((f) => { const w = f.long * 0.62, q = d.gothic(f, f.long / 2, w, 17.2, 23.2, { lights: 2, rise: w * 0.95, glass: dark, head: "bars" }); k.wall(stone, f, 0, f.long, 16, 24.2, 0, [q]); d.hood(f, q, trim, 0.18, 0.12); d.band(trim, f, 0, f.long, 24.2, 0.3, 0.2); d.battlements(trim, f, 0, f.long, 24.2, { low: 0.5, h: 0.6, w: 0.5, gap: 0.4 }); });
    k.lid(LEAD, O, 24.2); for (const p of O) { k.square(trim, ...p, [[0.28, 16], [0.28, 24.4]]); d.pinnacle(trim, p, 24.4, 27.4, 0.26, { knobs: 1 }); }
  } },
  "all-saints-north-street": { home: [53.95845, -1.0867], turn: 24.6, building: "w59096545", name: "All Saints North Street", draw(d) {
    const { k } = d; body(d, 8.7, 39.1, -20.5, -4.6, 5, { bay: 4.4, wide: 2.4, low: 1.4, top: 4.4, crown: false }); for (const [a, b, h] of [[-20.5, -15.2, 7.2], [-15.2, -9.9, 7.9], [-9.9, -4.6, 7.4]]) d.ridged(M.tile, 8.7, 39.1, a, b, 5, h); d.prism(worn, LEAD, box(4.4, 17.4, -23, -18.2), 0, 2.8);
    const c = [12.4, -11], T = box(9.2, 15.6, -14.2, -7.8); around(T).forEach((f) => { k.wall(stone, f, 0, f.long, 0, 12, 0, [d.gothic(f, f.long / 2, 1.5, 7.6, 10.8, { lights: 2 })]); d.band(trim, f, 0, f.long, 12, 0.3, 0.2); d.battlements(stone, f, 0, f.long, 12, { low: 0.3, h: 0.5, w: 0.8, gap: 0.6 }); }); k.lid(LEAD, T, 12);
    const O = ring(c, 2.6, 8, 22.5); around(O).forEach((f) => { const q = d.gothic(f, f.long / 2, f.long * 0.55, 13, 16.6, { lights: 2 }); k.wall(stone, f, 0, f.long, 12, 17.6, 0, [q]); d.band(trim, f, 0, f.long, 17.6, 0.25, 0.2); }); d.slopes(stone, ring(c, 2.55, 8, 22.5), 17.6, c, 36); k.square(trim, ...c, [[0.05, 35.4], [0.3, 35.8], [0.05, 36.3]], 45);
    for (const y of [21, 26]) for (const f of around(ring(c, 2.55 * (1 - (y - 17.6) / 18.4), 8, 22.5)).filter((_, i) => i % 2)) { k.pane(dark, f, f.long * 0.3, f.long * 0.7, y - 0.2, y + 1, 0.1); }
  } },
  "st-wilfrids": { home: [53.962, -1.0846], turn: -2.4, building: "w59110288", name: "St Wilfrid's Church", draw(d) {
    const { k } = d; body(d, -19.2, -1.2, -35.8, -5, 6.8, { bay: 4.4, wide: 1.9, low: 2, lights: 2, crown: false, head: "ring" }); k.lid(SLATE, box(-19.2, -1.2, -35.8, -5), 6.8);
    around(box(-16, -4.2, -36.2, -1.2)).forEach((f, i) => { const gable = f.long < 13, m = f.long / 2, holes = gable ? [d.gothic(f, m, 1.9, 0, 3.6, { fill: (g) => (q, e) => k.pane(M.oak, g, q.u0, q.u1, q.y0, q.y1, e) })] : bays(0, f.long, 7).map((c) => d.gothic(f, c, 2, 8, 12.4, { lights: 2 })); k.wall(stone, f, 0, f.long, 0, 13.4, 0, i === 2 ? [] : holes); if (gable) d.rose(f, [m, 9.6], 2.5); d.band(trim, f, 0, f.long, 13.4, 0.35, 0.2); }); d.ridged(SLATE, -16, -4.2, -36.2, -1.2, 13.4, 20, { along: "v" });
    // The tower at the front, with tall open windows and a steep slate roof.
    const c = [-2, -29.6], T = box(-5.6, 1.6, -33.2, -26); around(T).forEach((f) => { const m = f.long / 2; k.wall(stone, f, 0, f.long, 0, 29.6, 0, [d.gothic(f, m, 1.6, 2, 7, { lights: 2 }), ...[m - 1.5, m + 1.5].flatMap((q) => [d.gothic(f, q, 1.6, 20.6, 27.6, { lights: 2, glass: dark }), d.gothic(f, q, 1.1, 11.5, 15.6, { lights: 1 })])]); for (const y of [9.4, 18.8, 29.6]) d.band(trim, f, 0, f.long, y, 0.35, 0.25); d.battlements(trim, f, 0, f.long, 29.6, { low: 0.9, h: 0.01, w: 1.2, gap: 0.01 }); for (const q of [0.55, f.long - 0.55]) d.buttress(stone, f, q, 1, [[9, 1], [18.4, 0.7], [28.6, 0.4]]); }); k.lid(LEAD, T, 29.6);
    d.slopes(SLATE, box(-4.9, 0.9, -32.5, -26.7), 30, c, 38.6); for (const p of T) d.pinnacle(trim, p.map((x, i) => x + (c[i] - x) * 0.1), 29.6, 34, 0.5);
    d.prism(stone, SLATE, box(-1, 3.1, -8.4, 2.8), 0, 8); d.prism(stone, SLATE, box(-19.2, -13.6, -44.7, -36.2), 0, 7);
  } },
};
const wanted = process.argv[3]?.split(",") ?? Object.keys(churches);
for (const id of wanted) {
  const { draw, ...spot } = churches[id], d = york(); draw(d);
  let count = 0; for (const p of d.k.s.sets.values()) count += p.length / 9; console.log(id, round(count), "triangles");
  await d.place(process.argv[2], { ...spot, id, notes: "The plan is from OpenStreetMap, and the heights of the tower and roofs are measured from the Environment Agency's laser scan. Windows and carving are estimated." });
}
