# McAllen

- **OpenStreetMap has about one in seven of the buildings.** `builder/cities/us-mcallen.mjs` fills in the rest from Overture. That is more than a map may draw, so the small ones are joined into blocks.
- **The town falls only 15 m,** which counts as flat, and `npm run measure` needs hills. `hilly` keeps them.
- **The scan is large, 27,162 tiles, and `npm run measure` once stopped while reading it, without a word.** What it had read is kept, and the same command finished it the next time.
- **The whole temple block is turned 35 degrees and is the same on both sides.** `site/scripts/art/mcallen-temple-plan.mjs` works square to it, so half of each part was measured and mirrored.
- **The temple's terrace is only 1.2 m high.** The map's ground, with a height every few dozen meters, made it a soft mound that came up through the walks. `mcallen-temple-ground.mjs` lays the land there level, and the model draws the terrace.
- **After `new` or `measure`, run in this order:** `mcallen-temple-ground.mjs`, the three garden models, the temple, `mcallen-temple-far.mjs`, then `mcallen-temple-floors.mjs`. The temple comes after its gardens, so that `facts.json` keeps its own name, McAllen Texas Temple.
- **Most trees over 12 m are drawn as palms.** Around Casa de Palmas they are fan palms of up to 22 m. Elsewhere, and for lower trees, how many are palms is estimated.
- **Treetops under about 6 m are left out,** except near the temple and the hotel. The scan found 85,000, and with 60,000 the map opens more calmly on a slow phone.
