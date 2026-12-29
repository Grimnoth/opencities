import { center, drawing, frame, path, plate, polygon, put, rect } from './drawing.js';
import { label } from './fonts.js';
const white = '#f7f6ef', black = '#1e2022';
const caps = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
function bolts(d, inset, y) {
    for (const x of [inset, d.width - inset]) {
        rect(d, x - 2, y - 2, 4, 4, 2, '#393938');
        rect(d, x - 1.5, y - 1.6, 3, 2.6, 1.3, '#a9a799');
    }
}
function smallCaps(line, cap) {
    const runs = line.split(' ').flatMap(word => {
        const [first, ...rest] = Array.from(word.normalize('NFC'));
        return [label(first, 'Libre Baskerville', cap), label(rest.join(''), 'Libre Baskerville', cap * .71, .025)];
    });
    const gap = cap * .38;
    const width = runs.reduce((w, r) => w + r.width, 0) + gap * (runs.length / 2 - 1);
    return {
        width,
        draw(d, baseline) {
            let x = (d.width - width) / 2;
            runs.forEach((run, i) => {
                put(d, run, x, baseline, black);
                x += run.width + (i % 2 ? gap : 0);
            });
        },
    };
}
function birmingham({ name, district }) {
    const main = label(caps(name).replace(/ STREET$/, ' ST').replace(/ ROAD$/, ' RD'), 'Libre Baskerville', 27, .045);
    const number = label(caps(district), 'Archivo Narrow', 21);
    const extra = number.width ? number.width + 7 : 0;
    const w = Math.max(192, main.width + 87 + extra);
    const d = drawing(w, 62, .18);
    polygon(d, [[0, 31], [12, 18], [17, 5], [24, 0], [w - 24, 0], [w - 17, 5], [w - 12, 18],
        [w, 31], [w - 12, 44], [w - 17, 57], [w - 24, 62], [24, 62], [17, 57], [12, 44]], '#b5b2a8', true);
    rect(d, 16, 3, w - 32, 55, 11, white);
    rect(d, 20, 7, w - 40, 47, 8, '#b8b6ac', 2);
    bolts(d, 13, 31);
    center(d, main, 44, black, (w - extra) / 2);
    put(d, number, w - 39, 44, '#a52525', 'right');
    return d;
}
function manchester({ name }) {
    const main = label(caps(name), 'Archivo Narrow', 34, .035);
    const w = Math.max(218, main.width + 48), x = w / 2;
    const d = drawing(w, 98, .28);
    const arch = Array.from({ length: 17 }, (_, i) => {
        const t = i / 8 - 1;
        return [x + 74 * t, 22 * t * t];
    });
    polygon(d, [[0, 37], [x - 74, 37], ...arch, [x + 74, 37], [w, 37], [w, 98], [0, 98]], black, true);
    path(d, `M5 42H${x - 69}V25Q${x} -15 ${x + 69} 25V42H${w - 5}V93H5Z`, white);
    // A small gilded worker bee in the crown of the casting.
    path(d, 'M0 9C-15 -6 -20 14 -4 13C-11 25 -1 21 0 15C1 21 11 25 4 13C20 14 15 -6 0 9Z', '#c39b46', 0, x, 12);
    path(d, 'M-3 6Q0 0 3 6L2 8H-2ZM-4 10H4V13H-4ZM-3 15H3L0 20Z', '#55432a', 0, x, 12);
    bolts(d, 12, 67);
    center(d, main, 84, black);
    return d;
}
function glasgow({ name, district }) {
    const lines = caps(name).split(/ (?=STREET$|ROAD$|SQUARE$|LANE$|PLACE$)/).map(s => smallCaps(s, 25));
    const area = label(caps(district), 'Barlow', 11, .075);
    const w = Math.max(165, area.width + 44, ...lines.map(line => line.width + 44));
    const h = 62 + (lines.length - 1) * 34 + (area.width ? 21 : 0);
    const d = plate(w, h, .0028 * h, black, 2);
    rect(d, 6, 6, w - 12, h - 12, 5, white);
    for (const y of [8, h - 8])
        bolts(d, 8, y);
    lines.forEach((line, i) => line.draw(d, 43 + i * 34));
    center(d, area, h - 14, black);
    return d;
}
function leeds({ name }) {
    const main = smallCaps(caps(name).replace(/ STREET$/, ' ST.'), 31);
    const w = Math.max(176, main.width + 80);
    const d = plate(w, 72, .2, white, 1);
    frame(d, 2, '#a9a89f', 1);
    path(d, `M27 10H${w - 27}q0 9 10 9v4h6v26h-6v4q-10 0 -10 9H27q0 -9 -10 -9v-4h-6V23h6v-4q10 0 10 -9Z`, black, 3);
    for (const y of [10, 62])
        bolts(d, 10, y);
    main.draw(d, 51);
    return d;
}
function sheffield({ name }) {
    const main = label(caps(name), 'Tinos', 29, .055);
    const w = Math.max(175, main.width + 65);
    const d = drawing(w, 64, .19);
    polygon(d, [[14, 0], [w - 14, 0], [w - 13, 6], [w - 10, 10], [w - 6, 13], [w, 14], [w, 50], [w - 6, 51],
        [w - 10, 54], [w - 13, 58], [w - 14, 64], [14, 64], [13, 58], [10, 54], [6, 51], [0, 50], [0, 14],
        [6, 13], [10, 10], [13, 6]], '#27262a', true);
    path(d, `M19 6H${w - 19}q3 11 13 13v26q-10 2 -13 13H19Q16 47 6 45V19Q16 17 19 6Z`, '#484340', 1.5);
    bolts(d, 16, 32);
    center(d, main, 47, '#e8ddc3');
    return d;
}
export const britain = { birmingham, manchester, glasgow, leeds, sheffield };
