# What we learned building Samut Songkhram

- **Look at the satellite picture before you name its day.** The day that was clear for Ratchaburi, an hour's drive away, doesn't reach this town and came back empty. January 12, 2026, covers it.
- **Look for a study of the building itself.** Photos show Wat Bang Kaphom's hall but not its size. A thesis at a Thai university had measured it, and only one of the outlines found there fits those numbers.
- **Two temples have no outline on OpenStreetMap, only a spot.** The plain blocks that satellite pictures found under their halls are left out in two small boxes, in `th-samut-songkhram.mjs`.
- **Flat details need more than 10 cm between them.** Models are stored in steps of 10 cm, so a door 5 cm in front of its frame can end up in the same place and flicker.
- **The railway market can't be a landmark of its own.** It is stalls along the track, with no building on the map. The station at its end stands for it, and stays plain because its building has no known year.
- **Uncertain:** at Wat Amphawan Chetiyaram, which outline is the gallery and which the hall is an estimate, and so is the number of chedis. At Wat Bang Khae Yai, the direction of the hall is. At Wat Bang Kung, the crown and the path of the roots are made up from photos of parts of the hall. Nearly all heights are estimates. The town's border isn't on OpenStreetMap, so the map ends 4.2 km from its center.
