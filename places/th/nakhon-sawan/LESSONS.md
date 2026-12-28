# Lessons from Nakhon Sawan

- **The golden dragon is left out,** because it is modern. The Phra Chulamani Pagoda, Phasan and the chedi on Khao Kop are plain shapes. The maintainers [listed what is modern](https://github.com/william-wei-zhu/opencities/pull/104#issuecomment-8108201431) and asked for no modern statues, and for modern buildings as plain shapes. Please don't add that detail back.
- **A landmark on a steep hill needs `lookUp`.** The camera aims at the average ground within 250 m, which is about 60 m below the temple on Khao Daowadueng. With a small `lookUp`, the opening view showed only trees. A value about halfway to the top shows the hilltop, and still shows the landmarks in the plain when someone opens their links.
- **The map fills a wooded hill with trees, also on its paved squares.** The art script takes away the trees that stand on them, so run it once more after `npm run new`.
- `site/scripts/art/nakhon-sawan.mjs` draws the landmarks. Run it before `npm run new`, and after.
