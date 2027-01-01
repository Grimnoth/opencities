# Lessons from Atyrau

- **Build it again with** `npm run new -- "Atyrau, Kazakhstan" --name Atyrau --within none --at "47.1060,51.9150" --reach 5000 --extract .cache/kazakhstan.osm.pbf`, using Geofabrik's extract of Kazakhstan.
- **OpenStreetMap has the mosque's minarets, but the map left them out.** Its file in `buildings/` draws them again, plainly, because the mosque is recent.
- **The cathedral's height isn't corrected.** One page says 40 m, but OpenStreetMap's parts reach about 19 m, and no second source was found.
