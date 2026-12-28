# Lessons from Naples

- Naples has 5 m of coastal relief, so `packages/opencities/src/builder/cities/us-naples.mjs` sets `hilly: true` so `npm run measure` reads the 2018 USGS 3DEP Southwest Florida B laser scan (`11,475 / 11,778` buildings measured, `99` newly split into multi-tier sections).
- Southwest Florida Survey B marks returns above ~50 m as class 18 high noise (recovered via `LOFTY` in `scan.mjs`) and does not classify vegetation or wires separately from roofs. Checking the tallest and smallest footprints caught 10 canopy/overhang spikes, overridden with section-only files in `buildings/` (without unsourced height facts).
- Sugden Theatre (`w523306142`), Naples Art Institute (`w490228118`), Tin City Building 1 (`w1184573470`), and Naples Depot Museum (`w1001719001`) are shaped directly from Survey B 1 m roof grids, OSM outlines, federal aerials, and Wikimedia Commons photos.
