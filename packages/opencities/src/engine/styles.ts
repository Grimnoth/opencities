import type { Look, Stone } from "./shaders.ts";

const terrace = { bay: 2.8, inset: 0.29, sill: 0.23, frame: 0.32, brick: 1.35 };
const balcony = { bay: 3.2, inset: 0.26, sill: 0.18, frame: 0.16, brick: 1.9, balconies: true };
const panel = { bay: 3.7, inset: 0.20, sill: 0.33, frame: -0.24, brick: 1.95 };

/** Typical building materials that several places share. The map doesn't say what every real building is made of. If none fits your city, give it its own `style.json` in its folder in `places/`, with the same fields. */
export const STYLES: Record<string, Look> = {
  // Clapboard rows in every color of paint, with white trim, red brick by the harbor and slate gray siding farther out, under dark shingles, on gray sandstone and spruce heath.
  "stjohns": {walls: ["#dcdad1", "#8f5546", "#b3b5b1", "#c9c0ab", "#7f8a92", "#a99f8e"], roofs: ["#6c6d70", "#85837f", "#57595d"], ground: "#9b998f", road: "#626367", green: "#647f47", tiles: ["#47484c", "#54514f", "#5b4640", "#454f58"], wild: "#646f4c", glass: 0.3, conifers: true},
  city: { walls: ["#b9b2a4", "#a4694f", "#cdc3b1", "#97989a", "#d6cdbd", "#8f7a68"], roofs: ["#a6a5a2", "#8a8987", "#c9c6c0"], ground: "#a19e96", road: "#66666a", green: "#647b4c" },
  // Florida: white, cream and pastel stucco and pale concrete with some blue-green glass, under sand, gray and a few clay roofs, on pale sandy ground.
  florida: { walls: ["#ebe6da", "#e0d3bd", "#f0eee8", "#e3c9b0", "#cfd6d2", "#d6cfc2"], roofs: ["#b1ada0", "#93908a", "#ccc8bc"], ground: "#a9a692", road: "#66676a", green: "#5f7f45", tiles: ["#a8a294", "#b9b3a4", "#8c887e", "#b08a72", "#cbc6b9", "#9b9488"], wild: "#5f7a4a", glass: 0.7 },
  // The upland South: red and brown brick, white and cream siding and some buff stone, under gray and brown shingles, among deep green trees.
  southern: { walls: ["#97604e", "#855345", "#dcd6c9", "#b98f76", "#c7beb0", "#a8a7a2"], roofs: ["#8c8a82", "#a9a69c", "#c9c6bc"], ground: "#9d9a88", road: "#66666a", green: "#587a44", tiles: ["#5d5f5c", "#75726c", "#8b877e", "#66605a"], wild: "#557245", glass: 0.9, brickTo: 20 },
  // The Midwest: red and buff brick, white, cream and gray siding and some limestone, under gray and brown shingles.
  midwest: { walls: ["#a0604c", "#ddd7ca", "#c9b79b", "#a9aba8", "#8d5646", "#c3beb3"], roofs: ["#8a8880", "#a9a59b", "#c4c0b6"], ground: "#a09d8e", road: "#66666a", green: "#64804b", tiles: ["#5f625f", "#74746e", "#8b8880", "#6d625a"], wild: "#7f8a58", glass: 0.8, brickTo: 20 },
  // Texas and Oklahoma: tan, pink-brown and red brick, cream limestone and stucco, under gray-brown shingles and pale flat roofs, on dry ground.
  texas: { walls: ["#c2a283", "#d8ccb4", "#a9745a", "#e0d8c8", "#b98d6f", "#b9b4a9"], roofs: ["#b5ad9f", "#979086", "#d0c9bb"], ground: "#aba18a", road: "#67676a", green: "#73834f", tiles: ["#77726a", "#8e877c", "#a39b8d", "#655f59"], wild: "#8f8d5e", glass: 0.9, brickTo: 20 },
  // Cities along the Rocky Mountains: red and brown brick, cream and tan stucco and siding, and buff stone, under gray-brown shingles, with dry grass and sagebrush around them.
  rockies: { walls: ["#a35f49", "#c9b08f", "#dcd3c2", "#8c5645", "#bfb6a8", "#b98568"], roofs: ["#9b9587", "#b7b1a3", "#d4cfc3"], ground: "#a79e88", road: "#66666a", green: "#6a7f4c", tiles: ["#66625b", "#7d776d", "#989083", "#5c5c5a"], wild: "#8d8763", glass: 0.7, brickTo: 20 },
  // The Canadian prairies: beige, cream and gray stucco and siding, with some brown brick, sandstone and blue-gray glass, under dark gray and brown shingles.
  prairies: { walls: ["#d3cabb", "#e0dbd0", "#b6b1a7", "#a58d76", "#9aa4a8", "#c6b59c"], roofs: ["#9b9892", "#b5b2ab", "#85837f"], ground: "#a39e8d", road: "#65666a", green: "#6c8049", tiles: ["#5e5c5a", "#706a64", "#837a70", "#4f5255"], wild: "#98935f" },
  // Southern Ontario: red and buff brick with some limestone, pale siding and gray concrete, under gray and brown shingles.
  ontario: { walls: ["#9a5645", "#c9b28c", "#b57a60", "#d2cdc3", "#875547", "#a5a39d"], roofs: ["#a3a29e", "#87878a", "#c1beb7"], ground: "#9d9f8a", road: "#66676a", green: "#64804a", tiles: ["#5f6265", "#6d6a67", "#74645a", "#55595d"], wild: "#64784f", glass: 0.7, brickTo: 20 },
  // Nepal: bare red brick, and cream, pink and gray plaster on concrete frames, on dusty ground below green hills. The roofs come from COUNTRY_ROOFS.
  nepal: { walls: ["#a56b57", "#d9cdb9", "#b4866f", "#c9b8a6", "#dcb9a0", "#b5b1a8"], roofs: ["#a9a59c", "#928e87", "#bcb7ad"], ground: "#a39b8c", road: "#67666a", green: "#66804a", wild: "#6f8050", glass: 0.15, brickTo: 20 },
  vancouver: { walls: ["#9aaeb5", "#d8d2c7", "#94afab", "#b8c6c7", "#b4866f", "#d3dad7"], roofs: ["#97a3a6", "#828e94", "#b9c1bf"], ground: "#a29f96", road: "#62676e", green: "#537a50", tiles: ["#696e73", "#586165", "#875d51"] },
  newengland: { walls: ["#e9e5dc", "#a2553f", "#f0ede6", "#8e5344", "#d5cbb8", "#b7b9b5"], roofs: ["#6b6d70", "#84807a", "#54585c"], ground: "#98a07f", road: "#67676b", green: "#66804b", wild: "#6c7d58", tiles: ["#5d6166", "#6f6a65", "#4f5459", "#7a5a4c"] },
  // Ochre, yellow, pink and pale plaster with some red brick, under black sheet metal and red clay roofs, on granite.
  stockholm: { walls: ["#dcb878", "#d9a869", "#e3cfa6", "#cf9c7c", "#ded6c6", "#a8604a", "#c9b79a"], roofs: ["#55575a", "#6c6d6e", "#86857f"], ground: "#a09c93", road: "#636468", green: "#5f7b46", tiles: ["#46484b", "#55565a", "#9a5743", "#84503f"], wild: "#5d6f4c", glass: 0.4 },
  // Yellow stock brick, red brick, Portland stone and white stucco, with slate roofs.
  london: { front: terrace, walls: ["#a58d62", "#8f5a46", "#cfcabd", "#b39a6c", "#e2dccd", "#9a958a"], roofs: ["#7d7f80", "#94928d", "#62676b"], ground: "#a09c93", road: "#5f6064", green: "#5f7d47", tiles: ["#565c62", "#666a6d", "#7a5546", "#4d5358"], glass: 0.6 },
  // The industrial cities of northern England: dark red and orange brick, buff sandstone and cream terracotta, with some blue-gray glass, under Welsh slate and concrete tiles.
  northern: { walls: ["#8d4f3e", "#a05f49", "#7c493c", "#b9a183", "#b0705a", "#cabda6", "#94908a"], roofs: ["#84868a", "#96948f", "#6b7075"], ground: "#9c998f", road: "#5f6064", green: "#5c7c45", tiles: ["#53595f", "#60656a", "#4a5056", "#6f5148"], wild: "#697a50", glass: 0.6 },
  // Pale tile, mortar and concrete, with gray roof decks, and dark or blue-gray tiles on small houses.
  tokyo: { front: panel, walls: ["#dcd3c3", "#b8b2a7", "#c6a98a", "#e6e1d6", "#9c7a64", "#cdbb9e"], roofs: ["#b0aea6", "#8d938e", "#c9c5ba"], ground: "#a5a197", road: "#5f6165", green: "#5c7a47", tiles: ["#565b61", "#636a72", "#4e5a68", "#6e6a66"], glass: 0.5 },
  // Blond limestone, bright where it was cleaned and gray-brown where it wasn't, with pale render, under low roofs of faded clay tile.
  bordeaux: { front: balcony, walls: ["#d9c8a4", "#cdb98f", "#e2d5b8", "#c4b08a", "#bcae93", "#ddd0b4", "#e4dccb"], roofs: ["#a8a49b", "#8f8e8a", "#bdb8ad"], ground: "#aca28f", road: "#676768", green: "#607b46", tiles: ["#b27d5f", "#a5694d", "#bd8d6e", "#97644c"], glass: 0.2, photo: 0.4 },
  // White and pale plaster, beige tile and concrete, with clay roofs on old houses and dark green forest on the hills.
  rio: { walls: ["#e6e1d6", "#d8cdb9", "#c9c3b7", "#efece4", "#c9ae93", "#b9b6ae"], roofs: ["#b5b0a6", "#9a968f", "#c4beb2"], ground: "#aea798", road: "#626367", green: "#4d6b3a", tiles: ["#a8674a", "#b0755a", "#94604a", "#a98068"], wild: "#5c6b4f", glass: 0.35 },
  // Pale tile and painted concrete, some blue-gray glass, gray roof decks and deep green hills.
  "hong-kong": { front: panel, walls: ["#d9d2c5", "#c9b9a6", "#bfc4c3", "#e2ddd2", "#c4a898", "#a9b3b6"], roofs: ["#a3a29c", "#8b8d8a", "#bbb8af"], ground: "#a09d95", road: "#5e6064", green: "#4c6e40", wild: "#4c6b41", glass: 0.45 },
  portugal: { walls: ["#efece4", "#e8e2d5", "#f0eeea", "#e3d6bd", "#dcd4c4", "#e6d3c3"], roofs: ["#b9aa9a", "#a39a8f", "#c9c0b3"], ground: "#aea594", road: "#66666a", green: "#66784a", tiles: ["#b0694c", "#a65f45", "#b97656", "#9a5a44"], wild: "#737a55", glass: 0.25, rock: "#a08f76" },
  // Pale painted concrete, white and pastel plaster and blue-gray glass, with clay tiles on shophouses and deep green trees.
  singapore: { front: panel, walls: ["#e4dfd3", "#cfd3d2", "#d9c9ae", "#ece8de", "#c4b5a3", "#a9b6bb"], roofs: ["#b3b0a8", "#94979a", "#cbc7bd"], ground: "#a6a297", road: "#606266", green: "#4f7a3f", tiles: ["#a5634a", "#b0705a", "#8f5a47", "#96705c"], glass: 0.5 },
  // Northeastern Thailand: cream and bare gray cement with brown timber upper floors, under rust, brown and plain metal roofs, on dry red-brown ground.
  isan: { walls: ["#ddd5c6", "#c3beb4", "#e6e0d3", "#a3846a", "#cdb89c", "#b7a893"], roofs: ["#aeaaa1", "#95928c", "#c4bfb5"], ground: "#ab9d86", road: "#676667", green: "#6b8348", tiles: ["#9c6a55", "#8f9293", "#7c6a60", "#a85f45", "#6f7f8c", "#a5a29b"], wild: "#7d8a50", glass: 0.15, clear: 30_000 },
  // The central plain of Thailand: white and cream shophouses stained by the rains and some timber houses, under orange, gray, blue and green metal and tile roofs, among wet green fields.
  "central-thailand": { walls: ["#e2dccf", "#cfcac0", "#ebe7dc", "#d5c4a8", "#b7b5ae", "#b0937a"], roofs: ["#b0aca3", "#97938c", "#c4beb2"], ground: "#a5a08a", road: "#646567", green: "#587f43", tiles: ["#a9603f", "#848687", "#6d8494", "#8f5a47", "#74897a", "#b57a55"], wild: "#66824a", glass: 0.25, clear: 30_000 },
  // Southern Thailand: cream, yellow, pink and pale green plaster on old port shophouses and newer concrete ones, under clay and gray roofs, below deep green rainforest hills.
  "southern-thailand": { walls: ["#ece5d6", "#e6d3a8", "#d9c4b4", "#c7d3cc", "#e2b9a2", "#cfd0cb"], roofs: ["#b0aca2", "#969591", "#c6c0b4"], ground: "#a5a087", road: "#636467", green: "#4f7540", tiles: ["#b0603f", "#95503c", "#8a7a6c", "#7c8488", "#bd7a55"], wild: "#4b6b3c", glass: 0.2, clear: 30_000 },
  // Northern Thailand: white and cream plaster, teak and brick, under orange-red and brown tiles and gray sheet metal, below a mountain of evergreen forest.
  "chiang-mai": { walls: ["#e6dfd0", "#d8ccb6", "#efeae0", "#c9b295", "#b98c6a", "#cfcac0", "#a98a6c"], roofs: ["#b3aea4", "#97938c", "#c6c0b4"], ground: "#a8a08e", road: "#656567", green: "#567c40", tiles: ["#a65b3f", "#8a5342", "#b56f4b", "#7d6a5e", "#8c8a86"], wild: "#4f7040", glass: 0.15, clear: 30_000 },
  // White and cream shophouses stained by the rains and brown timber houses, under rust, orange, gray and blue metal and tile roofs, around ruins of red brick, on a green river plain.
  ayutthaya: { walls: ["#e4ddcf", "#d6c9b2", "#e9e5da", "#c9b79c", "#b89a7c", "#cbc8bf"], roofs: ["#b0aca3", "#97938c", "#c4beb2"], ground: "#aba189", road: "#646567", green: "#5a8044", tiles: ["#a85c40", "#8f5644", "#b8754f", "#7d7e7f", "#6f8291"], wild: "#5f7a44", glass: 0.25 },
  // White, cream and gray painted concrete stained by the rains, and blue-gray glass towers, over shophouses with rust, gray and orange roofs, under evergreen trees.
  bangkok: { walls: ["#ded8cb", "#cfc8ba", "#d9c8ae", "#e8e4da", "#bdb9b0", "#a8b4b9", "#d2bba2"], roofs: ["#aaa69d", "#8f8d88", "#c3bdb1"], ground: "#a5a095", road: "#626365", green: "#4f7a40", tiles: ["#a75f43", "#8b5344", "#77787a", "#b3714f", "#96705c"], glass: 0.4 },
  // White, cream and sand painted concrete towers with some blue-green glass, over low houses with gray, green and brown roofs, under evergreen ridges.
  honolulu: { walls: ["#e8e3d8", "#d9cdb8", "#efece4", "#cdc6ba", "#dcc3ac", "#b7c2c3"], roofs: ["#b9b5ac", "#9b9b98", "#cfcac0"], ground: "#a8a190", road: "#636467", green: "#587a40", tiles: ["#7d7f7c", "#6d7a6c", "#8a7263", "#a08f80", "#94604c"], wild: "#54703f", glass: 0.35, photo: 0.45, clear: 30_000 },
  // Pale and ocher plaster, light gray panel concrete and blue-gray glass, with gray roof decks, and clay tiles in the Old Town.
  warsaw: { walls: ["#d8cfbd", "#c9c5bc", "#dcc9a4", "#b9b8b3", "#cdb596", "#e2ddd1"], roofs: ["#9d9c98", "#86878a", "#b8b6b0"], ground: "#9d9b90", road: "#626468", green: "#5f7b45", tiles: ["#9a5a45", "#a9684e", "#84503f", "#77706b"], glass: 0.45 },
  // Red brick, plaster in cream, ocher, pink and gray-green, and gray panel concrete, under steep orange-red clay tiles, with some blue-gray glass.
  gdansk: { walls: ["#b0705a", "#d9ceb8", "#cfae7c", "#c9c5bc", "#c99a86", "#b4bda9", "#e2dccf"], roofs: ["#9d9c98", "#86878a", "#b8b6b0"], ground: "#9d9a8f", road: "#626468", green: "#5c7b46", tiles: ["#b5583b", "#a94d33", "#bf6542", "#9c4a34", "#84695e"], glass: 0.4 },
  // Cream, ocher and pale pastel plaster with gray panel concrete farther out, under steep clay roofs. The roof colors were measured in the city's own photo.
  prague: { walls: ["#e0d2b4", "#d8c193", "#e6dcc8", "#d3b99a", "#cfc8b8", "#dfc9b0"], roofs: ["#9b9a96", "#83858a", "#b5b2ab"], ground: "#a09a8f", road: "#67676a", green: "#5f7a46", tiles: ["#a65f45", "#94553f", "#b56b4e", "#7d4a3a"], glass: 0.35, photo: 0.45 },
  washington: { walls: ["#8e5344", "#a56c57", "#cdc3b1", "#b6aca0", "#a5a29c", "#7b8d98"], roofs: ["#bbb9b4", "#908e8b", "#d3d1cc"], ground: "#a5a198", road: "#66666a", green: "#637a48" },
  "san-francisco": { walls: ["#e4dccf", "#d6c6ad", "#c7cdcc", "#d3b7a1", "#b5a491", "#ece6dc"], roofs: ["#aaa59d", "#8d8984", "#cbc6be"], ground: "#a19d96", road: "#67676b", green: "#647b4c" },
  // Warm sandy limestone, champagne plaster and silver-blue glass, with pale sand roofs on desert ground.
  dubai: { walls: ["#d9ceb9", "#ccbba0", "#9fb2be", "#e0d8c9", "#8ea5b5", "#bfb19a"], roofs: ["#c4bdb0", "#afa89c", "#d2ccc0"], ground: "#c2b49a", road: "#5f6166", green: "#5c7d46", tiles: ["#b58766", "#a67456", "#c09a7a"], glass: 1.65 },
  // Pale and yellow plaster, painted wood, gray concrete and some red brick, under gray, brown and black metal roofs. The roof colors were measured in the city's own photo.
  turku: { walls: ["#d8d0bf", "#c9b98d", "#bdb8ae", "#e4e0d6", "#97604e", "#b9a994"], roofs: ["#878683", "#95938f", "#a9a29a", "#787873"], ground: "#a09e95", road: "#646569", green: "#627a48", tiles: ["#888979", "#686d5d", "#555d51", "#7d5a4c", "#9c9889"], wild: "#5d6e4c", glass: 0.4 },
  // Milford Sound: beech rainforest, dark wet rock, and low timber and metal buildings.
  fiordland: { walls: ["#7d6a57", "#8d8f8a", "#a39a88", "#6a6f6b", "#5f6f62", "#b0a995"], roofs: ["#5d6664", "#747a79", "#4f5f55"], ground: "#8d8f80", road: "#6d6e6c", green: "#4c6640", tiles: ["#54625a", "#666b6b", "#5a5650"], wild: "#4a6040", country: true },
  park: { walls: ["#8a6b50", "#7a5f49", "#a08a70", "#93765a", "#b3a48e", "#6d5a48"], roofs: ["#6b6d70", "#5c6b58", "#7a6a5a"], ground: "#a39f92", road: "#77756f", green: "#6d7f4d", tiles: ["#5c6b58", "#6b5d50", "#565b5e"], wild: "#6d7857", conifers: true, country: true },
};

