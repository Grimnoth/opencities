// What the map can say about a postbox, and whose postboxes stand where. The builder, the checks and the viewer share this list.

/** What a postbox is, when the map says so. "usual" is the ordinary one of its country. */
export const KINDS = ["usual", "pillar", "oval", "smooth", "hexagon", "parcel", "lamp", "wall"];

/** The post of each country whose postboxes we have seen in openly licensed photos, with the color it paints them. A country that isn't here gets none, because its postboxes would be made up.
 * `others` are different posts in the same city with their own color. `not` is a color that the same post paints on boxes the public can't post in. */
export const POSTS = {
  ae: { post: /^emirates( post)?$/i, paint: "#c4201f" },
  au: { post: /^australia post$/i, paint: "#c8191e" },
  ca: { post: /^canada post/i, paint: "#cc1f26" },
  cz: { post: /^česká pošta/i, paint: "#e2622a" },
  de: { post: /^(deutsche post|dhl$)/i, paint: "#eeb41c" },
  es: { post: /^(sociedad estatal de )?(correos|correus)( y telégrafos)?$/i, paint: "#f0b400", not: ["blue", "green"] },
  fi: { post: /^posti\b/i, paint: "#ee8a1d" },
  fr: { post: /^la poste$/i, paint: "#f0c419" },
  gb: { post: /^(royal mail|post office)$/i, paint: "#b9151b" },
  hk: { post: /香港郵政|香港邮政|hongkong post/i, paint: "#12804c" },
  hu: { post: /^magyar posta/i, paint: "#c02424" },
  ie: { post: /^an post$/i, paint: "#1c7a41" },
  il: { post: /דואר ישראל|israel post/i, paint: "#c3272b" },
  in: { post: /^(india post|department of posts)/i, paint: "#c0302a" },
  it: { post: /^poste ?italiane/i, paint: "#c01f26", others: [{ post: /vatican|\bscv\b/i, paint: "#e6b422" }] },
  jp: { post: /日本郵便|^japan post/i, paint: "#cf2a1e" },
  nl: { post: /^post ?nl$/i, paint: "#e8541c" },
  nz: { post: /^(nz|new zealand) post$/i, paint: "#c8241f" },
  pl: { post: /^poczta polska/i, paint: "#cc2320" },
  pt: { post: /^ctt\b/i, paint: "#c5201f" },
  se: { post: /^(postnord|posten)/i, paint: "#f2c21a" },
  sg: { post: /^(singapore post|singpost)/i, paint: "#e8e9e7" },
  th: { post: /^(thailand post|thai post|ไปรษ?ณีย์ไทย)/i, paint: "#c9201f" },
  us: { post: /^(usps|us mail|u\.s\. mail|unite[ds] sta?tes postal (service|office))\b(?!-)/i, paint: "#24457f" },
  za: { post: /^south african post/i, paint: "#c22a22" },
};
/** The country's part of a place's folder, such as `gb`. */
export const postOf = (id) => POSTS[id.split("/")[0]];

/** Paint that the map names, in daylight. */
export const PAINTS = { red: "#b9151b", yellow: "#eeb41c", blue: "#24508f", green: "#1c7a41", orange: "#e2622a", gold: "#c39a34", golden: "#c39a34", black: "#26282a", white: "#e8e9e7", gray: "#8b8f91", grey: "#8b8f91" };
