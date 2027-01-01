# What we learned in Hyde Park, Chicago

- **The South Side is flat, but it can be measured.** `hilly: true` in `builder/cities/us-hyde-park.mjs` keeps the ground heights that `npm run measure` needs.
- **Many houses on the map were torn down years ago.** Most outlines here date from 2013. Where the laser scan of 2017 shows open ground and nobody has touched the outline since, the building is under `unfinished` in `place.json` and isn't drawn.
- **Read the tallest buildings after every build.** One low building had 33 floors on the map, and stood 113 m tall.
- **The laser scan is from 2017,** so the Obama Presidential Center, Solstice on the Park and other newer buildings keep the height from the map or an estimate.
