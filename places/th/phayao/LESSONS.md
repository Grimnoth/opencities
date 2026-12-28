# Lessons from Phayao

- **King Ngam Mueang's statue and the nagas on the shore are left out,** because they are modern. Only the plain bases are drawn. The hall of Wat Si Khom Kham, the hall of Wat Si Umong Kham and the chedi of Wat Phra That Chom Thong are plain shapes. The maintainers [listed what is modern](https://github.com/william-wei-zhu/opencities/pull/104#issuecomment-8108201431) and asked for no modern statues, and for modern buildings as plain shapes. Please don't add that detail back.
- **Ask OpenStreetMap for everything around a landmark, not only its buildings.** The island of Wat Tilok Aram has its shore, its piers, its row of trees and its square there. Before looking, we had guessed an island that was too long.
- **A model over water can lie under the map's ground.** The ground rises from the lake toward the town, so a flat walkway to Wat Si Khom Kham's hall disappeared. It climbs with the ground now.
- `site/scripts/art/phayao.mjs` draws the landmarks. Run it before `npm run new`.
