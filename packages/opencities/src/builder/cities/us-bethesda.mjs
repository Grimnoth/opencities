// Bethesda, Maryland. Big trees stand over nearly every house here, so the map may hold more of them than usual.
// The laser scans are from 2014 to 2022, and the one of Maryland from 2018. These stood as open ground or a building site then, so they keep the height that the map gives or the builder estimates.
const NEWER = [
  "w47001993", "w48112223", "w59247874", "w66981818", "w66981879", "w67069696", "w69202288", "w71424648", "w91259452", "w91628133", "w91819924", "w125570284",
  "w257844481", "w329907456", "w359437524", "w406775853", "w558315807", "w751911827", "w752693128", "w877562160", "w915858786", "w952120727", "w972103995", "w1005014909",
  "w1011285716", "w1011324997", "w1029247706", "w1032432143", "w1036326796", "w1056157495", "w1063780931", "w1066990587", "w1066990588", "w1066990589", "w1066990591", "w1086096141",
  "w1152445064", "w1152805995", "w1166164131", "w1188735762", "w1194154057", "w1194154071", "w1204806367", "w1214942687", "w1236930164", "w1251428003", "w1271581876", "w1342737090",
  "w1342744736", "w1349566285", "w1353555815", "w1354520099", "w1355931527", "w1355931541", "w1355931547", "w1362384881", "w1365757545", "w1384019982", "w1384019983", "w1385903208",
  "w1445314225", "w1473601898", "w1473601899", "w1473601900", "w1473601901", "w1473601902", "w1473601903", "w1480443116", "w1496296449", "w1564583657", "w1583549973", "w1588433671",
  "w1594652170", "r14091840", "r16029339", "r21440089", "w136142213", "w1011335056", "w1066990590", "w32521856", "w832673956", "w1028589661", "w1202880010", "w1342311540",
  "w1524999131", "w1524999139",
];
/** Floors by Marriott: 21 for its headquarters (https://hospitalitydesign.com/projects/marriott-bethesda-downtown-at-marriott-hq/149619) and 12 for the hotel beside it (https://news.marriott.com/news/2022/03/01/marriott-international-debuts-its-8-000th-property-with-the-newly-opened-marriott-bethesda-downtown-at-marriott-hq). Both opened in 2022. */
const MARRIOTT = { w946079531: 21, w946079532: 12 };
/** The scan of 2018 contradicts the map: 8 floors with a height of 96.7 m, and a hotel tower that a mapper guessed at 30 floors. */
const MEASURED = { w39241800: 8, w844314767: 12 };

export default {
  box: [38.93, -77.17, 39.01, -77.03],
  mostTrees: 145000,
  trueFloors: { ...MARRIOTT, ...MEASURED }, underTrees: [...NEWER, ...Object.keys(MARRIOTT)],
};
