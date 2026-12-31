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

const box = (south, north, west, east) => [[south, west], [north, west], [north, east], [south, east]];
const portland = (name, area) => ["portland-historic", area, () => name];

// Parks and historic districts: every street inside the area, or only those that `names` answers for with a string.
// Its answer is the second line, and an empty one leaves that out.
const areas = new Map([
  ["us/san-francisco", [
    // OpenStreetMap relation 8346137, about 22 m inside its edge so that Lyon Street and the city's other streets keep theirs.
    ["presidio", [[37.78751, -122.48392], [37.78914, -122.4835], [37.78953, -122.48376], [37.78992, -122.48472], [37.79055, -122.48514], [37.79084, -122.48554], [37.79137, -122.485], [37.7933, -122.48371], [37.79826, -122.48169], [37.80038, -122.48039], [37.80225, -122.47961], [37.80304, -122.47947], [37.80338, -122.47911], [37.80513, -122.47848], [37.80783, -122.47811], [37.80843, -122.4776], [37.8102, -122.47739], [37.81076, -122.4775], [37.81066, -122.4767], [37.80956, -122.47632], [37.80926, -122.47581], [37.80838, -122.47077], [37.80758, -122.46968], [37.80664, -122.46881], [37.80635, -122.4677], [37.80567, -122.46649], [37.80487, -122.46322], [37.80547, -122.45821], [37.80615, -122.45441], [37.80507, -122.45476], [37.80585, -122.45339], [37.8059, -122.45235], [37.80617, -122.45178], [37.80647, -122.45003], [37.80652, -122.44894], [37.80483, -122.44873], [37.80399, -122.44977], [37.80279, -122.4501], [37.80167, -122.44922], [37.8013, -122.44816], [37.79522, -122.44722], [37.79523, -122.44737], [37.79404, -122.44738], [37.79404, -122.44702], [37.79229, -122.44676], [37.78751, -122.47076], [37.78792, -122.47079], [37.78713, -122.47479], [37.78701, -122.47478], [37.78728, -122.48102], [37.78752, -122.48162], [37.78729, -122.48219]], () => ""],
  ]],
  ["us/seattle", [
    ["seattle-olmsted", box(47.55, 47.67, -122.36, -122.26), (name) => /^Lake Washington Boulevard( East| South)?$|^Bigelow Avenue North$/.test(name) ? "" : undefined],
  ]],
  ["us/new-york", [
    // South of Fulton Street and east of West Street, but not the South Street Seaport Historic District, which has brown signs.
    ["new-york-downtown", [[40.7098, -74.0128], [40.7102, -74.0093], [40.7072, -74.0045], [40.7062, -74.0054], [40.7056, -74.0046], [40.7051, -74.0053], [40.7034, -74.0036], [40.7005, -74.0105], [40.7008, -74.0135], [40.704, -74.0149], [40.7075, -74.0145]], (name) => name === "Broadway" ? "Canyon of Heroes" : ""],
  ]],
  ["us/portland", [
    ["portland-chinatown", box(45.5234, 45.5268, -122.6748, -122.6742), (name) => name === "Northwest 4th Avenue" ? "西北第四街" : undefined],
    portland("Alphabet District", box(45.5242, 45.5308, -122.701, -122.688)),
    portland("Irvington", box(45.5349, 45.5484, -122.6588, -122.6379)),
    portland("East Portland", box(45.5135, 45.5223, -122.6619, -122.6585)),
    portland("Skidmore-Old Town", box(45.52, 45.5254, -122.6738, -122.67)),
    portland("Yamhill", box(45.516, 45.5184, -122.6756, -122.6728)),
    portland("Mississippi", box(45.5477, 45.5547, -122.6761, -122.6754)),
    portland("Multnomah Village", box(45.4676, 45.4698, -122.7143, -122.7075)),
    portland("Sullivan’s Gulch", box(45.5316, 45.5346, -122.6506, -122.6365)),
  ]],
]);
function within(ring, y, x) {
  let odd = false;
  ring.forEach(([ay, ax], i) => {
    const [by, bx] = ring.at(i - 1);
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  });
  return odd;
}
function inArea(list, y, x, name) {
  for (const [style, ring, names] of list ?? []) {
    const name2 = names(name);
    if (name2 !== undefined && within(ring, y, x)) return name2 ? { style, name2 } : { style };
  }
}

// Road-fact plates use scene metres (positive z points south).
export function projectedDistricts(id, spot) {
  const corridor = (corridors.get(id) ?? []).map(([style, south, north, west, east, names]) => {
    const [left, top] = spot([north, west]), [right, bottom] = spot([south, east]);
    return [style, top, bottom, left, right, names];
  });
  const parks = (areas.get(id) ?? []).map(([style, ring, names]) => [style, ring.map((at) => [...spot(at)].reverse()), names]);
  return ({ x, z }, name) => match(corridor, z, x, name) ?? inArea(parks, z, x, name);
}

export function districtSign(id, lat, lon, name) {
  if (id === "cl/santiago") {
    if (Math.abs(lat + 33.439627) < .0001 && Math.abs(lon + 70.650965) < .0001 &&
        (name === "Huérfanos" || name === "Ahumada")) return { style: "santiago-centro" };
    if (Math.abs(lat + 33.439064) < .0001 && Math.abs(lon + 70.645482) < .0001 &&
        (name === "Huérfanos" || name === "Miraflores")) return { style: "santiago-centro" };
  }
  // Only the Zaa'beel 1 crossing of these two roads, allowing for map refinements.
  if (id === "ae/dubai" && Math.abs(lat - 25.220382) < .0001 && Math.abs(lon - 55.300058) < .0001 &&
      (name === "شارع 49" || name === "شارع المجلس")) return { style: "dubai-zaabeel" };
  return match(corridors.get(id), lat, lon, name) ?? inArea(areas.get(id), lat, lon, name);
}

function match(list, lat, lon, name) {
  if (!list) return;
  for (const [style, south, north, west, east, names] of list) {
    if (lat >= south && lat <= north && lon >= west && lon <= east && Object.hasOwn(names, name)) {
      return { style, name2: names[name] };
    }
  }
}
