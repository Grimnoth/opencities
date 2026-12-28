import { WALES, walesGround, walesRoofs, walesTrees } from "../wales.mjs";

// Cardiff, from Llandaff to the barrage. The city lies almost level beside the Taff, between Penarth Head and the hills to the north. The scan here is from November 2020, so towers finished since keep the map's heights.

/** The center, Cathays Park, Grangetown and the Bay lie between 6 and 14 m above the sea and hardly rise, so all of it is drawn as one even level. The quays, the Taff and the streets then stay sharp, and the land climbs from there: to Llandaff, Penarth Head and the north. */
const LEVEL = 14;
/** The Norman keep's mound is only 60 m wide, too small for heights 32 m apart, so it is part of the castle's own model. */
const CASTLE = [51.48115, -3.1838, 51.4835, -3.1798];
const inside = ([s, w, n, e], lat, lon) => lat > s && lat < n && lon > w && lon < e;

async function ground(box, say) {
  const known = await walesGround(box, say);
  return (lat, lon) => (inside(CASTLE, lat, lon) ? LEVEL : Math.max(LEVEL, known(lat, lon) ?? LEVEL));
}

/** The masts of the stadium and the walls of the keep look like trees to a laser, and its mound is in the model, so nothing can stand on it here. The trees on the castle's banks grow from up to 8 m above its green, and the map's ground is level there, so they are drawn that much taller. */
const away = ([lat, lon], t) => Math.hypot((t.lat - lat) * 111320, (t.lon - lon) * 69340), GREEN = 12;
async function trees(box, options) {
  const known = await walesGround(box);
  return (await walesTrees(box, options)).filter((t) => away([51.47824, -3.18261], t) > 118 && away([51.48268, -3.1819], t) > 34).map((t) => (inside(CASTLE, t.lat, t.lon) ? { ...t, tall: t.tall + Math.max(0, (known(t.lat, t.lon) ?? GREEN) - GREEN) } : t));
}

/** Only the lowest rows of Blackfriars Friary's walls still stand in Bute Park, and the laser reads the trees above them. */
async function roofs(buildings, ...rest) {
  const read = await walesRoofs(buildings, ...rest);
  for (const b of buildings) if (b.tags.historic === "ruins" && b.tags.ruins === "wall") { delete b.official; b.tags.height = "1"; }
  return read;
}

export default {
  box: [51.41, -3.28, 51.54, -3.07], ground, level: true, whole: true, joins: true, rails: true, roofs,
  source: { ...WALES, used: "Bare ground, and heights and shapes of roofs" },
  // The Principality Stadium, which has a map id of its own.
  roofed: ["w1287329038"],
  trees: { source: { ...WALES, used: "Positions and heights of trees" }, read: trees },
};
