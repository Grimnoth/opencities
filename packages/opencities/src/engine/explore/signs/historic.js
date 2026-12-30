import { arrow, newYorkBlade } from './america.js';
import { center, drawing, frame, panel, path, plate as blade, polygon, put, rect } from './drawing.js';
import { label } from './fonts.js';
import { gothic } from './gothic.js';
import { abbreviate } from './names.js';
const white = '#f7f6f0', black = '#1b1c1e';
const kinds = {
    street: 'St', st: 'St', avenue: 'Ave', ave: 'Ave', av: 'Ave', boulevard: 'Blvd', blvd: 'Blvd',
    drive: 'Dr', dr: 'Dr', road: 'Rd', rd: 'Rd', place: 'Pl', pl: 'Pl', court: 'Ct', ct: 'Ct',
    lane: 'Ln', ln: 'Ln', terrace: 'Ter', ter: 'Ter', circle: 'Cir', cir: 'Cir', highway: 'Hwy',
    hwy: 'Hwy', parkway: 'Pkwy', pkwy: 'Pkwy', way: 'Way', loop: 'Loop',
};
const compass = {
    north: 'N', south: 'S', east: 'E', west: 'W',
    northeast: 'NE', northwest: 'NW', southeast: 'SE', southwest: 'SW',
};
const direction = (word = '') => compass[word.toLowerCase()]
    ?? (/^(?:[NS][EW]?|[EW])$/i.test(word) ? word.toUpperCase() : undefined);
