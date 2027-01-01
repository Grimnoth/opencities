# Lessons from Osh

- **Build it again with** `npm run new -- "Osh, Kyrgyzstan" --name Osh --within none --at "40.5280,72.7960" --reach 5000 --extract .cache/kyrgyzstan.osm.pbf`, using Geofabrik's extract of Kyrgyzstan.
- **OpenStreetMap lacks most houses of Osh.** `builder/cities/kg-osh.mjs` adds them from Overture Maps.
- **The Sulaiman-Too Mosque is from 2012,** so it is a plain shape.
- **The Sulaiman-Too Museum is built into the mountain,** and only its entrance is on the map.
