# Grenoble — lessons

What the next person should know about this place.

## The Bastille fortress is not a clickable building

The fort (OpenStreetMap `way/342018458`, ~45.1958, 5.7254) does not appear in
`facts.json` or `scene.json`: the builder draws no building for it, so it cannot
be a tour landmark as-is. The hill itself is drawn, with its bare ground from
IGN LiDAR HD. Hypothesis, not verified: the fort is tagged as a historic site or
ruins rather than a building, which the builder leaves out. To make it
clickable, contribute a shape in `buildings/w342018458.json` (see "Add a
building" in AGENTS.md) or a 3D model with `npm run landmark`.

## Landmarks

The five tour landmarks are the Cathédrale Notre-Dame (`w33695011`), the Tour
Perret (`w28696571`), the Musée de Grenoble (`w5107373`), the Palais du
Parlement du Dauphiné (`r105588`, a relation) and the Muséum d'histoire
naturelle (`w35095625`). All keep their plain block shape for now: giving them
sections of their own is the obvious next improvement, the Tour Perret first
(85 m, 1932, Auguste Perret — height in `facts.json` comes from IGN BD TOPO).

## Ground and heights

Same national sources as Bordeaux and Paris: bare ground from IGN LiDAR HD
(`franceGround`, 16 m step) and building heights, roofs and walls from IGN BD
TOPO. The builder file is `packages/opencities/src/builder/cities/fr-grenoble.mjs`;
its box `[45.14, 5.63, 45.24, 5.82]` must not overlap another city's box.
