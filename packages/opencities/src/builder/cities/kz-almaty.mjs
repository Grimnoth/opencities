import { GEDTM, townGround } from "../gedtm.mjs";

// Almaty, at the foot of the Trans-Ili Alatau. The mountains begin inside the map and rise past its southern edge. No open laser scan covers it.
// The usual heights put a false hill of 24 m under Hotel Kazakhstan. `bare` would take it out, but also Kok Tobe, a real hill with a TV tower on top.
export default { box: [43.1, 76.7, 43.4, 77.2], mountains: true, ground: townGround, groundSource: GEDTM };
