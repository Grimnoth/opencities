# OpenCities

Real cities and national parks in 3D, to build your own world on. Free and open source, with no key and no sign-up.

- **More than 360 places and counting,** from New York and Tokyo to Yosemite. See them at [opencities.dev](https://opencities.dev).
- **Buildings, streets, parks, water, bridges, trees, hills and landmarks,** at their real positions on Earth.
- **Three ways to use them:** in your own three.js scene, as plain data for any other tool, or as a finished map.

```sh
npm install opencities
```

## Build your own 3D world

Load a city into an ordinary three.js scene, and add whatever you like to it.

```js
import { loadCity } from "opencities/three";

// 1 km to each side of Willis Tower. Leave out `at` and `radius` for the whole city.
const city = await loadCity("us/chicago", { at: [41.8789, -87.6359], radius: 1000 });
scene.add(city.group);

// Put something of your own at a latitude and longitude, 240 meters up.
balloon.position.copy(city.toScene([41.8765, -87.6335], 240));

// Find out what someone clicked.
const building = city.buildingAt(hit.point);
console.log(building?.name, building?.height); // "Willis Tower", 527

// Show the credit that the data's license asks for.
creditElement.innerHTML = city.credit.html;
```

One unit is a meter, x is east, y is up and z is south. You bring the camera, the light and the sky.

- **`city.layers`** holds a mesh for each of `ground`, `land`, `parks`, `sand`, `water`, `islands`, `piers`, `roads`, `bridges`, `buildings` and `trees`. They have standard materials, so hide, recolor or replace them: `city.layers.buildings.material = myMaterial`.
- **`city.buildings`** lists every building with its name, height, outline and position.
- **`city.ground(x, z)`** gives the ground's height, to stand or drive things on.
- **`city.dispose()`** takes the city away and frees its memory.

It needs three.js 0.160 or later: `npm install three`. A few blocks load fast anywhere. A whole city can have over a million triangles, so on phones start with a radius of 1,000 to 2,000.

**Complete examples to copy:** [three.js](https://github.com/william-wei-zhu/opencities/tree/main/examples/three), [React](https://github.com/william-wei-zhu/opencities/tree/main/examples/react) with react-three-fiber, and [CesiumJS](https://github.com/william-wei-zhu/opencities/tree/main/examples/cesium). The last one turns the city into a glTF model, which most 3D tools can open.

## Use the plain data

For games, maps, analysis or an engine of your own. It needs no three.js, and works in Node too.

```js
import { loadCityData } from "opencities";

const city = await loadCityData("us/chicago", { at: [41.8789, -87.6359], radius: 500 });

city.buildings; // [{ id: "w123", name, use, height, at: [lat, lon], blocks: [{ outline, bottom, top, roof }] }, ...]
city.roads;     // [{ width, line: [[east, north], ...] }, ...]
```

There are also `parks`, `water`, `bridges`, `trees` and `ground(east, north)`. Everything is in meters from the zero point, and `toLatLon` and `toMeters` convert.

## Show a finished map

The map from opencities.dev, with day and night, weather, traffic and controls.

```js
import { mountCity } from "opencities";

// The element needs a height.
const remove = mountCity("#city", {
  place: "us/chicago",
  onReady(city) { city.time("night"); city.goTo([41.8789, -87.6359], 900); },
  onPick(picked) { if (picked?.type === "building") console.log(picked.facts.name); },
});
```

`city.time(new Date())` shows the sun, or the night, that the place has right now. Call it every minute to follow the sun.

In React, call it in an effect: `useEffect(() => mountCity(box.current, { place }), [place])`.

## Find a place

```js
import { listPlaces } from "opencities";

const places = await listPlaces(); // [{ id: "us/new-york", name: "New York", center: [40.7598, -73.9853], ... }, ...]
```

## Good to know

- **Cities load from opencities.dev** when you ask for them, and they keep getting better, so one can look different next month. To keep a version, save what you loaded.
- **Some heights are estimates.** Many are measured by laser scans, and the rest come from the map or are typical of the building. Window patterns and most wall colors are typical of each place too.
- **Content Security Policy:** if your site has one, allow `https://opencities.dev` and `https://maps.opencities.dev`.
- **This is an early version.** Until 1.0, a new minor version may change how it is used.

## License and credit

- **The code** is under the MIT License. Commercial use is fine.
- **The city data** is under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/), because it is built on OpenStreetMap. Commercial use is fine too. **Show the credit wherever people can see the city.** `city.credit` has it ready, and the finished map shows it by itself. If you publish an improved version of the data, share it under the same license.

[How to credit OpenCities](https://github.com/william-wei-zhu/opencities/blob/main/ATTRIBUTION.md) covers games, pictures and videos. [Using OpenCities at a company](https://github.com/william-wei-zhu/opencities/blob/main/docs/companies.md) answers the questions a legal team asks.

## Add your city

Anyone can add a city, a building or a fix: [github.com/william-wei-zhu/opencities](https://github.com/william-wei-zhu/opencities).
