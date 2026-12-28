# What Elven taught us

- **IGN's surface model reaches where its LiDAR HD doesn't yet.** On December 26, 2026, the LiDAR HD layers of `data.geopf.fr` were empty over Elven (-9999), but `ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES.MNS` (roofs) minus `ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES` (ground) gave every wing of the castles and the church, as 32-bit numbers through the WMS. Any French town can use it.
- **It misses thin tops.** The church reads 36 m, which is the foot of its spire. The spire is published at 53 m.
- **Published heights of the keep disagree.** The regional tourist board says 45 m, other pages 52 m. The surface model gives about 41 m above the average ground and 43 m above the lowest side.
- **Trees hide the smallest chapels.** At Kerlo and at the fortress's ruined chapel the surface model reads 25 to 30 m of branches. Their heights are estimated, and their notes say so.
- **A ruin tagged `building` becomes a tall smooth block.** The broken walls around the keep were guessed at up to 20 m. The surface model gives 1.6 to 9.6 m, so each has a small model of its own.
- **`site/scripts/art/elven.mjs` draws every landmark here** from `elven.json`, with stone blocks, slate and pointed windows. It takes flat openings beside the usual sections, so a small chapel weighs about 3 KB.
- **Measure from the yard, not from the average ground,** when a long building stands on a slope. The ground rises 3 m from one end of Le Rouic to the other, which left its gates in the air at first.
- **Panoramax has open street photos (CC BY-SA 4.0).** `https://api.panoramax.xyz/api/search?bbox=...` found over 17,000 around Elven on December 27, 2026, but most follow the expressway. One series of July 2026 crosses the town center. It showed that the church's choir is much lower than its nave, which the surface model confirmed.
