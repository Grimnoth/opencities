# Sources for Lisbon

The credits for the map, the photos and the models are in `sources` in `place.json`. This page says where the shapes of the models that we made ourselves come from.

## The waves of Rossio

`site/scripts/art/lisbon-rossio.mjs` draws them. The shape of the waves and the colors are from these photos on Wikimedia Commons. Nothing is copied from them.

- [Gepflastertes Bodenmosaik am Praça de D. Pedro IV 01](https://commons.wikimedia.org/wiki/File:Gepflastertes_Bodenmosaik_am_Pra%C3%A7a_de_D._Pedro_IV_01.jpg), 2026 (CC BY-SA 4.0)
- [Calçada da Praça do Rossio](https://commons.wikimedia.org/wiki/File:Cal%C3%A7ada_da_Pra%C3%A7a_do_Rossio.jpg) (CC BY-SA 3.0)
- [Does this look like waves?](https://commons.wikimedia.org/wiki/File:Does_this_look_like_waves%3F_(14661321185).jpg) (CC BY 2.0)
- The size of the waves is estimated from a person standing on them in another openly licensed photo there

## Igreja São Jorge de Arroios

`buildings/w206020382.json` holds the church. The front, the tower, the cross and the colors are from the photo, and the roof and the foot of the tower from the aerial photo. The tower's height is worked out from the photo, so it is an estimate.

- [Igreja São Jorge de Arroios](https://github.com/ee02217/opencities/blob/pr-pictures/lisbon-sao-jorge-de-arroios-ee02217-cc-by-4.0.jpg) by ee02217 ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), cropped
- [Ortofotos 25 cm, Portugal Continental, 2025](https://dados.gov.pt/pt/datasets/ortofotos-25-cm-portugal-continental-2025/) by the Direção-Geral do Território (CC BY 4.0)
- [Laser scan of Portugal, 2024](https://dados.gov.pt/pt/datasets/dados-lidar-de-portugal-continental/) by the Direção-Geral do Território (CC BY 4.0): the height of the roof, as worked out in [Olá Bus](https://github.com/ee02217/ola-bus/blob/main/docs/heights.md)

## Pink Street

`site/scripts/art/lisbon-pink-street.mjs` draws it. The color, the width and where the pink runs are from these photos on Wikimedia Commons. Nothing is copied from them.

- [Lisbon Pink Street](https://commons.wikimedia.org/wiki/File:Lisbon_Pink_Street.jpg), 2019 (CC BY-SA 4.0): from the bridge, looking east
- [Lisbon Pink Street Rua Cor de Rosa or Rua Nova de Carvalho](https://commons.wikimedia.org/wiki/File:Lisbon_Pink_Street_Rua_Cor_de_Rosa_or_Rua_Nova_de_Carvalho,_former_red_light_disctrict_(50654507622).jpg), 2019 (CC BY 2.0): from the bridge, looking west
- [Lisbon Pink street](https://commons.wikimedia.org/wiki/File:Lisbon_Pink_street_(14310711974).jpg), 2014 (CC BY 2.0): under the arch
- [Lisbon Pink Street](https://commons.wikimedia.org/wiki/File:Lisbon_Pink_Street_(10612352085).jpg), 2013 (CC BY 2.0): the white bands and the stone sidewalk
- [Lisbon - Cais de Sodre](https://commons.wikimedia.org/wiki/File:Lisbon_-_Cais_de_Sodre_(52909498382).jpg), 2023 (public domain): the east end

## Roofs on and around Rua António Pedro

Which roof is pitched clay tile and which is flat and gray comes from the national aerial photo of 2025, and so do the colors. The low buildings inside the blocks are the flat gray ones. The white gables are shaped after the photo of the roofs. The pitch isn't recorded, so it is estimated. The street corners that are round in the aerial photo are round here too, where OpenStreetMap has a sharp or cut corner.

- [Ortofotos 25 cm, Portugal Continental, 2025](https://dados.gov.pt/pt/datasets/ortofotos-25-cm-portugal-continental-2025/) by the Direção-Geral do Território ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))
- [Clay roofs in Arroios](https://github.com/ee02217/opencities/blob/pr-pictures/lisbon-clay-roofs-ee02217-cc-by-4.0.jpg) by ee02217 ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), made smaller
