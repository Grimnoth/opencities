import { BERLIN, berlinDecks, berlinGround, berlinRoofs, berlinTrees, GROUND, LOD2, SURFACE, TREES } from "../berlin.mjs";

// Berlin. Around these spots each building keeps every step of its roof: the Brandenburg Gate and the Reichstag, the Gendarmenmarkt, the Museum Island, Alexanderplatz, Potsdamer Platz, the Memorial Church and the Oberbaum Bridge.
const SIGHTS = [[52.5175, 13.377], [52.5137, 13.3927], [52.519, 13.399], [52.5215, 13.411], [52.5095, 13.376], [52.505, 13.335], [52.502, 13.4457]];
export default {
  box: BERLIN, joins: true, square: true, whole: true, level: true, hilly: true, mostTrees: 110_000,
  roofs: (buildings, box, more) => berlinRoofs(buildings, box, { ...more, focus: SIGHTS, near: 500 }), source: LOD2,
  ground: berlinGround, groundSource: GROUND, bridges: berlinDecks,
  trees: { whole: true, every: true, read: berlinTrees, source: TREES, also: () => [SURFACE] },
};
