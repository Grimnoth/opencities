# What we learned in Daly City

- **Westlake stood nearly empty until December 30, 2026.** The map draws 40,625 buildings and OpenStreetMap has 159,179 here, so the builder left out the smallest: 5,900 of Westlake's 6,300 houses. `npm run houses` added what was missing, with heights from the laser scans. `ownHouses` in `place.json` keeps every house within 1.5 km of Westlake's middle single, because its little box houses are what the city is known for. Elsewhere they are joined into blocks.
