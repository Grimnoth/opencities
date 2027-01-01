# Sources for Long Beach

Everything was checked on December 28, 2026. No photo is used as a texture. Three from Wikimedia Commons were references for shape and color, compared on December 29, 2026, and are listed below. Outlines are from [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL 1.0). Heights are from the USGS 3D Elevation Program's scan `CA_LosAngeles_1_B23` ([public domain](https://www.usgs.gov/3d-elevation-program)), and roof colors from the USDA's aerial photo ([NAIP](https://www.usgs.gov/centers/eros/science/usgs-eros-archive-aerial-photography-national-agriculture-imagery-program-naip), public domain).

## Models

All are original, drawn in code in `site/scripts/art/`.

- **Queen Mary**, `long-beach-queen-mary.mjs`. Decks, funnels and masts are from the scan. The hull and funnel colors follow the National Register's description and a photo.
- **Villa Riviera**, `long-beach-villa-riviera.mjs`. The [Skyscraper Center](https://www.skyscrapercenter.com/building/villa-riviera/30963) and the [National Register](https://npgallery.nps.gov/GetAsset/a7a10151-5fb1-4bf0-975e-d3b3b52872d1) give 277 ft (84.4 m). The scan sees 80.2 m above Ocean Boulevard, and the model follows it.
- **Long Beach Arena, the dome of the cruise terminal and Pier J's cranes**, `long-beach-port.mjs`. Sizes are from the scan. The arena's mural isn't drawn.

## Photos used for comparison

- **Queen Mary:** [RMS Queen Mary Long Beach January 2011 view.jpg](https://commons.wikimedia.org/wiki/File:RMS_Queen_Mary_Long_Beach_January_2011_view.jpg), David Jones, CC BY 2.0. Used for the edge of the black paint, the funnels' black tops, the bridge's front and colors.
- **Villa Riviera:** [Villa Riviera.jpg](https://commons.wikimedia.org/wiki/File:Villa_Riviera.jpg), Los Angeles, CC BY-SA 3.0. Used for the floors, bays, arches, gables, the pinnacle's windows and colors.
- **Aquarium of the Pacific:** [Ekilby.jpg](https://commons.wikimedia.org/wiki/File:Ekilby.jpg), Eric Kilby, CC BY-SA 2.0. Used for the colors of the drum and the metal roofs.

## Shapes in `buildings/` and `bridges/`

- **Long Beach International Gateway:** 515 ft (157 m) from the [bridge's own site](https://newgdbridge.com/about-the-bridge). The scan sees the tops 159 m above the sea.
- **Long Beach Museum of Art:** walls from the [museum's page](https://lbma.org/about/anderson-house), roofs from the scan.
- **Aquarium of the Pacific, Lions Lighthouse:** the scan.
- **World Trade Center:** [121 m](https://www.skyscrapercenter.com/building/one-world-trade-center/9919). Scan 122.1 m.
- **West Ocean:** [105.2 m](https://www.skyscrapercenter.com/building/west-ocean-condominiums-i/9920) and [77.1 m](https://www.skyscrapercenter.com/building/west-ocean-condominiums-ii/15320). Scan 102.7 m for the taller.
- **International Tower:** [84.4 m](https://www.skyscrapercenter.com/building/international-tower/30964). Scan 86 m.
- **Landmark Square:** the scan's 106.6 m, not the [published 95.1 m](https://www.skyscrapercenter.com/building/landmark-square/15319).
- **Shoreline Gateway:** the scan's 122.6 m, not the [planned 127.1 m](https://www.skyscrapercenter.com/building/shoreline-gateway-east-tower/30935).
- **All others:** the scan.

`style.json` follows the aerial photo, so its colors are typical and not measured.
