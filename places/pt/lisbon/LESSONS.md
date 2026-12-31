# Lessons from Lisbon

- **Rossio's waves** follow the outline of the streets on the map. If `npm run roads` moves them, `site/scripts/art/lisbon-rossio.mjs` stops and says so.
- **Pink Street, Rua Nova do Carvalho, passes under Rua do Alecrim.** The map calls that short passage a tunnel, and the builder used to leave tunnels out, so the street climbed to the bridge. Since pull request 1469 it stays on the ground. If the roads are read again, check that it still does, and run `site/scripts/art/lisbon-pink-street.mjs` again.
