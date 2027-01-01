import { BRUSSELS, brusselsGround, brusselsRoofs, brusselsTrees, GROUND_BY, PARK_TREES_BY, ROOFS_BY, STREET_TREES_BY, TREES_BY } from "../brussels.mjs";

// Brussels. Around these spots each building keeps every step of its roof: the Grand-Place, the cathedral, the Royal Palace, the Palace of Justice, the Sablon, the Cinquantenaire and the basilica.
const SIGHTS = [[50.8467, 4.3525], [50.8479, 4.3602], [50.842, 4.3622], [50.8367, 4.3517], [50.8405, 4.3555], [50.8405, 4.3925], [50.8667, 4.3172]];
// Pale stone, as openly licensed photos show it, where a guess would often be brick: the King's House on the Grand-Place, the Royal Palace, the Palace of Justice, the stock exchange, the opera, the basilica, and the museums around the arcade.
const STONE = { w22411052: "#a8a294", r3299902: "#d8d2c3", w169173072: "#b9b2a3", w13494623: "#cfc7b5", w21758211: "#ddd8cb", w30163817: "#b89a7c", r1415595: "#b5afa2", w23216264: "#b5afa2" };
export default {
  box: BRUSSELS, joins: true, square: true, whole: true, lawns: true, mostTrees: 90_000,
  roofs: (buildings, box, more) => brusselsRoofs(buildings, box, { ...more, focus: SIGHTS, near: 600, wall: (t, id) => STONE[id], modeled: [[[50.8405, 4.39296], 34]] }), source: ROOFS_BY,
  ground: brusselsGround, groundSource: GROUND_BY,
  trees: { whole: true, every: true, read: brusselsTrees, source: TREES_BY, also: () => [STREET_TREES_BY, PARK_TREES_BY] },
};
