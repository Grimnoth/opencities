# What we learned about Pasadena

## Building it again

```sh
npm run new -- "Pasadena, California" --at "34.140,-118.145" --reach 4000 --most 44200 --extract .cache/pasadena.osm.pbf
npm run measure -- places/us/pasadena --extract .cache/pasadena.osm.pbf
node site/scripts/art/pasadena-landmarks.mjs places/us/pasadena
node site/scripts/art/pasadena-bridge.mjs places/us/pasadena
npm run roads -- places/us/pasadena --extract .cache/pasadena.osm.pbf
npm run trains -- places/us/pasadena --extract .cache/pasadena.osm.pbf
```

- **The landmarks come after `measure`,** because the Rose Bowl's field needs heights above the sea. Run them again after every `measure`. They also cut the ground open under the seats and take the trees off the field.
- **The map stops on purpose.** Los Angeles ends 1.9 km to the west, so the two maps don't touch. An overlap would need far more homes than one map can draw. The blocks burned in the Eaton fire of January 2025 lie to the north and east. The scan and the photo are older than the fire, so a larger map would show homes that are gone. A single burned home inside the map could still be there.
- **An extract can lose a long railway line.** Ours had the tracks of Metro's A Line but not its two route relations (2351005 and 6585128), so no trains ran. We read both from OpenStreetMap's API and joined them to the extract with `osmium merge`.

## Heights

- **43,931 of the 44,200 buildings are measured** by the USGS scan of 2023, `CA_LosAngeles_1_B23`. It marks only ground and everything else.
- **It agrees with the county.** OpenStreetMap has Los Angeles County's height for 17,965 of the buildings drawn. Half of the scan's heights are 0.4 to 1.6 m lower, and nine in ten are between 2.7 m lower and 0.8 m higher.
- **Trees still raise a few homes.** 86 buildings are more than 4 m taller than the county says, most of them homes under oaks. They stay as measured, so expect some homes that are a floor too tall.
- **The map's own heights are wrong on the hillside near 34.124, -118.189.** They reach 36 m for homes of 5 to 10 m, probably because they count from the foot of the slope. The scan is right there.
- **The scan step gives the main roof, not the machine rooms on it.** Parsons reads 51 m, and its three raised blocks 57.5 m, so it has its own file.
- **Trees can also hide a real tower.** For buildings under 800 square meters, the scan step takes the low part when the points above it look rough. Caltech Hall came out at 5.5 m instead of 43.5 m, and three blocks of 17 to 20 m came out at about 6 m. We compared every building with the scan's own grid, looked for smooth roofs far above the drawn one, and gave those four a file.
- **Keck Medicine at 590 South Fair Oaks is newer than the scan,** which saw an empty lot. Its height is the 62 feet in the city's staff report of 2021.

## Landmarks

- **Four were compared with photos: City Hall, the Colorado Street Bridge, the Rose Bowl and the Gamble House.** City Hall has two photos and the others one each, listed in `SOURCES.md`, so only the sides they show were checked.
- **A scan from the air misses what is under a roof.** It gave the right heights and outlines, but the photos showed three things it can't see. The north end of the Gamble House is an open sleeping porch on posts, not a room. The rim of the Rose Bowl stands on tall columns, not on a solid wall. The bridge's arches have three open bays on each side and a solid wall at the crown.
- **City Hall changed the most.** From the scan alone we had drawn small turrets where tall pylons stand, ribs on a dome that has plain tiles, a stone lantern where it is green copper, arches twice as wide as the real ones, and blocks on walls that are smooth plaster. The scan had the shape all along: its points at one height, sorted by direction, show that the tower steps out at its eight pairs of columns and curves in between them.
- **A photo can be matched to the scan.** We worked out where each City Hall photo was taken from a dozen or so points whose places the scan gives, and set our camera there. Then both pictures lie side by side at the same size, and a wrong height or width shows at once. The map's camera stays 25 m up, so a street-level picture needs that limit taken out of a copy of the viewer.
- **Still estimated:** City Hall's north and east fronts, the walls around its court and the details of its carving, the other three sides of the Gamble House and the depth of its porch, the number of columns, exits and aisles at the Rose Bowl, and the thickness of the bridge's ribs and columns.
- **The Huntington Art Gallery, Castle Green and Beckman Auditorium were not compared with a photo.** Their windows, trim and wall colors are estimated.
- The field club built at the south end of the Rose Bowl in 2026 is newer than the scan and isn't drawn.
