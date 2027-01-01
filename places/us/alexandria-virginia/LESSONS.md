# Alexandria

- **The center is not the middle of Old Town.** It is 38.812, -77.083 with a reach of 5.5 km, so that the map meets Arlington's in the north and still has the riverfront. `--near "38.8065,-77.0560"` and `--mid "38.8070,-77.0620"` put the sharper photos over King Street and the memorial.
- **Check a height against all three scans.** The newest is from 2022, and the older two are from 2018 and 2014. The oldest alone makes many newer buildings look like open ground.
- **Newer buildings keep the map's height.** Towers such as The Valen, The Zoe and The Hazel, and the Virginia Tech campus at Potomac Yard, were built during or after the scan of 2022.
- **Parking decks were the most common mistake.** The scan took them for ground, so they got a guessed height. The corrected heights are in `builder/cities/us-alexandria-virginia.mjs`.
- **Some houses look 15 to 25 m tall in the scan.** Those are trees over the roof, so they keep their low height.
- **The Masonic Memorial stands on a hill, and its terrace is not level.** The model's height 0 is the terrace, and its walls reach 3 m below it.
- **Christ Church's tower is taller than photos suggest.** The scan gives 17 m for the square part and 22 m for the brick eight-sided part. The white stages above are too thin for the scan, so they follow the photos.
