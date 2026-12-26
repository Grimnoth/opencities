import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Quy Nhon, on the coast of Gia Lai. OpenStreetMap has only a few hundred buildings here, so Overture's outlines fill in the houses.
// Tháp Đôi's two towers are drawn as a 3D model, so Overture's footprints of them are left out.
export default {
  box: [13.68, 109.14, 13.86, 109.33], houses: unmapped, mountains: true,
  async outlines(box, say) {
    const [lat, lon] = [13.7862534, 109.2110825], kx = 111320 * Math.cos((lat * Math.PI) / 180), ky = 111320;
    return (await overturePieces(box, say)).filter(({ ring }) => {
      const [y, x] = [ring.reduce((s, q) => s + q[1], 0) / ring.length, ring.reduce((s, q) => s + q[0], 0) / ring.length];
      return Math.hypot((y - lat) * ky, (x - lon) * kx) > 18;
    });
  },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
