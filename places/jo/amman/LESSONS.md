# What we learned building Amman

- **Amman's limestone hills need their own palette.** Jerusalem's nearby style put red clay roofs on a city whose houses are mostly white and cream limestone with pale flat roofs.
- **Recorded heights are sparse.** Only 161 of 33,261 drawn buildings had one, so the Abdali towers needed published heights by hand; most low-rise estimates already looked right.
- **OpenStreetMap has no border for Amman.** `npm run border` finds none, so roaming changes cities halfway into an overlap instead of at a municipal boundary.
- **Contributed ruins still have to fit the mapped outline.** The Roman Theater's stage wall first reached more than 15 m outside the OpenStreetMap way, and the validator refused it even though the seats themselves were inside.
