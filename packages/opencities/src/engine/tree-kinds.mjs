// The kinds of trees the map can draw, and how trees.bin keeps them.
// Each tree there is three numbers: east and north in half meters, and its height in tenths of a meter plus 1000 for each step down this list.
// So a file without kinds, as every place had at first, holds only the first one, and takes the same room.

/** `usual` is what the place's style says: round crowns, or `conifers`. Never move one, because the files count on the order. */
export const TREES = ["usual", "round", "conifer", "palm", "column", "birch", "willow", "plane"];
const STEP = 1000;
export const USUAL = 0, ROUND = 1, CONIFER = 2, PALM = 3, COLUMN = 4, BIRCH = 5, WILLOW = 6, PLANE = 7;

/** A tree's third number, from its height in tenths of a meter. */
export const withKind = (tall, kind = USUAL) => Math.min(STEP - 1, tall) + STEP * kind;
/** A tree's height in tenths of a meter, from its third number. */
export const tallOf = (n) => n % STEP;
export const kindIn = (n) => Math.floor(n / STEP);

const CONIFERS = /^(abies|agathis|araucaria|calocedrus|callitris|cedrus|chamaecyparis|cryptomeria|cunninghamia|cupress\w*|hesperotropsis|juniperus|larix|metasequoia|picea|pinus|podocarpus|pseudolarix|pseudotsuga|sciadopitys|sequoia|sequoiadendron|taxodium|thuja|thujopsis|tsuga|xanthocyparis)$/;
const PALMS = /^(adonidia|archontophoenix|areca|arecaceae|arenga|bismarckia|borassus|brahea|butia|carpentaria|caryota|chamaerops|coccothrinax|cocos|copernicia|corypha|dypsis|elaeis|howea|hyophorbe|jubaea|latania|licuala|livistona|palm|phoenix|pritchardia|ptychosperma|rhapis|roystonea|sabal|syagrus|thrinax|trachycarpus|veitchia|washingtonia|wodyetia)$/;

/** The kind for a botanical name, such as "Platanus x acerifolia" or "Populus nigra 'Italica'". A name with no shape of its own is a round tree, and no name at all is the usual one. */
export function kindOf(name) {
  const all = (name ?? "").toLowerCase().replace(/×/g, " x ").replace(/\s+/g, " ").trim().replace(/^x /, ""), genus = all.match(/^[a-z]+/)?.[0];
  if (!genus || /^(unknown|other|non|not|vacant|tree|n)$/.test(genus)) return USUAL;
  if (PALMS.test(genus)) return PALM;
  if ((genus === "cupressus" && /sempervirens/.test(all)) || (genus === "populus" && /italica|pyramidalis/.test(all)) || (genus === "quercus" && /fastigiat/.test(all))) return COLUMN;
  // Stone pines spread like an umbrella.
  if (genus === "pinus" && /pinea/.test(all)) return ROUND;
  if (CONIFERS.test(genus)) return CONIFER;
  // The river birch has brown bark.
  if (genus === "betula") return /nigra/.test(all) ? ROUND : BIRCH;
  // Most other willows stand upright.
  if (genus === "salix") return /babylonica|sepulcralis|chrysocoma|pendul|tristis|blanda/.test(all) ? WILLOW : ROUND;
  return genus === "platanus" ? PLANE : ROUND;
}

const LEAVES = { needleleaved: CONIFER, broadleaved: ROUND, palm: PALM, palms: PALM };
/** The kind of a tree on OpenStreetMap, from its species, or else from its leaves. */
export const kindFrom = (tags) => kindOf([tags.species ?? tags.taxon ?? tags.genus, tags["taxon:cultivar"] ?? tags.cultivar].filter(Boolean).join(" ")) || (LEAVES[tags.leaf_type] ?? USUAL);
