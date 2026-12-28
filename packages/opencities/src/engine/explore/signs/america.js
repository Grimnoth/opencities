import { drawing, panel, path, polygon, put, rect } from './drawing.js';
import { label } from './fonts.js';
import { gothic } from './gothic.js';
import { abbreviate, frenchNames, outerRight } from './names.js';
const black = '#191a1c', white = '#f3f3ee', green = '#0c593c';
function arrow(d, x, y, right, color, scale = 1) {
    const points = [[0, -3], [19, -3], [19, -7.5], [32, 0], [19, 7.5], [19, 3], [0, 3]];
    polygon(d, points.map(([a, b]) => [x + (right ? a : 32 - a) * scale, y + b * scale]), color);
}
export function sanFrancisco(sign) {
    const { name } = abbreviate('san-francisco', sign.name);
    const count = Array.from(name).length;
    const stock = count <= 5 ? .61 : count <= 8 ? .76 : .91;
    const blank = stock * 92 / .15;
    const cap = 49;
    const run = gothic(name, cap, 1.24, .16, .20, blank * .75);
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
export function newOrleans(sign) {
    const { name } = abbreviate('new-orleans', sign.name);
    const french = sign.name2 ?? frenchNames.get(name.toLowerCase())?.name;
    const main = label(name, 'Tinos', 41, .014);
    const tab = label(french ?? '', 'Tinos', 15);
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
export function waikiki(sign) {
    const { name, suffix } = abbreviate('waikiki', sign.name);
    const main = label(name, 'Libre Baskerville', 32, .018);
    const end = label(suffix, 'Libre Baskerville', 13);
    const number = label(String(sign.block ?? ''), 'Libre Baskerville', 13);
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
