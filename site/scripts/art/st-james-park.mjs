// St James' Park, Newcastle United's ground, as one plain block for each stand with the pitch in the middle. Usage, from the main folder: node site/scripts/art/st-james-park.mjs places/gb/newcastle-and-gateshead
// It is a recent design, so it stays simple. The plan and the height of every stand are measured from the Environment Agency's 1 m laser scan. The two colors are read from open photos on Wikimedia Commons.
import { ground } from "./football-ground.mjs";
import { put } from "./tyne-kit.mjs";

// Spots are [along the pitch toward the Leazes End, across it toward the Milburn Stand]. Heights are meters above the sea.
const { PI, cos, sin } = Math, { g, solid, flat, field } = ground({ turn: 119.8 });
const WALL = "paint #bfc1bc", ROOF = "paint #d9dcda", STEP = "concrete #9a9c9b", FOOT = 54, PITCH = 65.8, FLOOR = 63.4;

/** Part of a round corner of the ground, `d` meters from the edge of the pitch: 0 north-west, 1 north-east, 2 south-east, 3 south-west. */
const CORNERS = [[62, 38], [62, -40], [-60, -40], [-60, 38]];
const corner = (i, d, from = 0, to = 1, n = 8) => Array.from({ length: n + 1 }, (_, j) => { const a = PI / 2 - ((i + from + ((to - from) * j) / n) * PI) / 2, [u, v] = CORNERS[i]; return [u + d * cos(a), v + d * sin(a)]; });
/** A stand between its front and its back, which both run the same way around the pitch. */
const stand = (line, front, back, top) => solid(WALL, [...line(front), ...line(back).reverse()], FOOT, top, ROOF);

stand((d) => [[-58, 38 + d], ...corner(0, d, 0, 0.5)], 1.5, 65, 107.6); // Milburn Stand
stand((d) => [...corner(0, d, 0.5, 1), [62 + d, -40]], 1.5, 65, 107.6); // Leazes End, under the same roof
stand((d) => [...corner(1, d), ...corner(2, d)], 1, 26.5, 87); // East Stand
stand((d) => [[-57 - d, -39.5], [-57 - d, 39.5]], 1.5, 48, 93.4); // Gallowgate End
stand((d) => corner(3, d, 0.02), 1, 42, 89.6); // The lower corner between the Gallowgate End and the Milburn Stand

flat(STEP, [0, 1, 2, 3].flatMap((i) => corner(i, 3)), PITCH - 0.2);
field(PITCH, { edge: [3, 2.4] });

for (const p of g.sets.values()) for (let i = 1; i < p.length; i += 3) p[i] -= FLOOR;
await put(g, process.argv[2] ?? "places/gb/newcastle-and-gateshead", { id: "st-james-park", name: "St James' Park", building: "w23381655", at: [54.9756 - 10 / 111320, -1.6217 + 6.5 / (111320 * cos((54.9756 * PI) / 180))], notes: "Drawn in code by site/scripts/art/st-james-park.mjs as one plain block for each stand, because it is a recent design. The plan and the heights are measured from the scan. The colors are estimated from open photos." });
