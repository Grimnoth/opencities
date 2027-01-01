import { inside } from "../geo.mjs";
import { GEDTM, townGround } from "../gedtm.mjs";
import { rowOf } from "../sections.mjs";

// Jetpack City, MIT. See places/kr/seoul/SOURCES.md. These are lanes, not administrative boundaries.
const ikseon = [
  [37.57407, 126.99022], [37.57397, 126.9903], [37.57372, 126.99047], [37.57314, 126.99087], [37.5731, 126.9908],
  [37.57294, 126.99086], [37.57289, 126.99069], [37.57283, 126.99053], [37.57275, 126.99034], [37.57293, 126.99013],
  [37.57288, 126.98986], [37.57282, 126.98951], [37.57283, 126.98934], [37.5731, 126.98935], [37.57312, 126.98939],
  [37.57328, 126.98937], [37.57327, 126.98935], [37.57338, 126.98932], [37.57335, 126.98911], [37.57363, 126.98905],
  [37.5737, 126.98917], [37.57372, 126.98942], [37.57396, 126.98937], [37.57424, 126.9894], [37.57426, 126.98957], [37.57431, 126.99005],
];
const bukchon = [
  [37.58101, 126.98158], [37.58358, 126.98179], [37.58494, 126.98324], [37.58455, 126.98493], [37.58464, 126.98627],
  [37.58337, 126.98743], [37.5801, 126.98702], [37.57956, 126.98547], [37.58043, 126.98457], [37.58029, 126.9826],
];
const tiles = ["#3f4246", "#494c51", "#505357", "#504e48", "#5a5c5d", "#474949", "#44474a"];

function typicalRoof({ t, n, size, box: [x, y, u, v], ring, how, height }, projection) {
  if (size < 14 || size > 260 || (how && height > 7.5) || Number(t["building:levels"]) > 2) return;
  if (!/^(yes|house|residential|detached|retail|commercial)$/.test(t.building) || t.min_height || t["building:min_level"] || t.layer || t.office || t.tourism === "hotel") return;
  if (/brick|metal|steel|concrete|glass/i.test(`${t["building:material"]} ${t["roof:material"]}`) || /school|fire_station|parking/.test(t.amenity)) return;
  if (t["roof:shape"] && !/^(gabled|hipped)$/.test(t["roof:shape"])) return;
  const { lat, lon } = projection.from([(x + u) / 2, (y + v) / 2]);
  if (!inside([lat, lon], ikseon) && !(size <= 130 && inside([lat, lon], bukchon))) return;
  const row = rowOf({ ...t, "roof:shape": t["roof:shape"] ?? "gabled", "roof:height": t["roof:height"] ?? "2" }, ring, how ? height : 5);
  row[6] ||= "#eee6d6";
  row[7] ||= tiles[n % tiles.length];
  return row;
}

// At Nakwon the street stays at grade. It is the market above it that rises.
const passages = new Set([517318140, 670402099, 717851361, 1013396415, 1013396417]);
/** Bukhansan stands 5 to 12 km north of the palace, Dobongsan behind it and Gwanaksan south of the river. The world's heights leave its granite summits about 25 m short, and Insubong's dome hardly shows. Heights of the first three: https://en.wikipedia.org/wiki/Bukhansan. Insubong's spot was read from the satellite's picture. May 16, 2026 had no clouds, and leaves were out on the oaks. */
const backdrop = {
  reach: 17_000, step: 125, photo: "S2C_52SCG_20260516_0_L2A",
  peaks: [{ lat: 37.659, lon: 126.9777, height: 836.5 }, { lat: 37.6605, lon: 126.9812, height: 810.5 }, { lat: 37.6561, lon: 126.9798, height: 787 }],
};
export default { backdrop, box: [37.54, 126.95, 37.61, 127.02], ground: townGround, groundSource: GEDTM, bare: true, typicalRoof, passages };
