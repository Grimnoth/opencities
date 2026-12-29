// Match the mapped name and corner, not the whole street or neighbourhood.
// See DISTRICTS.md for the inscriptions and limits.
const corridors = new Map([
  ["us/san-francisco", [
    ["san-francisco-chinatown", 37.7922, 37.7979, -122.4087, -122.4059, {
      "Grant Avenue": "都板街",
      "Stockton Street": "市德頓街",
      "Waverly Place": "天后廟街",
      "Clay Street": "企李街",
      "Washington Street": "華盛頓街",
      "Pacific Avenue": "柏思域街",
    }],
  ]],
  ["us/new-york", [
    ["new-york-chinatown", 40.7135, 40.7176, -73.9994, -73.996, {
      "Canal Street": "堅尼街",
      "Mott Street": "勿街",
    }],
  ]],
  ["us/los-angeles", [
    ["los-angeles-chinatown", 34.0636, 34.0645, -118.2388, -118.236, {
      "West College Street": "大學街",
      "College Street": "大學街",
    }],
  ]],
  ["us/honolulu", [
    ["honolulu-chinatown", 21.3112, 21.3134, -157.8649, -157.8611, {
      "Maunakea Street": "摩那基亞街",
    }],
  ]],
  ["ca/vancouver", [
    ["vancouver-chinatown", 49.28, 49.2807, -123.106, -123.1048, { "Shanghai Alley": "上海巷" }],
    ["vancouver-chinatown", 49.2785, 49.2805, -123.1, -123.0995, {
      "Main Street": "緬街",
      "East Georgia Street": "佐治東街",
    }],
  ]],
  ["gb/london", [
    ["london-chinatown", 51.5113, 51.5123, -0.1322, -0.1299, { "Gerrard Street": "爵祿街" }],
    ["london-banglatown", 51.5176, 51.5208, -0.072, -0.0708, { "Brick Lane": "ব্রিক লেন" }],
  ]],
  ["ca/toronto", [
    ["toronto-koreatown", 43.6636, 43.6657, -79.4186, -79.412, {
      "Bloor Street West": "한국마을",
      "Bloor St. W.": "한국마을",
    }],
  ]],
]);

// Road-fact plates use scene metres (positive z points south).
export function projectedDistricts(id, spot) {
  const areas = (corridors.get(id) ?? []).map(([style, south, north, west, east, names]) => {
    const [left, top] = spot([north, west]), [right, bottom] = spot([south, east]);
    return [style, top, bottom, left, right, names];
  });
  return ({ x, z }, name) => match(areas, z, x, name);
}

export function districtSign(id, lat, lon, name) {
  // Only the Zaa'beel 1 crossing of these two roads, allowing for map refinements.
  if (id === "ae/dubai" && Math.abs(lat - 25.220382) < .0001 && Math.abs(lon - 55.300058) < .0001 &&
      (name === "شارع 49" || name === "شارع المجلس")) return { style: "dubai-zaabeel" };
  return match(corridors.get(id), lat, lon, name);
}

function match(areas, lat, lon, name) {
  if (!areas) return;
  for (const [style, south, north, west, east, names] of areas) {
    if (lat >= south && lat <= north && lon >= west && lon <= east && Object.hasOwn(names, name)) {
      return { style, name2: names[name] };
    }
  }
}
