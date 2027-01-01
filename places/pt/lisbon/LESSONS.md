# Lessons from Lisbon

- **Rossio's waves** follow the outline of the streets on the map. If `npm run roads` moves them, `site/scripts/art/lisbon-rossio.mjs` stops and says so.
- **Pink Street, Rua Nova do Carvalho, passes under Rua do Alecrim.** The map calls that short passage a tunnel, and the builder used to leave tunnels out, so the street climbed to the bridge. Since pull request 1469 it stays on the ground. If the roads are read again, check that it still does, and run `site/scripts/art/lisbon-pink-street.mjs` again.
- **Heights around Arroios are measured.** After `npm run houses` or a rebuild, run `node site/scripts/art/lisbon-heights.mjs` again. The guessed heights were up to 20 m off, and low buildings inside the blocks stood as tall as the street fronts.
- **Low buildings get a pitched tile roof by themselves.** The app pitches a plain building of 10 m or less. Where the aerial photo shows a flat roof, as inside the blocks around Rua António Pedro, give it a file in `buildings/` with a flat one.
