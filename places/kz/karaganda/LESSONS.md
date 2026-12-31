# Lessons from Karaganda

- **Build it again with** `npm run new -- "Karaganda, Kazakhstan" --name Karaganda --within none --at "49.7950,73.1080" --reach 5500 --extract .cache/kazakhstan.osm.pbf`, using Geofabrik's extract of Kazakhstan. Without `--name`, the map's name for the city's administration is used.
- **Its names in Russian, Polish, Portuguese and German said "city administration".** They were corrected by hand in `place.json`.
- **Sources disagree about the cathedral's towers.** One page says 40 m and another 22 m. In open photos the towers are far more than twice the height of the nave's walls, so 40 m fits better.
- **No source was found for the height of the Miners' Palace,** so its file gives none.
