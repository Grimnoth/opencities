# Tysons

- **Tysons has no border of its own on most maps.** It is a place inside Fairfax County, so the map has a center and a reach: 38.92, -77.21 and 5 km. That takes in the towers, Wolf Trap, and parts of McLean, Vienna and Falls Church.
- **The skyline needed no help.** The 2022 scan already has Capital One Tower, VITA, Lumen, Adaire and The Heming at the heights that published lists give. Only low parking decks were wrong, because the scan took them for ground. Their heights are in `builder/cities/us-tysons.mjs`.
- **A house on open ground was often rebuilt.** Many old houses in McLean and Vienna are torn down for new ones. Where the scan of 2022 shows open ground but somebody changed the map later, the house stays. Only three buildings whose map entry is older than the scan are taken out.
- **Four small buildings look 20 to 30 m tall in the scan.** Those are trees over the roof, so they keep their low height.
- **Houses carry their owners' names.** The map names old homes after the families that lived there. Those that no register or museum names are under `private`.
- **The Filene Center stands on a slope.** The lawn is about 8 m higher than the ground behind the stage, so the model's walls and columns reach far below its floor.
- **The middle of the map is not where people look.** The malls lie west of it, so `--near "38.9205,-77.2225"` and `--mid "38.9235,-77.2150"` put both sharper photos there.
