# Lessons from Guruvayur

- **Overture fills in the town.** OpenStreetMap has about 5,700 buildings within 4.5 km. `outlines: overturePieces` and `houses: unmapped` add 62,525 houses, all from Google Open Buildings.
- **The temple's outline isn't a building.** OpenStreetMap maps Guruvayur Temple (`w1052248958`) as a place of worship around eight separate halls. The model takes the outline's id with `--at`, and lists the halls in `replaces`.
- **Show the temple from the outside only.** It is an active place of worship. The model has no inner detail, people or deities, and the shrine is a plain shape.
- **Say what is estimated.** Two photos show Punnathur Kotta, but not which side has the entrance. The model puts it to the south. A photo that shows its surroundings would settle that.
- **Colors come out lighter on the map than in the drawing.** The temple's copper roofs looked like straw until their color was made about a third darker.
- **Palayur Church is mapped in 3D.** OpenStreetMap has its measured parts, which gave the model its sizes. Its bell tower (`w1415930074`) is a separate building, so it goes in `replaces`.
