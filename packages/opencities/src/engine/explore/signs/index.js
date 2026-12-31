import { chicago, historicLA, honolulu, losAngeles, massachusettsMaroon, massachusettsRed, melrose, newOrleans, newYork, northAndover, sanFrancisco, waikiki } from './america.js';
import { berlin, generic, hongKong, korea, london, paris, seoul, tokyo } from './world.js';
import { europe } from './europe.js';
import { americas } from './americas.js';
import { asia } from './asia.js';
import { east } from './east.js';
import { india } from './india.js';
import { urduArabic } from './urduArabic.js';
import { oceania } from './oceania.js';
import { northAmerica } from './northAmerica.js';
import { britain } from './britain.js';
import { brazil } from './brazil.js';
import { indianMetros } from './indianMetros.js';
import { japan } from './japan.js';
import { neighbourhoods } from './neighbourhoods.js';
import { districts } from './historic.js';
import { dimensions, needed, paint, svg } from './drawing.js';
import { load } from './fonts.js';
import { bandung, kualaLumpur, oakland, redwoodCity } from './cityPlates.js';
import { poland } from './poland.js';
import { istanbul, izmir } from './turkiye.js';
import { chile } from './chile.js';
export { abbreviate, styleFor } from './names.js';
export { transitFont, loadTransitFonts } from './transit.js';
const styles = {
    bandung, oakland, 'redwood-city': redwoodCity, 'kuala-lumpur': kualaLumpur, ...poland, istanbul, izmir, ...chile,
    'san-francisco': sanFrancisco, 'new-york': newYork, 'los-angeles': losAngeles,
    london, 'new-orleans': newOrleans, korea, paris, berlin, tokyo, 'hong-kong': hongKong,
    'north-andover': northAndover, melrose, 'massachusetts-red': massachusettsRed,
    'massachusetts-maroon': massachusettsMaroon, seoul, generic,
    'los-angeles-historic': historicLA, honolulu, waikiki, chicago,
    ...europe, ...americas, ...asia, ...east, ...india, ...urduArabic, ...neighbourhoods,
    ...oceania, ...northAmerica, ...britain, ...brazil, ...indianMetros, ...japan, ...districts,
};
function layout(style, sign) {
    if (!sign.name.trim())
        throw new RangeError('A street name is required');
    return styles[style](sign);
}
export function measure(style, sign) {
    return dimensions(layout(style, sign));
}
export function fontsFor(style, sign) {
    return needed(layout(style, sign));
}
export function letteringFor(style, sign) {
    const families = new Set();
    for (const item of layout(style, sign).items) {
        if (item.kind === 'text')
            families.add(item.family);
        else if (item.kind === 'path' && item.clip)
            families.add('Drawn lettering');
    }
    return [...families];
}
export function loadFonts(style, sign, options) {
    return load(fontsFor(style, sign), options);
}
export function draw(ctx, style, sign, size) {
    paint(ctx, layout(style, sign), size);
}
export function toSVG(style, sign) {
    return svg(layout(style, sign));
}
