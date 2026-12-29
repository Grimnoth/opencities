// How each city's street plates look, and where in it. A city is here only when a source says what its plates look like, because every city has its own.

/** SheetMetalSigns draws the face. OpenCities chooses the mount and eligible streets. */
export type Style = {
  blade: import("./signs/index.js").StyleId;
  name2?: string;
  /** On posts at the corners instead of walls, each reaching out over the sidewalk of its own street, with the name on both sides. */
  post?: boolean;
  /** Streets with no houses beside them that would carry their name. */
  bare: RegExp;
};
type Ring = [lat: number, lon: number][];

/** Blue enamel with a green edge, and the kind of street on its own line: https://www.pariszigzag.fr/insolite/lieux-insolites/plaques-rues-parisiennes/ */
export const PARIS: Style = {
  blade: "paris",
  bare: /^(Pont|Passerelle|Souterrain|Tunnel|Voie|Boulevard Périphérique)(\s|$)|^Rue du (Maroc|Canada)$/,
};
/** Black capitals on white, as in most boroughs. Many add the postal district in red, which the map doesn't tell us: https://www.londontravelwatch.org.uk/wp-content/uploads/2021/02/Where_am_I_-_Street_name_signs_in_London_June_2003.pdf */
export const LONDON: Style = {
  blade: "london",
  bare: /\b(Bridge|Tunnel|Underpass|Flyover|Path|Footpath|Subway)$|^((Canada|Poland|Portugal|India) Street|Russia Lane|India Place)$/,
};
/** Dark blue enamel with thin white capitals, on corner houses. A long word goes on without a hyphen: https://onsamsterdam.nl/artikelen/jungle-van-straatnaamborden and https://commons.wikimedia.org/wiki/File:2024_Bellamydwarsstraat,_Asd-naambord.jpg */
export const AMSTERDAM: Style = {
  blade: "amsterdam",
  bare: /(brug|tunnel|Brug|Tunnel|Ringweg[\w-]*)$/,
};

/** White on green with a white frame, in upper and lower case, with a short ending and no "nd" or "th" after a number: https://forgotten-ny.com/2021/05/street-signs-greenpoint/ and https://forgotten-ny.com/2014/04/the-perversity-of-street-sign-replacement/. There is one for each street at every corner: https://comptroller.nyc.gov/wp-content/uploads/documents/MD19_082F.pdf */
export const NEW_YORK: Style = {
  blade: "new-york",
  post: true,
  bare: /\b(Bridge|Tunnel|Expressway|Turnpike|Extension|Spur|Walkway|Walk|Greenway|Transverse|Loop|Level|Connector|Ramp|Path|Trail|FDR Drive|Center Drive|West Drive|East Drive)\b|^India Street$/,
};
/** The same in reddish brown, in historic districts: https://forgotten-ny.com/2014/04/the-perversity-of-street-sign-replacement/ */
const HISTORIC: Style = { ...NEW_YORK, blade: "new-york-historic" };

/** The cities with plates. `other` is where they have another style. `not` is what their maps also show where plates look different, or where we don't know. */
export const PLATED: Record<string, { style: Style; not?: Ring[]; other?: { style: Style; areas: () => Promise<Ring[]> } }> = {
  // Neuilly, Levallois and Clichy, past the city's border.
  "fr/paris": { style: PARIS, not: [[[48.90076, 2.32036], [48.89963, 2.31853], [48.89596, 2.30755], [48.88987, 2.29505], [48.88946, 2.2915], [48.88657, 2.28566], [48.88295, 2.28099], [48.8787, 2.27996], [48.87796, 2.27749], [48.88028, 2.25889], [48.93, 2.25], [48.93, 2.32]]] },
  // Hackney, which has green ones, and Lewisham, which has blue ones. Their borders are from OpenStreetMap, relations 51806 and 184724, simplified.
  "gb/london": { style: LONDON, not: [
    [[51.5647, -0.1045], [51.5608, -0.0986], [51.5602, -0.0916], [51.5541, -0.0904], [51.5518, -0.0796], [51.5481, -0.0767], [51.5461, -0.0767], [51.5466, -0.0838], [51.5373, -0.0866], [51.533, -0.0971], [51.5292, -0.0954], [51.5262, -0.085], [51.5203, -0.0853], [51.5198, -0.0833], [51.5222, -0.0762], [51.5273, -0.0773], [51.5299, -0.0745], [51.5312, -0.0663], [51.5333, -0.0622], [51.5355, -0.0625], [51.5358, -0.0449], [51.5447, -0.0333], [51.5423, -0.029], [51.5433, -0.0166], [51.58, -0.0166], [51.58, -0.1045]],
    [[51.4288, -0.0751], [51.4262, -0.01], [51.4689, -0.0131], [51.4681, -0.0151], [51.4745, -0.0228], [51.4802, -0.0169], [51.4815, -0.0264], [51.4868, -0.0234], [51.4935, -0.0299], [51.4929, -0.0401], [51.49, -0.0425], [51.4879, -0.054], [51.4692, -0.0523], [51.4635, -0.0457], [51.4569, -0.0462], [51.455, -0.0417], [51.4499, -0.0461], [51.4503, -0.0576], [51.448, -0.0616], [51.4412, -0.0651], [51.4376, -0.0634]],
  ] },
  "nl/amsterdam": { style: AMSTERDAM },
  // Not New Jersey, west of the middle of the Hudson. Some corners in Midtown have blue signs, and we found no list of them, so they are green here.
  "us/new-york": { style: NEW_YORK, not: [[[40.6, -74.055], [40.68, -74.05], [40.7, -74.025], [40.72, -74.025], [40.74, -74.017], [40.76, -74.011], [40.79, -73.989], [40.82, -73.968], [40.85, -73.951], [40.85, -74.3], [40.6, -74.3]]], other: { style: HISTORIC, areas: () => import("./plates-new-york.ts").then((m) => m.DISTRICTS) } },
};
