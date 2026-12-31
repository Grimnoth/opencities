# Montcada

The 8.7 km square keeps Montcada, Alfara del Patriarca and Vinalesa connected. The place retains its own OpenStreetMap boundary. The opening camera looks at Església de Sant Jaume.

## Rebuild

Use a clean checkout and the 29 December 2026 [Geofabrik Valencia extract](https://download.geofabrik.de/europe/spain/valencia.html) with the checksum in [the ledger](../../../site/scripts/art/montcada-heights.json). The download changes and the exact snapshot may no longer be available. The original municipal record and border come from [OpenStreetMap](https://www.openstreetmap.org/relation/347872). When the online boundary lookup was unavailable we assembled the outer ways of that same relation from the extract.

```sh
npm run new -- 'Moncada, Valencia, Spain' --name 'Montcada' --at '39.56152,-0.40926' --reach 4350 --most 44200 --extract valencia.osm.pbf
npm run roads -- places/es/montcada --extract valencia.osm.pbf
npm run trains -- places/es/montcada --extract valencia.osm.pbf
node site/scripts/art/montcada-heights.mjs valencia.osm.pbf
npm run languages -- places/es/montcada
```

Preserve the private exclusions, tour, camera, walking start, translations and palette. Replay was tested from the saved base. A clean rebuild using these exact commands has not been verified. The replay requires the exact original base scene and extract. A newer release, changed source or repeat run requires inspection. Restore both base files if a write is interrupted. The base command alone does not include reviewed heights. The saved scenes were initially generated with OpenCities 1fd566a7 and initially checked on 0e042441. The combined survey was tested on 2964d7726. This ledger preserves the reviewed results only. The survey pipeline and base snapshot are external. If the builder or the Overture 2026-12-16.0 release changes, reassess heights using the method in [SOURCES.md](SOURCES.md). Never update the checksum alone.

The builder already used IGN floor counts on 14,661 individual houses but included them among guesses. After matching their original outlines and checking every rounded height, the replay counts them as floor-based. It never uses an index from another build.

Compare adjacent roads and check all five tour stops in the running site. Regional colours are estimates adapted from [@gdilla’s València work](https://github.com/gdilla/opencities/tree/a38fed93f89a91a8843f39c9b2382df3bd7125ce). The builder selects this map by its centre. Neighbouring maps can still overlap on screen.

## Replaying the additional survey

After the original roof pass and before changing any building rows, run `node site/scripts/art/montcada-survey.mjs` from the repository root. This reapplies the reviewed heights from the adjacent JSON ledger. It checks the original building arrays, location and number of estimates. It rejects a second run. Restore the scene and manifest together if interrupted. A changed footprint, newer extract or different builder needs fresh matching. Never replace just the checksum.

The checked-in tree and street furniture files include a separate inventory and point-cloud pass. Preserve those assets and their credits when the frame and source features are unchanged. Recompute the matches if those inputs move. The survey replay only covers buildings. Source caches and geospatial import tools live outside the map contribution.

Of 19,024 individual buildings, 1,711 have measured or recorded heights, 15,291 use floor counts and 2,022 (10.6%) still use estimates.

Run `npm run fences -- places/es/montcada --extract /path/to/valencia.osm.pbf` on a compatible builder to regenerate the barrier layer. Keep the scene, paths and authored model exclusions together.

## Replaying the Carraixet

Before applying the agricultural plots, run `node site/scripts/art/montcada-carraixet.mjs` once. The adjacent ledger uses half metres from the map centre. The narrow stream between the two wider reaches is below the builder’s usual width threshold. Keep the two intermittent bed outlines visible here. Compare the dry patches before considering any permanent blue water. A changed water or field layer requires a new comparison before replay.

For the comparison use ETRS89 / UTM zone 30N squares 800 m across at 1,100 pixels centred on (724617, 4382068), (724843, 4381384) and (725086, 4380736).

## Replay order and recovery

Start from the reviewed place and its authored models. Apply montcada-heights.mjs before the new survey. Apply montcada-survey.mjs. Restore the matched tree and furniture overlays with their source credits. Keep the reviewed barrier layer with this scene. In a disposable copy, run `montcada-carraixet.mjs` and then `montcada-plots.mjs`. The plot ledger expects the channel geometry in place. If interrupted, restore scene.json, place.json and trees.bin together from the pre-channel snapshot. The overlay inputs are external to this repository. Only the replay from saved inputs has been verified.

The dry-weather ledger identifies the generated water strips by position and SHA-256. A missing strip or a changed checksum requires a new comparison with the mapped intermittent banks before replay. Leave permanent water and unrelated irrigation features intact.

## Mapped agricultural plots

Run `node site/scripts/art/montcada-plots.mjs` after the Carraixet edits. The adjacent ledger trims only the original synthetic rectangles under the mapped plots. It retains the clipped remainders and inserts the inset field rings in half metres from the map centre. Keep the existing water, road, building and meadow checks when rebuilding. If any of those layers changed, repeat the intersection checks before replay. Restore both scene.json and place.json from the pre-pass snapshot after an interrupted run.

## Final survey checks

After all earlier edits, run `node site/scripts/art/montcada-ground.mjs`. The scripts check their input rows. Start again from the saved scene if the source geometry changes.
