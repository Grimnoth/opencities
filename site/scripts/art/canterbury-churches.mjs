// The old churches of Canterbury and its villages, drawn in code. Run: node site/scripts/art/canterbury-churches.mjs places/gb/canterbury [st-martins,st-dunstans]
// Every nave, aisle, tower and roof is measured from the Environment Agency's laser scan of 2017. Their walls are mostly flint with
// stone at the corners. Windows, doors and buttresses are estimated. u runs toward the altar, v to the left of it.
import { FLINT, M, box, canterbury, ring } from "./canterbury-kit.mjs";

const { tile, lead } = M, [folder, only] = process.argv.slice(2);
/** Roman bricks that the builders used again make St Martin's walls redder. */
const ROMAN = "stone #ab9278", SHINGLE = "slate #7d6a58", WINDOW = [1.7, 1.9, 4.9, 2];

const CHURCHES = {
  // The oldest church in the English-speaking world that is still in use. Parts of its walls are Roman.
  "st-martins": { home: [51.2780565, 1.0936875], turn: -6.3, way: "w191475362", name: "St Martin's Church", draw(d) {
    d.part([-5.6, 6.2], [-5.8, 3.7], [0, 5, 10.2], { m: ROMAN, win: [1.1, 2, 4.2, 1], n: 3, round: true, holes: { w: () => [] } }); d.part([6.2, 19.6], [-4.4, 2.5], [0, 4.8, 8.7], { m: ROMAN, walls: "sen", win: [1.4, 1.8, 4.1, 2], n: 3, holes: { e: (f) => [d.window(f, f.long / 2, 2.4, 1.9, 5, { lights: 3 })].filter((h) => h.y1 < 4.8) } });
    d.part([6.6, 12.6], [2.4, 6.2], [0, 3, 6.2], { m: ROMAN, walls: "enw", win: [0.9, 1.2, 2.5, 1], n: 1, lean: "s" }); d.tower([-10, -5.5], [-3.6, 1.4], 10.6, { m: FLINT, stages: [4, 7.4], bell: [1.2, 8, 9.9, 2], low: [1.5, 4.5, 7, 2], props: 0.8, door: "w", roof: tile }); d.slopes(tile, box(-9.6, -5.9, -3.2, 1), 10.8, [-7.75, -1.1], 13);
  } },
  "st-dunstans": { home: [51.2837134, 1.070787], turn: -24.3, way: "w152634959", name: "St Dunstan's Church", draw(d) {
    d.part([-8.6, 10.3], [-5, 3], [0, 6, 12], { walls: "enw", win: WINDOW, n: 4 }); d.part([10.3, 18.7], [-5.2, 2.4], [0, 5.9, 11], { walls: "ne", win: WINDOW, n: 2, holes: { e: (f) => [d.window(f, f.long / 2, 3, 2, 5.7, { lights: 4 })] } });
    d.part([-4.3, 18.6], [-10.4, -5.1], [0, 5.5, 6.4], { walls: "se", win: [2.2, 1.8, 4.7, 3], n: 5, lean: "n", roof: lead, props: true }); d.part([-8.3, -3], [2.9, 6.5], [0, 4.2, 6.4], { walls: "enw", along: "v", win: [1.3, 1.4, 3.4, 2], n: 1 });
    d.tower([-9, -4.2], [-10.5, -4.9], 18, { stages: [6.4, 12.2], bell: [1.7, 13.2, 16.8, 2], low: [1.8, 7.2, 10.2, 2], door: "w", turret: [[-4.4, -10.6], 1.15, 19] });
  } },
  "st-mildreds": { home: [51.2764675, 1.0741071], turn: -29.04, way: "w150522360", name: "St Mildred's Church", draw(d) {
    d.part([-20.3, 10], [-5.5, 3.3], [0, 6, 11], { walls: "sew", win: [2.3, 1.7, 5, 3], n: 6, props: true, holes: { w: (f) => [d.window(f, f.long / 2, 3, 2.8, 5.9, { lights: 4 }), d.door(f, f.long / 2, 1.5, 2.3, { rise: 0.9 })].slice(0, 1) } }); d.part([-20.3, 10], [3.3, 8.8], [0, 6, 9.1], { walls: "enw", win: [1.9, 1.7, 4.8, 2], n: 6 });
    d.part([1.4, 10], [-10.4, -5.4], [0, 6, 9], { walls: "sew", win: [2, 1.6, 4.8, 3], n: 2 }); d.part([4.3, 10], [8.6, 12], [0, 4.6, 6.4], { walls: "enw", along: "v", win: [1.1, 1.4, 3.4, 2], n: 1 }); d.k.turned(SHINGLE, -17.5, -1.1, [[0.9, 10], [0.9, 12.2], [1.1, 12.3], [0.05, 14.2]], 8);
  } },
  "st-alphege": { home: [51.2807318, 1.0808824], turn: -15.51, way: "w150468606", name: "St Alphege's Church", draw(d) {
    d.part([-4.6, 19], [-7, -0.1], [0, 5.9, 9.2], { win: [2.2, 1.7, 4.9, 3], n: 5, props: true, holes: { n: () => [] } }); d.part([-2.7, 19], [-0.1, 7], [0, 5.9, 9], { walls: "enw", win: [2.1, 1.7, 4.9, 3], n: 5 });
    d.tower([-7.9, -2.7], [-0.7, 6.5], 13.4, { stages: [5.4, 9.2], bell: [1.4, 10.2, 12.6, 2], low: [1.7, 5.8, 8.6, 2], door: "w", props: 0.8 }); d.slopes(tile, box(-7.4, -3.2, -0.2, 6), 13.6, [-5.3, 2.9], 16);
  } },
  "st-pauls": { home: [51.2778443, 1.0854768], turn: -12.99, way: "w796925062", name: "St Paul's Church", draw(d) {
    d.part([-3.4, 16.6], [6.6, 13.8], [0, 5.9, 9.4], { walls: "enw", win: WINDOW, n: 5 }); d.part([-7.4, 16.7], [-0.1, 6.6], [0, 6.2, 10.1], { win: [2, 2, 5, 2], n: 5, walls: "sew" }); d.part([-7.4, 7.6], [-6.6, -0.1], [0, 5.9, 9.2], { walls: "sew", win: WINDOW, n: 4 }); d.part([2.6, 7.4], [-12.2, -6.5], [0, 4.2, 6.6], { walls: "sew", along: "v", win: [1.2, 1.4, 3.4, 2], n: 1 });
    d.tower([-8, -3.3], [7.3, 12.1], 12.2, { stages: [5, 8.4], bell: [1.3, 9.2, 11.4, 2], low: [1.6, 5.3, 7.9, 2], door: "w", props: 0.8 }); d.slopes(tile, box(-7.5, -3.8, 7.8, 11.6), 12.4, [-5.65, 9.7], 15);
  } },
  "st-peters": { home: [51.2808271, 1.0776964], turn: -30.2, way: "w151352707", name: "St Peter's Church", draw(d) {
    d.part([-6.2, 14.4], [-10, -5.6], [0, 6.1, 8.4], { walls: "se", win: WINDOW, n: 5 }); d.part([-9.6, 14.4], [-5.6, -0.6], [0, 6.4, 9.5], { walls: "new", win: [2.2, 2, 5.2, 3], n: 4 }); d.part([-3.6, 14.4], [-0.6, 6], [0, 6.2, 10.3], { walls: "enw", win: WINDOW, n: 4 }); d.part([7.6, 14.4], [5.9, 16], [0, 4.4, 7], { walls: "enw", along: "v", win: [1.4, 1.4, 3.6, 2], n: 2 });
    d.tower([-9.7, -6], [-10.9, -6.6], 11, { stages: [4.6, 7.8], bell: [1.1, 8.3, 10.3, 2], props: 0.5, door: "s", crown: { low: 0.4, h: 0.5, w: 0.7, gap: 0.5 } });
  } },
  // Once the church beside the Westgate, now the city's Guildhall.
  "holy-cross": { home: [51.2812629, 1.0757026], turn: -42.91, way: "w150329288", name: "Canterbury Guildhall", draw(d) {
    d.part([-9.8, 17.4], [-2.8, 4.8], [0, 6, 10.2], { walls: "snew", win: [2.4, 2.2, 5.2, 3], n: 5 }); d.part([-9.8, 9.7], [4.8, 10], [0, 5.6, 8.5], { walls: "enw", win: WINDOW, n: 4, props: true }); d.part([-4.3, 9.8], [-7.8, -2.8], [0, 4.9, 5.5], { walls: "se", win: [2.1, 1.6, 4.3, 3], n: 3, lean: "n", roof: lead, props: true });
    d.tower([-10, -4.2], [-7.8, -1.4], 14.4, { stages: [5.6, 9.6], bell: [1.5, 10.6, 13.4, 2], low: [1.8, 6, 8.8, 2], door: "s" }); d.slopes(tile, box(-9.4, -4.8, -7.2, -2), 14.6, [-7.1, -4.6], 17);
  } },
  "st-stephens": { home: [51.2910344, 1.0797221], turn: -18.98, way: "w118634920", name: "St Stephen's Church", draw(d) {
    d.part([-6.6, 12], [-2.4, 7], [0, 5.8, 11.6], { walls: "snew", win: [1.9, 1.8, 4.8, 2], n: 4 }); d.part([12, 25], [-2.2, 6.8], [0, 5.4, 9.8], { walls: "sen", win: [1.8, 1.7, 4.6, 2], n: 3, holes: { e: (f) => [d.window(f, f.long / 2, 3, 1.9, 5.3, { lights: 4 })] } });
    for (const [a, b, w] of [[6.8, 11.8, "enw"], [-7.6, -2.3, "sew"]]) d.part([4.4, 12.2], [a, b], [0, 4.8, 8.3], { walls: w, along: "v", win: [1.8, 1.6, 4.2, 3], n: 1 }); d.part([-8, -4.6], [-6.8, -2.3], [0, 2.4, 4.2], { walls: "sew", along: "v", holes: { s: (f) => [d.door(f, f.long / 2, 1.3, 2.2, { rise: 0.7 })] } });
    // The low broad tower has a tiled roof, and a small spire on top of it.
    d.tower([-14, -6.6], [-2.4, 7.1], 11.8, { stages: [5, 8.6], bell: [1.4, 9.2, 11.2, 2], low: [1.7, 5.2, 8, 2], door: "w", props: 0.9, crown: { low: 0.3, h: 0.02, w: 1, gap: 0.02 } }); d.slopes(tile, box(-14.2, -6.4, -2.6, 7.3), 12.1, box(-11.4, -9.2, 1.2, 3.4), 16); const c = [-10.3, 2.3]; d.prism(SHINGLE, null, ring(c, 1.5, 8, 22.5), 15.4, 18); d.slopes(SHINGLE, ring(c, 1.75, 8, 22.5), 18, c, 22);
  } },
  "st-mary-fordwich": { home: [51.295812, 1.1271149], turn: -8.12, way: "w75715482", name: "St Mary the Virgin", draw(d) {
    d.part([-10.2, 6.3], [-5, 2.9], [0, 4.9, 9.5], { walls: "sew", win: [1.6, 1.6, 4, 2], n: 4 }); d.part([-10.2, 6.3], [2.9, 7.2], [0, 4.6, 7.6], { walls: "enw", win: [1.4, 1.6, 3.8, 2], n: 4 }); d.part([6.3, 14.3], [-3.5, 3], [0, 3.9, 6.6], { walls: "sen", win: [1.3, 1.3, 3.2, 2], n: 2 });
    d.tower([-15, -10.2], [-3, 1.7], 11.6, { stages: [4.4, 8.2], bell: [1.1, 8.9, 10.8, 2], low: [1.4, 4.8, 7.4, 2], door: "w", props: 0.8, crown: { low: 0.2, h: 0.02, w: 1, gap: 0.02 } }); const c = [-12.6, -0.65]; d.slopes(SHINGLE, box(-15.1, -10.1, -3.1, 1.8), 11.8, box(-13.9, -11.3, -1.95, 0.65), 14.2); d.slopes(SHINGLE, ring(c, 1.8, 8, 22.5), 13.8, c, 23.6);
  } },
  "st-nicholas-harbledown": { home: [51.2826855, 1.0536243], turn: -15.7, way: "w1292560557", name: "St Nicholas Church, Harbledown", draw(d) {
    d.part([-10, 4.6], [-6.2, 1.8], [0, 5.4, 10], { walls: "snew", win: [1.4, 2.9, 4.7, 1], n: 3, round: true }); d.part([-10, 4.6], [-9.8, -6.2], [0, 2.8, 5.3], { walls: "sew", win: [1, 1, 2.3, 1], n: 3, lean: "n" }); d.part([4.6, 12], [-5.2, 1.6], [0, 5.6, 9.6], { walls: "sen", win: [1.5, 1.8, 4.6, 2], n: 2 }); d.part([-2.8, 8.4], [1.7, 5.7], [0, 3.6, 6], { walls: "enw", win: [1.2, 1.1, 2.9, 2], n: 3, lean: "s" });
    d.part([-0.4, 4.4], [-12, -9.7], [0, 2.4, 4.6], { walls: "sew", along: "v" }); d.tower([-8, -2.8], [1.2, 6], 11.4, { stages: [4.6, 8], bell: [1.2, 8.7, 10.6, 2], low: [1.2, 5, 7.2, 1], door: "w", props: 0.7 }); d.slopes(tile, box(-7.5, -3.3, 1.7, 5.5), 11.6, [-5.4, 3.6], 13);
  } },
};
for (const id of only?.split(",") ?? Object.keys(CHURCHES)) {
  const { home, turn, way, name, draw } = CHURCHES[id], d = canterbury(); draw(d); d.count(id); if (process.env.KEEP) process.env.KEEP = `/tmp/w/${id}.glb`;
  await d.place(folder, { home, turn, id, name, building: way, notes: "The plan, walls, roofs and tower are measured from the Environment Agency's laser scan of 2017. Windows, doors and buttresses, and the colors of the walls, are estimated." });
}
