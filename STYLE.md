# How OpenCities looks

Every city should feel like part of the same map. These are the shared standards. You can improve them for everyone by changing the engine.

- **Realistic, not cartoonish.** Warm afternoon daylight, real shadows and natural colors.
- **True proportions.** Never stretch a building to make it stand out.
- **Local materials.** Each place has a style, its own in `style.json` or a shared one from `packages/opencities/src/engine/styles.ts`, with its typical wall, roof, ground and street colors. Brick towns should look like brick towns.
- **Local windows.** Put `front` beside the colors in a place's `style.json`, or in `STYLES` for a shared style. Leave it out for the general mix. These are estimates for ordinary buildings, not records of individual facades. In `places/us/boston/style.json`, `bay` is the spacing in meters, `inset` is the fraction of a bay on each side of a window, and `sill` is the fraction of a floor below it. `frame` sets the contrast (negative for darker frames), and `brick` is the red-to-blue ratio above which a wall can look like brick. Set `balconies` to `true` to allow balconies.
- **Surface light.** Up close, ordinary walls and roofs use the grain of brick, plaster, concrete or tile to suggest shallow relief in sunlight. Tile has a tighter highlight than masonry. Keep these effects subtle and let them fade before they shimmer.
- **Street details.** While roaming, some ordinary flat-roofed buildings get an estimated cornice, entrance surround or low roof vent. Mansards can have cornices along free eaves and surrounds where a whole attic window fits on a straight slope. Give buildings in the camera's view priority and fade details between 72 and 96 meters from the eye. Keep them off landmarks and contributed shapes, and leave shop signs and the space people can walk in unchanged.
- **Balconies.** The Paris and Bordeaux styles can add a shallow stone ledge and dark rails below a complete upper window row facing a street. This is a regional estimate, not a record of a particular balcony or a walking surface.
- **Calm colors.** Use the color of the material in soft daylight. Save strong colors for buildings that really have them.
- **Shapes before details.** Get the height, setbacks and roof right first. The viewer adds windows.
- **Roofs people can read.** A pitched roof has rows of tiles, or seams when it is pale metal, with a ridge, a gutter and eaves that reach past the wall. The viewer draws them on every pitched roof, and they fade with distance. Floors stop at the gutter, and a gable has its own small windows.
- **Enough, not more.** Most buildings need 1 to 10 sections. Famous ones may need 40.
- **No ads or logos** on buildings. Names belong in the facts. The one exception is a place where the signs themselves are the landmark, such as the Las Vegas Strip: its real names may be drawn there in ordinary fonts, never with a logo.
- **Fast.** A city should open on a phone and move smoothly.
