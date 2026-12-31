import { center, drawing, frame, path, plate, polygon, put, rect } from './drawing.js';
import { label } from './fonts.js';
const white = '#fff';
function language(text) {
    if (/\p{Script=Devanagari}/u.test(text))
        return 0;
    if (/\p{Script=Gurmukhi}/u.test(text))
        return 2;
    if (/\p{Script=Arabic}/u.test(text))
        return 3;
    return 1;
}
function delhi(sign) {
    const names = [sign.name, sign.name2, sign.name3, sign.name4].map(s => s?.trim() ?? '').filter(Boolean)
        .sort((a, b) => language(a) - language(b));
    const rows = names.map(text => label(text.toUpperCase(), 'Barlow Condensed', names.length === 1 ? 28 : 18, 0, true));
    const code = String(sign.block ?? '').trim();
    const pin = label(code ? `Pin code: ${code}` : '', 'Barlow', 9);
    const content = rows.reduce((height, r) => height + r.ascent + r.descent + 5, 0);
    const h = Math.max(132, 48 + content + (code ? 17 : 0));
    const w = Math.max(288, h * 1.52, pin.width + 116, ...rows.map(r => r.width + 116));
    const d = drawing(w, h, .6);
    const right = sign.arrow === 'right';
    const x = (v) => right ? w - v : v;
    // Keep the rear edge, municipal mark and inscriptions together when reversing the blade.
    function blade(inset, color) {
        const points = [[inset * 1.35, h / 2], [90 + inset * .45, inset], [w - inset, inset],
            [w - inset, h - inset], [90 + inset * .45, h - inset]];
        polygon(d, points.map(([a, b]) => [x(a), b]), color, !inset);
    }
    blade(0, '#a9adb0');
    blade(2, white);
    blade(6, '#007150');
    path(d, 'M-5 11H5L3 8V-13H-3V8ZM-4 -13A14 14 0 0 0 -9 10L-4 5ZM4 -13A14 14 0 0 1 9 10L4 5Z', white, 0, x(w - 28), 26);
    const align = right ? 'left' : 'right';
    let y = 42 + (h - 48 - content - (code ? 17 : 0)) / 2;
    for (const r of rows) {
        put(d, r, x(w - 14), y + r.ascent, white, align);
        y += r.ascent + r.descent + 5;
    }
    put(d, pin, x(w - 14), h - 14, white, align);
    return d;
}
function kolkata(sign) {
    const names = [sign.name.trim(), sign.name2?.trim() ?? ''].filter(Boolean);
    if (/\p{Script=Bengali}/u.test(names[1] ?? ''))
        names.reverse();
    const red = '#c53928', ink = '#18283b';
    const rows = names.map(text => /\p{Script=Bengali}/u.test(text)
        ? { run: label(text, 'Bengali', 25), color: red }
        : { run: label(text.toUpperCase(), 'Barlow Condensed', 27), color: ink });
    const footer = label('THE KOLKATA MUNICIPAL CORPORATION', 'Barlow Condensed', 10, .025);
    const w = Math.max(267, footer.width + 54, ...rows.map(r => r.run.width + 32));
    const d = plate(w, 160, .45, '#ffc33d', 9);
    frame(d, 3, red, 5, 7);
    const y = rows.length === 2 ? 65 : 96;
    const x = (v) => sign.arrow === 'left' ? w - v : v;
    polygon(d, [[x(14), y - 4], [x(w - 42), y - 4], [x(w - 42), y - 12], [x(w - 14), y],
        [x(w - 42), y + 12], [x(w - 42), y + 4], [x(14), y + 4]], red);
    rows.forEach(({ run, color }, i) => {
        const mid = rows.length === 1 ? 47 : i ? 101 : 33;
        center(d, run, mid + (run.ascent - run.descent) / 2, color);
    });
    const seal = (w - footer.width - 26) / 2;
    rect(d, seal, 127, 19, 22, 0, ink, 1);
    rect(d, seal + 2, 129, 15, 18, 0, ink, .7);
    path(d, 'M0 -7Q-6 -2 -1 0Q-4 -1 -4 -4Q-7 2 0 3Q6 2 4 -4Q4 -1 2 -1Q3 -4 0 -7ZM-5 4H5V5H-5ZM-6 6H6V7H-6Z', ink, 0, seal + 9.5, 138);
    put(d, footer, seal + 26, 143, ink);
    return d;
}
export const india = { 'new-delhi': delhi, kolkata };
