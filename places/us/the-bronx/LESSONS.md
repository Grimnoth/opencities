# What we learned building the Bronx

- **Look at the water first.** Every check passed while the whole borough was drawn as sea, because the map file ended 200 m short of where the coast is drawn to. The builder now copes with that.
- **A borough lies inside its city's border.** New York's map drew its own plain stadium over half of ours until the inner border was made to win.
- **Fewer separate buildings leave room to walk.** With 44,200 the shapes took 247 MB of the 250 MB allowed. With `--most 34000` they take 238 MB, and the difference is hard to see.
- **An open stadium on the map is only a bowl,** which can't be tapped. Yankee Stadium is a 3D model, made by `site/scripts/art/bronx-stadium.mjs` from the laser scan's own levels. Raw scan points gave jagged seats, so each tier's distance is evened out around the bowl.
- **The field lies below the street,** where the map's ground would hide it, so it is drawn at street level.
- **Names of homes:** two are in `private` in `place.json`, so a rebuild leaves them out.
- **A rebuild drops sources added by hand.** Put the laser scan's entry back in `place.json` afterwards.
