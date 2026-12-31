import { drawing, panel, polygon, put, rect } from './drawing.js';
import { label } from './fonts.js';
import { abbreviate, outerRight } from './names.js';
export function generic({ name, name2, green }) {
    const line = (text, cap) => label(text, 'Overpass', cap, 0, true);
    let main = line(name, name2 ? 34 : 41), lower = name2 ? line(name2, 26) : undefined;
    // At 384 pixels, give a long dedication two lines before reducing the type size.
    if (!lower && main.width > 880) {
        const gaps = [...name.matchAll(/ /g)].map(m => m.index);
        const split = gaps.sort((a, b) => Math.abs(a - name.length / 2) - Math.abs(b - name.length / 2))[0];
        if (split) {
            main = line(name.slice(0, split), 34);
            lower = line(name.slice(split + 1), 34);
        }
    }
    const h = lower ? 144 : 96, w = Math.min(1152, Math.max(288, main.width + 56, (lower?.width ?? 0) + 56));
    const d = drawing(w, h, lower ? .3 : .2);
    // MUTCD 11th edition, section 2D.45, paragraphs 26 and 28: standard guide sign color of green, white legend.
    // Read in the Internet Archive's copy: https://web.archive.org/web/20260706182751/https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/Chapter2d.pdf
    panel(d, green ? '#00694b' : '#3d4a57', 8);
    rect(d, 6, 6, w - 12, h - 12, 4, '#fff', 2.5);
    function centre(run, y, room) {
        run.scale = Math.min(1, (w - 56) / run.width, room / (run.ascent + run.descent));
        run.width *= run.scale;
        // Center capitals on the plate. Other scripts go by their own height.
        put(d, run, w / 2, y + (run.ascent - (run.device ? run.descent : 0)) * run.scale / 2, '#fff', 'center');
    }
    centre(main, lower ? 43 : 48, lower ? 56 : 70);
    if (lower)
        centre(lower, 104, 50);
    return d;
}
export function london(sign) {
    const { name } = abbreviate('london', sign.name);
    const type = (text) => label(text, 'Archivo Narrow', 35, .025);
    const red = type(String(sign.district ?? '').toUpperCase());
    const extra = red.width ? red.width + 20 : 0;
    let first = type(name), last = type('');
    if (first.width + extra > 352) {
        // Balance the two lines including the postcode, never orphan the postcode.
        let best = Infinity;
        for (const split of name.matchAll(/ /g)) {
            const a = type(name.slice(0, split.index)), b = type(name.slice(split.index + 1));
            const score = Math.max(a.width, b.width + extra);
            if (score < best) {
                best = score;
                first = a;
                last = b;
            }
        }
    }
    const end = last.width ? last : first;
    const w = Math.max(first.width, end.width + extra) + 48, h = last.width ? 117 : 72;
    const d = drawing(w, h, h * .0024);
    panel(d, '#f7f7f4', 6);
    rect(d, 1, 1, w - 2, h - 2, 5, '#7c7c78', 2.5);
    put(d, first, 24, 53, '#121214');
    if (last.width)
        put(d, last, 24, h - 19, '#121214');
    put(d, red, 44 + end.width, h - 19, '#b3122e');
    return d;
}
export function berlin(sign) {
    const main = label(sign.name, 'DINish', 28);
    const w = main.width + 44;
    const d = drawing(w, 56, .15);
    panel(d, '#f4f4f0', 6);
    rect(d, 3, 3, w - 6, 50, 4, '#15171a', 2);
    put(d, main, 22, 41, '#15171a');
    return d;
}
export function paris(sign) {
    const { name } = abbreviate('paris', sign.name);
    const district = String(sign.district ?? '').trim().replace(/(?:er|e|ème)$/i, '');
    const match = /^(RUE|AVENUE|BOULEVARD|QUAI|PLACE|IMPASSE|PASSAGE|ALLÉE|SQUARE|ROUTE|COURS) (.+)$/.exec(name);
    const kind = label(match?.[1] ?? '', 'Barlow Condensed', 20, .04);
    const street = label(match?.[2] ?? name, 'Barlow Condensed', 26, .04);
    const w = Math.max(250, kind.width + 44, street.width + 48);
    const top = district ? 24 : 0;
    const d = drawing(w, 96, .4, top);
    const green = '#1d6b3a', blue = '#17388f';
    if (district) {
        const arr = label(`${district}${district === '1' ? 'er' : 'e'} Arrt`, 'Barlow Condensed', 10);
        const arch = (half, height) => Array.from({ length: 33 }, (_, i) => {
            const t = i / 16 - 1;
            return [w / 2 + t * half, top - height * (1 - t * t)];
        });
        polygon(d, arch(57, 24), green, true);
        polygon(d, arch(43, 18), blue);
        put(d, arr, w / 2, top - 2, '#fff', 'center');
    }
    panel(d, green, 3);
    rect(d, 8, top + 8, w - 16, 80, 1, blue);
    put(d, kind, w / 2, top + 39, '#fff', 'center');
    put(d, street, w / 2, top + (match ? 74 : 61), '#fff', 'center');
    return d;
}
/** Round each corner of a convex shape, given clockwise as [x, y, radius]. */
function rounded(corners) {
    return corners.flatMap(([x, y, r], i) => {
        const before = corners.at(i - 1), after = corners[(i + 1) % corners.length];
        const a = Math.atan2(before[1] - y, before[0] - x), b = Math.atan2(after[1] - y, after[0] - x);
        const half = Math.acos(Math.cos(a - b)) / 2, reach = r / Math.sin(half);
        const middle = Math.atan2(Math.sin(a) + Math.sin(b), Math.cos(a) + Math.cos(b));
        const cx = x + reach * Math.cos(middle), cy = y + reach * Math.sin(middle);
        const turn = Math.PI / 2 - half;
        return Array.from({ length: 9 }, (_, j) => {
            const angle = middle + Math.PI + turn * (j / 4 - 1);
            return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
        });
    });
}
/** The white edge widens into a rounded cap at the point, around a blunter blue panel. */
function koreanShape(width, right) {
    const h = 96, d = drawing(width, h, .35);
    const edge = (inset, tip, shoulder, point, bend, end) => {
        const points = rounded([[tip, h / 2, point], [shoulder, inset, bend],
            [width - inset, inset, end], [width - inset, h - inset, end], [shoulder, h - inset, bend]]);
        return right ? points.reverse().map(([x, y]) => [width - x, y]) : points;
    };
    polygon(d, edge(0, -4, 39, 12, 24, 11), '#e6e9ec', true);
    polygon(d, edge(6, 22.5, 49, 8, 16, 6), '#10318f');
    return d;
}
function pointed(width, h, right) {
    const d = drawing(width, h, .3);
    const tip = 32;
    const edge = (inset) => {
        const points = [];
        function corner(x, y, r, start, end) {
            for (let i = 0; i <= 6; i++) {
                const a = start + (end - start) * i / 6;
                points.push([x + r * Math.cos(a), y + r * Math.sin(a)]);
            }
        }
        const angle = Math.atan2(tip, h / 2), r = 10 - inset * .6;
        const p = tip + 6 + inset * .48;
        corner(p, inset + r, r, Math.PI + angle, 1.5 * Math.PI);
        corner(width - inset - r, inset + r, r, -Math.PI / 2, 0);
        corner(width - inset - r, h - inset - r, r, 0, Math.PI / 2);
        corner(p, h - inset - r, r, Math.PI / 2, Math.PI - angle);
        points.push([inset * 1.18, h / 2]);
        return right ? points.reverse().map(([x, y]) => [width - x, y]) : points;
    };
    polygon(d, edge(0), '#eef1f3', true);
    polygon(d, edge(5), '#1558b8');
    return d;
}
export function korea(sign) {
    return koreanPlate(sign, '"Hangil", "한길체"');
}
export function seoul(sign) {
    return koreanPlate(sign, '"Seoul Namsan", "SeoulNamsan", "서울남산체", "SeoulNamsan B", "서울남산체 B"');
}
function koreanPlate(sign, local) {
    const right = outerRight(sign);
    const main = label(sign.name, 'Gothic A1', 32, .01);
    const roman = label(sign.name2 ?? '', 'Overpass', 20);
    const from = label(String(sign.range?.from ?? ''), 'Overpass', 16);
    const to = label(String(sign.range?.to ?? ''), 'Overpass', 16);
    for (const run of [main, roman, from, to])
        run.family = `${local}, ${run.family}`;
    const range = sign.range ? from.width + to.width + 56 : 0;
    const w = Math.max(320, main.width + range + 86, roman.width + 91);
    const d = koreanShape(w, right);
    if (sign.range) {
        const x = right ? w - 49 - from.width - 28 - to.width : 49;
        put(d, from, x, 41);
        put(d, to, x + from.width + 28, 41);
        const arrow = [[0, 0], [8, -8], [10, -6], [5, -1.6], [17, -1.6], [17, 1.6], [5, 1.6], [10, 6], [8, 8]];
        polygon(d, arrow.map(([a, b]) => [x + from.width + 5 + (sign.arrow === 'right' ? 17 - a : a), 33 + b]), '#fff');
    }
    // The name sits at the flat end and the house numbers by the point.
    const side = right ? 'left' : 'right', x = right ? 18 : w - 18;
    put(d, main, x, roman.width ? 47 : 62, '#fff', side);
    put(d, roman, x, 80, '#fff', side);
    return d;
}
function bilingual(sign) {
    const second = sign.name2 ?? '';
    return /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(sign.name)
        ? { local: sign.name, english: second } : { local: second, english: sign.name };
}
export function tokyo(sign) {
    const { local, english } = bilingual(sign);
    const main = label(local, 'Japanese', 28);
    const lower = label(english, 'Overpass', 17);
    const w = Math.max(310, main.width + 76, lower.width + 76);
    const right = outerRight(sign);
    const d = pointed(w, 84, right);
    const x = w / 2 + (right ? -16 : 16);
    put(d, main, x, english ? 41 : 53, '#fff', 'center');
    put(d, lower, x, local ? 68 : 50, '#fff', 'center');
    return d;
}
export function hongKong(sign) {
    const { local, english } = bilingual(sign);
    const main = label(english, 'Overpass', 22);
    const lower = label(local, 'Chinese', 26, .22);
    const w = Math.max(310, main.width + 68, lower.width + 68);
    const d = drawing(w, 84, .3);
    const right = outerRight(sign);
    panel(d, '#f4f4f0', 5);
    const corner = d.outline[0];
    const end = corner.filter(([x]) => x <= 5);
    const points = [[34, 84], ...end, [34, 0], [8, 42]];
    polygon(d, right ? points.map(([x, y]) => [w - x, y]) : points, '#111');
    const x = w / 2 + (right ? -16 : 16);
    put(d, main, x, local ? 37 : 53, '#111', 'center');
    put(d, lower, x + lower.spacing / 2, english ? 72 : 53, '#111', 'center');
    return d;
}
