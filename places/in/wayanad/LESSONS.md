# Lessons from Wayanad

- **A district is built around its main town.** Wayanad is a district, so `new` doesn't take it. Build `"Kalpetta, Kerala"` with `--name Wayanad --at "11.583,76.094" --reach 9000 --near "11.608,76.083"`, which puts the sharpest photo on the town. A rebuild then writes that Wayanad has about 30,000 people. That is Kalpetta's number, so correct `qualifies` in `place.json` by hand.
- **Trees come from the canopy height map.** ESA WorldCover has 89% of the map as trees, tea and coffee included, and telling forest from estates by the satellite's bands was right for only about four in five spots. Meta and WRI's canopy heights show single treetops, leave tea out because it is lower than 5 m, and are from 2016. `builder/cities/in-wayanad.mjs` keeps the tallest treetop in each square of 11 m, and thins them out away from the places on the tour, because the map can hold 100,000.
- **A dam can be on the map as houses.** Overture has outlines of the hoist, the tower and the spillway's wall of Karapuzha Dam. They stood as houses with red roofs, so the city's file leaves them out. They also gave the model its scale.
- **Keep the satellite photo from before July 30, 2024,** out of respect for the people who died in the landslide of that day. The photo is from December 27, 2023, which had no clouds, and the hills are green after the monsoon.
- **Streets need `roads` in `PHOTOS`.** A satellite photo at full strength hid them all.
- **Chembra Peak is too high for a `shape`.** A block may reach 900 m above the map's zero, and the summit is about 2,000 m above it. The tour stops at the heart-shaped lake on its slope instead, which has a model. Heights 30 m apart gave the lake a slope of 10 m, so the city's file makes the ground under it level, at the 1,380 m on OpenStreetMap.
- **Take the trees off the streets.** About 2,000 treetops hang over a road, and the trees stood on it. `site/scripts/art/wayanad.mjs` removes them, so run it after every rebuild.
- **The tour's fifth stop is on a hill.** Kalpetta's mosque is a plain block among houses of the same size, and from the air nobody could tell which one it was. En Ooru Tribal Heritage Village stands alone on its hill. It is an area on the map and not one building, so it has a `shape`.
- **Soochipara Falls isn't on the tour,** because waterfalls are drawn only in parks.
- **Heights every 30 m.** The bare ground model has no finer ones, and 27 m was too much for phones on a map as wide as this one.
- **The Jain temple is missing.** The Ananthanatha Swami Temple has no outline on OpenStreetMap yet. Once someone draws it, it belongs on the tour.
- **Private homes.** OpenStreetMap names many houses after their families. They are in `private` in `place.json`.
