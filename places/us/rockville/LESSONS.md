# What we learned in Rockville, Maryland

- **It shares Bethesda's scan and script.** `node --experimental-strip-types site/scripts/art/bethesda-measure.mjs .cache/Maryland.osm.pbf places/us/rockville` measures it with Montgomery County's laser scan of 2018. `npm run measure` by itself would take Maryland's scan of 2023, whose server is too slow.
- **Much was built after 2018,** so 123 buildings keep the height from the map or an estimate. They are listed in `builder/cities/us-rockville.mjs`.
- **A school can say its grades where the floors belong.** One with "9-12" stood 12 floors tall. Compare the tallest buildings with the scan.
- **BBBike's map of Washington ends at 39.05,** in the middle of this one, so Rockville is built from Geofabrik's map of Maryland.
