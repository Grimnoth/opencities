# Sources for Zurich

These parts of the map are under other terms than the rest of the city data. See [DATA-LICENSE.md](../../../DATA-LICENSE.md).

All of it is ©[swisstopo](https://www.swisstopo.admin.ch/), the Federal Office of Topography. Its [terms](https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices), read on December 28, 2026, let anyone use, change and share its standard digital products, also for a business, as long as the source is named. `builder/switzerland.mjs` reads them:

- **Heights and shapes of roofs, heights of bridges, and trees:** [swissSURFACE3D Raster](https://www.swisstopo.admin.ch/en/height-model-swisssurface3d-raster) of 2024, with the bare ground taken off, combined with OpenStreetMap. The models in `models/` are measured in it too.
- **Ground:** [swissALTI3D](https://www.swisstopo.admin.ch/en/height-model-swissalti3d), 2026.
- **Aerial photos:** [SWISSIMAGE 10 cm](https://www.swisstopo.admin.ch/en/orthoimage-swissimage-10), May 2022, cropped and recolored. The one of 2025 only helps to tell trees that stay green in winter.

Beyond the map, the land is a photo of the Sentinel-2 satellites of May 30, 2025: contains modified Copernicus Sentinel data 2025, under the [Copernicus terms](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice), free, full and open.
