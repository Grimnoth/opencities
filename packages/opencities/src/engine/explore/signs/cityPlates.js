// SheetMetalSigns a88446177fbd2036d17bba072ed59fdc7e84c9c9, northAmerica.ts and cityPlates.ts.
// Only the fields present on these maps: no inferred block numbers, arrows or translations.
import { center, drawing, frame, panel, path, plate, put, rect } from './drawing.js';
import { label } from './fonts.js';

const white = '#f9faf6';
const types = {
    STREET: 'ST', AVENUE: 'AVE', ROAD: 'RD', BOULEVARD: 'BLVD', DRIVE: 'DR', LANE: 'LN',
    COURT: 'CT', PLACE: 'PL', CRESCENT: 'CRES', TRAIL: 'TR', PARKWAY: 'PKWY', WAY: 'WAY',
};

export function oakland({ name }) {
    const words = name.trim().split(/\s+/);
    const last = words.at(-1).replace(/\.$/, '').toUpperCase();
    const suffix = words.length > 1 && (types[last] || Object.values(types).includes(last) && last);
    if (suffix) words.pop();
    const main = label(words.join(' '), 'Overpass', 44);
    const type = label(suffix || '', 'Overpass', 17);
    const end = type.width ? type.width + 12 : 0;
    const d = plate(Math.max(222, 82 + main.width + end + 18), 88, .23, white, 3);
    rect(d, 0, 4, d.width, 80, 0, '#007661');
    // A branching silhouette rather than a copy of the city seal.
    path(d, 'M40 64 Q45 54 42 48 L22 38 M46 57 L49 43 L64 33 M45 50 L39 29 M42 44 L29 29 M46 48 L52 27 M48 49 L69 41 M45 53 L19 45', white, 4);
    path(d, 'M16 45 C11 34 21 28 28 29 Q30 19 41 23 Q51 15 58 26 Q71 25 69 35 Q78 42 70 48 L64 40 L55 36 L46 32 L35 34 L25 39 Z', white);
    put(d, main, (82 + d.width - 18 - end) / 2, 62, white, 'center');
    put(d, type, d.width - 18 - type.width / 2, 26, white, 'center');
    return d;
}

export function redwoodCity({ name }) {
    const main = label(name.trim(), 'Barlow Condensed', 35);
    const d = plate(Math.max(230, main.width + 26), 72, .46, '#008274', 3);
    put(d, main, d.width / 2, 52, white, 'center');
    return d;
}

export function bandung({ name }) {
    const street = label(name.trim().toUpperCase(), 'DINish', 29, .03);
    const d = plate(Math.max(236, street.width + 40), 78, .34, '#085437', 6);
    frame(d, 4, '#fff', 2, 3);
    center(d, street, 53);
    return d;
}

export function kualaLumpur({ name, name2, block }) {
    const current = label(name.trim().toUpperCase(), 'Barlow Condensed', 32, .018);
    const postcode = String(block ?? '').trim();
    const post = label(postcode && `POSKOD ${postcode} KUALA LUMPUR`, 'Barlow Condensed', 11, .05);
    const former = label(name2?.trim().toUpperCase() ?? '', 'Barlow Condensed', 16, .025);
    const width = Math.max(240, current.width + 52, former.width + 36);
    const d = drawing(width, 80, .3, 0, former.width ? 44 : 0);
    panel(d, '#14469a', 17);
    rect(d, 3.5, 3.5, width - 7, 73, 14, '#fff', 1.6);
    center(d, current, post.width ? 47 : 56);
    center(d, post, 67, '#f0753a');
    if (former.width) {
        const w = Math.max(width * .45, former.width + 34);
        panel(d, '#fff', 3, { x: (width - w) / 2, y: 86, width: w, height: 38 });
        center(d, former, 113, '#182235');
    }
    return d;
}
