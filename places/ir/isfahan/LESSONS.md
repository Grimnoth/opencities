# Isfahan — Lessons

## What we found

- **OSM building coverage vs. central monuments:** Building a 3.5 km reach centered on Naqsh-e Jahan Square (`32.657, 51.677`) from the Geofabrik Iran extract returned 759 mapped buildings (41 with recorded heights, 99 from floors, 619 estimated), 7,865 trees, and 20 m of terrain relief. Most historic monuments around the square are already mapped with Wikidata Q-IDs.
- **Shah Mosque (`r1627974`) height tag and floating minarets:** The outer relation carries `height=6` (the low courtyard arcade), while the `building:part` pieces include a 52 m dome and four minarets starting at `base=27` without lower shafts. Replacing it with `buildings/r1627974.json` grounds all four minarets, preserves the open central `sahn` and flanking madrasa courts using the OSM inner rings, and gives the dome, drums, and iwans their turquoise and cobalt tilework.
- **Minaret and palace height discrepancies:**
  - *Shah Mosque:* Wikipedia (`https://en.wikipedia.org/wiki/Shah_Mosque_(Isfahan)`) lists the outer dome at 52 m, entrance portal at 27.5 m, and portal minarets at 33.5 m; Wikidata (`Q643098`) lists both 52 m and 54 m.
  - *Ali Qapu Palace:* Both Wikipedia (`https://en.wikipedia.org/wiki/Ali_Qapu`) and Wikidata (`Q2429287`) give 48 m (6 floors), so the rear Music Hall crown rises to 48 m behind the eastern 18-column wooden `talar` on the 29.6 × 17.4 m OSM footprint.
  - *Sheikh Lotfollah Mosque:* Wikidata (`Q856356`) and the OSM `height` tag both give 32 m for the flattened dome (with no minarets).
- **Overpass timeouts:** During `npm run new` with `--extract`, Overpass (`overpass.private.coffee`) returned HTTP 504 for street furniture and corner street signs. Those can be retried later with `npm run furniture -- places/ir/isfahan` and `npm run signs -- places/ir/isfahan`.
- **Privacy:** One residential house entry in `facts.json` carried a family name; its name was removed and its id was added to `private` in `place.json`.
