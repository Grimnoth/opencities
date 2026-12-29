import { frame, plate, put, rect } from './drawing.js';
import { label } from './fonts.js';
const white = '#f9faf6';
const types = [
    ['Street', 'St', 'rue'], ['Avenue', 'Ave', 'av.'], ['Road', 'Rd', 'ch.'],
    ['Boulevard', 'Blvd', 'boul.'], ['Drive', 'Dr', 'prom.'], ['Lane', 'Ln', 'ruelle'],
    ['Court', 'Ct', 'cour'], ['Place', 'Pl', 'place'], ['Crescent', 'Cres', 'crois.'],
    ['Trail', 'Tr', 'sent.'], ['Parkway', 'Pkwy', 'prom.'], ['Way', 'Way', 'voie'],
];
function street(name) {
    const words = name.trim().split(/\s+/);
    const last = words[words.length - 1].replace(/\.$/, '').toLowerCase();
    const type = words.length > 1 && types.find(([full, short]) => full.toLowerCase() === last || short.toLowerCase() === last);
    if (!type)
        return { base: words.join(' '), suffix: '', french: '' };
    return { base: words.slice(0, -1).join(' '), suffix: type[1], french: type[2] };
}
function houston({ name, block }) {
    const { base, suffix } = street(name);
    const main = label(base, 'Overpass', 39);
    const type = label(suffix, 'Overpass', 21);
    const number = label(String(block ?? '').trim(), 'Overpass', 17);
    const stack = Math.max(type.width, number.width);
    const span = main.width + (stack ? stack + 17 : 0);
    const d = plate(Math.max(220, span + 38), 78, .23, '#00684c', 7);
    frame(d, 4, white, 2, 4);
    put(d, main, (d.width - span) / 2, 56);
    const x = (d.width + span - stack) / 2;
    put(d, type, x, number.width ? 34 : 49, white, 'center');
    put(d, number, x, type.width ? 63 : 48, white, 'center');
    return d;
}
function phoenix({ name, block }) {
    const { base, suffix } = street(name);
    const direction = /^(north|south|east|west|[nsew])\.?\s+/i.exec(base);
    const compass = label(direction?.[1][0].toUpperCase() ?? '', 'Barlow Condensed', 23);
    const number = label(String(block ?? '').trim(), 'Barlow Condensed', 19);
    const main = label(base.slice(direction?.[0].length ?? 0), 'Barlow Condensed', 43, .015);
    const type = label(suffix, 'Barlow Condensed', 26);
    const stack = Math.max(compass.width, number.width);
    const start = stack ? stack + 24 : 0;
    const span = start + main.width + (type.width ? type.width + 12 : 0);
    const d = plate(Math.max(215, span + 36), 80, .23, '#006039', 3);
    for (const y of [3, 75])
        rect(d, 0, y, d.width, 2, 0, white);
    const x = (d.width - span) / 2;
    if (stack) {
        put(d, compass, x + stack / 2, number.width ? 36 : 51, white, 'center');
        put(d, number, x + stack / 2, compass.width ? 65 : 49, white, 'center');
        rect(d, x + stack + 10, 14, 2, 52, 0, white);
    }
    put(d, main, x + start, 59);
    put(d, type, x + span, 42, white, 'right');
    return d;
}
function alberta({ name, district }) {
    const [, base, quadrant] = /^(.+?)\s+([NS]\.?[EW]?|[EW])\.?$/i.exec(name.trim()) ?? [];
    const direction = String(district ?? quadrant ?? '').trim().toUpperCase().replace(/\./g, '');
    return { ...street(base ?? name), direction };
}
function calgary(sign) {
    const { base, suffix, direction } = alberta(sign);
    const main = label([base, suffix].filter(Boolean).join(' '), 'Overpass', 38);
    const quadrant = label(direction, 'Overpass', 24);
    const end = quadrant.width ? quadrant.width + 17 : 0;
    const d = plate(Math.max(185, main.width + end + 42), 76, .3, '#006747', 6);
    frame(d, 4, white, 2, 3);
    put(d, main, (d.width - main.width - end) / 2, 55);
    put(d, quadrant, (d.width + main.width + end) / 2, 55, white, 'right');
    return d;
}
function ottawa({ name }) {
    const { base, suffix } = street(name);
    const main = label(base, 'Archivo Narrow', 39);
    const type = label(suffix, 'Archivo Narrow', 19);
    const span = main.width + (suffix ? type.width + 10 : 0);
    const d = plate(Math.max(201, span + 38), 76, .23, '#114e87', 8);
    frame(d, 3, white, 2, 6);
    const x = (d.width - span) / 2;
    put(d, main, x, 55);
    put(d, type, x + span, 55, white, 'right');
    return d;
}
function edmonton(sign) {
    const { base, suffix, direction } = alberta(sign);
    const ink = '#edf0ef';
    const main = label(base, 'DINish', /^\d+$/.test(base) ? 48 : 40);
    const type = label(suffix === 'Ave' ? 'Av' : suffix, 'DINish', 23);
    const quadrant = label(direction, 'DINish', 18);
    const stack = Math.max(type.width, quadrant.width);
    const span = main.width + (stack ? stack + 16 : 0);
    // Edmonton ALR-1 blanks: 60, 75 and 90 cm by 22.5 cm.
    const width = [192, 240, 288].find(w => w >= span + 34) ?? span + 34;
    const d = plate(width, 72, .225, '#00553e', 4);
    frame(d, 3, ink, 2, 2);
    put(d, main, (d.width - span) / 2, main.ascent === 48 ? 60 : 54, ink);
    const x = (d.width + span - stack) / 2;
    put(d, type, x, quadrant.width ? 34 : 47, ink, 'center');
    put(d, quadrant, x, type.width ? 60 : 45, ink, 'center');
    return d;
}
export const northAmerica = { houston, phoenix, calgary, ottawa, edmonton };
