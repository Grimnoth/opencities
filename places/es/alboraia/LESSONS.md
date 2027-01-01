# Alboraia

Alboraia has three very different centres. The old town sits inland, Patacona is on the beach and Port Saplaya surrounds a marina. A centre in the fields keeps all three, the Carraixet and the Palauet Nolla in neighbouring Meliana on a 6.1 km square. The city boundary remains the OpenStreetMap boundary for Alboraia.

## Build

```sh
npm run new -- 'Alboraia, Spain' --name Alboraia --at '39.510,-0.342' --reach 3050 --most 44200 --extract valencia.osm.pbf
node site/scripts/art/alboraia-heights.mjs valencia.osm.pbf
npm run languages -- places/es/alboraia
```

The base build uses the 2026-12-29 Geofabrik extract. It found 7,708 mapped buildings and added 1,540 from IGN through Overture 2026-12-16.0. Keep the low rural buildings separate from the tall apartments when estimating floors. The centre selector in the city module is for choosing the builder. The reach controls the visible square.

The base command regenerates estimates. Preserve the reviewed scene before rebuilding and reapply the survey corrections described in SOURCES.md. Check the marina, the Via Xurra crossing and the church tower. Retain the private home exclusions. In a combined checkout with València, run `npm run neighbors -- es/alboraia` and cross in both directions. The two builder selectors must be disjoint even though the maps overlap.

## Rebuilding without losing the review

Use a separate checkout for the new build. The generated place has 6,392 estimated heights before the local review. Keep the existing private ID list, style, view, walk, landmark definitions, models, source credits and translations. The ground and roof settings and local style follow [@gdilla’s València work](https://github.com/gdilla/opencities/tree/a38fed93f89a91a8843f39c9b2382df3bd7125ce). For a combined build, València ends at 39.487° N and Alboraia begins at 39.4871° N in the builder. The playable areas overlap.

The second command restores the 1,520 PNOA heights and 13 Catastro floor counts from the reviewed snapshot. Pass the same extract used for the build. The script checks its checksum and the original rows, including outlines and estimated heights, before writing. A repeat run or changed input stops the script. The command does not download surveys or evaluate newer data. For a like-for-like rebuild, compare the old and new rows by OSM ID and exact outline, across both buildings and parts. Only transfer a reviewed top to a single unchanged outline after checking new height, floor and construction tags. Recheck changes against the survey sources. Do not copy all of scene.json onto a new map. Recount recorded, floor-derived and estimated heights, then rerun the tour and neighbor checks.

If replay is interrupted, restore both base files before trying again. A new Overture release or changed extract requires a new comparison with the source outlines.

## Replaying the additional survey

After the original roof pass and before changing any building rows, run `node site/scripts/art/alboraia-survey.mjs` from the repository root. This reapplies the reviewed heights and upper sections from the adjacent JSON ledger. It checks the original building arrays, location and number of estimates. It rejects a second run. Restore the scene and manifest together if interrupted. A changed footprint, newer extract or different builder needs fresh matching. Never replace just the checksum.

The checked-in tree and street furniture files include a separate inventory and point-cloud pass. Preserve those assets and their credits when the frame and source features are unchanged. Recompute the matches if those inputs move. The survey replay only covers buildings. Source caches and geospatial import tools live outside the map contribution.

Of 9,248 individual buildings, 2,072 have measured or recorded heights, 2,888 use floor counts and 4,288 (46.4%) still use estimates.

Run `npm run fences -- places/es/alboraia --extract /path/to/valencia.osm.pbf` on a compatible builder to regenerate the barrier layer. Keep the scene, paths and authored model exclusions together.

## Replaying the Carraixet

Before applying the agricultural plots, run `node site/scripts/art/alboraia-carraixet.mjs` once. The adjacent ledger uses half metres from the map centre. It adds one vegetated bed and one narrow sand trace. The permanent mouth and bridge geometry stay in place. If the builder already supplies a river ribbon here or the fields have changed, check the scene and regenerate the ledger. A changed checksum alone cannot resolve an overlap.

For comparison request the PNOA MA and ICV 2025 WMS layers in ETRS89 / UTM zone 30N. Use 720 m squares at 1,100 pixels centred on (728256, 4376215), (728818, 4376101) and (729373, 4375987). Follow the narrow channel through the vegetation and underneath the bridges. A water polygon at the downstream end can conceal a missing reach further inland.

Apply the replay to the reviewed tree inventory before the channel removals. The script checks the original tree-file SHA-256, the exact six-byte records and the result SHA-256. It updates the drawn tree and generated canopy counts. If the inventory or tree order changes, recheck the positions against dense LiDAR ground coverage and both orthophotos before making a new ledger. Reeds and other channel vegetation may be real even where generated crowns are too tall.

## Replay order and recovery

Start from the reviewed place and its authored models. Apply alboraia-heights.mjs before the new survey. Apply alboraia-survey.mjs. Restore the matched tree and furniture overlays with their source credits. Keep the reviewed barrier layer with this scene. In a disposable copy, run `alboraia-carraixet.mjs` and then `alboraia-plots.mjs`. The plot ledger expects the channel geometry in place. If interrupted, restore scene.json, place.json and trees.bin together from the pre-channel snapshot. The required tree input is the external overlay before removing channel trees. The shipped file already has the corrections. The overlay inputs are external to this repository. Only the replay from saved inputs has been verified.

The dry-weather ledger identifies the generated water strips by position and SHA-256. A missing strip or a changed checksum requires a new comparison with the mapped intermittent banks before replay. Leave permanent water and unrelated irrigation features intact.

### Rebuild the grouped residential roofs

After the other height passes, run `node site/scripts/art/alboraia-blocks.mjs` once from the repository root on a disposable copy. It requires the recorded outlines and skips no changed inputs. Restore the scene and manifest together before retrying. The 698 sections retain the footprint of every original block, including uncertain enclosed spaces. Zero-based fallback indices mark 196 sections without strong standalone support in both surveys. The sections describe roof levels and do not count individual homes.

## Industrial roof replay

After `alboraia-survey.mjs`, run `node site/scripts/art/alboraia-industrial.mjs` once from the repository root in a disposable copy. The adjacent ledger uses half metres. Keep the original footprint IDs and estimated building totals. The script updates the section count and rejects a different source row or repeat run. Restore scene.json and place.json together if interrupted. Recheck all neighbouring copies when a source way changes.

## Mapped agricultural plots

Run `node site/scripts/art/alboraia-plots.mjs` after the Carraixet edits. The adjacent ledger trims only the original synthetic rectangles under the mapped plots. It retains the clipped remainders and inserts the inset field rings in half metres from the map centre. Keep the existing water, road, building and meadow checks when rebuilding. If any of those layers changed, repeat the intersection checks before replay. Restore both scene.json and place.json from the pre-pass snapshot after an interrupted run.

## Irrigation label check

The Valencian label on OpenStreetMap way w985549664 describes a sénia, a wheel for lifting irrigation water. It does not identify a resident or family. The small outline is in cultivated fields. The 2015 and current PNOA orthophotos and ICV’s 2025 orthophoto show a small roof and a separate circular enclosure nearby. The Catastro INSPIRE Buildings record about 18 m away covers a different footprint, so do not transfer its use, construction date or dwelling count to this outline. Check the exact position of the wheel on site before changing the label placement.

## Final survey checks

After all earlier edits, run `node site/scripts/art/alboraia-ground.mjs`. Then run `node site/scripts/art/alboraia-water.mjs`. Finish with `node site/scripts/art/alboraia-site.mjs`. The scripts check their inputs. Start again from the saved scene if the source geometry changes.
