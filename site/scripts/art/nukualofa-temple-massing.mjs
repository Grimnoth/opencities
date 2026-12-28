// The shape of the Nuku'alofa Tonga Temple: its plan from OpenStreetMap, turned so that u runs to the right as seen from the front, and v toward the front.
// Heights are measured in proportion in photos of the front. There is no public laser scan here.
export const u0 = 1; // the tower's middle
export const L = (u, v) => [u * 0.906 - v * 0.423, -u * 0.423 - v * 0.906];
export const P = (u, v, z) => [...L(u, v), z];
export const box = (k, m, u1, u2, v1, v2, low, high, o) => k.prism(m, [L(u1, v2), L(u2, v2), L(u2, v1), L(u1, v1)], low, high, o);

// The roof's edge as OpenStreetMap draws it, and the walls about a meter inside it. Both run along the front from left to right first.
export const WALLS = [[-11.6, 27], [13.5, 27], [13.5, 18.9], [32.6, 18.9], [32.6, -8.5], [17.4, -8.5], [17.4, -6.2], [4.2, -6.2], [4.2, -10.4], [-2.8, -10.4], [-2.8, -6.2], [-16.6, -6.2], [-16.6, -8.9], [-28.2, -8.9], [-28.2, 18.9], [-11.6, 18.9]];
export const EAVE = 4.9;

/** A low hip roof over one rectangle, its ridge along the longer side, with a white edge board. */
export function hip(k, roof, edge, u1, u2, v1, v2, ridge) {
  const z = EAVE + 0.45, wide = u2 - u1, deep = v2 - v1, c = [(u1 + u2) / 2, (v1 + v2) / 2], in_ = Math.min(wide, deep) / 2;
  const a = wide >= deep ? [u1 + in_, c[1]] : [c[0], v1 + in_], b = wide >= deep ? [u2 - in_, c[1]] : [c[0], v2 - in_];
  const A = P(...a, ridge), B = P(...b, ridge), fl = P(u1, v2, z), fr = P(u2, v2, z), br = P(u2, v1, z), bl = P(u1, v1, z);
  if (wide >= deep) { k.quad(roof, fl, fr, B, A); k.quad(roof, br, bl, A, B); k.tri(roof, bl, fl, A); k.tri(roof, fr, br, B); }
  else { k.quad(roof, fr, br, A, B); k.quad(roof, bl, fl, B, A); k.tri(roof, fl, fr, B); k.tri(roof, br, bl, A); }
  box(k, edge, u1, u2, v1, v2, EAVE - 0.05, z, { base: true, cap: false });
}
export function roofs(k, roof, edge) {
  hip(k, roof, edge, -29.2, 33.6, -9.5, 19.9, 9.3);
  hip(k, roof, edge, -29.2, -15.6, -9.9, 19.9, 8.4);
  hip(k, roof, edge, -12.6, 14.5, 10, 28, 8.1);
  hip(k, roof, edge, -3.8, 5.2, -11.4, 0, 7.2);
}
/** The tower's steps: [half width, half depth, from, to]. */
export const TOWER = [[3.9, 3, 0, 12.4], [2.35, 2.2, 12.4, 13.7], [1.75, 1.7, 13.7, 19.2], [1.05, 1.05, 19.2, 21.4], [0.65, 0.65, 21.4, 22.9]];
export const VT = 24.8; // the tower's middle, front to back
export function tower(k, wall, trim) {
  TOWER.forEach(([w, d, low, high], i) => {
    if (i) box(k, wall, u0 - w, u0 + w, VT - d, VT + d, low, high);
    else box(k, wall, u0 - w, u0 + w, VT - d, VT + d - 0.5, low, high); // its front is drawn by whoever calls, with or without windows
    if (trim) box(k, trim, u0 - w - 0.08, u0 + w + 0.08, VT - d - 0.08, VT + d + (i ? 0.08 : -0.42), high - 0.14, high + 0.04, { base: true });
  });
}
export function canopy(k, m, edge) {
  box(k, m, u0 - 6.9, u0 + 6.9, 27, 31.4, 4.05, 4.5, { base: true });
  if (edge) box(k, edge, u0 - 6.95, u0 + 6.95, 26.95, 31.45, 4.5, 4.62, { base: true });
  for (const u of [-6.3, -2.6, 2.6, 6.3]) box(k, m, u0 + u - 0.17, u0 + u + 0.17, 30.6, 30.95, -0.2, 4.1);
}
