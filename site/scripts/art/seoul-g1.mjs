// node --experimental-strip-types site/scripts/art/seoul-g1.mjs
import { installPlain } from "./seoul-plain.mjs";
import { shape } from "./tools.mjs";

const s = shape(), wall = "paint #9ca9ac";

// Tower B follows the diagonal park frontage, east of Insa-dong 1-gil.
s.box(wall, 0, 0, 26, 50, -2, 48);
s.turn(-26);
for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 3) {
  p[i] += 51;
  p[i + 2] -= 7;
}
s.box(wall, -29, 15, 64, 44, -2, 104);

await installPlain(s, {
  building: "w1136100460", name: "G1 Seoul", at: [37.571, 126.9865],
  facades: { "#9ca9ac": "glass" },
  notes: "Plain shape only. Tower A uses the 104 m planning limit. Tower B's height and both footprints are estimates.",
});
