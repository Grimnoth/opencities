import { arrow } from './america.js';
import { lines } from './americas.js';
import { center, drawing, frame, panel, path, plate, put, rect } from './drawing.js';
import { label } from './fonts.js';
const white = '#fbfaf7';
const text = (value) => String(value ?? '').trim().replace(/\s+/g, ' ');
const upper = (value) => text(value).toLocaleUpperCase('tr');
const kinds = new Set(['caddesi', 'cadde', 'cad.', 'cd.', 'sokağı', 'sokak', 'sok.', 'sk.', 'bulvarı', 'bulvar', 'blv.', 'meydanı',
    'yokuşu', 'çıkmazı', 'çıkmaz', 'geçidi', 'yolu', 'merdiveni', 'merdivenleri', 'aralığı', 'köprüsü', 'parkı']);
function road(name) {
    const words = text(name).split(' ');
    const kind = words.length > 1 && kinds.has(words[words.length - 1].toLocaleLowerCase('tr')) ? words.pop() : '';
    return { street: words.join(' '), kind };
}
// The bottom strip takes the district's colour. Screen equivalents of the Pantone inks:
// en.wikipedia.org/wiki/Street_signs_of_Istanbul
const colors = [
    ['#64a70b', 'Çatalca Çekmeköy Güngören Kağıthane'],
    ['#007680', 'Bayrampaşa Kadıköy Silivri'],
    ['#5cb8b2', 'Bağcılar Büyükçekmece Fatih Sultanbeyli'],
    ['#7474c1', 'Adalar Avcılar Sarıyer'],
    ['#00a9e0', 'Beşiktaş Küçükçekmece Pendik Sultangazi'],
    ['#e35205', 'Bakırköy Esenler Kartal Sancaktepe Şişli'],
    ['#a05eb5', 'Ataşehir Bahçelievler Beyoğlu Tuzla'],
    ['#d2778a', 'Beylikdüzü Gaziosmanpaşa Maltepe'],
    ['#996017', 'Eyüpsultan Eyüp Şile Üsküdar'],
    ['#c6579a', 'Arnavutköy Beykoz Zeytinburnu'],
    ['#d9c756', 'Başakşehir Ümraniye'],
    ['#949300', 'Esenyurt'],
];
const plain = (value) => value.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');
let districts;
export function istanbul({ name, name2, district, block, range, arrow: direction }) {
    const { street, kind } = road(name);
    const title = upper(street);
    const prefix = title.startsWith('ŞEHİT ') ? 'ŞEHİT' : '';
    const top = prefix ? 30 : 0;
    const { runs, width } = lines(prefix ? title.slice(prefix.length + 1) : title, value => label(value, 'Barlow Condensed', 38, .045), prefix ? 200 : 270);
    const type = label(upper(kind), 'Barlow Condensed', 19, .09);
    const complete = text(range?.from) && text(range?.to);
    const from = label(complete && text(range?.from), 'Barlow Condensed', 16, .03);
    const to = label(complete && text(range?.to), 'Barlow Condensed', 16, .03);
    const arrowWidth = direction === 'both' ? 40 : direction === 'left' || direction === 'right' ? 32 : 0;
    const right = complete ? from.width + to.width + (arrowWidth || 12) + 12 : arrowWidth;
    const note = label(text(block) && `(TN: ${text(block)})`, 'Barlow Condensed', 11, .02);
    const hood = label(upper(name2), 'Barlow Condensed', 8.5, .06);
    const area = label(upper(district), 'Barlow Condensed', 13, .05);
    const red = top + 32 + runs.length * 52 + (type.width || right ? 32 : 0);
    const foot = area.width || note.width ? 26 : 0, strip = hood.width || foot ? 14 : 0;
    const w = Math.max(316, width + 36, type.width + right + (right ? 56 : 36), hood.width + 36, area.width + note.width + 54);
    const d = plate(w, red + strip + foot, .4 * (red + strip + foot) / 213, '#a81e2d', 3);
    if (prefix)
        put(d, label(prefix, 'Barlow Condensed', 19, .09), 17, 34, white);
    runs.forEach((run, i) => put(d, run, 17, top + 60 + 52 * i, white));
    put(d, type, 17, red - 17, white);
    put(d, from, w - 17 - right, red - 18, white);
    put(d, to, w - 17, red - 18, white, 'right');
    const x = w - 17 - right + from.width + (complete ? 6 : 0);
    if (arrowWidth)
        arrow(d, x, red - 26, direction === 'both' ? 'both' : direction === 'right', white);
    else if (complete)
        rect(d, x, red - 27, 12, 2, 0, white);
    if (strip) {
        rect(d, 0, red, w, strip, 0, white);
        put(d, hood, 18, red + 11.3, '#a81e2d');
    }
    if (foot) {
        districts ??= new Map(colors.flatMap(([color, names]) => names.split(' ').map(name => [plain(name), color])));
        // Round only the strip's outer corners.
        path(d, `M0 0H${w}V${foot - 3}Q${w} ${foot} ${w - 3} ${foot}H3Q0 ${foot} 0 ${foot - 3}Z`, districts.get(plain(text(district))) ?? '#6b6d70', 0, 0, red + strip);
        put(d, area, 17, red + strip + 19.5, white);
        put(d, note, w - 17, red + strip + 19, white, 'right');
    }
    frame(d, .8, '#00000030', 1.2, 2);
    return d;
}
export function izmir({ name, name2, block, arrow: direction }) {
    const { street, kind } = road(name);
    const { runs, width } = lines(upper(street), value => label(value, 'Barlow Condensed', 44, .03), 210);
    const type = label(upper(kind), 'Barlow Condensed', 29, .03);
    const note = label(text(block) && `(TN: ${text(block)})`, 'Barlow Condensed', 13, .02);
    const hood = label(upper(name2), 'Barlow Condensed', 15, .05);
    const w = Math.max(250, width + 64, type.width + 64, hood.width + 2 * Math.max(note.width + 42, 90), note.width + 120);
    const h = Math.max(212, 86 + runs.length * 56 + (type.width ? 44 : 0)), n = 17;
    const d = drawing(w, h, .45 * h / 212);
    panel(d, '#1d2f66', 4);
    // The enamel's inset line steps around each corner in a quarter circle.
    const a = 9, r = w - a, b = h - a;
    path(d, `M${a + n} ${a}H${r - n}A${n} ${n} 0 0 0 ${r} ${a + n}V${b - n}A${n} ${n} 0 0 0 ${r - n} ${b}H${a + n}A${n} ${n} 0 0 0 ${a} ${b - n}V${a + n}A${n} ${n} 0 0 0 ${a + n} ${a}Z`, white, 2.4);
    const block0 = runs.length * 56 + (type.width ? 40 : 0);
    const top = (h - 26 - block0) / 2 + 8;
    runs.forEach((run, i) => center(d, run, top + 44 + 56 * i, white));
    center(d, type, top + block0 - 3, white);
    put(d, note, 30, h - 22, white);
    center(d, hood, h - 22, white);
    if (direction === 'left' || direction === 'right')
        arrow(d, w - 70, h - 27, direction === 'right', white, 1.2);
    else if (direction === 'both')
        arrow(d, w - 78, h - 27, 'both', white, 1.15);
    return d;
}
