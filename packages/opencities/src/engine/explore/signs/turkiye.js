import { lines } from './americas.js';
import { frame, path, plate, put, rect } from './drawing.js';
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
export function istanbul({ name, name2, district }) {
    const { street, kind } = road(name);
    const { runs, width } = lines(upper(street), value => label(value, 'Barlow Condensed', 38, .045), 270);
    const type = label(upper(kind), 'Barlow Condensed', 19, .09);
    const hood = label(upper(name2), 'Barlow Condensed', 8.5, .06);
    const area = label(upper(district), 'Barlow Condensed', 13, .05);
    const red = 32 + runs.length * 52 + (type.width ? 32 : 0);
    const strip = hood.width || area.width ? 14 : 0, foot = area.width ? 26 : 0;
    const w = Math.max(316, width + 36, type.width + 36, hood.width + 36, area.width + 36);
    const d = plate(w, red + strip + foot, .4 * (red + strip + foot) / 213, '#a81e2d', 3);
    runs.forEach((run, i) => put(d, run, 17, 60 + 52 * i, white));
    put(d, type, 17, 60 + 52 * runs.length - 13, white);
    if (strip) {
        rect(d, 0, red, w, strip, 0, white);
        put(d, hood, 18, red + 11.3, '#a81e2d');
    }
    if (foot) {
        districts ??= new Map(colors.flatMap(([color, names]) => names.split(' ').map(name => [plain(name), color])));
        // Round only the strip's outer corners.
        path(d, `M0 0H${w}V${foot - 3}Q${w} ${foot} ${w - 3} ${foot}H3Q0 ${foot} 0 ${foot - 3}Z`, districts.get(plain(text(district))) ?? '#6b6d70', 0, 0, red + strip);
        put(d, area, 17, red + strip + 19.5, white);
    }
    frame(d, .8, '#00000030', 1.2, 2);
    return d;
}
