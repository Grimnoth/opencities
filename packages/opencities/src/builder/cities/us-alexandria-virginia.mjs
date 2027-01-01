// Alexandria, Virginia. The laser scans of 2014, 2018 and 2022 agree on these heights, but the map guesses them, counts the floors of the tower beside them, or the scan marks their roofs as something else. Parking decks were often taken for ground.
// Each number is the measured height in floors of 3.43 m. Buildings newer than the scans keep the height that the map gives.
const MEASURED = {
  w44856053: 12, w160658677: 6.6, w81028692: 14.3, w223305539: 17.6, w211288209: 11.6, w223305541: 17.6, w223311535: 17.6, w995648745: 3.8, w853002698: 3.5,
  w853002699: 3.6, w853002702: 3.5, w853002701: 3.5, w853002693: 3.3, w853002703: 3.5, w853002700: 3.5, w853002707: 3.7, w853002706: 3.6, w853002696: 2.9,
  w1080843129: 10.1, w853002705: 3.7, w835338148: 3, w544651848: 3.8, w546924697: 3.3, w546924802: 3.3, w220036416: 2.4, w221296717: 3.4, w220551802: 1,
  w220300435: 1, w676652913: 1.7, w725161576: 1, w603493840: 1, w676652909: 1.7, w243083585: 1, w592473553: 1, w725414644: 1, w602668523: 1,
  w600378157: 1, w218964741: 1.1, w79763882: 1.2, w247661385: 1, w654559083: 1, w653972499: 1.3, w234050861: 1, w678673617: 1, w227447834: 1,
};

export default {
  box: [38.8, -77.1, 38.825, -77.082],
  trueFloors: MEASURED, underTrees: Object.keys(MEASURED),
};
