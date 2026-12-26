import { rioGround, rioPieces, setbacks, unmapped } from "../rio.mjs";

export default {
  // Rio de Janeiro without Niterói, which is another city across the bay. `mountains` draws finer ground, bare rock and the hills past the map's edge.
  box: [-23.09, -43.8, -22.74, -43.09], outlines: rioPieces, ground: rioGround, sections: (pieces) => setbacks(pieces), houses: unmapped, mountains: true,
  source: { name: "Instituto Pereira Passos, Prefeitura da Cidade do Rio de Janeiro, edited by OpenCities", license: "CC BY 4.0", url: "https://www.arcgis.com/home/item.html?id=124f1607b57d4292af5c0dfc2ff8572c", used: "Bare ground (2019), heights and setbacks of buildings (2013), and houses that the map doesn't have" },
};
