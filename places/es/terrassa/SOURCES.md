# Sources for Terrassa

- **Map data, and the plans of the landmarks:** OpenStreetMap contributors (ODbL-1.0), https://www.openstreetmap.org/copyright
- **Ground, roofs, trees and the heights of the landmarks:** Institut Cartogràfic i Geològic de Catalunya (ICGC), laser scan of 2021 to 2023 (CC BY 4.0), read through its map service. Under large buildings the ground is from its topographic heights of 2009 to 2018. https://www.icgc.cat/en/Geoinformation-and-Maps/Data-and-products/Elevations/Territorial-elevations/Elevation-models
- **Aerial photo:** ICGC, orthophoto 25 cm, 2025 (CC BY 4.0), https://www.icgc.cat/en/Geoinformation-and-Maps/Online-services-Geoservices/WMS-Orthoimages/WMS-Territorial-Orthophoto
- **Houses that OpenStreetMap lacks, and floors of those newer than the laser scan:** Dirección General del Catastro, author and owner of the information, INSPIRE buildings, 2026, edited by OpenCities. Free to use in every instance with this credit. https://www.catastro.hacienda.gob.es/webinspire/index.html
- **Hills past the edge:** Terrain Tiles (Mapzen, hosted by AWS), https://github.com/tilezen/joerd/blob/master/docs/attribution.md

All of them were read on 2026-12-29.

## Landmarks

`site/scripts/art/terrassa.mjs` draws them. Their plans are from OpenStreetMap and their heights from the laser scan. What was estimated is in the `notes` of each file in `models/`.

## Photos we looked at, all on Wikimedia Commons

No photo is included. They helped with shapes and colors.

- 183 Plaça del Rector Homs (Terrassa), amb Ca l'Ambròs i l'església de Sant Pere al fons.jpg (CC BY-SA 4.0), by Enric
- 218 Les esglésies de Sant Pere (Terrassa), des de la plaça del Rector Homs.jpg (CC BY-SA 4.0), by Enric
- 146 La Seu d'Ègara (Terrassa), esglésies de Sant Miquel i Santa Maria.jpg (CC BY-SA 4.0), by Enric
- 001 Masia Freixa (Terrassa), sostre i torre.JPG (CC BY-SA 3.0), by Enric
- 003 Masia Freixa (Terrassa), sostre parabòlic.JPG (CC BY-SA 3.0), by Enric
- 007 Masia Freixa (Terrassa), torre.JPG (CC BY-SA 3.0), by Enric
- 012 Masia Freixa, parc de Sant Jordi (Terrassa), minaret i sostre.jpg (CC BY-SA 4.0), by Enric
- 018 Masia Freixa (Terrassa), porxo.jpg (CC BY-SA 4.0), by Enric
- 024 Masia Freixa (Terrassa), porxo.jpg (CC BY-SA 4.0), by Enric
- 032 Masia Freixa (Terrassa).jpg (CC BY-SA 4.0), by Enric
- 036 Masia Freixa, parc de Sant Jordi (Terrassa).jpg (CC BY-SA 4.0), by Enric
- 001 MNACTEC (Terrassa), maqueta del vapor Aymerich, Amat i Jover.jpg (CC BY-SA 4.0), by Enric
- 004 MNACTEC (Terrassa), nau del vapor Aymerich, Amat i Jover, exposició Enérgeia.jpg (CC BY-SA 4.0), by Enric
- 006 MNACTEC (Terrassa), politges de l'embarrat de la fàbrica i avió Aisa I-115.jpg (CC BY-SA 4.0), by Enric
- 018 MNACTEC (Terrassa), politges i corretges de l'embarrat.jpg (CC BY-SA 4.0), by Enric
- 076 Vapor Aymerich, Amat i Jover (mNACTEC).jpg (CC BY-SA 3.0), by Enfo
- Basílica del Sant Esperit (Terrassa).jpg (CC BY-SA 4.0), by Martinge636
- Basílica del Sant Esperit.jpg (CC BY-SA 4.0), by Elisabet Tarragó Cárdenas
- 012 Bòbila Almirall, carretera d'Olesa.jpg (CC BY-SA 3.0), by Enfo (talk)
- 03 Centre cívic Maria Aurèlia Capmany i xemeneia de la bòbila Almirall (Terrassa).jpg (CC BY-SA 4.0), by Enric
- Xemeneia bobila Almirall II.jpg (CC BY-SA 4.0), by XINIKETT
- 020 Castell de Vallparadís (Terrassa).jpg (CC BY-SA 4.0), by Enric
- Terrassa, castell cartoixa de Vallparadís (14481163464).jpg (CC BY-SA 2.0), by Catalan Art & Architecture Gallery (Josep Bracons)
- B123 Castell Cartoixa de Vallparadís, pont sobre el fossat.jpg (CC BY-SA 3.0), by Enfo
- Passeig del 22 de juliol - 20230402 150242.jpg (CC BY-SA 4.0), by Pere López Brosa
