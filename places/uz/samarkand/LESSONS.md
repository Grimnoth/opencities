# Lessons from building Samarkand

- **Rebuild with** `npm run new -- "Samarkand, Uzbekistan" --name Samarkand --at "39.660,66.982" --reach 4000 --most 44200 --extract .cache/uzbekistan.osm.pbf`, using Geofabrik's extract of Uzbekistan. Without `--name`, the folder becomes `samarkand-city`. Then run `node site/scripts/art/samarkand-landmarks.mjs places/uz/samarkand`.
- **A reach of 4 km holds all five landmarks,** from Gur-e-Amir to Ulugh Beg's observatory. It leaves out about 6,000 of the smallest houses.
- **OpenStreetMap has detailed sections with heights for the Registan, Bibi-Khanym and Gur-e-Amir.** They match photos, except the minarets of Gur-e-Amir, which it has at 17 m.
- **Shah-i-Zinda is a street of tombs, not one building.** Its landmark is `w167462759`, the tomb with two domes above the stairs.
- **Brick needs a darker color than in photos.** Buff brick looked nearly white in the site's sunlight.
- **Some shops are on the map under a person's name.** They are listed under `private` in `place.json`. After a rebuild, look for new ones.
