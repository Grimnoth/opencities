# What we learned in Warsaw

- **29,743 small houses are still missing.** Without them the map already takes about 240 of the 250 MB allowed for shapes, so `npm run houses` leaves it as it is. Something else has to get lighter first.
- **Make it lighter after every build:** `npm run plainer -- places/pl/warsaw`. With its tracks and trains it took 246 of the 250 MB allowed for shapes. The command straightens small steps in the outlines of plain buildings away from the center.
