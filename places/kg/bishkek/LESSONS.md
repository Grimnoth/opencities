# Lessons from Bishkek

- **Build it again with** `npm run new -- "Bishkek" --name Bishkek --within none --at "42.8760,74.6037" --reach 5000 --extract .cache/kyrgyzstan.osm.pbf`, using Geofabrik's extract. Its name in Russian then has to be changed again by hand.
- **OpenStreetMap has each dome and minaret of the central mosque as a building of its own,** 33 of them, with floors instead of heights. The plain shapes in `buildings/r5382742.json` stand in for all of them. After a new build, take out those 33 blocks, `w1199689030` to `w1199689062`, and keep the outline `r5382742`.
- **The museum on Ala-Too Square has 10 floors on the map,** which would make it 35 m high. An open photo shows about 21 m.
- **Two mosques are called the Central Mosque.** The landmark is the newer and larger one, named after Imam Sarakhsi.
