# Albuquerque

- **One map holds Old Town and the temple,** about 15 km apart, so it reaches 9 km, and `builder/cities/us-albuquerque.mjs` joins the small houses into blocks.
- **The temple's entrance canopy is its own small outline on the map** (`w738394531`), and the temple's plain model leaves the canopy out. The outline has no name, so it was joined into a block without an id, which the model's `replaces` can't find. That one block was taken off `scene.json` and its place recorded in `gone`. Do it again after `npm run new` or `npm run measure`.
- **Two laser scans cover the map,** and the older one marks no roofs. Measuring both at once needs a lot of memory.
