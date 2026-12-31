# Bursa

The ordinary city covers the central districts. The opening view faces Ulu Cami, with Koza Han to the east. Keep the four rows of five domes aligned to the hall, whose footprint is rotated relative to north. The courtyard mosque inside Koza Han has its own map ID. The two stops are close enough that a visitor can reach both on the same approach.

## Houses

Rebuild with `npm run new -- "Bursa, Turkey" --at "40.191,29.044" --reach 6200 --extract bursa.osm.pbf` using the local Geofabrik extract. The city recipe fills gaps in OpenStreetMap with Overture outlines. The December 2026 release added 39,717 outlines, drawn as 24,938 blocks. Look north from Yeşil Türbe to compare the streets on both sides of the main road.

[OpenStreetMap way 1451372515](https://www.openstreetmap.org/way/1451372515) marks a demolished hotel. One Microsoft outline there would hide the construction site. Check the site when refreshing the map and remove its exclusion in `tr-bursa.mjs` once redevelopment is mapped.

## Landmark models

The tile has no building IDs. In the first primitive of the linked tile 38, these are the zero-based triangle ranges, excluding the end of each range.

| Model | Ranges |
| --- | --- |
| Ulu Cami | 110399–119584, 123448–124260 |
| Koza Han | 99364–108698, 121496–122826, 124709–129709, 130909–131055 |
| Koza Han Mescidi | 108698–110286, 122826–122950, 129709–130909 |

The old sections would cover the new models. Keep the inn hollow so a tap in the courtyard can find the mosque. Check the downhill doors from the north when fitting the base to the map's terrain.

Yeşil Türbe is in the first primitive of tile 43. With the same numbering as above, keep 96677–105483, 119253–120145 and 124851–125073 together. The last range includes the door and glazing. Align the entrance to the path on the north side. The lowest vertices belong to the buried foundation.

Emir Sultan Camii and its adjoining courtyard and tomb use separate map IDs. Keeping the old solid courtyard block would hide the north gallery. Keep the tomb model hollow for picking and leave paths through both side gates and around the fountain. The hillside falls toward the tomb. Recheck the paving against the terrain after a rebuild.

Muradiye's entrance is at the wide end of the T. Look along the roof from the side to check both main domes, the lower side domes, and the two different minaret caps. The five porch bays face the approach from the north.
