# Lessons from building Tashkent

- **Rebuild with** `npm run new -- "Tashkent, Uzbekistan" --at "41.326,69.262" --reach 5000 --most 44200 --extract .cache/uzbekistan.osm.pbf`, using Geofabrik's extract of Uzbekistan.
- **OpenStreetMap has nearly every house.** With a reach of 6 km it had 106,085 buildings and the map drew 26,000, so courtyard neighborhoods looked empty. A reach of 5 km and `--most 44200` draws far more of them and still holds all five landmarks.
- **The bazaar's dome is called "Chorsu Gold" on OpenStreetMap,** after the jewelers inside. It is `w95639945`, 90 m across. The other domed building nearby, `w450297905`, is only 20 m wide.
- **Hazrati Imam's minarets are 25 to 28 m on OpenStreetMap and really 50 to 53 m.** They are separate buildings, `w602658502` and `w904703445`, and so are the two of Minor Mosque.
- **Most heights are estimates.** Only 593 buildings have a recorded height.
- **Many small shops are on the map under only their owner's name.** 132 of them are listed under `private` in `place.json`, which also works for shops drawn as points. After a rebuild, look for new ones: names that start with ЧП, чп, chp or Yatt, and surnames without a word for the shop. Companies such as ЧП "Deli Torg" can stay.
- **Uzbekistan lets people picture buildings in public places, but not for commercial use** ([its rules on Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/Uzbekistan#Freedom_of_panorama)), and OpenCities allows commercial use. Copyright lasts 70 years after the designer's death, so newer landmarks are a few plain `sections`, as in Kazakhstan.
