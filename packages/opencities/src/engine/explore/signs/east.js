import { center, frame, path, plate, rect } from './drawing.js';
import { label } from './fonts.js';
function jakarta({ name }) {
    const street = label(name.trim().toUpperCase(), 'DINish', 25, .025);
    const d = plate(Math.max(184, street.width + 27), 78, .3, '#12513e', 1);
    center(d, street, 51.5);
    return d;
}
const han = /\p{Script=Han}/u;
function guangzhou({ name, name2, name3, name4, suffixDirection }) {
    const first = name.trim(), second = name2?.trim() ?? '';
    const [street, roman] = han.test(second) && !han.test(first) ? [second, first] : [first, second];
    const main = han.test(street) ? label(street, 'Chinese', 33, .66)
        : label(street.toUpperCase(), 'Barlow Condensed', 32, .065);
    const pinyin = label(roman.toUpperCase(), 'Barlow Condensed', 17, .095);
    const directions = /^[EW]$/i.test(suffixDirection ?? '') ? ['西', '东'] : ['南', '北'];
    if (/^[WS]$/i.test(suffixDirection ?? ''))
        directions.reverse();
    // The lower band identifies the cross street in each direction.
    const ends = [name3, name4].map(value => {
        const [local, latin] = (value?.trim() ?? '').split(/(?<=\p{Script=Han})\s+(?=[A-Za-z])/u);
        return {
            road: han.test(local) ? label(local, 'Chinese', 14, .4) : label(local.toUpperCase(), 'Barlow Condensed', 14),
            sub: label(latin?.toUpperCase() ?? '', 'Barlow Condensed', 9, .05),
        };
    });
    const w = Math.max(342, main.width + 28, pinyin.width + 32, ...ends.map(e => 2 * Math.max(e.road.width, e.sub.width) + 122));
    const blue = '#134c9c';
    const d = plate(w, 120, .45, '#f8f8f4', 0);
    rect(d, 0, 0, w, 80, 0, blue);
    center(d, main, pinyin.width ? 42 : 55);
    center(d, pinyin, 71);
    ends.forEach(({ road, sub }, i) => {
        const x = i ? w - 25 : 25;
        rect(d, x - 15, 85, 30, 30, 15, blue);
        path(d, i ? 'M14 -6L21 0L14 6Z' : 'M-14 -6L-21 0L-14 6Z', blue, 0, x, 100);
        center(d, label(directions[i], 'Chinese', 16), 106, '#fff', x);
        const mid = i ? w * .75 - 20 : w * .25 + 20;
        center(d, road, sub.width ? 99 : 106, blue, mid);
        center(d, sub, 114, blue, mid);
    });
    return d;
}
function manila({ name }) {
    const street = label(name.trim().toUpperCase(), 'Tinos', 27, .015);
    const w = Math.max(277, street.width + 101);
    const d = plate(w, 80, .3, '#bdb9a8', 2);
    frame(d, 2, '#e6e1d3', 1, 1);
    rect(d, 6, 6, w - 12, 68, 0, '#064b9c');
    frame(d, 7, '#193867', 2);
    // Small civic roundel with a castellated shield and a sea lion.
    const ivory = '#fffbe9', gold = '#eebc52';
    rect(d, 18, 18, 44, 44, 22, ivory);
    rect(d, 20, 20, 40, 40, 20, gold, 1);
    rect(d, 24, 24, 32, 32, 16, '#ced9d7');
    path(d, 'M29 28H51V42Q51 50 40 54Q29 50 29 42Z', '#143866');
    rect(d, 29, 28, 22, 10, 0, '#b83536');
    path(d, 'M33 36V30H36V32H39V29H42V32H45V30H48V36Z', gold);
    path(d, 'M37 40H43L42 44Q39 49 45 46L48 43Q48 52 38 49L35 46L32 43L37 44Z', gold);
    center(d, street, 53.5, '#fff', w / 2 + 28);
    return d;
}
export const east = { jakarta, guangzhou, manila };
