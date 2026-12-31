import { center, frame, plate, polygon, put, rect } from './drawing.js';
import { label } from './fonts.js';
const white = '#fafbf7';
const text = (value) => String(value ?? '').trim();
// Blue identifies the current location; green directs drivers to destinations.
function brasilia({ name, name2, arrow }) {
    const rows = [name, name2].map(text).filter(Boolean).map(value => label(value, 'Barlow', 33));
    const w = Math.max(210, ...rows.map(row => row.width)) + (arrow ? 80 : 32);
    const d = plate(w, 58 * rows.length, .4 * rows.length, arrow ? '#007458' : '#12469a', 0);
    rows.forEach((row, i) => {
        const y = 58 * i;
        if (i)
            rect(d, 0, y - 1.2, w, 2.4, 0, white);
        if (!arrow)
            return center(d, row, y + 45, white);
        const left = arrow === 'left';
        const x = (n) => left ? n : w - n;
        polygon(d, [[x(6), y + 29], [x(28), y + 7], [x(34), y + 13], [x(21), y + 25],
            [x(52), y + 25], [x(52), y + 33], [x(21), y + 33], [x(34), y + 45], [x(28), y + 51]], white);
        put(d, row, x(61), y + 45, white, left ? 'left' : 'right');
    });
    return d;
}
function fortaleza({ name, district, block }) {
    const street = label(text(name).toUpperCase(), 'Barlow Condensed', 34, .02);
    const bairro = label(text(district).toUpperCase(), 'Barlow Condensed', 15, .04);
    const cep = label(text(block), 'Barlow Condensed', 15, .04);
    const details = bairro.width + cep.width;
    const w = Math.max(288, street.width + 46, details + 68);
    const d = plate(w, details ? 115 : 82, .25, '#103783', 5);
    frame(d, 5, white, 2, 3);
    center(d, street, 59, white);
    if (details) {
        rect(d, 6, 73, w - 12, 2, 0, white);
        put(d, bairro, 18, 100, white);
        put(d, cep, w - 18, 100, white, 'right');
    }
    return d;
}
// Both corner blades stack the street type; BH brackets the address span with rules.
function corner({ name, range }, bh) {
    const [, kind = '', street = text(name)] = /^(rua|avenida|av\.|praça|travessa|estrada|alameda|largo|ladeira|beco|via)\s+(.+)$/i.exec(text(name)) ?? [];
    const type = label(kind, 'Barlow', bh ? 23 : 21);
    const main = label(street, 'Barlow', type.width ? 25 : 31);
    const numbers = label(bh && range ? `${range.from} a ${range.to}` : '', 'Barlow', 18);
    const w = Math.max(280, type.width + 46, main.width + 46, numbers.width + 76);
    const d = plate(w, 140, .3, bh ? '#244884' : '#192f76', bh ? 4 : 0);
    put(d, type, 18, 35, white);
    put(d, main, 18, type.width ? 79 : 64, white);
    if (bh) {
        for (const y of [95, 126])
            rect(d, 30, y, w - 60, 2, 0, white);
        center(d, numbers, 120, white);
    }
    else
        rect(d, 0, 103, w, 4, 0, white);
    return d;
}
export const brazil = {
    brasilia, fortaleza,
    salvador: (sign) => corner(sign, false),
    'belo-horizonte': (sign) => corner(sign, true),
};
