# Puçol

The 10.7 km square keeps Puçol, el Puig de Santa Maria, Rafelbunyol and la Pobla de Farnals connected. The place retains its own OpenStreetMap boundary. The opening camera looks at Església dels Sants Joans.

## Rebuild

Use a clean checkout and the 29 December 2026 [Geofabrik Valencia extract](https://download.geofabrik.de/europe/spain/valencia.html) with the checksum in [the ledger](../../../site/scripts/art/pucol-heights.json). The download changes and the exact snapshot may no longer be available. The original municipal record and border come from [OpenStreetMap](https://www.openstreetmap.org/relation/346558). When the online boundary lookup was unavailable we assembled the outer ways of that same relation from the extract.

```sh
npm run new -- 'Puçol, Spain' --name 'Puçol' --at '39.60484,-0.31871' --reach 5350 --most 44200 --extract valencia.osm.pbf
npm run roads -- places/es/pucol --extract valencia.osm.pbf
npm run trains -- places/es/pucol --extract valencia.osm.pbf
node site/scripts/art/pucol-heights.mjs valencia.osm.pbf
npm run languages -- places/es/pucol
```

Preserve the private exclusions, tour, camera, walking start, translations and palette. Replay was tested from the saved base. A clean rebuild using these exact commands has not been verified. The replay requires the exact original base scene and extract. A newer release, changed source or repeat run requires inspection. Restore both base files if a write is interrupted. The base command alone does not include reviewed heights. The saved scenes were initially generated with OpenCities 1fd566a7 and initially checked on 0e042441. The combined survey was tested on 2964d7726. This ledger preserves the reviewed results only. The survey pipeline and base snapshot are external. If the builder or the Overture 2026-12-16.0 release changes, reassess heights using the method in [SOURCES.md](SOURCES.md). Never update the checksum alone.

The builder already used IGN floor counts on 12,742 individual houses but included them among guesses. After matching their original outlines and checking every rounded height, the replay counts them as floor-based. It never uses an index from another build.

Compare adjacent roads and check all five tour stops in the running site. Regional colours are estimates adapted from [@gdilla’s València work](https://github.com/gdilla/opencities/tree/a38fed93f89a91a8843f39c9b2382df3bd7125ce). The builder selects this map by its centre. Neighbouring maps can still overlap on screen.

## Replaying the additional survey

After the original roof pass and before changing any building rows, run `node site/scripts/art/pucol-survey.mjs` from the repository root. This reapplies the reviewed heights and upper sections from the adjacent JSON ledger. It checks the original building arrays, location and number of estimates. It rejects a second run. Restore the scene and manifest together if interrupted. A changed footprint, newer extract or different builder needs fresh matching. Never replace just the checksum.

The tree file includes a separate canopy pass from point clouds. Preserve that file and its credits when the frame and source features are unchanged. Recompute the matches if those inputs move. The survey replay only covers buildings. Source caches and geospatial import tools live outside the map contribution.

Of 18,832 individual buildings, 1,062 have measured or recorded heights, 15,944 use floor counts and 1,826 (9.7%) still use estimates.

Run `npm run fences -- places/es/pucol --extract /path/to/valencia.osm.pbf` on a compatible builder to regenerate the barrier layer. Keep the scene, paths and authored model exclusions together.

## Replay order and recovery

Start from the reviewed place and its authored models. Apply pucol-heights.mjs before the new survey. Apply pucol-survey.mjs. Restore the matched tree and furniture overlays with their source credits. Keep the reviewed barrier layer with this scene. The overlay inputs are external to this repository. Only the replay from saved inputs has been verified.

## Mapped agricultural plots

Run `node site/scripts/art/pucol-plots.mjs` before the final terrain and water checks. The adjacent ledger trims only the original synthetic rectangles under the mapped plots. It retains the clipped remainders and inserts the inset field rings in half metres from the map centre. Keep the existing water, road, building and meadow checks when rebuilding. If any of those layers changed, repeat the intersection checks before replay. Restore both scene.json and place.json from the pre-pass snapshot after an interrupted run.

## Final survey checks

After all earlier edits, run `node site/scripts/art/pucol-ground.mjs`. Finish with `node site/scripts/art/pucol-water.mjs`. The scripts check their input rows. Start again from the saved scene if the source geometry changes.
