// Where the boats of kumarakom.mjs lie: latitude, longitude, the heading of the bow in degrees clockwise from east, and the size. Typical moorings along the canal between the jetty and the lake, not surveyed ones.
export const BOATS = {
  jetty: { at: [9.5964, 76.4305], list: [
    [9.596567, 76.429837, 12, { long: 19, wide: 4 }],
    [9.596506, 76.430144, 11, { long: 21, wide: 4.2 }],
    [9.596535, 76.430427, 20, "canoe"],
    [9.596625, 76.429589, 355, "canoe"],
  ] },
  lake: { at: [9.5975, 76.4265], list: [
    [9.597402, 76.426099, 197.5, { long: 21, wide: 4.2 }],
    [9.597336, 76.426318, 17.5, { long: 24, wide: 4.5 }],
    [9.597206, 76.426732, 197, { long: 22, wide: 4.3 }],
    [9.597125, 76.427009, 16, { long: 26, wide: 4.6 }],
    [9.597063, 76.427211, 17.5, { long: 20, wide: 4.1 }],
    [9.597408, 76.426674, 197.5, { long: 20, wide: 4.2 }],
    [9.598578, 76.424815, 170, { long: 23, wide: 4.4 }],
    [9.596961, 76.423493, 215, { long: 20, wide: 4.2 }],
    [9.59768, 76.425634, 200, "canoe"],
    [9.597279, 76.427138, 17, "canoe"],
    [9.598129, 76.424131, 60, "canoe"],
  ] },
};