/** The usual roofs of a country, on top of the shared style that a place names. A place's own `style.json` always wins, and so does the color someone recorded for a building. `roofs` are flat roofs, `tiles` are pitched ones, `pitched` is how many low houses have one, and `tanks` are the water tanks on flat roofs.
 * Add a country only where one answer fits nearly all of it: French roofs are slate in the north and clay in the south, so there each place says it. */
export const COUNTRY_ROOFS: Record<string, Pick<Look, "roofs" | "tiles" | "pitched" | "tanks">> = {
  // Green urethane that keeps the rain out, the usual paint on flat roofs since the 1970s, with an occasional gray one. Yellow and blue water tanks were on nearly every house, and Seoul has them taken away. https://news.seoul.go.kr/env/archives/31860 Few houses have pitched roofs: gray cement tile, blue or brown sheet metal. https://www.wikitree.co.kr/articles/1138944
  kr: { roofs: ["#53806a", "#65907a", "#456f5a", "#76988a", "#5a7f68", "#a5a59f"], tiles: ["#5b5f62", "#6b6f70", "#5b7890", "#7d5a4e"], pitched: 0.2, tanks: { colors: ["#c9a93f", "#4b7fa3"], share: 0.15 } },
  // Mostly black water tanks line the roofs. https://expansion.mx/expansion/2011/09/14/rotoplas-inund-las-azoteas Flat concrete under a red or white acrylic coat, or bare. https://www.posta.com.mx/share/impermeabilizante-rojo-o-blanco-cual-es-mejor-segun-la-ia/vl2042555
  mx: { roofs: ["#97655a", "#c9c6be", "#9b9994", "#a27a6c", "#d6d3cb", "#a89f95"], tanks: { colors: ["#2c2d2e", "#2c2d2e", "#b9a78c"], share: 0.7 } },
  // Water tanks for outdoors are black. https://kathmandupost.com/money/2026/07/02/nepal-updates-water-tank-standards-to-keep-up-with-new-manufacturing-technology Half sheet metal and half flat concrete in Itahari's census. https://www.nepalarchives.com/?p=6562
  np: { roofs: ["#a9a59c", "#928e87", "#bcb7ad"], tiles: ["#9aa0a1", "#8a8f90", "#6d8799", "#8a6052", "#6f8a78"], pitched: 0.5, tanks: { colors: ["#2c2d2e"], share: 0.5 } },
};

