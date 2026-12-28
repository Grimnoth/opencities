# Building Songpa

```sh
npm run new -- "Songpa-gu, Seoul, South Korea" --name Songpa --at "37.5155,127.1105" --reach 2600 --extract .cache/Seoul.osm.pbf
```

- With `kr` set to `towers` in `builder/sections.mjs`, the number of buildings without a recorded height drawn over 40 m fell from 847 to 116.
- Lotte World Tower came through twice: a solid `r8824257` and 31 parts under `w914963586`. Replacing only the relation leaves a second tower. The way now supplies just the entrance block and counts toward the same tour stop. Override the relation's Wikidata link before fetching names: [Q12616233](https://www.wikidata.org/wiki/Q12616233) is the mall, [Q494895](https://www.wikidata.org/wiki/Q494895) the tower.
- Lotte World had an 18.5 m main block, a 21 m wing and a 129 m hotel also drawn separately as `w606461831`. Keep the separate hotel.
- GEDTM30 kept two wide roofs as ground: 47 m at Lotte World's indoor park and 20 m at the Olympic Swimming Pool, where the streets lie at about 10 and 13 m. `bare` can't take them out, because neither has a height on the map. `builder/cities/kr-songpa.mjs` caps the ground there at the level of the streets around. The earth walls of Mongchontoseong are real, so they keep their heights.
- The pool's `leisure=stadium` produced a 26 m open bowl with no building ID. `addToScene` replaces that bowl by position. Keep the pool block's anchor inside the outline on the east side, not at the high point in the middle.
- Don't infer the height of `w76425931` from the museum alone. [Olympic Park](https://www.ksponco.or.kr/olympicpark/menu.es?mid=a30302000000) lists the museum spaces, while [Seoul](https://stadium.seoul.go.kr/archives/6502) describes a taller Olympic Center. Neither gives a height in meters, so the map's 70 m remains unverified.
- In the tallest 50, check the wide footprints of Techno Mart, Jamsil Prugio Worldmark and Lotte Castle Gold before treating the whole podium as a tower. [Techno Mart's 189 m tip](https://www.skyscrapercenter.com/building/id/2015) agrees with the map. [SKYDB](https://www.skydb.net/building/380863964/tower-730/) lists Tower 730 at 135 m versus 120 m on the map. These comparisons were made on 2026-12-27.
- `lookUp` in the opening view also raises the camera over every landmark. At 210 m, the pages of the Peace Gate and KSPO Dome looked right over them. At 55 m, the tower's tip and all five landmarks are in the picture.
- Fly the whole tour when a very tall landmark stands beside a low one. Leaving the tower for Lotte World broke the flight, because the avatar was more than 300 m above its next stop.
