import { label } from './fonts.js';
// Advances are in cap heights. Move the stroke centres, never stretch the pen.
const widths = {
    A: .68, B: .55, C: .54, D: .55, E: .48, F: .47, G: .56, H: .55, I: .14, J: .5, K: .57,
    L: .47, M: .68, N: .56, O: .57, P: .53, Q: .59, R: .56, S: .54, T: .5, U: .54, V: .63,
    W: .82, X: .61, Y: .64, Z: .52, 0: .55, 1: .28, 2: .53, 3: .53, 4: .58, 5: .53, 6: .53,
    7: .51, 8: .53, 9: .53, ' ': .32, "'": .14, '-': .32, '.': .14, '/': .42,
    a: .48, b: .49, c: .45, d: .49, e: .48, f: .33, g: .49, h: .47, i: .13, j: .26,
    k: .47, l: .13, m: .74, n: .47, o: .48, p: .49, q: .49, r: .33, s: .44, t: .33,
    u: .47, v: .49, w: .69, x: .48, y: .49, z: .43,
};
const sides = {
    A: .45, V: .44, W: .55, Y: .45, T: .48, L: .62, O: .85, C: .85, Q: .9, G: .85, 0: .9,
    J: .78, X: .6, K: .75, S: .85, v: .6, w: .7, y: .6, r: .8, t: .75, f: .72,
};
const marks = '\u0300\u0301\u0302\u0303\u0304\u0306\u0307\u0308\u030a\u030c\u0327';
function letters(value) {
    const chars = [];
    for (let ch of value.normalize('NFD')) {
        if (marks.includes(ch) && chars.length && !chars.at(-1).mark) {
            chars.at(-1).mark = ch;
            continue;
        }
        if ('’‘ʻ'.includes(ch))
            ch = "'";
        if (!(ch in widths))
            return;
        chars.push({ ch, mark: '' });
    }
    return chars;
}
function span(ch, k, s) {
    if ("I'il.".includes(ch))
        return s;
    if (ch === ' ')
        return widths[ch] * k;
    const min = 'Wwm'.includes(ch) ? 5 : ch === 'M' ? 4.5 : '1j-rtf'.includes(ch) ? 1.9 :
        'EFLT'.includes(ch) ? 2.5 : 2.95;
    return Math.max(min * s, widths[ch] * k);
}
function layout(chars, k, s, gap) {
    let width = 0;
    const positions = chars.map(({ ch, mark }, i) => {
        if (i) {
            // Optical side bearings stay put when extra tracking fills a stock blank.
            const bearing = ((sides[chars[i - 1].ch] ?? 1) + (sides[ch] ?? 1)) / 2;
            width += gap - Math.min(gap, .16) * (1 - bearing);
        }
        const x = width;
        const w = Math.max(span(ch, k, s), mark ? .32 : 0);
        width += w;
        return { ch, mark, w, x };
    });
    return { width, positions };
}
const p = (...args) => args.map(v => typeof v === 'number' ? +v.toFixed(4) : v).join(' ');
function arc(x, y, u, v, vertical = false) {
    const q = .552285;
    return vertical ? p('C', x, y + (v - y) * q, u - (u - x) * q, v, u, v)
        : p('C', x + (u - x) * q, y, u, v - (v - y) * q, u, v);
}
function accent(mark, c, y) {
    const a = Math.min(.13, c - .04);
    switch (mark) {
        case '\u0300': return p('M', c - a, y - .175, 'l', a * 1.3, .105);
        case '\u0301': return p('M', c + a, y - .175, 'l', -a * 1.3, .105);
        case '\u0302': return p('M', c - a, y - .08, 'l', a, -.1, a, .1);
        case '\u0303': return p('M', c - a, y - .1, 'c', a * .6, -.15, a * 1.4, .08, a * 2, -.07);
        case '\u0304': return p('M', c - a, y - .13, 'h', 2 * a);
        case '\u0306': return p('M', c - a, y - .18, 'q', a, .18, 2 * a, 0);
        case '\u0307': return p('M', c, y - .19, 'v', .11);
        case '\u0308': return p('M', c - a * .8, y - .19, 'v', .11, 'M', c + a * .8, y - .19, 'v', .11);
        case '\u030a': return p('M', c - .064, y - .14, 'a .064 .064 0 1 1 .128 0 a .064 .064 0 1 1 -.128 0');
        case '\u030c': return p('M', c - a, y - .18, 'l', a, .1, a, -.1);
        case '\u0327': return p('M', c, .98, 'q .12 .18 -.07 .18');
        default: return '';
    }
}
function glyph(ch, w, s, mark) {
    const l = s / 2, r = w - l, t = l, b = 1 - l, c = w / 2, rx = c - l;
    const ry = Math.min(.31, .19 + rx * .37);
    const oval = (a, z, h) => p('M', c, a) + arc(c, a, r, a + h) + p('V', z - h) + arc(r, z - h, c, z, true) +
        arc(c, z, l, z - h) + p('V', a + h) + arc(l, a + h, c, a, true) + 'Z';
    const bowl = (a, z, x) => {
        const h = (z - a) / 2, cx = x - Math.min(h, rx * .94);
        return p('M', l, a, 'H', cx) + arc(cx, a, x, a + h) + arc(x, a + h, cx, z, true) + p('H', l);
    };
    const open = (a, z, h) => p('M', r, a + h + .025, 'V', a + h) + arc(r, a + h, c, a, true) + arc(c, a, l, a + h) +
        p('V', z - h) + arc(l, z - h, c, z, true) + arc(c, z, r, z - h);
    // Diagonals run past the blank and are trimmed at the cap and base lines.
    const line = (x, y, u, v) => p('M', x, y, 'L', u + (u - x) * .24, v + (v - y) * .24);
    const vee = (a, z) => p('M', l - rx * .14, a + (a - z) * .14, 'L', c, z, 'L', r + rx * .14, a + (a - z) * .14);
    const doubleV = (a) => p('M', l - rx * .06, a - .1, 'L', l + rx * .52, 1.02, 'L', c, a - .01, 'L', r - rx * .52, 1.02, 'L', r + rx * .06, a - .1);
    const cross = (a) => line(c, (a + 1) / 2, l, a) + line(c, (a + 1) / 2, r, 1) +
        line(c, (a + 1) / 2, r, a) + line(c, (a + 1) / 2, l, 1);
    const snake = (a) => {
        const y = (v) => a + (1 - a) * v;
        return p('M', r - .012, y(.29), 'C', r - .012, y(.14), c + rx * .52, a + t, c, a + t) +
            arc(c, a + t, l + .008, y(.27)) +
            p('C', l + .008, y(.405), c - rx * .49, y(.433), c, y(.49), 'C', c + rx * .55, y(.554), r, y(.586), r, y(.73)) +
            arc(r, y(.73), c, b, true) + arc(c, b, l, y(.69));
    };
    const stem = p('M', l, 0, 'V', 1), right = p('M', r, 0, 'V', 1);
    const a = .28, u = a + t, h = Math.min(.21, rx + .05), desc = 1.245;
    const arch = (x, end) => p('M', x, u + h) + arc(x, u + h, (x + end) / 2, u, true) + arc((x + end) / 2, u, end, u + h) + p('V', 1);
    const hook = (end) => p('M', r, end, 'V', desc - l - h) +
        arc(r, desc - l - h, c, desc - l, true) + arc(c, desc - l, l, desc - l - h * .65);
    const body = () => {
        switch (ch) {
            case 'A': return vee(1, 0) + p('M', c - rx * .71, .71, 'H', c + rx * .71);
            case 'B': return stem + bowl(t, .475, r - .028) + bowl(.475, b, r);
            case 'C': return open(t, b, ry) + p('V', b - ry - .025);
            case 'D': {
                const e = Math.min(rx * 1.28, ry * 1.12);
                return stem + p('M', l, t, 'H', r - e) + arc(r - e, t, r, t + e) + p('V', b - e) + arc(r, b - e, r - e, b, true) + p('H', l);
            }
            case 'E':
            case 'F': return stem + p('M', l, t, 'H', w, 'M', l, .49, 'H', w * .88) + (ch === 'E' ? p('M', l, b, 'H', w) : '');
            case 'G': return open(t, b, ry) + p('V', .565, 'H', c - rx * .09);
            case 'H': return stem + right + p('M', l, .5, 'H', r);
            case 'I':
            case 'l': return p('M', c, 0, 'V', 1);
            case 'J': return p('M', r, 0, 'V', b - ry) + arc(r, b - ry, c, b, true) + arc(c, b, l, b - ry) + p('V', .61);
            case 'K': return stem + line(l, .622, r, 0) + line(l + rx * .62, .43, r, 1);
            case 'L': return p('M', l, 0, 'V', b, 'H', w);
            case 'M': return stem + right + p('M', l, -.025, 'L', c, .71, 'L', r, -.025);
            case 'N': return stem + right + p('M', l, -.015, 'L', r, 1.015);
            case 'O':
            case '0': return oval(t, b, ry);
            case 'P': return stem + bowl(t, .56, r);
            case 'Q': return oval(t, b, ry) + line(c + rx * .04, .68, r, 1);
            case 'R': return stem + bowl(t, .53, r - .008) + line(c, .525, r, 1);
            case 'S': return snake(0);
            case 'T': return p('M', c, t, 'V', 1, 'M', 0, t, 'H', w);
            case 'U': return p('M', l, 0, 'V', b - ry) + arc(l, b - ry, c, b, true) + arc(c, b, r, b - ry) + p('V', 0);
            case 'V': return vee(0, 1);
            case 'W': return doubleV(0);
            case 'X': return cross(0);
            case 'Y': return vee(0, .55) + p('M', c, .53, 'V', 1);
            case 'Z':
            case 'z': return p('M', 0, ch === 'Z' ? t : u, 'H', r - .012, 'L', l + .012, b, 'H', w);
            case '1': return right + p('M', r, .055, 'L', .016, .215);
            case '2': return p('M', l, .315) + arc(l, .315, c, t, true) + arc(c, t, r, .29) +
                p('C', r, .51, l, .635, l, b, 'H', w);
            case '3': return p('M', l, .28) + arc(l, .28, c, t, true) + arc(c, t, r - .012, .269) +
                arc(r - .012, .269, c, .48, true) + p('H', c - rx * .28, 'M', c, .48) + arc(c, .48, r, .705) +
                arc(r, .705, c, b, true) + arc(c, b, l, .695);
            case '4': return p('M', r - rx * .42, 1, 'V', 0, 'L', l * .82, .7, 'H', w);
            case '5': return p('M', w - .018, t, 'H', l + .038, 'L', l + .012, .475, 'Q', c - rx * .47, .4, c, .4) +
                arc(c, .4, r, .64) + p('V', .7) + arc(r, .7, c, b, true) + arc(c, b, l, .714);
            case '6': return p('M', r, .28) + arc(r, .28, c, t, true) + arc(c, t, l, .4) + p('V', .69) + oval(.45, b, .22);
            case '7': return p('M', 0, t, 'H', r - .028, 'L', l + rx * .32, 1.1);
            case '8': return oval(t, .47, (.47 - t) / 2) + oval(.47, b, (b - .47) / 2);
            case '9': return p('M', l, .72) + arc(l, .72, c, b, true) + arc(c, b, r, .6) + p('V', .31) + oval(t, .55, .22);
            case 'a': return p('M', l + .014, u + .16) + arc(l + .014, u + .16, c, u, true) + arc(c, u, r, u + .18) +
                p('V', 1, 'M', r, .6, 'L', c, .61) + arc(c, .61, l, .775) + arc(l, .775, c, b, true) + arc(c, b, r, .76);
            case 'b': return stem + oval(u, b, h);
            case 'c': return open(u, b, h) + p('V', b - h - .025);
            case 'd': return right + oval(u, b, h);
            case 'e': return p('M', r, b - h * .85) + arc(r, b - h * .85, c, b, true) + arc(c, b, l, b - h) + p('V', u + h) +
                arc(l, u + h, c, u, true) + arc(c, u, r, u + h) + p('V', .638, 'H', l);
            case 'f': return p('M', l + .04, 1, 'V', .24) + arc(l + .04, .24, w - .015, t, true) + p('M', 0, u, 'H', w);
            case 'g': return oval(u, b, h) + hook(a);
            case 'h': return stem + arch(l, r);
            case 'i': return p('M', c, a, 'V', 1) + (mark ? '' : p('M', c, 0, 'V', s));
            case 'j': return p('M', r, a, 'V', desc - l - .15) + arc(r, desc - l - .15, .02, desc - l, true) + p('M', r, 0, 'V', s);
            case 'k': return stem + p('M', l, .725, 'L', r, a + .025) + line(c - rx * .19, .55, r, 1);
            case 'm': return p('M', l, a, 'V', 1) + arch(l, c) + arch(c, r);
            case 'n': return p('M', l, a, 'V', 1) + arch(l, r);
            case 'o': return oval(u, b, h);
            case 'p': return p('M', l, a, 'V', desc) + oval(u, b, h);
            case 'q': return p('M', r, a, 'V', desc) + oval(u, b, h);
            case 'r': return p('M', l, a, 'V', 1, 'M', l, .61) + arc(l, .61, w, u, true);
            case 's': return snake(a);
            case 't': return p('M', l + .042, .075, 'V', b - .165) + arc(l + .042, b - .165, w, b, true) + p('M', 0, u, 'H', w);
            case 'u': return p('M', l, a, 'V', b - h) + arc(l, b - h, c, b, true) + arc(c, b, r, b - h) + p('V', a, 'M', r, .7, 'V', 1);
            case 'v': return vee(a, 1);
            case 'w': return doubleV(a);
            case 'x': return cross(a);
            case 'y': return p('M', l - rx * .1, a - .06, 'L', c, .982, 'M', r + rx * .08, a - .06, 'L', c, .982, 'Q', c - rx * .32, desc - l, .01, desc - l);
            case '-': return p('M', 0, .55, 'H', w);
            case "'": return p('M', c, 0, 'V', .28);
            case '.': return p('M', c, 1 - s, 'V', 1);
            case '/': return line(l, 1, r, 0);
            case ' ': return '';
            default: throw new Error(`No centre line for ${ch}`);
        }
    };
    return { d: body(), top: 'vwxyz'.includes(ch) ? a : 0,
        bottom: 'gjpqy'.includes(ch) ? desc : 1, accent: accent(mark, c, /[a-z]/.test(ch) ? a : 0) };
}
export function gothic(text, cap, k, stroke, gap, room) {
    const chars = letters(text);
    if (!chars) {
        // Allow room for full ems above and below the Latin baseline.
        const full = /[^\p{Script=Latin}\p{Script=Cyrillic}\p{ASCII}]/u.test(text);
        return { ...label(text, 'Overpass', full ? cap * .7 : cap), rise: full ? cap * .14 : 0 };
    }
    const at = (width, space) => layout(chars, width, stroke, space);
    if (room !== undefined) {
        const limit = room / cap;
        while (k > .78 && at(k, gap).width > limit)
            k = Math.max(.78, k - .02);
        while (gap < .34 && at(k, gap + .005).width <= limit)
            gap += .005;
    }
    const { width, positions } = at(k, gap);
    const glyphs = positions.map(g => ({ ...g, ...glyph(g.ch, g.w, stroke, g.mark) }));
    return { kind: 'strokes', width: width * cap, cap, stroke, glyphs };
}
