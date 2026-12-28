// Bare ground of Spain from the national laser scan, PNOA-LiDAR (Instituto Geográfico Nacional, CC BY 4.0). This reads the copy that Mapterhorn, an open terrain project, shares as map tiles.
// Any Spanish place can use it. Give its file in `cities/` a `box`, as `es-barcelona.mjs` does.
import { mapterhornGround } from "./portugal.mjs";

export const SPAIN = { name: "Instituto Geográfico Nacional, PNOA-LiDAR, CC BY 4.0 scne.es, through Mapterhorn", license: "CC BY 4.0", url: "https://centrodedescargas.cnig.es/CentroDescargas/", used: "Ground heights on land" };
export const spainGround = (box, say) => mapterhornGround(box, say, "Spain");
