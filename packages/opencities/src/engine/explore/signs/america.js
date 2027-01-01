import { drawing, panel, path, polygon, put, rect } from './drawing.js';
import { label } from './fonts.js';
import { gothic } from './gothic.js';
import { abbreviate, frenchNames, outerRight } from './names.js';
const black = '#191a1c', white = '#f3f3ee', green = '#0c593c';
export function arrow(d, x, y, right, color, scale = 1) {
    const points = right === 'both'
        ? [[0, 0], [13, -7.5], [13, -3], [27, -3], [27, -7.5], [40, 0], [27, 7.5], [27, 3], [13, 3], [13, 7.5]]
        : [[0, -3], [19, -3], [19, -7.5], [32, 0], [19, 7.5], [19, 3], [0, 3]];
    polygon(d, points.map(([a, b]) => [x + (right ? a : 32 - a) * scale, y + b * scale]), color);
}
export function sanFrancisco(sign, chinatown = false) {
    const { name } = abbreviate('san-francisco', sign.name);
    const count = Array.from(name).length;
    const stock = count <= 5 ? .61 : count <= 8 ? .76 : .91;
    const blank = stock * 92 / .15;
    const cap = chinatown ? 57 : 49;
    const run = chinatown ? gothic(name, cap, .96, .14, .19, blank * .81)
        : gothic(name, cap, 1.24, .16, .20, blank * .75);
    const block = gothic(String(sign.block ?? ''), 30, 1.24, .15, .135);
    const pw = block.width + (sign.arrow ? 68 : 28);
    // For exceptional names, extend the metal rather than crush the counters.
    const w = Math.max(blank, run.width + 44, pw * 2 + 1);
    const top = block.width ? 49 : 0;
    const d = drawing(w, 92, .15, top);
    if (top) {
        const right = sign.arrow === 'right';
        const inset = Math.min(.31 * w, .45 * (w - pw));
        const x = !sign.arrow ? (w - pw) / 2 : right ? w - pw - inset : inset;
        panel(d, '#f1f1eb', 3, { x, y: 0, width: pw, height: top });
        rect(d, x + 3.5, 3.5, pw - 7, top - 7, 3, black, 2);
        put(d, block, x + (sign.arrow === 'left' ? 54 : 14), 39.5, black);
        if (sign.arrow)
            arrow(d, right ? x + pw - 46 : x + 14, top / 2, right, black);
    }
    panel(d, white, 3);
    rect(d, 5, top + 5, w - 10, 82, 3, black, 3.3);
    put(d, run, w / 2, top + (92 + cap) / 2, black, 'center');
    return d;
}
export function newYork(sign) {
    return newYorkBlade(sign, '#006b4d');
}
/** `strip` leaves room above the blade, at least `least` wide. */
export function newYorkBlade(sign, background, strip = 0, least = 0) {
    const { name, suffix } = abbreviate('new-york', sign.name);
    const decomposed = name.normalize('NFD');
    const cap = /\p{M}/u.test(decomposed) ? 46 : 54;
    const main = gothic(name, cap, .89, .132 * 54 / cap, .157);
    const small = gothic(suffix, 27, .9, .131, .16);
    const span = main.width + (suffix ? small.width + 10 : 0);
    const w = Math.max(207, span + 38, least);
    const d = drawing(w, 80, .23, strip);
    panel(d, '#e9ebe8', 2);
    rect(d, 0, strip + 6, w, 68, 0, background);
    put(d, main, (w - span) / 2, strip + (decomposed.includes('\u0327') ? 63 : 67));
    put(d, small, (w + span) / 2, strip + 40, '#fff', 'right');
    return d;
}
export function losAngeles(sign) {
    const { name, suffix } = abbreviate('los-angeles', sign.name);
    const right = outerRight(sign);
    const cap = /\p{M}/u.test(name.normalize('NFD')) ? 32 : 36;
    const main = gothic(name, cap, 1.07, .135 * 36 / cap, .13);
    const end = gothic(suffix, 36, 1.04, .135, .12);
    const number = sign.block == null ? '' : [sign.block, sign.suffixDirection].filter(v => v != null).join(' ');
    const block = gothic(number, 22, .99, .135, .15);
    const w = Math.max(236, main.width + end.width + 84, block.width + 48);
    const d = drawing(w, 88, .32);
    polygon(d, [[0, 0], [w, 0], [right ? w - 12 : w, 88], [right ? 0 : 12, 88]], '#1c3690', true);
    path(d, right ? `M4 4H${w - 4.6}L${w - 15.5} 84H4Z` : `M4.6 4H${w - 4}V84H15.5Z`, '#fff', 2);
    const baseline = number ? 47 : 59;
    put(d, main, right ? 15 : 21, baseline);
    put(d, end, w - (right ? 21 : 15), baseline, '#fff', 'right');
    put(d, block, w - (right ? 26 : 15), 79, '#fff', 'right');
    return d;
}
export function historicLA(sign) {
    const { name, suffix } = abbreviate('los-angeles-historic', sign.name);
    const main = gothic(name, 36, 1.03, .16, .13);
    const end = gothic(suffix, 36, .95, .16, .12);
    const number = String(sign.block ?? '').trim().toUpperCase();
    const direction = sign.suffixDirection?.trim().toUpperCase();
    const address = number && direction ? `${number} ${direction}` : number;
    const block = gothic(address.replace(/([NSEW])$/, '$1.'), 24, 1.21, .16, .15);
    const right = outerRight(sign);
    const w = Math.max(198, main.width + end.width + (suffix ? 50 : 24), block.width + 104);
    const d = drawing(w, 56, .2, 0, number ? 34 : 0);
    const edge = [[0, 0], [w, 0], [w, d.height]];
    if (number) {
        // The shotgun's shoulder curves up from the address to the narrower blade.
        const shoulder = w - block.width - 21;
        for (let i = 0; i <= 20; i++) {
            const t = i / 20;
            edge.push([shoulder - 68 * t, 90 - 34 * t * t * (3 - 2 * t)]);
        }
    }
    for (let i = 0; i <= 8; i++) {
        const a = i * Math.PI / 16;
        edge.push([12 - 12 * Math.sin(a), 44 + 12 * Math.cos(a)]);
    }
    polygon(d, right ? edge.reverse().map(([x, y]) => [w - x, y]) : edge, '#12233e', true);
    put(d, main, suffix ? 11 : w / 2, 45, white, suffix ? 'left' : 'center');
    put(d, end, w - 11, 45, white, 'right');
    put(d, block, right ? 11 : w - 11, 81, white, right ? 'left' : 'right');
    return d;
}
export function chicago(sign) {
    const { name, prefix, suffix } = abbreviate('chicago', sign.name);
    const start = gothic(prefix, 20, .94, .14, .16);
    const main = gothic(name, 35, 1, .144, .16);
    const end = gothic(suffix, 18, .98, .143, .16);
    const x = prefix ? start.width + 26 : 15;
    const w = x + main.width + 15 + (suffix ? end.width + 13 : 0);
    const d = drawing(w, 62, .23);
    panel(d, green, 3);
    rect(d, 3.5, 3.5, w - 7, 55, 1, '#fff', 2);
    put(d, start, 14, 48);
    put(d, main, x, 48);
    put(d, end, w - 14, 48, '#fff', 'right');
    return d;
}
function massachusettsStreet(input) {
    const { name, suffix } = abbreviate('boston', input);
    const words = input.normalize('NFC').trim().split(/\s+/);
    if (suffix)
        words.pop();
    const short = suffix === 'AV' ? 'AVE' : suffix;
    // Mixed-case blades keep the spelling supplied; all-capital blades use upper.
    return { name: words.join(' '), upper: name, suffix: short,
        title: short.slice(0, 1) + short.slice(1).toLowerCase() };
}
function disc(d, x, y, r, color) {
    rect(d, x - r, y - r, 2 * r, 2 * r, r, color);
}
function northAndoverSeal(d, x, y) {
    disc(d, x, y, 29, white);
    disc(d, x, y, 27, '#111b35');
    disc(d, x, y, 20, '#b9cdea');
    path(d, 'M-20 0L-13 -11L-4 -7L4 0L12 -4L20 0Z', '#587c4b', 0, x, y);
    path(d, 'M-20 0H20C20 11 11 20 0 20S-20 11 -20 0Z', '#315fb5', 0, x, y);
    path(d, 'M-12 5Q-2 10 10 7Q0 13 -12 5Z', '#e8c545', 0, x, y);
    disc(d, x - 4, y + 4, 2, '#a5372d');
    // Dashes and dots stand in for the ring lettering and stars.
    path(d, 'M-20.5 -11.8A23.7 23.7 0 0 1 20.5 -11.8M19 14.2A23.7 23.7 0 0 1 -19 14.2', '#c9ced6', .8, x, y);
    for (const side of [-1, 1])
        disc(d, x + side * 23.6, y + 1, 1.6, white);
}
export function northAndover(sign) {
    const { name, title } = massachusettsStreet(sign.name);
    const [first = '', ...others] = Array.from(name);
    const initial = gothic(first, 66, 1, .15, .15);
    const rest = gothic(others.join(''), 48, 1.04, .16, .17);
    const end = gothic(title, 36, 1.04, .16, .17);
    const x = 92;
    const restX = x + initial.width + 9;
    const endX = restX + rest.width + (end.width ? 13 : 0);
    const d = drawing(Math.max(264, endX + end.width + 17), 80, .23);
    panel(d, white, 6);
    rect(d, 3.5, 3.5, d.width - 7, 73, 4, '#111b35');
    northAndoverSeal(d, 49, 40);
    // The oversized initial drops below the baseline of the remaining letters.
    put(d, initial, x, 73);
    put(d, rest, restX, 60);
    put(d, end, endX, 55);
    return d;
}
function capitalBlade(input, color, badge) {
    const { upper, suffix } = massachusettsStreet(input);
    const main = gothic(upper, 44, 1, .15, .16);
    const end = gothic(suffix, 23, 1, .16, .17);
    const span = main.width + (end.width ? end.width + 14 : 0);
    const d = drawing(Math.max(232, span + 76), 70, .23);
    panel(d, white, 4);
    rect(d, 2.5, 2.5, d.width - 5, 65, 2, color);
    badge(d);
    const x = 64 + (d.width - 76 - span) / 2;
    put(d, main, x, 57);
    put(d, end, x + span, 57, white, 'right');
    return d;
}
export function melrose(sign) {
    return capitalBlade(sign.name, '#771b27', d => {
        // The city seal reads as a pale medallion from the street.
        disc(d, 32, 35, 24, '#d9d8d2');
        disc(d, 32, 35, 20, '#8f918f');
        disc(d, 32, 35, 18.5, '#d9d8d2');
        disc(d, 32, 35, 11, '#b4b6b2');
    });
}
// Red capital blade from a Hanson Road photo whose town is not identified.
export function massachusettsRed(sign) {
    return capitalBlade(sign.name, '#d52b3e', d => {
        disc(d, 33, 35, 24, white);
        disc(d, 33, 35, 15, '#54c4cc');
        path(d, 'M-8 13L-6 -6Q0 -17 6 -6L8 13Z', '#e8f5f2', 0, 33, 35);
        path(d, 'M0 -7V6M-5 4L0 0L5 3M-5 7H6', '#365b55', 2, 33, 35);
    });
}
// Maroon mixed-case blade from a South St / West St photo, town also unidentified.
export function massachusettsMaroon(sign) {
    const { name, title } = massachusettsStreet(sign.name);
    const [first = '', ...others] = Array.from(name);
    const initial = gothic(first, 42, 1, .145, .15);
    const rest = gothic(others.join(''), 34, 1, .15, .17);
    const end = gothic(title, 34, 1, .15, .17);
    const span = initial.width + (rest.width ? rest.width + 6 : 0) + (end.width ? end.width + 16 : 0);
    const d = drawing(Math.max(206, span + 76), 70, .23);
    panel(d, white, 4);
    rect(d, 2, 2, d.width - 4, 66, 2, '#702832');
    disc(d, 30, 35, 18, '#e1ddd6');
    disc(d, 30, 35, 14, '#8d6b6d');
    disc(d, 30, 35, 12.5, '#e1ddd6');
    path(d, 'M-7 7H7M0 7V-7M-6 -2Q0 -11 6 -2Z', '#76585b', 2, 30, 35);
    const x = 58 + (d.width - 70 - span) / 2;
    put(d, initial, x, 54);
    put(d, rest, x + initial.width + 6, 54);
    put(d, end, x + span, 54, white, 'right');
    return d;
}
export function newOrleans(sign) {
    const { name } = abbreviate('new-orleans', sign.name);
    const french = sign.name2 ?? frenchNames.get(name.toLowerCase())?.name;
    const main = label(name, 'Cinzel', 35, .025);
    const tab = label(french ?? '', 'Libre Baskerville', 13);
    const w = Math.max(264, main.width + 58, tab.width + 152);
    const top = french ? 24 : 0;
    const d = drawing(w, 81, .25, top);
    const enamel = '#f0efec', ink = '#19181e';
    panel(d, enamel, 5, { x: 0, y: 0, width: w, height: d.height });
    rect(d, 5, top + 5, w - 10, 70, 4, ink);
    put(d, main, w / 2, top + 62, enamel, 'center');
    if (french) {
        const width = tab.width + 28, x = (w - width) / 2;
        rect(d, x - 2.5, 3, width + 5, 34, 3, ink);
        rect(d, x, 5.5, width, 29, 2, enamel);
        put(d, tab, w / 2, 27, ink, 'center');
        for (const side of [-1, 1]) {
            const s = side * Math.min(1, (x - 7) / 57);
            const at = (u, v) => `${w / 2 + side * width / 2 + s * u} ${v}`;
            path(d, `M${at(6, 26)}L${at(6, 10)}L${at(18, 20)}L${at(6, 26)}
        M${at(14, 26)}C${at(20, 6)} ${at(37, 8)} ${at(38, 18)}
        C${at(39, 27)} ${at(25, 27)} ${at(26, 19)}Q${at(28, 14)} ${at(32, 19)}
        M${at(34, 13)}C${at(43, 14)} ${at(46, 25)} ${at(54, 20)}
        Q${at(58, 15)} ${at(51, 16)}M${at(37, 17)}Q${at(43, 19)} ${at(44, 26)}`, ink, 2.3);
        }
    }
    return d;
}
// Trace both edges of the iron so the cutout includes the open curls.
function scroll(d, y, right) {
    const flip = (x) => right ? d.width - x : x;
    const bar = [], outer = [], inner = [];
    for (let i = 0; i <= 32; i++) {
        const t = i / 32;
        bar.push([flip(13 + t * 70), y + 13 * Math.sin(Math.PI * t)]);
    }
    for (let i = 0; i <= 64; i++) {
        const a = Math.PI * (.5 + 2.1 * i / 64);
        const r = 7 - 5 * i / 64;
        const point = (t) => [flip(48 + (r + t) * Math.cos(a)), y + 7.5 + (r + t) * Math.sin(a)];
        outer.push(point(1.5));
        inner.push(point(-1.5));
    }
    polygon(d, [...bar, ...bar.slice().reverse().map(([x, y]) => [x, y + 3])], '#1a2b26', true);
    polygon(d, [...outer, ...inner.reverse()], '#1a2b26', true);
}
export function honolulu(sign) {
    const { name, suffix } = abbreviate('honolulu', sign.name);
    const main = gothic(name, 37, 1.09, .135, .14);
    const end = gothic(suffix, 19, 1, .14, .14);
    const number = gothic(String(sign.block ?? '').trim(), 17, 1, .13, .15);
    const span = main.width + (suffix ? end.width + 25 : 0);
    const tab = number.width + (sign.arrow ? 52 : 28);
    const top = number.width ? 27 : 0;
    const w = Math.max(190, span + 50, tab + 50);
    const d = drawing(w, 60, .23, top);
    const enamel = '#006451';
    panel(d, enamel, 10);
    if (top) {
        const x = (w - tab) / 2;
        panel(d, enamel, 9, { x, y: 0, width: tab, height: top + 10 });
        put(d, number, x + (sign.arrow === 'left' ? 38 : 14), 23);
        if (sign.arrow)
            arrow(d, x + (sign.arrow === 'right' ? tab - 30 : 10), 15, sign.arrow === 'right', white, .65);
    }
    put(d, main, (w - span) / 2, top + 49);
    put(d, end, (w + span) / 2, top + 40, white, 'right');
    return d;
}
export function waikiki(sign) {
    const { name, suffix } = abbreviate('waikiki', sign.name);
    const main = label(name, 'Roboto Slab', 28, .018);
    const end = label(suffix, 'Roboto Slab', 13);
    const number = label(String(sign.block ?? ''), 'Roboto Slab', 13);
    const pw = number.width + (sign.arrow ? 40 : 22);
    const w = Math.max(193, main.width + end.width + 49, pw + 20);
    const top = number.width ? 26 : 0, edge = '#e0ebe3';
    const d = drawing(w, 58, .23, top, 16);
    if (top) {
        const right = sign.arrow === 'right', x = right ? w - pw - 7 : 7;
        panel(d, edge, 3, { x, y: 0, width: pw, height: 26 });
        rect(d, x + 2, 2, pw - 4, 22, 2, green);
        put(d, number, x + (sign.arrow === 'left' ? 29 : 11), 20);
        if (sign.arrow)
            arrow(d, x + (right ? pw - 23 : 8), 13, right, '#fff', .45);
    }
    scroll(d, top + 58, false);
    scroll(d, top + 58, true);
    panel(d, edge, 4);
    rect(d, 2.5, top + 2.5, w - 5, 53, 2, green);
    put(d, main, 15, top + 46);
    put(d, end, w - 14, top + 29, '#fff', 'right');
    return d;
}
