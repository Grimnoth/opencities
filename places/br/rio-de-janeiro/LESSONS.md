# Lessons from Rio de Janeiro

## The promenade of Copacabana

- `BY=your-github-username node --experimental-strip-types site/scripts/art/rio-copacabana-promenade.mjs` makes it. Run it again after `npm run new` or `npm run roads`, because it follows the map's line of Avenida Atlântica. It says so if a piece of the avenue has moved.
- The viewer draws a sidewalk 7 m wide beside a street of 9 m or more, 19 cm above the ground. The promenade lies 5 cm above that sidewalk and covers it. `floors` in `scene.json` hold people up.
- The detail of a model loads near its middle, so the 4 km are eight models with one name and one map id. Their waves join, because the pattern counts meters from the start of the avenue.
- The edges of the bands are close to half circles, and each band lies half a wave from the next of its color. A sine curve looks too soft.
- Not drawn: the median and the sidewalk on the side of the buildings, which have other patterns by Roberto Burle Marx, the cycle lane, the kiosks and the lifeguard posts.
