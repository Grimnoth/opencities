// Phone numbers and email addresses that mappers typed into the wrong field, such as a mobile number where the house number belongs. We never show them.

const EMAIL = /[\p{L}\d._+-]+@[\p{L}\d-]+(\.[\p{L}\d-]+)*\.\p{L}{2,}/giu;
/** An international number, eight digits in a row, or an area code that starts with 0 and the number after it. */
const PHONE = /\+\d[\d ()-]{7,}\d|\d{8,}|(?<!\d)0\d{1,3}[ -]\d{3,4}-?\d{4}(?!\d)/g;
/** Writes ٠, ۰, ० and the digits of other alphabets as 0 to 9, one for one, so every place in the text stays the same. Each alphabet has its ten digits in a row, from 0. */
const latin = (s) => s.replace(/[^\P{Nd}0-9]/gu, (c) => {
  const at = c.codePointAt(0);
  let zero = at;
  while (at - zero < 9 && /\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero--;
  return String(at - zero).padEnd(c.length);
});
/** Whether an address or a name holds a phone number. */
export const phoneIn = (s) => latin(s).search(PHONE) >= 0;
/** The house number from the map, or nothing when it is a phone number. */
export const houseNumber = (s) => (s && !phoneIn(s) && s.search(EMAIL) < 0 ? s : undefined);
/** A name without phone numbers and email addresses. It can end up empty. */
export function nameOnly(s) {
  if (!phoneIn(s) && s.search(EMAIL) < 0) return s;
  const bare = s.replace(EMAIL, " "), digits = latin(bare);
  let out = "", last = 0;
  for (const m of digits.matchAll(PHONE)) { out += `${bare.slice(last, m.index)} `; last = m.index + m[0].length; }
  return (out + bare.slice(last)).replace(/\s+/g, " ").replace(/^[\s,;:|/-]+|[\s,;:|/-]+$/g, "");
}
/** Kinds of building that can be somebody's home. The map often leaves the kind out. */
const HOMES = new Set([undefined, "yes", "residential", "house", "detached", "semidetached_house", "terrace", "bungalow", "farm", "farmhouse", "cabin", "hut", "villa", "apartments", "houseboat", "static_caravan", "ger", "allotment_house", "roof", "service"]);
/**
 * The names on a map that can give away who lives somewhere, for somebody to read before the place goes in: buildings that can be a home, then the shops, because the map calls some homes a shop.
 * No script can tell a family's name from a house's or a shop's. Left out are names that the map had `before`, names that stand there twice, such as those of a chain, and buildings with an entry of their own in Wikidata.
 */
export function namesToRead({ facts = {}, shops = [] }, before = {}) {
  const namedShops = (list) => list.flatMap((s) => s.signName && s.signName !== s.name ? [s, { ...s, name: s.signName }] : [s]);
  const named = namedShops(shops);
  const old = new Set([...Object.entries(before.facts ?? {}), ...namedShops(before.shops ?? []).map((s) => [s.id, s])].map(([id, f]) => `${id} ${f.name}`)), times = new Map();
  for (const { name } of [...Object.values(facts), ...named]) if (name) times.set(name, (times.get(name) ?? 0) + 1);
  const open = ([id, f]) => f.name && !f.wikidata && times.get(f.name) === 1 && !old.has(`${id} ${f.name}`);
  return {
    homes: Object.entries(facts).filter(([, f]) => HOMES.has(f.use)).filter(open).map(([id, f]) => ({ id, kind: f.use ?? "building", name: f.name })),
    shops: named.map((s) => [s.id, s]).filter(open).map(([id, s]) => ({ id, kind: s.kind, name: s.name })),
  };
}
