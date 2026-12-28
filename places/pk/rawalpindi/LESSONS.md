# Rawalpindi lessons

- **Overlap with Islamabad:** Centered at `[33.635, 73.065]` with a 6 km reach, Rawalpindi's northern edge (`~33.689° N`) overlaps Islamabad's southern edge (`~33.679° N`) by roughly 1.1 km around Faizabad and I-8. `npm run neighbors -- pk/rawalpindi` reports ground 0.2 m apart, bridges 0.1 m apart, and 100% of wide roads present on both maps.
- **Matching style:** Has the same colors as `places/pk/islamabad` in its own `style.json`, so the two twin cities transition seamlessly in daylight color.
- **Estimated heights:** Only 8 of 3,661 mapped buildings had recorded heights and 284 had floors. The contributed landmark files (`w810454622`, `w836968848`, `w782097539`) intentionally omit `facts.height` because no verified page stated measured heights in meters; their heights are estimated from floor counts and photos and documented in `notes`.
- **No city border relation:** Like Islamabad, OpenStreetMap has no administrative boundary relation linked to Rawalpindi's city node (`node/58744442`), so roaming transitions halfway into the overlap.
- **Private home names:** Fourteen residences named after individuals were removed from `facts.json` and recorded under `private` in `place.json`.
- **Local extract:** Overpass was busy for a 6 km reach here; Geofabrik's `pakistan-latest.osm.pbf` (~152 MB) built the map cleanly in under three minutes via `--extract`.
