# Lessons from Denver

## 16th Street

- `BY=your-github-username node --experimental-strip-types site/scripts/art/denver-16th-street.mjs` makes the granite. Run it again after `npm run new` or `npm run roads`, because it leaves room for the streets that cross.
- The street was rebuilt until 2025. OpenStreetMap still has the two bus lanes about 8 m apart, as they were, so the script uses the middle between the walls instead.
- The paving lies 24 cm above the ground, because the viewer draws ordinary sidewalks beside the two lanes, 19 cm up. It covers them.
- `site/scripts/art/ribbon.mjs` lays a picture along any street. The builder shrinks a picture to 1024 pixels, so it cuts a wide one into bands.

## The cathedral

- `BY=your-github-username node site/scripts/art/denver-cathedral.mjs places/us/denver` makes it. Run it again after `npm run new` or a conflict in `scene.json`.
- OpenStreetMap's outline lies about 1.5 m north of the laser scan. The model follows the scan.
- A laser scan misses the thin tips of spires: its highest point is 2.3 m under the published height.
- Wikipedia gives the spires 221 feet. The National Register form says 210, and the scan fits that.
