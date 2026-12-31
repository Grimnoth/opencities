// The shared style that a new city starts with, from its country and its state or province. Its colors are typical of the region, and anyone can choose better ones later.
// Where no shared style fits a whole region, it is left out, and the city starts with the plain colors. "Any" holds for the whole country.
const REGIONS = {
  us: {
    florida: ["Florida"],
    southern: ["Alabama", "Arkansas", "Georgia", "Kentucky", "Louisiana", "Mississippi", "South Carolina", "Tennessee"],
    midwest: ["Illinois", "Indiana", "Iowa", "Kansas", "Michigan", "Minnesota", "Missouri", "Nebraska", "North Dakota", "Ohio", "South Dakota", "Wisconsin"],
    texas: ["Oklahoma", "Texas"],
    rockies: ["Colorado", "Idaho", "Montana", "Utah", "Wyoming"],
    newengland: ["Connecticut", "Maine", "Massachusetts", "New Hampshire", "Rhode Island", "Vermont"],
  },
  ca: {
    prairies: ["Alberta", "Manitoba", "Saskatchewan"],
    ontario: ["Ontario"],
    vancouver: ["British Columbia"],
    newengland: ["New Brunswick", "Nova Scotia", "Prince Edward Island"],
    stjohns: ["Newfoundland and Labrador"],
  },
  np: { nepal: ["Any"] },
  th: {
    "chiang-mai": ["Chiang Mai", "Chiang Rai", "Lampang", "Lamphun", "Mae Hong Son", "Nan", "Phayao", "Phrae", "Tak", "Uttaradit"],
    isan: ["Amnat Charoen", "Bueng Kan", "Buriram", "Chaiyaphum", "Kalasin", "Khon Kaen", "Loei", "Maha Sarakham", "Mukdahan", "Nakhon Phanom", "Nakhon Ratchasima", "Nong Bua Lamphu", "Nong Khai", "Roi Et", "Sakon Nakhon", "Sisaket", "Surin", "Ubon Ratchathani", "Udon Thani", "Yasothon"],
    "central-thailand": ["Ang Thong", "Chachoengsao", "Chai Nat", "Kamphaeng Phet", "Lop Buri", "Nakhon Nayok", "Nakhon Pathom", "Nakhon Sawan", "Phetchabun", "Phichit", "Phitsanulok", "Prachinburi", "Sa Kaeo", "Samut Songkhram", "Saraburi", "Sing Buri", "Sukhothai", "Suphan Buri", "Uthai Thani"],
    "southern-thailand": ["Chanthaburi", "Chumphon", "Krabi", "Nakhon Si Thammarat", "Narathiwat", "Pattani", "Phang-nga", "Phatthalung", "Phuket", "Ranong", "Satun", "Songkhla", "Surat Thani", "Trang", "Trat", "Yala"],
    bangkok: ["Bangkok", "Nonthaburi", "Pathum Thani", "Samut Prakan", "Samut Sakhon"],
  },
};

/** One spelling for a province that maps write in several ways, such as Buri Ram, Buriram and "Buriram Province". */
const plain = (name) => name.replace(/ Province$/, "").replace(/[\s-]/g, "").toLowerCase();

/** The style for a new city, such as "midwest" for one in Ohio, or "city" when none is known to fit. `code` is the country's two letters. */
export function styleFor(code, region) {
  const name = plain(region ?? "");
  return Object.entries(REGIONS[code] ?? {}).find(([, regions]) => regions.includes("Any") || regions.some((r) => plain(r) === name))?.[0] ?? "city";
}
/** Every style that a new city can start with. */
export const STARTS = [...new Set(Object.values(REGIONS).flatMap(Object.keys))];
