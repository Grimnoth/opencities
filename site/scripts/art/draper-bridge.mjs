// The Bear Canyon Suspension Bridge in Draper: a wooden footbridge on cables between two steel portals, over a deep gully on the Bonneville Shoreline Trail.
// The line of the deck is OpenStreetMap's. The deck, the railings, the two portals and the gully are measured in the public domain USGS 3DEP laser scan of 2023.
// Typical, not recorded: how low the main cables hang, the hangers, the wires of the railing, the anchors and the colors.
//   node site/scripts/art/draper-bridge.mjs OUT.glb   after draper-ground.mjs
import { fileURLToPath } from "node:url";
import { kit, rect } from "./temple-kit.mjs";
import { heightAt } from "./draper.mjs";
import { grounds } from "./wasatch-grounds.mjs";

/** The middle of the deck, its two ends at the portals, and its height above the map's zero. */
export const AT = [40.52411, -111.82606], ENDS = [[7.35, 26.9], [-6.85, -27.7]], DECK = 1562.95, WIDE = 2.1;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [out] = process.argv.slice(2), { atan2, hypot, PI, sin } = Math; if (!out) throw new Error("Say where to save it: node site/scripts/art/draper-bridge.mjs OUT.glb");
  const k = kit(), { ground } = grounds("us/draper", AT), bar0 = k.bar; k.bar = (m, a, b, w, h = w) => bar0(m, a, b, -w, h);
  const [N, S] = ENDS, L = hypot(N[0] - S[0], N[1] - S[1]), d = [(S[0] - N[0]) / L, (S[1] - N[1]) / L], n = [d[1], -d[0]], z = DECK - heightAt(AT), turn = (atan2(d[1], d[0]) * 180) / PI, p = (u, v, h) => [N[0] + d[0] * u + n[0] * v, N[1] + d[1] * u + n[1] * v, z + h], g = (u, v) => ground(...p(u, v, 0).slice(0, 2));
  const WOOD = ["paint #a98d6a", "paint #9d8160", "paint #b39872"], STEEL = "metal #7a5a45", CABLE = "metal #a9adae", STONE = "concrete #bdb7aa", H = 9.3, W = WIDE / 2 + 0.22;
  // The deck: planks over two beams, a hair lower in its middle.
  const sag = (u) => -0.18 * sin((u / L) * PI), many = Math.round(L / 0.3); for (let i = 0; i < many; i++) { const u = ((i + 0.5) * L) / many, c = p(u, 0, 0); k.prism(WOOD[(i * 7) % 3], rect(c[0], c[1], L / many - 0.03, WIDE, turn), z + sag(u) - 0.07, z + sag(u), { base: true }); }
  for (const v of [-0.85, 0, 0.85]) for (let i = 0; i < 14; i++) { const [a, b] = [(i * L) / 14, ((i + 1) * L) / 14]; k.bar(STEEL, p(a, v, sag(a) - 0.16), p(b, v, sag(b) - 0.16), 0.09, 0.16); }
  const hang = (u) => 1.75 + (H - 1.95) * (2 * (u / L) - 1) ** 2;
  for (const s of [-1, 1]) {
    // Main cable, hangers, railing with its wires, and the back stays down to the anchors.
    const parts = 40; for (let i = 0; i < parts; i++) { const [a, b] = [(i * L) / parts, ((i + 1) * L) / parts]; k.bar(CABLE, p(a, s * W, hang(a)), p(b, s * W, hang(b)), 0.06); }
    const posts = Math.round(L / 1.5); for (let i = 1; i < posts; i++) { const u = (i * L) / posts; k.bar(CABLE, p(u, s * W, sag(u) - 0.12), p(u, s * W, hang(u)), 0.028); k.bar(STEEL, p(u, s * (WIDE / 2 + 0.03), sag(u) - 0.1), p(u, s * (WIDE / 2 + 0.03), sag(u) + 1.32), 0.045); }
    for (let i = 0; i < 20; i++) { const [a, b] = [(i * L) / 20, ((i + 1) * L) / 20]; for (const h of [0.16, 0.35, 0.54, 0.73, 0.92, 1.12]) k.bar(CABLE, p(a, s * (WIDE / 2 + 0.03), sag(a) + h), p(b, s * (WIDE / 2 + 0.03), sag(b) + h), 0.014); k.bar(STEEL, p(a, s * (WIDE / 2 + 0.03), sag(a) + 1.33), p(b, s * (WIDE / 2 + 0.03), sag(b) + 1.33), 0.07); }
    for (const [u, far] of [[0, -11.5], [L, L + 11.5]]) { const low = g(far, s * 1.6) - z; k.bar(CABLE, p(u, s * W, H - 0.2), [...p(far, s * 1.6, 0).slice(0, 2), z + low + 0.35], 0.06); const c = p(far, s * 1.6, 0); k.box(STONE, c[0], c[1], 1.3, 1, z + low - 0.6, z + low + 0.5, turn); }
    // The legs of the portals stand on concrete, a little wider than the deck.
    for (const u of [0, L]) { const c = p(u, s * 1.42, 0), low = Math.min(g(u, s * 1.42) - z, -0.3); k.prism(STEEL, rect(c[0], c[1], 0.28, 0.28, turn), z + low - 0.5, z + H); k.box(STONE, c[0], c[1], 0.9, 0.9, z + low - 1.6, z + low + 0.25, turn); k.box(STEEL, c[0], c[1], 0.44, 0.44, z + H, z + H + 0.08, turn); }
  }
  for (const u of [0, L]) { for (const h of [H - 0.16, H - 1.5]) k.bar(STEEL, p(u, -1.42, h), p(u, 1.42, h), 0.24, 0.28); k.bar(STEEL, p(u, -1.42, H - 1.4), p(u, 1.42, H - 0.3), 0.08); k.bar(STEEL, p(u, 1.42, H - 1.4), p(u, -1.42, H - 0.3), 0.08); }
  // A slab of concrete leads from the trail to the deck at both ends.
  for (const [a, b] of [[-2.6, 0], [L, L + 2.6]]) { const c = p((a + b) / 2, 0, 0); k.prism(STONE, rect(c[0], c[1], 2.6, WIDE + 0.5, turn), z - 1.4, z - 0.01); }
  k.save(out);
}
