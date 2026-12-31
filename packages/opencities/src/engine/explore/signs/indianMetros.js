import { center, drawing, frame, panel, path, plate, polygon, rect } from './drawing.js';
import { label } from './fonts.js';
function inscriptions(sign, local, urdu = false) {
    const names = [sign.name, sign.name2, urdu ? sign.name3 : undefined]
        .map(s => s?.trim() ?? '').filter(Boolean);
    const rank = (s) => local.test(s) ? 0 : /\p{Script=Arabic}/u.test(s) ? 1 : 2;
    const rows = names.sort((a, b) => rank(a) - rank(b)).map(text => {
        const english = rank(text) === 2;
        return label(english ? text.toUpperCase() : text, 'Barlow Condensed', names.length === 1 ? 30 : english ? 21 : 24, 0, true);
    });
    const width = Math.max(242, ...rows.map(r => r.width + 40));
    const height = rows.reduce((sum, r) => sum + r.ascent + r.descent + 8, 0) + 22;
    function draw(d, top = 0, color = '#fff', rule = false, x = d.width / 2) {
        let y = top + 15;
        rows.forEach((r, i) => {
            if (rule && i)
                rect(d, 12, y - 5, d.width - 24, 2, 0, color);
            center(d, r, y + r.ascent, color, x);
            y += r.ascent + r.descent + 8;
        });
    }
    return { width, height, draw };
}
function bengaluru(sign) {
    const { width, height, draw } = inscriptions(sign, /\p{Script=Kannada}/u);
    const post = 22, top = 76, board = height + 8, w = width + 2 * post + 20, h = top + board + 14;
    const d = drawing(w, h, .95);
    const ink = '#2a2521', ochre = '#e8a92f', c = w / 2;
    // A scrolled pediment over the board: half its outline, mirrored about the middle.
    const half = Math.min(118, w * .36);
    const crown = (inset) => {
        const s = (half - inset) / 118, y = (v) => inset + v * (1 - inset / top);
        const p = (a, b) => `${(a * s).toFixed(1)} ${y(b).toFixed(1)}`;
        return `M${p(-118, top)}Q${p(-112, 56)} ${p(-92, 58)}Q${p(-82, 58)} ${p(-78, 44)}Q${p(-66, 48)} ${p(-56, 32)}Q${p(-34, 2)} ${p(0, 1)}`
            + `Q${p(34, 2)} ${p(56, 32)}Q${p(66, 48)} ${p(78, 44)}Q${p(82, 58)} ${p(92, 58)}Q${p(112, 56)} ${p(118, top)}Z`;
    };
    path(d, crown(0), ink, 0, c);
    path(d, crown(7), ochre, 0, c);
    d.outline.push([[c - half, top], [c - half * .66, 42], [c - half * .3, 8], [c, 1], [c + half * .3, 8], [c + half * .66, 42], [c + half, top]]);
    panel(d, ochre, 2, { x: 0, y: top, width: w, height: board + 14 });
    for (const x of [0, w - post]) {
        rect(d, x, top, post, board + 14, 2, '#b9801c', 1);
        rect(d, x + post / 2 - 3.5, top + 16, 7, board - 20, 3.5, ink);
    }
    rect(d, post + 3, top + 3, w - 2 * post - 6, board - 2, 0, '#6fb3dc');
    rect(d, post + 10, top + 10, w - 2 * post - 20, board - 16, 0, ochre);
    draw(d, top + 5, ink);
    return d;
}
function hyderabad(sign) {
    const { width, height, draw } = inscriptions(sign, /\p{Script=Telugu}/u, true);
    const d = plate(width, height, .45, '#006a47', 9);
    frame(d, 5, '#fff', 3, 5);
    draw(d);
    return d;
}
function chennai(sign) {
    const { width, height, draw } = inscriptions(sign, /\p{Script=Tamil}/u);
    const ward = String(sign.block ?? '').trim(), zone = String(sign.district ?? '').trim();
    const footer = label([ward && `வார்டு ${ward}`, zone && `மண்டலம் ${zone}`]
        .filter(Boolean).join('   '), 'Barlow', 11, 0, true);
    const h = height + 6 + (footer.width ? footer.ascent + footer.descent + 7 : 0);
    const body = Math.max(width, footer.width + 32), tip = h * .33;
    const d = drawing(body + tip, h, .45);
    const blue = '#1c39a3';
    const x = (v) => sign.arrow === 'left' ? d.width - v : v;
    function blade(inset, color) {
        const points = [[inset, inset], [body - inset * .5, inset], [d.width - inset * 1.2, h / 2],
            [body - inset * .5, h - inset], [inset, h - inset]];
        polygon(d, points.map(([a, b]) => [x(a), b]), color, !inset);
    }
    blade(0, blue);
    blade(2, '#fff');
    blade(6, blue);
    draw(d, 3, '#fff', false, x(body / 2));
    if (footer.width) {
        rect(d, Math.min(x(3), x(body - 3)), height, body - 6, h - height - 2, 0, '#fff');
        center(d, footer, height + 4 + footer.ascent, blue, x(body / 2));
    }
    return d;
}
function ahmedabad(sign) {
    const { width, height, draw } = inscriptions(sign, /\p{Script=Gujarati}/u);
    const d = plate(width, height, .35, '#075789', 5);
    frame(d, 4, '#fff', 2, 3);
    draw(d, 0, '#fff', true);
    return d;
}
export const indianMetros = { bengaluru, hyderabad, chennai, ahmedabad };
