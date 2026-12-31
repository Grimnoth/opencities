import { arrow } from './america.js';
import { lines } from './americas.js';
import { center, drawing, panel, path, plate, polygon, put, rect } from './drawing.js';
import { label } from './fonts.js';
const white = '#fafaf5';
const caps = (value) => String(value ?? '').trim().toUpperCase();
function arc(x, y, rx, ry, start) {
    return Array.from({ length: 33 }, (_, i) => {
        const angle = start + i * Math.PI / 32;
        return [x + rx * Math.cos(angle), y + ry * Math.sin(angle)];
    });
}
function roundEnd(w, color, border = false) {
    const d = drawing(w, 100, .3);
    const edge = (a) => [[a, a], ...arc(w - 50, 50, 50 - a, 50 - a, -Math.PI / 2), [a, 100 - a]];
    polygon(d, edge(0), color, true);
    if (border) {
        polygon(d, edge(4), white);
        polygon(d, edge(5.5), color);
    }
    return d;
}
function centro({ name, range }) {
    const red = '#981e2b';
    const main = label(caps(name), 'Barlow Condensed', 33);
    const from = label(caps(range?.from), 'Barlow Condensed', 28);
    const to = label(caps(range?.to), 'Barlow Condensed', 28);
    const w = Math.max(285, main.width + 64, from.width + to.width + 92);
    const d = roundEnd(w, '#d1d2ce');
    put(d, main, 16, range ? 47 : 66, red);
    put(d, from, 16, 87, red);
    put(d, to, w - 42, 87, red, 'right');
    return d;
}
function talca({ name, arrow: direction }) {
    const ink = '#103e48';
    const [, kind, street] = /^(CALLE|AVENIDA|AV\.|PASAJE) (.+)$/.exec(caps(name)) ?? ['', 'CALLE', caps(name)];
    const main = label(street, 'Archivo Narrow', 26);
    const type = label(kind, 'Archivo Narrow', 20);
    const end = direction && direction !== 'pedestrian' ? 100 : 50;
    const field = Math.max(155, main.width + 32, type.width + 32);
    const d = roundEnd(field + end, ink, true);
    center(d, type, 40, white, field / 2 + 4);
    center(d, main, 80, white, field / 2 + 4);
    if (direction && direction !== 'pedestrian') {
        rect(d, field + 9, 9, 82, 82, 41, white);
        const both = direction === 'both';
        arrow(d, field + (both ? 16 : 22.8), 50, both ? 'both' : direction === 'right', ink, 1.7);
    }
    return d;
}
function temuco({ name, range, arrow: direction }) {
    const { runs, width } = lines(caps(name), value => label(value, 'Barlow Condensed', 23), 158);
    const from = label(caps(range?.from), 'Barlow Condensed', 23);
    const to = label(caps(range?.to), 'Barlow Condensed', 23);
    const left = direction && direction !== 'pedestrian' ? 114 : 18;
    const w = left + Math.max(176, width, from.width + to.width + 24) + 18;
    const d = plate(w, 112, .32, '#98522c', 7);
    for (const y of [13, 32, 43, 72, 91, 102]) {
        path(d, `M4 ${y}Q${w / 3} ${y - 5} ${w / 2} ${y}T${w - 4} ${y - 1}`, '#743818', 1);
    }
    if (left > 18) {
        const head = direction === 'both' ? 'M14 56L41 33V47' : 'M14 47';
        const tail = direction === 'both' ? 'H41V79Z' : 'H14Z';
        const outline = `${head}H64V33L91 56L64 79V65${tail}`;
        if (direction === 'left')
            path(d, outline, white, 4, 105, 112, -1);
        else
            path(d, outline, white, 4);
    }
    const baseline = (range ? 52 : 67) - (runs.length - 1) * 16;
    runs.forEach((run, i) => put(d, run, w - 18, baseline + 32 * i, white, 'right'));
    put(d, from, left, 101, white);
    put(d, to, w - 18, 101, white, 'right');
    return d;
}
function elGolf({ name, block, arrow: direction }) {
    const green = '#00654a';
    const { runs, width } = lines(caps(name), value => label(value, 'Tinos', 18), 190);
    const number = label(caps(block), 'Tinos', 17);
    const left = direction && direction !== 'pedestrian' ? 112 : 0;
    const w = Math.max(220, width + 36, number.width + 36);
    const d = drawing(left + w, 150, .45);
    const edge = (a) => [
        [left + a, 150 - a], [left + a, 50 + a], ...arc(left + w / 2, 50 + a, w / 3 - a, 50, Math.PI),
        [left + w - a, 50 + a], [left + w - a, 150 - a],
    ];
    polygon(d, edge(0), green, true);
    polygon(d, edge(4), white);
    polygon(d, edge(6), green);
    if (left) {
        panel(d, green, 0, { x: 0, y: 50, width: 100, height: 100 });
        rect(d, 5, 55, 90, 90, 0, white, 2);
        const both = direction === 'both';
        arrow(d, both ? 12 : 19.6, 100, both ? 'both' : direction === 'right', white, 1.9);
    }
    const baseline = (number.width ? 96 : 109) - (runs.length - 1) * 13;
    runs.forEach((run, i) => put(d, run, left + (w - width) / 2, baseline + 26 * i, white));
    center(d, number, 134, white, left + w / 2);
    return d;
}
export const chile = { 'santiago-centro': centro, talca, temuco, 'las-condes-el-golf': elGolf };
