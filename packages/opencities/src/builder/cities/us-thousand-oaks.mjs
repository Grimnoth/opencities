import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

/** Microsoft's height for a hut is sometimes a tree's. The scan has too few points on a small roof to correct it, so it gets the usual height for its size. */
const plain = (q) => {
  if (!(q.m > 6)) return q;
  const xs = q.ring.map((p) => p[0]), ys = q.ring.map((p) => p[1]), wide = (Math.max(...xs) - Math.min(...xs)) * 92000, deep = (Math.max(...ys) - Math.min(...ys)) * 111000;
  if (wide * deep > 80) return q;
  const { m, ...rest } = q;
  return rest;
};

// Thousand Oaks, in a valley of the Conejo hills. OpenStreetMap lacks about two of every five houses here, so Overture's outlines fill them in. The scan of 2018 doesn't say what is a tree, and oaks hang over many roofs.
export default {
  box: [34.116, -118.939, 34.244, -118.785], outlines: async (box, say) => (await overturePieces(box, say)).map(plain), houses: unmapped, mountains: true, wooded: true,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
