# Lessons from Denver

## 16th Street

- `BY=your-github-username node --experimental-strip-types site/scripts/art/denver-16th-street.mjs` makes the granite. Run it again after `npm run new` or `npm run roads`, because it leaves room for the streets that cross.
- The street was rebuilt until 2025. OpenStreetMap still has the two bus lanes about 8 m apart, as they were, so the script uses the middle between the walls instead.
- The paving lies 24 cm above the ground, because the viewer draws ordinary sidewalks beside the two lanes, 19 cm up. It covers them.
- `site/scripts/art/ribbon.mjs` lays a picture along any street. The builder shrinks a picture to 1024 pixels, so it cuts a wide one into bands.