type Styled = { look?: Look; style: string; id?: string; /** What the place's bare rock is. It belongs to the mountain and not to the style, which places far apart can share. */ rock?: { kind: Stone; color?: string; open?: number } };
const sharedStyle = (style: string) => STYLES[style] ?? STYLES.city;
/** The look that belongs to this place alone: its own colors, or a shared style under its country's usual roofs. The first part of a place's id is its country. Without either, it looks just like its shared style. */
export const ownLook = ({ look, style, id }: Styled): Look | undefined => {
  const shared = sharedStyle(style), local = shared.country ? undefined : COUNTRY_ROOFS[id?.split("/")[0] ?? ""];
  // A country without `tiles` here has only flat roofs.
  const { tiles, clay, ...rest } = shared;
  return look ?? (local && { ...rest, ...local });
};
/** How a place looks, with the rock of its mountains. */
export const lookOf = (place: Styled): Look => {
  const usual = ownLook(place) ?? sharedStyle(place.style), { rock } = place;
  return rock ? { ...usual, stone: rock.kind, rock: rock.color ?? usual.rock, ...(rock.open !== undefined && { open: rock.open }) } : usual;
};
/** The six shades that the shader picks from, whatever the length of the list, each as often as in the list. */
export const roofTones = (roofs: string[]) => Array.from({ length: 6 }, (_, i) => roofs[Math.floor((i * roofs.length) / 6)]);
