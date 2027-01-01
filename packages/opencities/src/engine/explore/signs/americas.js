import { center, drawing, frame, panel, plate as blade, path, polygon, put, rect } from './drawing.js';
import { label } from './fonts.js';
import { abbreviate } from './names.js';
import { gothic } from './gothic.js';
import { arrow } from './america.js';
import { inscription } from './inscription.js';
const white = '#fafaf5', black = '#191b1b', ivory = '#fff4d8';
const caps = (value) => String(value ?? '').trim().toUpperCase();
function boston({ name }) {
    const street = abbreviate('boston', name);
    const main = gothic(street.name, 39, .82, .13, .16);
    const end = gothic(street.suffix, 20, .9, .14, .16);
    const d = blade(Math.max(220, main.width + end.width + 56), 61, .2, white, 9);
    rect(d, 3, 3, d.width - 6, 55, 7, '#007455');
    put(d, main, 17, 50);
    put(d, end, d.width - 15, 50, white, 'right');
    return d;
}
function philadelphia(sign) {
    const { name, suffix } = abbreviate('philadelphia', sign.name);
    const main = gothic(name, 120, .93, .155, .15);
    const end = gothic(suffix, 78, .95, .16, .15);
    const tail = suffix ? end.width + 48 : 0;
    const w = Math.max(735, main.width + tail + 72);
    const h = 245;
    const d = drawing(w, h, .305);
    const edge = [[0, 54], [w * .265, 0], [w * .735, 0], [w, 54]];
    for (const [cx, start] of [[w - 14, 0], [14, 1]])
        for (let i = 0; i <= 6; i++) {
            const a = (start + i / 6) * Math.PI / 2;
            edge.push([cx + 14 * Math.cos(a), h - 14 + 14 * Math.sin(a)]);
        }
    polygon(d, edge, '#2f7458', true);
    const left = 36, right = w - 22 - (tail ? end.width + 24 : 14);
    put(d, main, (left + right) / 2, 222, white, 'center');
    put(d, end, w - 22, 222, white, 'right');
    return d;
}
function washington({ name, district }) {
    const green = '#155638';
    const main = label(caps(name), 'Overpass', 36);
    const quadrant = label(caps(district), 'Overpass', 24);
    const end = quadrant.width ? Math.max(68, quadrant.width + 24) : 0;
    const d = blade(Math.max(172, main.width + 38) + end, 72, .23, green, 5);
    frame(d, 4, white, 2, 2);
    put(d, main, (d.width - end) / 2, 55, white, 'center');
    if (end) {
        rect(d, d.width - end, 4, end - 4, 64, 2, white);
        put(d, quadrant, d.width - end / 2 - 2, 49, green, 'center');
    }
    return d;
}
function seattle({ name, district }) {
    const main = label(name, 'Overpass', 40);
    const direction = label(caps(district), 'Overpass', 23);
    const end = direction.width ? direction.width + 16 : 0;
    const d = blade(Math.max(232, main.width + 40) + end, 76, .23, '#007550');
    for (const y of [3, 71])
        rect(d, 0, y, d.width, 2, 0, white);
    put(d, main, (d.width - end) / 2, 56, white, 'center');
    put(d, direction, d.width - 17, 39, white, 'right');
    return d;
}
function portland({ name, district }) {
    const main = gothic(name, 39, .82, .13, .16);
    const quadrant = label(caps(district), 'Barlow Condensed', 27, .03);
    const start = quadrant.width ? quadrant.width + 26 : 0;
    const d = blade(Math.max(195, main.width + 34) + start, 74, .23, '#00513e', 2);
    frame(d, 3, white, 2, 1);
    if (start) {
        put(d, quadrant, 15, 51);
        rect(d, start, 16, 2, 42, 0, white);
    }
    put(d, main, (d.width + start) / 2, 58, white, 'center');
    return d;
}
function miamiBeach({ name }) {
    const teal = '#00646a', coral = '#e37868';
    const main = label(caps(name), 'Barlow Condensed', 40, .12);
    const d = blade(Math.max(272, main.width + 114), 94, .27, '#fff5e4', 15);
    frame(d, 5, teal, 2, 11);
    for (const y of [12, 82])
        rect(d, 44, y - 1, d.width - 88, 2, 0, coral);
    for (const x of [31, d.width - 31]) {
        path(d, 'M-17 24V-3H-11V-13H-5V-24H5V-13H11V-3H17V24Z', teal, 0, x, 47);
        path(d, 'M0 -17V24M-7 -6V24M7 -6V24M-13 4V24M13 4V24', ivory, 2, x, 47);
        rect(d, x - 2, 42, 4, 29, 0, coral);
    }
    center(d, main, 67, teal);
    return d;
}
function beverlyHills(sign) {
    const { name, suffix } = abbreviate('beverly-hills', sign.name);
    const main = gothic(name, 42, .93, .14, .16);
    const end = gothic(suffix, 20, .98, .135, .13);
    const block = gothic(String(sign.block ?? ''), 20, 1.15, .14, .16);
    const w = Math.max(310, main.width + Math.max(block.width, end.width) + 96);
    const d = drawing(w, 70, .26, 50);
    const blue = '#20374c', x = w / 2;
    const crown = [[x - 82, 51], [x - 82, 39], [x - 66, 39], [x - 66, 27]];
    for (let i = 0; i <= 24; i++) {
        const a = Math.PI * i / 24;
        crown.push([x - 30 * Math.cos(a), 27 - 27 * Math.sin(a)]);
    }
    crown.push([x + 66, 27], [x + 66, 39], [x + 82, 39], [x + 82, 51]);
    polygon(d, crown, white, true);
    path(d, 'M-25 13Q0 20 25 13Q20 40 0 44Q-20 40 -25 13Z', blue, 0, x);
    center(d, label('BEVERLY', 'Barlow Condensed', 7, .05), 25);
    center(d, label('HILLS', 'Barlow Condensed', 7, .05), 35);
    for (const side of [-1, 1]) {
        rect(d, x + side * 40 - 13, 36, 26, 1, 0, blue);
        path(d, 'M-6 0L0 -6L6 0L0 6Z', blue, 0, x + side * 54, 36);
    }
    panel(d, white);
    rect(d, 1, 51, w - 2, 68, 0, blue, 2);
    put(d, main, 18, 106, blue);
    put(d, end, w - 58, block.width ? 79 : 95, blue, 'center');
    put(d, block, w - 58, 108, blue, 'center');
    if (sign.arrow)
        arrow(d, w - 35, 71, sign.arrow === 'right', blue, .78);
    return d;
}
function santaFe(sign) {
    const { name, suffix } = abbreviate('santa-fe', sign.name);
    const main = gothic(name, 36, .96, .137, .15);
    const end = gothic(suffix, 23, .98, .14, .15);
    const w = main.width + end.width + 42 + (suffix ? 17 : 0) + (sign.arrow ? 62 : 0);
    const d = blade(w, 60, .21, '#005348', 10);
    put(d, main, 18, 48);
    put(d, end, main.width + 35, 35);
    if (sign.arrow)
        arrow(d, w - 66, 30, sign.arrow === 'right', white, 1.64);
    return d;
}
function savannah({ name }) {
    const main = gothic(name.replace(/ Street$/i, ' St'), 34, 1, .14, .15);
    const d = blade(Math.max(212, main.width + 38), 64, .22, '#164934', 5);
    frame(d, 3, white, 2, 4);
    put(d, main, d.width / 2, 47, white, 'center');
    return d;
}
const torontoTypes = {
    street: 'St', avenue: 'Ave', road: 'Rd', boulevard: 'Blvd', drive: 'Dr', crescent: 'Cres', court: 'Crt', place: 'Pl',
};
// City of Toronto system since 2007: district cap, blue name blade, address blade.
function toronto({ name, district, block }) {
    const blue = '#10447f', silver = '#aeb6bb';
    const [, street, kind, direction = ''] = /^(.+?)\s+(st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|cres|crescent|crt|court|pl|place|sq|lane|way|terr|pkwy)\.?(\s+(?:[nsew]|north|south|east|west))?$/i
        .exec(name.trim()) ?? [];
    const main = label(street ?? name.trim(), 'Archivo Narrow', 34, .01);
    const type = kind ? torontoTypes[kind.toLowerCase()] ?? kind : '';
    const end = label(type + (direction && ' ' + direction.trim()[0].toUpperCase()), 'Archivo Narrow', 23);
    const brand = label(caps(district), 'Archivo Narrow', 14, .08);
    const number = label(caps(block), 'Archivo Narrow', 17, .03);
    const text = main.width + (end.width ? end.width + 10 : 0);
    const w = Math.max(230, text + 44, brand.width + 90, number.width + 60);
    const top = 40, band = 58, foot = 26, low = top + band;
    const d = drawing(w, band, .15, top, foot);
    const crown = [[8, top], [8, 24]];
    for (let i = 0; i <= 32; i++) {
        const t = i / 16 - 1;
        crown.push([w / 2 + t * (w / 2 - 8), 2 + 22 * t * t]);
    }
    crown.push([w - 8, 24], [w - 8, top]);
    const silhouette = [[0, top], ...crown, [w, top], [w, low], [w - 8, low], [w - 8, low + foot],
        [8, low + foot], [8, low], [0, low]];
    polygon(d, silhouette, silver, true);
    polygon(d, crown.map(([x, y]) => [x + (x < w / 2 ? 2 : x > w / 2 ? -2 : 0), y + 2]), white);
    rect(d, 0, top, w, band, 0, blue);
    rect(d, 10, low, w - 20, foot - 2, 0, white);
    center(d, brand, 31, blue);
    const x = (w - text) / 2;
    put(d, main, x, top + 47);
    put(d, end, x + main.width + 10, top + 47);
    center(d, number, low + 20, blue);
    return d;
}
function torontoLegacy({ name }) {
    const main = label(caps(name), 'Archivo Narrow', 36, .018);
    const w = Math.max(222, main.width + 42);
    const d = drawing(w, 72, .21, 29, 14);
    // Trace the raised crown and lower lip as part of the same cutout.
    function edge(i) {
        const points = [[i, 35 + i], [6 + i, 29 + i], [w / 2 - 65, 29 + i]];
        for (let j = -20; j <= 20; j++) {
            const t = j / 20;
            points.push([w / 2 + t * 55, i + 26 * t * t]);
        }
        points.push([w / 2 + 65, 29 + i], [w - 6 - i, 29 + i], [w - i, 35 + i], [w - i, 95 - i], [w - 6 - i, 101 - i], [w / 2 + 52, 101 - i]);
        for (let j = 16; j >= -16; j--) {
            const t = j / 16;
            points.push([w / 2 + t * 44, 115 - i - 12 * t * t]);
        }
        points.push([w / 2 - 52, 101 - i], [6 + i, 101 - i], [i, 95 - i]);
        return points;
    }
    polygon(d, edge(0), black, true);
    polygon(d, edge(4), white);
    path(d, 'M0 0L3 6L6 4L5 11L10 8L10 11L14 11L8 17L9 19L1 18L1 22H-1V18L-9 19L-8 17L-14 11L-10 11L-10 8L-5 11L-6 4L-3 6Z', '#b42e2b', 0, w / 2, 8);
    center(d, main, 83, black);
    rect(d, w / 2 - 23, 100, 46, 2, 1, black);
    return d;
}
function montreal({ name, suffixDirection }) {
    const [, kind, rest] = /^(rue|avenue|boulevard|chemin|place|allée|côte|square|ruelle)\s+(.+)$/i.exec(name.trim()) ?? [];
    const [, base, way] = /^(.+?)\s+(est|ouest|nord|sud)$/i.exec(rest ?? name.trim()) ?? [];
    const ink = '#1d1e20';
    const prefix = label(kind ?? '', 'Arimo', 12);
    const side = label(suffixDirection?.trim() || way?.toLowerCase() || '', 'Arimo', 12);
    const main = label(base ?? rest ?? name, 'Arimo Bold', 35);
    const w = Math.max(222, main.width + 44, prefix.width + side.width + 64);
    const d = blade(w, 90, .3, white, 3);
    frame(d, 2.5, ink, 2, 1.5);
    put(d, prefix, 20, 25, ink);
    put(d, side, w - 20, 25, ink, 'right');
    put(d, main, 19, 73, ink);
    return d;
}
function vancouver({ name, district }) {
    const main = label(name, 'Overpass', 36);
    const area = label(caps(district), 'Archivo Narrow', 13, .08);
    const w = Math.max(244, main.width + 40, area.width + 86);
    const top = area.width ? 29 : 0;
    const d = blade(w, top + 74, .26, '#144887', 5);
    if (top) {
        rect(d, 2, 2, w - 4, top, 3, '#08736b');
        center(d, area, 23);
        for (const x of [23, w - 23])
            path(d, 'M-14 5L-4 -5L1 0L5 -4L14 5', white, 2, x, 16);
    }
    frame(d, 3, white, 1.6, 3);
    rect(d, 3, top + 3, w - 6, 2, 0, white);
    center(d, main, top + 54);
    return d;
}
// Split only at word boundaries, measuring each candidate in the final typeface.
export function lines(name, type, limit) {
    const full = type(name);
    let best = [full], width = full.width;
    if (width > limit) {
        for (const match of name.matchAll(/\s+/g)) {
            const pair = [type(name.slice(0, match.index)), type(name.slice(match.index + match[0].length))];
            const span = Math.max(pair[0].width, pair[1].width);
            if (span < width) {
                best = pair;
                width = span;
            }
        }
    }
    return { runs: best, width };
}
function ceramic({ name }, mexico) {
    const ink = mexico ? '#183b76' : '#164f8c', accent = mexico ? '#c4771b' : '#258679';
    const type = (text) => label(text, 'Cinzel', 24, .035);
    const { runs, width } = lines(caps(name), type, mexico ? 160 : 300);
    const w = mexico ? 280 : Math.max(265, width + 102), h = mexico ? 216 : runs.length === 1 ? 100 : 144;
    const d = blade(w, h, mexico ? .27 : .34, mexico ? '#fff3d9' : '#f9faf0', 2);
    frame(d, 4, ink, 5);
    frame(d, 10, accent, 1.5);
    if (mexico) {
        for (const x of [28, w - 28])
            for (const y of [28, h - 28]) {
                path(d, 'M0 0Q-21 -11 -8 -8Q-11 -21 0 0Q11 -21 8 -8Q21 -11 0 0Q21 11 8 8Q11 21 0 0Q-11 21 -8 8Q-21 11 0 0Z', ink, 0, x, y);
                rect(d, x - 4, y - 4, 8, 8, 4, accent);
            }
        for (const y of [19, h - 19])
            rect(d, 50, y, w - 100, 1.8, 0, ink);
    }
    else {
        for (const x of [29, w - 29]) {
            rect(d, x - 12, 17, 24, h - 34, 12, ink);
            for (const y of [h / 2 - 19, h / 2, h / 2 + 19]) {
                path(d, 'M0 -9L8 0L0 9L-8 0Z', white, 0, x, y);
                rect(d, x - 3, y - 3, 6, 6, 3, accent);
            }
        }
        for (const y of [19, h - 19]) {
            path(d, `M49 ${y}H${w / 2 - 11}m22 0H${w - 49}`, ink, 2);
            path(d, 'M-9 0L0 -5L9 0L0 5Z', accent, 0, w / 2, y);
        }
    }
    runs.forEach((run, i) => {
        if (mexico)
            inscription(d, run.value, runs.length === 1 ? 122 : 93 + 55 * i, 27, w - 54, ink);
        else
            center(d, run, 62 + 44 * i, ink);
    });
    return d;
}
function havana({ name }) {
    const { runs, width } = lines(caps(name), text => label(text, 'Barlow Condensed', 33), 145);
    const w = Math.max(154, width + 54), h = runs.length === 1 ? 134 : 179;
    const d = drawing(w, h, .46);
    polygon(d, [[0, h], [0, h - 24], [7, 17], [22, 0], [w - 22, 0], [w - 7, 17], [w, h - 24], [w, h]], '#dad5c5', true);
    polygon(d, [[7, 17], [22, 0], [w - 22, 0], [w - 7, 17]], '#f0eede');
    polygon(d, [[w - 7, 17], [w, h - 24], [w - 11, h - 24], [w - 15, 17]], '#aca999');
    rect(d, 0, h - 24, w, 24, 0, black);
    runs.forEach((run, i) => put(d, run, w / 2 - 4, 80 + 45 * i, black, 'center'));
    return d;
}
function buenosAires({ name, block, range: addressRange, arrow: direction, district }) {
    const main = label(name, 'Overpass', 37);
    const address = addressRange
        ? `${addressRange.from} - ${addressRange.to}`
        : block !== undefined && String(block).trim() ? String(block).trim() : '';
    const range = label(address, 'Overpass', 25);
    const area = String(district ?? '').trim();
    const comuna = label(/^\d+$/.test(area) ? `Comuna ${area}` : area, 'Overpass', 17);
    const arrowSpace = direction ? 142 : 0;
    const w = Math.max(300, main.width + 44 + arrowSpace, range.width + 44 + arrowSpace);
    const h = 178;
    const d = blade(w, h, .38, '#151617', 1);
    put(d, main, 20, 58, white);
    if (range.width)
        put(d, range, 20, 111, white);
    put(d, comuna, 20, range.width ? 151 : 100, white);
    const x = w - 126, y = 88;
    if (direction === 'left' || direction === 'right') {
        arrow(d, x, y, direction === 'right', white, 3);
    }
    else if (direction === 'both') {
        arrow(d, x, y + 20, true, white, 3);
        arrow(d, x, y - 20, false, white, 3);
    }
    return d;
}
function santiago({ name }) {
    const { runs, width } = lines(caps(name), value => label(value, 'Archivo Narrow Regular', 26, .02), 190);
    const w = Math.max(190, width + 36), h = 92, face = '#2b2c2e';
    const d = drawing(w, h, .3);
    panel(d, face, 8);
    rect(d, 4, 4, w - 8, h - 8, 5, white, 1.8);
    runs.forEach((run, i) => put(d, run, 18, runs.length === 1 ? 59 : 40 + 37 * i, white));
    return d;
}
function rioName(name) {
    const [, kind = '', street = name.trim()] = /^(rua|avenida|av\.|praça|travessa|estrada|alameda|largo|ladeira|rodovia|beco|praia|via)\s+(.+)$/i.exec(name.trim()) ?? [];
    return { kind, street };
}
function rio({ name, name2, block, district, range }) {
    const blue = '#2142a6';
    const { kind, street } = rioName(name);
    const type = (text) => label(text, 'Archivo Narrow', 31);
    const above = type(kind), main = type(street);
    const bio = lines(name2?.trim() ?? '', text => label(text, 'Archivo Narrow', 11, .01), 264);
    const from = label(String(range?.from ?? ''), 'Archivo Narrow', 24);
    const to = label(String(range?.to ?? ''), 'Archivo Narrow', 24);
    const place = label([block, district].map(v => String(v ?? '').trim()).filter(Boolean).join('   '), 'Archivo Narrow', 11, .01);
    const w = Math.max(300, main.width + 40, above.width + 40, bio.width + 36, place.width + 2 * Math.max(from.width, to.width) + 56);
    const foot = 122 + (bio.width ? bio.runs.length * 17 + 8 : 0);
    const d = blade(w, foot + 54, .42, '#a7adb1', 3);
    rect(d, 4, 4, w - 8, foot - 4, 0, blue);
    rect(d, 4, foot, w - 8, 50, 0, white);
    rect(d, 4, foot + 6, w - 8, 2, 0, blue);
    put(d, above, 18, 52);
    put(d, main, 18, 95);
    if (bio.width)
        bio.runs.forEach((run, i) => put(d, run, 18, 128 + 17 * i));
    put(d, from, 14, foot + 43, blue);
    put(d, to, w - 14, foot + 43, blue, 'right');
    center(d, place, foot + 31, blue);
    return d;
}
// Older enamel wall plates: a spaced street type over condensed capitals.
function rioCorner({ name, name2 }) {
    const { kind, street } = rioName(name);
    const above = label(caps(kind), 'Archivo Narrow', 31, .16);
    const main = label(caps(street), 'Barlow Condensed', 42, .035);
    const bio = lines(caps(name2), text => label(text, 'Barlow Condensed', 15, .05), 250);
    const w = Math.max(280, main.width + 52, above.width + 52, bio.width + 48);
    const first = above.width ? 100 : 68;
    const h = first + 22 + (bio.width ? bio.runs.length * 23 + 6 : 0);
    const d = blade(w, h, .3 * h / 168, '#14244f', 4);
    frame(d, 6, white, 2, 2);
    for (const x of [14, w - 14])
        for (const y of [14, h - 14]) {
            rect(d, x - 4, y - 4, 8, 8, 4, '#8d8f8c');
            rect(d, x - 2, y - 2, 4, 4, 2, '#3b302b');
        }
    center(d, above, 50, white);
    center(d, main, first, white);
    if (bio.width)
        bio.runs.forEach((run, i) => center(d, run, first + 31 + 23 * i, white));
    return d;
}
// CET IVL-1D, 64 × 30 cm: a short toponym above the official name.
function saoPaulo({ name, name2, block, range }) {
    const full = name.trim().replace(/\s+/g, ' ');
    const short = name2?.trim() || full.replace(/^(?:rua|r\.|avenida|av\.?|praça|pça\.|alameda|al\.|travessa|estrada|largo|ladeira|rodovia|via)\s+/i, '');
    let main = label(short, 'Barlow Condensed', 100);
    if (main.width > 570)
        main = label(short, 'Barlow Condensed', Math.max(58, 57000 / main.width));
    const official = label(short === full ? '' : full, 'Barlow', 30);
    const numbers = label(range ? `${range.from} a ${range.to}` : '', 'Barlow', 30);
    const code = String(block ?? '').trim().replace(/^CEP\s*/i, '').replace(/^(\d{5})(\d{3})$/, '$1-$2');
    const cep = label(code ? `CEP ${code}` : '', 'Barlow', 15);
    const w = Math.max(640, main.width + 70, official.width + 70, numbers.width + cep.width + 110);
    const d = blade(w, 300, .3, '#005d98', 0);
    rect(d, 0, 230, w, 70, 0, white);
    put(d, main, 50, (official.width ? 80 : 115) + main.ascent / 2);
    put(d, official, 50, 200);
    put(d, numbers, 50, 280, black);
    put(d, cep, w - 20, 280, black, 'right');
    return d;
}
// City of Sydney drawing 6.2.1, in millimetres. Gill Sans is a local face only.
function sydney({ name, block }) {
    const main = label(abbreviate('sydney', name).name, 'Cabin', 105);
    const numbers = label(String(block ?? '').trim(), 'Cabin', 44);
    for (const run of [main, numbers])
        run.family = `"Gill Sans", ${run.family}`;
    const needed = 282 + Math.max(main.width, numbers.width) + 140;
    const w = [905, 1005, 1105, 1205].find(length => length >= needed) ?? Math.ceil(needed);
    const green = '#253a31';
    const d = blade(w, 240, .24, green, 0);
    rect(d, 239, 0, 1, 240, 0, white);
    const x = 127;
    path(d, 'M0 0L3 8L12 6L6 13L12 20L3 18L0 27L-3 18L-12 20L-6 13L-12 6L-3 8Z', white, 0, x, 37);
    rect(d, x - 9, 65, 18, 18, 9, white);
    rect(d, x - 3, 71, 6, 6, 3, green);
    path(d, 'M-2 80H2L3 90L23 94L4 98L6 110H-6L-4 98L-23 94L-3 90Z', white, 0, x);
    for (let row = 0; row < 3; row++) {
        const count = row === 1 ? 4 : 3;
        for (let i = 0; i < count; i++) {
            const offset = i - (count - 1) / 2;
            rect(d, x + offset * 52 / count - 25 / count, 112 + row * 11 + Math.abs(offset) * 2, 50 / count, 9, 0, white);
        }
    }
    path(d, 'M-6 145H6L3 171Q34 168 43 132L36 138L43 111L51 138L45 132Q41 178 0 183Q-41 178 -45 132L-51 138L-43 111L-36 138L-43 132Q-34 168 -3 171Z', white, 0, x);
    for (let i = -2; i <= 2; i++)
        path(d, 'M-10 8L-2 0H10L2 8Z', white, 0, x + i * 17, 190);
    put(d, main, 282, 142);
    put(d, numbers, 282, 222);
    return d;
}
function wellington({ name, name2 }) {
    const main = label(name, 'Overpass', 35);
    const second = label(name2?.trim() ?? '', 'Overpass', 23);
    const w = Math.max(234, main.width + 55, second.width + 55);
    const d = blade(w, second.width ? 108 : 72, .25, '#133752', 4);
    rect(d, 7, 7, 9, d.height - 14, 1, '#ffc939');
    put(d, main, 28, 52);
    if (second.width) {
        rect(d, 28, 65, w - 44, 1, 0, '#a2c2c8');
        put(d, second, 28, 96, '#ffde74');
    }
    return d;
}
function capeTown({ name }) {
    const main = label(caps(name), 'Barlow Condensed', 46, .062);
    const d = blade(Math.max(204, main.width + 34), 80, .2, '#f8f7ed', 0);
    for (const y of [0, 76])
        rect(d, 0, y, d.width, 4, 0, black);
    center(d, main, 64, black);
    return d;
}
export const americas = {
    boston, philadelphia, santiago, 'washington-dc': washington, seattle, portland,
    'miami-beach': miamiBeach, 'beverly-hills': beverlyHills, 'santa-fe': santaFe, savannah,
    toronto, 'toronto-legacy': torontoLegacy, montreal, vancouver, 'mexico-city': sign => ceramic(sign, true), havana,
    'san-juan': sign => ceramic(sign, false), 'buenos-aires': buenosAires, 'rio-de-janeiro': rio,
    'rio-corner': rioCorner, 'sao-paulo': saoPaulo,
    sydney, wellington, 'cape-town': capeTown,
};
