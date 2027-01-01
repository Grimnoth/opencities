# Lessons from Manas

- **Build it again with** `npm run new -- "Jalal-Abad, Kyrgyzstan" --name Manas --within none --at "40.9330,72.9950" --reach 4500 --extract .cache/kyrgyzstan.osm.pbf`, using Geofabrik's extract of Kyrgyzstan.
- **The city was called Jalal-Abad until 2025,** when a law gave it the name [Manas](https://24.kg/vlast/363332_pereimenovaniya_nebudet_gorod_manas_sohranit_nazvanie/). OpenStreetMap already uses the new name in six languages. The region is still Jalal-Abad.
- **OpenStreetMap lacks many houses.** `builder/cities/kg-manas.mjs` adds them from Overture Maps.
- **The central mosque isn't a landmark,** because a [larger one is being built](https://24.kg/english/299099_Mosque_to_be_built_in_Jalal-Abad_with_financial_support_of_Kamchybek_Tashiev/) on its site.
- **We found no open photos of the five landmarks,** so all of them are plain blocks.
