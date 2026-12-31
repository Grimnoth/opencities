# Havana

- The free map holds nearly every house, but the usual 26,000 leave whole streets empty. Build it with `--at="23.1385,-82.3725" --reach 4200 --name Havana --most 44200`.
- The world's ground heights have spots of seabed 5 m down, which lifted the whole Malecón above the water. `settle` in `builder/cities/cu-havana.mjs` raises them to 0.
- There is no public laser scan or aerial photo here, so most heights are estimates. The towers of Vedado come from their floors.
- El Morro stands on a headland. Count its walls and the lighthouse from the sea, and take off the ground under each one. The map's 25 m for the lighthouse is only the tower, from the castle's lower wall up.
- Many guesthouses are private homes named after the people who live there. They are listed as `private` in `place.json`.
