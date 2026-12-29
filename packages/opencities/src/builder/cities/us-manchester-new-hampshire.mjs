/**
 * The Amoskeag mills on the east bank that the map gives no color. These photos show the Millyard in red brick. They don't show all 14 mills, and the shades are estimates.
 * - https://commons.wikimedia.org/wiki/File:Amoskeag_(Jefferson_Mill)_-_Manchester,_NH_(1).jpg by Bmzuckerman, CC BY 4.0
 * - https://commons.wikimedia.org/wiki/File:Former_Amoskeag_Textile_Mills,_Manchester,_NH.jpg by David Wilson, CC BY 2.0
 * - https://commons.wikimedia.org/wiki/File:Amoskeag_Millyard_3.jpg by Marc N. Belanger, public domain
 */
const MILLS = new Set([1015058219, 1015058221, 1015058223, 1015058224, 1015058225, 1021407132, 1021407134, 1021407136, 1021407138, 1021407139, 1021407140, 1021407142, 1021407143, 1021407148]), BRICK = ["#8c4c3c", "#96543f", "#844738"];
function paint(tags, line, id = 0) {
  if (MILLS.has(id) && !tags["building:colour"] && !tags["building:material"]) tags["building:colour"] = BRICK[id % BRICK.length];
  return undefined;
}

export default {
  // Manchester, New Hampshire. SNHU Arena has a fixed roof, but the map lists football among its sports, so it would be drawn as an open bowl.
  box: [42.94, -71.53, 43.04, -71.39], roofed: ["w1046220602"], clay: paint,
};
