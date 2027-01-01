// The Taylorsville Utah Temple as a simple shape on purpose: its low ring of rooms, its hall with four plain gables, a tower in three plain steps and a plain spire, at the footprint in OpenStreetMap and the heights of the public domain USGS 3DEP laser scan of 2023.
// The building is from 2024, so windows, doors, buttresses, moldings, carving, words and the finial are left out. The spire ends in a plain tip at the measured height.
//   node site/scripts/art/taylorsville-temple.mjs OUT.glb   after taylorsville-ground.mjs
import { box, UNDER } from "./taylorsville.mjs";
import { gon, kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/taylorsville-temple.mjs OUT.glb");
const k = kit(), Z = (v) => v + UNDER, WALL = "flood #dfd2bd", ROOF = "slate #565b60", FLAT = "dull #b9b4aa", WHITE = "flood #efefec", LOW = -5.5, [X, Y] = [2.4, -21.4];
/** A plain block with a flat roof a little under the top of its walls. */
const block = (r, from, top, down = 0.35) => { const i = k.inset(r, 0.5); k.skin(WALL, [[r, Z(from)], [r, Z(top)], [i, Z(top)], [i, Z(top - down)]], { cap: false }); k.quad(FLAT, ...i.map((p) => [...p, Z(top - down)])); };
/** A plain wing with a gable at each end. Its ridge runs along `way`, "x" or "y". */
function wing([x0, x1, y0, y1], from, eave, ridge, way) {
  const mid = way === "x" ? (y0 + y1) / 2 : (x0 + x1) / 2, P = (u, v, z) => (way === "x" ? [u, v, Z(z)] : [v, u, Z(z)]), [a, b, c, d] = way === "x" ? [x0, x1, y0, y1] : [y0, y1, x0, x1], quad = (m, ...q) => k.quad(m, ...(way === "x" ? q : q.reverse())), tri = (m, ...q) => k.tri(m, ...(way === "x" ? q : q.reverse()));
  quad(WALL, P(a, c, from), P(b, c, from), P(b, c, eave), P(a, c, eave)); quad(WALL, P(b, d, from), P(a, d, from), P(a, d, eave), P(b, d, eave));
  for (const [u, s] of [[a, 1], [b, 0]]) { const q = [P(u, d, from), P(u, c, from), P(u, c, eave), P(u, d, eave)], t = [P(u, d, eave), P(u, c, eave), P(u, mid, ridge)]; quad(WALL, ...(s ? q : q.reverse())); tri(WALL, ...(s ? t : t.reverse())); }
  const o = 0.3, drop = (o * (ridge - eave)) / (mid - c); quad(ROOF, P(a - o, c - o, eave - drop + 0.12), P(b + o, c - o, eave - drop + 0.12), P(b + o, mid, ridge + 0.12), P(a - o, mid, ridge + 0.12)); quad(ROOF, P(b + o, d + o, eave - drop + 0.12), P(a - o, d + o, eave - drop + 0.12), P(a - o, mid, ridge + 0.12), P(b + o, mid, ridge + 0.12));
}

// The low ring, on the outline of the map, and the four low wings with their roofs.
block(box(-17.9, 22.8, -50.9, 8), LOW, 6.3); block(box(-20.7, -17, -35, -7.6), LOW, 6.3); block(box(-25, -19, -31.3, -11.7), LOW, 6.3); block(box(22, 26.5, -31.9, -10.8), LOW, 6.3); block(box(-7, 11.8, -56, 13), LOW, 6.3);
wing([-24.6, -15, -26.8, -16], LOW, 6.8, 11.5, "x"); wing([18, 30.2, -26.8, -16], LOW, 6.8, 11.4, "x"); wing([-2.9, 7.7, 0, 14.2], LOW, 6.8, 11.1, "y"); wing([-2.9, 7.7, -56.9, -43], LOW, 6.8, 11.1, "y");
// The hall under a hipped roof with a flat top, and a wide gable on each side.
{ const r = rect(X, Y, 36.7, 37.3), e = rect(X, Y, 37.7, 38.3), t = rect(X, Y, 12.6, 12.6); k.skin(WALL, [[r, Z(5)], [r, Z(20.2)]], { cap: false }); k.skin(ROOF, [[r, Z(20)], [e, Z(20.1)], [t, Z(28.3)]]); }
wing([X - 20.4, X + 20.4, Y - 5.2, Y + 5.2], 5, 19.9, 25.4, "x"); wing([X - 11.7, X + 11.7, Y - 22.3, Y + 22.3], 5, 20.9, 28, "y");
// The tower in three plain steps, and the spire.
const step = (r, a, b) => k.skin(WHITE, [[r, Z(a)], [r, Z(b)]]); step(rect(X, Y, 10.9, 10.9), 27.5, 33.8); step(gon(X, Y, 4.75, 8, 22.5), 33.6, 37.1); step(gon(X, Y, 4.15, 8, 22.5), 37, 45.3);
k.skin(ROOF, [[gon(X, Y, 3.75, 8, 22.5), Z(45.2)], [gon(X, Y, 0.05, 8, 22.5), Z(66.5)]]);
k.save(out);
