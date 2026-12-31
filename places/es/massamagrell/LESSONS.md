# Massamagrell

The 9 km square keeps Massamagrell, Museros, Foios, Albalat dels Sorells, Albuixech, Massalfassar and Emperador connected. The place retains its own OpenStreetMap boundary. The opening camera looks at Església de Sant Joan Apòstol i Evangelista.

## Rebuild

Use a clean checkout and the 29 December 2026 [Geofabrik Valencia extract](https://download.geofabrik.de/europe/spain/valencia.html) with the checksum in [the ledger](../../../site/scripts/art/massamagrell-heights.json). The download changes and the exact snapshot may no longer be available. The original municipal record and border come from [OpenStreetMap](https://www.openstreetmap.org/relation/343638). When the online boundary lookup was unavailable we assembled the outer ways of that same relation from the extract.

```sh
npm run new -- 'Massamagrell, Spain' --name 'Massamagrell' --at '39.56391,-0.33529' --reach 4500 --most 44200 --extract valencia.osm.pbf
npm run roads -- places/es/massamagrell --extract valencia.osm.pbf
npm run trains -- places/es/massamagrell --extract valencia.osm.pbf
node site/scripts/art/massamagrell-heights.mjs valencia.osm.pbf
npm run languages -- places/es/massamagrell
```

Preserve the private exclusions, tour, camera, walking start, translations and palette. Replay was tested from the saved base. A clean rebuild using these exact commands has not been verified. The replay requires the exact original base scene and extract. A newer release, changed source or repeat run requires inspection. Restore both base files if a write is interrupted. The base command alone does not include reviewed heights. The saved scenes were initially generated with OpenCities 1fd566a7 and initially checked on 0e042441. The combined survey was tested on 2964d7726. This ledger preserves the reviewed results only. The survey pipeline and base snapshot are external. If the builder or the Overture 2026-12-16.0 release changes, reassess heights using the method in [SOURCES.md](SOURCES.md). Never update the checksum alone.

The builder already used IGN floor counts on 6,837 individual houses but included them among guesses. After matching their original outlines and checking every rounded height, the replay counts them as floor-based. It never uses an index from another build.

Compare adjacent roads and check all five tour stops in the running site. Regional colours are estimates adapted from [@gdilla’s València work](https://github.com/gdilla/opencities/tree/a38fed93f89a91a8843f39c9b2382df3bd7125ce). The builder selects this map by its centre. Neighbouring maps can still overlap on screen.

## Replaying the additional survey

After the original roof pass and before changing any building rows, run `node site/scripts/art/massamagrell-survey.mjs` from the repository root. This reapplies the reviewed heights and upper sections from the adjacent JSON ledger. It checks the original building arrays, location and number of estimates. It rejects a second run. Restore the scene and manifest together if interrupted. A changed footprint, newer extract or different builder needs fresh matching. Never replace just the checksum.

The checked-in tree and street furniture files include a separate inventory and point-cloud pass. Preserve those assets and their credits when the frame and source features are unchanged. Recompute the matches if those inputs move. The survey replay only covers buildings. Source caches and geospatial import tools live outside the map contribution.

Of 15,973 individual buildings, 2,279 have measured or recorded heights, 10,693 use floor counts and 3,001 (18.8%) still use estimates.

Run `npm run fences -- places/es/massamagrell --extract /path/to/valencia.osm.pbf` on a compatible builder to regenerate the barrier layer. Keep the scene, paths and authored model exclusions together.

## Replaying the Carraixet

Before applying the agricultural plots, run `node site/scripts/art/massamagrell-carraixet.mjs` once. The adjacent ledger uses half metres from the map centre. The narrow stream between the two wider reaches is below the builder’s usual width threshold. Keep the two intermittent bed outlines visible here. Compare the dry patches before considering any permanent blue water. A changed water or field layer requires a new comparison before replay.

For the comparison use ETRS89 / UTM zone 30N squares 800 m across at 1,100 pixels centred on (724617, 4382068), (724843, 4381384) and (725086, 4380736).

## Replay order and recovery

Start from the reviewed place and its authored models. Apply massamagrell-heights.mjs before the new survey. Apply massamagrell-survey.mjs. Restore the matched tree and furniture overlays with their source credits. Keep the reviewed barrier layer with this scene. In a disposable copy, run `massamagrell-carraixet.mjs` and then `massamagrell-plots.mjs`. The plot ledger expects the channel geometry in place. If interrupted, restore scene.json, place.json and trees.bin together from the pre-channel snapshot. The overlay inputs are external to this repository. Only the replay from saved inputs has been verified.

The dry-weather ledger identifies the generated water strips by position and SHA-256. A missing strip or a changed checksum requires a new comparison with the mapped intermittent banks before replay. Leave permanent water and unrelated irrigation features intact.

## Industrial roof replay

After `massamagrell-survey.mjs`, run `node site/scripts/art/massamagrell-industrial.mjs` once from the repository root in a disposable copy. The adjacent ledger uses half metres. Keep the original footprint IDs and estimated building totals. The script updates the section count and rejects a different source row or repeat run. Restore scene.json and place.json together if interrupted. Recheck all neighbouring copies when a source way changes.

## Mapped agricultural plots

Run `node site/scripts/art/massamagrell-plots.mjs` after the Carraixet edits. The adjacent ledger trims only the original synthetic rectangles under the mapped plots. It retains the clipped remainders and inserts the inset field rings in half metres from the map centre. Keep the existing water, road, building and meadow checks when rebuilding. If any of those layers changed, repeat the intersection checks before replay. Restore both scene.json and place.json from the pre-pass snapshot after an interrupted run.

## Irrigation label check

The Valencian label on OpenStreetMap way w985549664 describes a sénia, a wheel for lifting irrigation water. It does not identify a resident or family. The small outline is in cultivated fields. The 2015 and current PNOA orthophotos and ICV’s 2025 orthophoto show a small roof and a separate circular enclosure nearby. The Catastro INSPIRE Buildings record about 18 m away covers a different footprint, so do not transfer its use, construction date or dwelling count to this outline. Check the exact position of the wheel on site before changing the label placement.

## Final survey checks

After all earlier edits, run `node site/scripts/art/massamagrell-ground.mjs`. Finish with `node site/scripts/art/massamagrell-water.mjs`. The scripts check their input rows. Start again from the saved scene if the source geometry changes.
