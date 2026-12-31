import { readFileSync } from "node:fs";
import { DBGT, venetoDecks, venetoRoofs } from "../veneto.mjs";

// Venice. Its lagoon city has no street for cars, so `paths` draws the bridges for people on foot instead.
const LOT = "LOTTO COMUNE DI VENEZIA";
/** The faded plaster and brick of a row of houses that the map draws as one building. They are typical of the city, not recorded. */
const WALLS = ["#c98f6b", "#d8b48a", "#b8735a", "#e0c8a4", "#cfa07c", "#d9c3b0", "#c27f66", "#e3d6c0"];
/** Old clay tiles, as they look in openly licensed photos. */
const TILES = ["#a9684a", "#9d5d43", "#b67757", "#93593f", "#ad7354"];
/** Sections of churches that the map draws too high or too low, by map id, as the survey has them: [foot, top, height of the roof] in meters. */
const SECTIONS = {
  // San Giorgio Maggiore: the spire, the dome and its lantern. The map's 71 m has no source. The survey says 65.1 m, and Cesare Augusto Levi's book 63 m.
  397824459: [51, 65.1, 8.1], 397824458: [22, 35.1, 7.2], 813612217: [34.1, 40.2, 2],
  // San Francesco della Vigna, Sant'Elena, and the dome of Santi Giovanni e Paolo.
  814871506: [43, 53.2], 814871507: [53.2, 72.2, 14], 138802260: [0, 49.7, 1.7], 814328609: [0, 52.9, 10.3],
  // San Pietro di Castello: the survey has the gutter and the top of the dome with its lantern, so where one ends and the other starts is estimated.
  814936401: [24, 37.1, 8], 814936397: [36.1, 44.5, 2],
  // Sant'Antonin: the room for the bells, and the spire on it.
  814626823: [30, 36.8], 814626822: [36.8, 41.4, 4.6],
};
// Every path over a footbridge, by map id, as [latitude, longitude, meters above the street]. site/scripts/art/venice-bridges.mjs makes the file from the map's stairs and the survey's decks.
const PATHS = JSON.parse(readFileSync(new URL("./it-venice-bridges.json", import.meta.url), "utf8")), footbridges = Object.fromEntries(Object.entries(PATHS).map(([id, { line, ...about }]) => [id, Object.assign(line, about)]));
// The three stairs of the Rialto Bridge, which stays out of that file because it has a model. People walk on them, and only the model's steps are drawn.
const RIALTO = {
  450089490: Object.assign([[45.43791, 12.336175, 0], [45.438032, 12.335969, 6.75], [45.438075, 12.335894, 6.75], [45.438197, 12.335686, 0]], { width: 4.6, model: true }),
  121674081: Object.assign([[45.437843, 12.336097, 0], [45.437963, 12.33589, 6.75], [45.438007, 12.335815, 6.75], [45.438128, 12.335605, 0]], { width: 3, model: true }),
  450089491: Object.assign([[45.43798, 12.336258, 0], [45.438101, 12.336049, 6.75], [45.438145, 12.335974, 6.75], [45.438265, 12.335766, 0]], { width: 3, model: true }),
};
export default {
  box: [45.405, 12.28, 45.475, 12.395],
  roofs: venetoRoofs(LOT, { walls: WALLS, tiles: TILES, measured: SECTIONS }), source: { ...DBGT, used: "Heights and shapes of roofs, and heights of bridges" },
  flat: true, lagoon: true, paths: true, footbridges: { ...footbridges, ...RIALTO }, bridges: venetoDecks(LOT),
};
