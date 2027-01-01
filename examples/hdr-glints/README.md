# After the rain

Follow traffic or walk through downtown Chicago. From the repository root, after `npm install`, run:

```sh
node --experimental-strip-types examples/hdr-glints/server.mjs
```

Open [the demo](http://127.0.0.1:38429/) in a desktop browser with WebGL 2. It serves a slice of the local map, not a live traffic feed. Restart the server after editing the example.

Use **W/S** to change speed on a car's existing route, **A/D** or drag to orbit, and scroll to zoom. **C** changes cars, **R** resets the view and **Space** pauses traffic. On foot, use **WASD** and drag to look around. Try **Rain at night** with **Front view** for headlights reflected in puddles.

Pause and compare **No glints** with **Capped SDR**. **Try HDR** is available when the display reports high dynamic range. In **Display check**, the right square should look brighter than the left in HDR. If they match, the browser or display may be limiting the result to SDR. A screenshot doesn't verify HDR.

The example changes only its own materials. Bright reflections let a white layer behind the WebGL canvas show through. That layer starts at ordinary white. On request it plays `plate.mp4` (six seconds of uniform 800-nit white, generated as 10-bit limited-range YUV 701/512/512, BT.2020 PQ, HEVC), or uses an extended-range WebGPU canvas if playback fails. Neither is a full HDR rendering pipeline. No changes are made to the site or the published package.

Map: [OpenCities](https://opencities.dev), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), data under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). USGS 3DEP and USDA NAIP (public domain), Chicago Open World by Connor Evans (MIT). See [Chicago's sources](../../places/us/chicago/place.json), [notices](../../DATA-LICENSE.md) and the [OpenCities vehicle designs](../../site/scripts/art/traffic.mjs).