/** "Southeast Stark Street" into its quadrant, name, type and trailing direction. */
function parts(input) {
    const words = input.normalize('NFC').trim().split(/\s+/);
    const start = words.length > 2 ? direction(words[0]) : undefined;
    if (start)
        words.shift();
    const end = words.length > 2 ? direction(words.at(-1)) : undefined;
    if (end)
        words.pop();
    const kind = words.length > 1 ? kinds[words.at(-1).toLowerCase().replace(/\.$/, '')] : undefined;
    if (kind)
        words.pop();
    return { start: start ?? '', name: words.join(' '), kind: kind ?? '', end: end ?? '' };
}
// ST01 in the Trust's May 2026 sign standards. The document gives no dimensions.
function presidio(sign) {
    const { start, name, kind, end } = parts(sign.name);
    const main = label([start, name].filter(Boolean).join(' '), 'Overpass', 37, .01);
    const small = label([kind, end].filter(Boolean).join(' '), 'Overpass', 26, .01);
    const span = main.width + (small.width && small.width + 11);
    const d = blade(Math.max(226, span + 44), 74, .23, white, 9);
    frame(d, 4, black, 2, 6);
    const left = (d.width - span) / 2;
    put(d, main, left, 53, black);
    put(d, small, left + span, 53, black, 'right');
    return d;
}
function seattleOlmsted(sign) {
    const { start, name, kind, end } = parts(sign.name);
    const street = name.replace(/^Lake(?= Washington$)/i, 'Lk');
    const main = label([start, street].filter(Boolean).join(' '), 'Overpass', 38);
    const small = label([kind, end || String(sign.district ?? '').toUpperCase()].filter(Boolean).join(' '), 'Overpass', 26);
    const block = label(String(sign.block ?? ''), 'Overpass', 15);
    const span = main.width + (small.width && small.width + 10);
    const w = Math.max(232, span + 42 + (block.width && block.width + 10));
    const d = blade(w, 76, .23, '#6b4428', 3);
    frame(d, 3, white, 1.6, 2);
    const right = w - 20 - (block.width && block.width + 10);
    const left = (20 + right - span) / 2;
    put(d, main, left, 55, white);
    put(d, small, left + span, 55, white, 'right');
    put(d, block, w - 13, 26, white, 'right');
    return d;
}
// A black strip above the brown blade names the district, in photos from Jackson Heights to the Village.
function newYorkHistoric(sign) {
    const name = label(String(sign.name2 ?? '').trim().toUpperCase(), 'Tinos', 11, .06);
    const strip = name.width ? 21 : 0;
    const d = newYorkBlade(sign, '#6e3226', strip, name.width + 24);
    if (strip)
        panel(d, black, 0, { x: 0, y: 0, width: d.width, height: strip });
    center(d, name, 15.5, white);
    return d;
}
// The black blades south of Fulton Street carry the block's numbers above the name.
// Their landmark photographs are not included.
function newYorkDowntown(sign) {
    const { name, suffix } = abbreviate('new-york', sign.name);
    const main = gothic(name, 44, .9, .135, .157);
    const small = gothic(suffix, 22, .9, .135, .16);
    const { from = '', to = '' } = sign.range ?? { from: sign.block ?? '' };
    const numbers = label([from, to].filter(v => v !== '').join('-'), 'Overpass', 13, .02);
    const second = label(String(sign.name2 ?? '').trim().toUpperCase(), 'Overpass', 11, .05);
    const span = main.width + (suffix ? small.width + 9 : 0);
    const low = second.width ? 19 : 0;
    const w = Math.max(230, span + 40, second.width + 40);
    const d = blade(w, 92 + low, .27 * (92 + low) / 92, black, 3);
    frame(d, 4, white, 1.3, 2);
    const top = numbers.width ? 78 : 68;
    if (numbers.width) {
        const right = sign.arrow !== 'left';
        const wide = numbers.width + (sign.arrow ? 28 : 0);
        put(d, numbers, (w - wide) / 2 + (sign.arrow && !right ? 28 : 0), 26, white);
        if (sign.arrow)
            arrow(d, right ? (w + wide) / 2 - 20 : (w - wide) / 2, 19.5, right, white, .62);
    }
    put(d, main, (w - span) / 2, top, white);
    put(d, small, (w + span) / 2, top - 22, white, 'right');
    center(d, second, 103, white);
    return d;
}
const lamp = 'M0 0V-17M-7 0H7M-8 -13H8M-8 -13V-17M8 -13V-17M-11 -22A3 4 0 1 0 -5 -22A3 4 0 1 0 -11 -22M5 -22A3 4 0 1 0 11 -22A3 4 0 1 0 5 -22M-3.5 -25A3.5 4.5 0 1 0 3.5 -25A3.5 4.5 0 1 0 -3.5 -25';
const column = 'M-9 0H9M-9 -22H9M-7 -19H7M-4 -3V-17M0 -3V-17M4 -3V-17M-6 -2H6';
const houses = 'M-15 0V-11L-9 -17L-3 -11V0M-3 0V-15L4 -23L11 -15V0M-17 0H15M-11 0V-6H-7V0M2 0V-7H6V0M2 -12H6';
const viaduct = 'M-20 -14H20M-20 -11H20M-16 0V-11M-6 0V-11M6 0V-11M16 0V-11M-16 -6Q-11 -13 -6 -6M-6 -6Q0 -13 6 -6M6 -6Q11 -13 16 -6';
const flower = 'M0 0V-13M0 -4Q-7 -4 -8 -10Q-1 -10 0 -4M0 -4Q7 -4 8 -10Q1 -10 0 -4M0 -13Q-7 -15 -4 -22L0 -18L4 -22Q7 -15 0 -13';
const wheel = 'M-9 -10A9 9 0 1 0 9 -10A9 9 0 1 0 -9 -10M-9 -10H9M0 -19V-1M-6.4 -16.4L6.4 -3.6M6.4 -16.4L-6.4 -3.6';
const looks = {
    'alphabet district': { words: 'ALPHABET DISTRICT', color: '#2467b4', art: houses, small: 'PLATTED 1865 · NATIONAL REGISTER 2000', split: true },
    'east portland': { words: 'HISTORIC DISTRICT', color: black, art: lamp, stripe: '#c8322b', split: true },
    irvington: { words: 'HISTORIC IRVINGTON', color: black, art: flower, sans: true, split: true },
    mississippi: { words: 'HISTORIC MISSISSIPPI', color: '#303236', art: wheel },
    'multnomah village': { words: 'HISTORIC MULTNOMAH VILLAGE', color: '#23509b', art: viaduct },
    "sullivan's gulch": { words: 'HISTORIC SULLIVAN’S GULCH', color: '#5d3b26', art: column },
    'skidmore-old town': { words: 'SKIDMORE-OLD TOWN HISTORIC DISTRICT', color: black, art: column, whole: true, sans: true },
    yamhill: { words: 'YAMHILL HISTORIC DISTRICT', color: black, art: flower, whole: true, sans: true },
};
const lookOf = (name) => {
    const id = name.toLowerCase().replaceAll('’', "'").replace(/^historic /, '').replace(/ historic district$/, '');
    return looks[id] ?? { words: name.toUpperCase(), color: black, art: '' };
};
/** Square shoulders with a small arch in the middle. */
function crown(width, foot, inset) {
    const shoulder = 22, r = 27 - inset, cx = width / 2, l = inset, t = shoulder + inset;
    const out = [[l, foot]];
    for (let i = 0; i <= 4; i++) {
        const a = Math.PI + i / 4 * Math.PI / 2;
        out.push([l + 9 + 9 * Math.cos(a), t + 9 + 9 * Math.sin(a)]);
    }
    for (let i = 0; i <= 14; i++) {
        const a = Math.PI + i / 14 * Math.PI;
        out.push([cx + (r + 4) * Math.cos(a), t + (t - inset) * Math.sin(a)]);
    }
    for (let i = 0; i <= 4; i++) {
        const a = -Math.PI / 2 + i / 4 * Math.PI / 2;
        out.push([width - l - 9 + 9 * Math.cos(a), t + 9 + 9 * Math.sin(a)]);
    }
    out.push([width - l, foot]);
    return out;
}
const line = (points) => 'M' + points.map(([x, y]) => `${+x.toFixed(2)} ${+y.toFixed(2)}`).join('L');
function portlandHistoric(sign) {
    const look = lookOf(String(sign.name2 ?? '').trim() || 'Historic District');
    const { words } = look;
    const { start, name, kind, end } = parts(sign.name);
    const quadrant = start || end || String(sign.district ?? '').toUpperCase();
    const ordinal = /^(\d+)(st|nd|rd|th)$/i.exec(name);
    const main = gothic([quadrant, (ordinal?.[1] ?? name).toUpperCase()].filter(Boolean).join(' '), 40, .86, .135, .17);
    const raised = gothic(ordinal?.[2].toUpperCase() ?? '', 18, .9, .15, .16);
    const type = kind === 'Ave' ? 'AV' : kind.toUpperCase();
    const suffix = gothic(type, look.whole ? 40 : 24, .86, .14, .17);
    const face = look.sans ? 'Cabin' : 'Libre Baskerville';
    const text = (value) => label(value, face, look.words.length > 26 ? 10.5 : 13, .05);
    const [first, ...rest] = words.split(' ');
    const gap = 62, left = text(look.split ? first : words), right = text(look.split ? rest.join(' ') : '');
    const span = main.width + (raised.width && raised.width + 4) + (suffix.width && suffix.width + 15);
    const w = Math.max(258, span + 34, look.split ? gap + 2 * Math.max(left.width, right.width) + 30 : left.width + 34);
    const top = 58, d = drawing(w, 66, .21, top);
    polygon(d, crown(w, top, 0), look.color, true);
    path(d, line(crown(w, top - (look.stripe ? 5 : 0), 2.5)), white, 1.2);
    const base = look.small ? 45 : 50;
    if (look.split) {
        const side = (w - gap) / 2;
        put(d, left, 14 + (side - 14) / 2, base, white, 'center');
        put(d, right, w - 14 - (side - 14) / 2, base, white, 'center');
    }
    else
        center(d, left, base, white);
    if (look.small)
        center(d, label(look.small, 'Libre Baskerville', 5.2, .06), 54, white);
    if (look.stripe)
        rect(d, 0, top - 5, w, 5, 0, look.stripe);
    const block = label(String(sign.block ?? ''), 'Cabin', 11);
    const showBlock = block.width > 0;
    const scale = look.split ? 1.45 : showBlock ? .72 : .95;
    if (look.art)
        path(d, look.art, white, 1.3, w / 2, look.split ? 46 : showBlock ? 20 : 30, scale);
    if (showBlock)
        center(d, block, 33, white);
    panel(d, look.whole ? look.color : '#00694f', 2, { x: 0, y: top, width: w, height: 66 });
    if (look.whole)
        rect(d, 3, top + 1, w - 6, 1.2, 0, white);
    else
        rect(d, 0, top, w, 1.2, 0, white);
    const x = (w - span) / 2;
    put(d, main, x, top + 53);
    put(d, raised, x + main.width + 4, top + 31);
    put(d, suffix, x + span, top + 53, white, 'right');
    return d;
}
const ordinals = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth'];
function portlandChinatown(sign) {
    const { start, name: plain, kind } = parts(sign.name);
    // The photographed sign spells its number out.
    const name = ordinals[Number(/^(\d+)(?:st|nd|rd|th)$/i.exec(plain)?.[1]) - 1] ?? plain;
    const main = gothic([start || String(sign.district ?? '').toUpperCase(), name.toUpperCase()].filter(Boolean).join(' '), 38, .86, .115, .18);
    const suffix = gothic(kind.toUpperCase(), 38, .86, .115, .18);
    const han = label(String(sign.name2 ?? '').trim(), 'Chinese', 22, .3);
    han.family = '"Kaiti TC", "STKaiti", "DFKai-SB", "Noto Serif CJK TC", serif';
    const block = label(String(sign.block ?? ''), 'Libre Baskerville', 10);
    const span = main.width + (suffix.width && suffix.width + 20);
    const w = Math.max(262, span + 34, han.width + 40);
    const top = 58, d = drawing(w, 66, .21, top);
    polygon(d, crown(w, top, 0), '#cf2f26', true);
    path(d, line(crown(w, top, 2.5)), '#f0b63c', 1.4);
    center(d, han, 52, '#f5c344');
    center(d, block, 22, '#f5c344');
    panel(d, '#23282d', 2, { x: 0, y: top, width: w, height: 66 });
    const x = (w - span) / 2;
    put(d, main, x, top + 52, white);
    put(d, suffix, x + span, top + 52, white, 'right');
    return d;
}
export const districts = {
    presidio, 'seattle-olmsted': seattleOlmsted, 'new-york-historic': newYorkHistoric,
    'new-york-downtown': newYorkDowntown, 'portland-historic': portlandHistoric,
    'portland-chinatown': portlandChinatown,
};
