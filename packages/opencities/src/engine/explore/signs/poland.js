import { center, frame, plate, put, rect } from './drawing.js';
import { polishStreet } from './europe.js';
import { label } from './fonts.js';
const text = (value) => String(value ?? '').trim().replace(/\s+/g, ' ');
// "Floriana Straszewskiego" puts the surname on the large line.
function person(street) {
    const at = street.lastIndexOf(' ');
    const first = street.slice(0, Math.max(0, at));
    // Only a name in the genitive splits; "Wolne Tory" and "Nowy Świat" stay whole.
    const plainWord = /^(Now|Star|Wielk|Mał|Górn|Doln|Dług|Krótk|Biał|Czarn|Zielon|Święt)(a|y|i|ej|ego)$/;
    return /(ego|iej|y|i|a)$/.test(street) && /(a|ego|y|i|iej)$/.test(first) && /^\p{Lu}/u.test(first) && !plainWord.test(first)
        ? { first, last: street.slice(at + 1) } : { first: '', last: street };
}
function krakow(sign) {
    const { kind, street, numbers } = polishStreet(sign);
    const { first, last } = person(street);
    const ink = '#2b2a31', wine = '#7c2a3c';
    const type = label([kind, first].filter(Boolean).join(' '), 'Cabin', 17);
    const main = label(last, 'Cabin', 45);
    const range = label(numbers.join('–'), 'Cabin', 17);
    const area = label(text(sign.district), 'Cabin', 16);
    const w = Math.max(300, main.width + 44, type.width + range.width + 70, area.width + 44);
    const h = area.width ? 146 : 114;
    const d = plate(w, h, .25 * h / 146, '#eeece6', 9);
    frame(d, 1, '#c4b79a', 1.6, 8);
    put(d, type, 20, 32, ink);
    put(d, range, w - 20, 32, ink, 'right');
    put(d, main, 20, 92, ink);
    if (area.width) {
        rect(d, 20, 111, w - 40, 1.2, 0, wine);
        put(d, area, 20, 133, wine);
    }
    return d;
}
const gdanskAreas = {
    oliwa: '#4f6b35', wrzeszcz: '#8b2f33', jelitkowo: '#1f8a96', 'złota karczma': '#4c5468', 'główne miasto': '#6f4a3c',
};
function gdansk(sign) {
    const { kind, street } = polishStreet(sign);
    const right = sign.outer === 'right';
    const short = kind.toLowerCase().replace(/^ulica$/, 'ul.').replace(/^aleja$/, 'al.').replace(/^plac$/, 'pl.');
    const main = label(short.endsWith('.') ? short + street : [short, street].filter(Boolean).join(' '), 'Archivo Narrow Regular', 41);
    const district = text(sign.district), key = district.toLocaleLowerCase('pl');
    const area = label(Object.hasOwn(gdanskAreas, key) ? district : '', 'Archivo Narrow Regular', 13);
    const w = Math.max(360, main.width + 34), h = area.width ? 88 : 62;
    const d = plate(w, h, .2 * h / 88, '#f5eccd', 0);
    put(d, main, right ? w - 12 : 14, 48, '#1c1b1a', right ? 'right' : 'left');
    if (area.width) {
        rect(d, 6, 61, w - 12, 21, 0, gdanskAreas[key]);
        put(d, area, right ? w - 14 : 15, 76.5, '#fbf6e6', right ? 'right' : 'left');
    }
    return d;
}
function kielce(sign) {
    const { kind, street } = polishStreet(sign);
    const prefix = kind || (/^(aleje|bulwary|wały) /i.test(street) ? '' : 'ulica');
    const main = label([/^ulica$/i.test(prefix) ? 'ul.' : prefix, street].filter(Boolean).join(' '), 'Barlow Condensed', 36);
    const d = plate(Math.max(368, main.width + 44), 80, .22, '#fafbfa', 6);
    frame(d, 4, '#151515', 1.8, 5);
    center(d, main, 57, '#151515');
    return d;
}
export const poland = { krakow, gdansk, kielce };
