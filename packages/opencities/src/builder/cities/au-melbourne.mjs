import { readFileSync } from "node:fs";
import { AUSTRALIA } from "../australia.mjs";
import { CANOPIES, FOOTPRINTS, MELBOURNE, melbourneGround, melbourneRoofs, melbourneTrees, TREES } from "../melbourne.mjs";

const named = (name, line) => Object.assign(line, { name });
/** Three footbridges over the Yarra whose paths have no name on the map. By map id, their decks as [lat, lon, meters above the sea], read from the city's Digital Surface Model of 2018. */
const FOOTBRIDGES = {
  10587499: named("Sandridge Bridge", [[-37.820888, 144.962047, 2.3], [-37.820506, 144.962499, 6], [-37.820354, 144.96268, 6.3], [-37.819743, 144.963403, 5.6], [-37.81955, 144.96364, 5.3]]),
  442878508: named("Seafarers Bridge", [[-37.8232, 144.951755, 2.4], [-37.823593, 144.951935, 5], [-37.823789, 144.952025, 5.5], [-37.824064, 144.952151, 4.9], [-37.82428, 144.95225, 2.8]]),
  452006729: named("Evan Walker Bridge", [[-37.82016, 144.965078, 2.4], [-37.820147, 144.965075, 2.5], [-37.819877, 144.964992, 4.8], [-37.819857, 144.965049, 4.8], [-37.819825, 144.965092, 4.9], [-37.819396, 144.965173, 4.8], [-37.819409, 144.96522, 4.9], [-37.81922, 144.96517, 4.7]]),
};

/** How high the raised roads are, by map id: the bridges over the Yarra, Kings Way and the West Gate Freeway. Read every 8 m in the city's Digital Surface Model of 2018, without cars, signs and gaps. The bare ground has no bridges, so without this the roads would dip to the river between low banks. */
function roadSurvey(p, low) {
  const ways = JSON.parse(readFileSync(new URL("./data/au-melbourne-bridges.json", import.meta.url), "utf8"));
  const lines = new Map(Object.entries(ways).map(([id, l]) => [+id, l.map(([lat, lon, up]) => [...p.exact({ lat, lon }).map((v) => v / 2), up - low])]));
  return (id, x, y) => {
    let best;
    for (const [i, [bx, by, b]] of (lines.get(id) ?? []).entries()) if (i) {
      const [ax, ay, a] = lines.get(id)[i - 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), off = Math.hypot(ax + dx * t - x, ay + dy * t - y);
      if (!(off >= best?.off)) best = { off, up: a + (b - a) * t };
    }
    return best?.up;
  };
}

// Melbourne. The city's own data ends at the council's border, so in Fitzroy, Richmond, South Melbourne and the other suburbs around it most heights are typical ones.
export default {
  box: MELBOURNE, ground: melbourneGround, groundSource: AUSTRALIA, hilly: true, towers: true, mostTrees: 110_000, footbridges: FOOTBRIDGES, roadSurvey,
  roofs: melbourneRoofs, source: FOOTPRINTS,
  trees: { read: melbourneTrees, source: TREES, also: () => [CANOPIES], measured: true },
};
