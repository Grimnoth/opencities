// Decides whether something at Wikidata is a town, from the names of its kinds, such as "city of Japan". A population and a place on the map aren't enough: a camp and a whole region have those too.

/** One of these is enough to keep something out, whatever else it is. */
const NEVER = /\bcamps?\b|\bprison|battle|massacre|disaster|cemetery|ghost town|abandoned|destroyed|wilderness|central business district|^ancient city$|^(island group|archipelago|region|province|governorate)$|^(department|province|state|region|governorate|canton) of\b/i;
/** Names of kinds that people live in as a town. */
const TOWN = /(?<!\p{L})(city|cities|town|village|municipality|commune|comune|metropolis|capital|settlement|locality|populated place|community|township|urban area in Sweden|şəhər|borough of New Jersey|county seat|oblast seat|city council)(?!\p{L})/iu;
/** These have such a word in them, but say nothing about today or mean something larger. */
const NOT = /^(former|depopulated|historical|city-state)\b|municipality association/i;

export const isTown = (kinds) => !kinds.some((k) => NEVER.test(k)) && kinds.some((k) => TOWN.test(k) && !NOT.test(k));
