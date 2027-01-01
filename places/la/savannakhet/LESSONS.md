# Lessons from Savannakhet

- **Build it again with** `npm run new -- "Savannakhet, Laos" --name Savannakhet --within none --at "16.5600,104.7560" --reach 3500 --extract .cache/laos.osm.pbf`, using Geofabrik's extract.
- **It uses the settings of Mukdahan,** in `builder/cities/th-mukdahan.mjs`, because that file's box covers both banks of the Mekong. So Overture's houses are here too.
