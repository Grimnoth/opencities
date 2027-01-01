import { arrow } from './america.js';
import { center, frame, plate, put, rect } from './drawing.js';
import { label } from './fonts.js';
const types = new Map([
    ['Street', 'St'], ['Road', 'Rd'], ['Avenue', 'Ave'], ['Drive', 'Dr'], ['Lane', 'La'],
    ['Place', 'Pl'], ['Court', 'Ct'], ['Crescent', 'Cres'], ['Terrace', 'Tce'], ['Parade', 'Pde'],
    ['Highway', 'Hwy'], ['Boulevard', 'Blvd'], ['Square', 'Sq'], ['Esplanade', 'Esp'],
].flatMap(([full, short]) => [full, short].map(key => [key.toLowerCase(), short])));
function splitStreet(value) {
    const name = value.trim();
    const at = name.lastIndexOf(' ');
    const suffix = at > 0 && types.get(name.slice(at + 1).toLowerCase().replace(/\.$/, ''));
    return suffix ? [name.slice(0, at).trim(), suffix] : [name, ''];
}
function melbourne({ name }) {
    const [street, suffix] = splitStreet(name);
    const main = label(street, 'Cabin', 106);
    const end = label(suffix, 'Cabin', 74);
    const width = main.width + (end.width ? 38 + end.width : 0);
    const d = plate(Math.max(800, width + 135), 198, .198, '#003f84', 4);
    const x = (d.width - width) / 2;
    put(d, main, x, 145);
    put(d, end, x + main.width + 38, 145);
    return d;
}
// Brisbane BSD-3102: CBD cleat, 50 mm stock increments and a right-aligned number range.
function brisbane({ name, range }) {
    const [street, suffix] = splitStreet(name);
    const main = label(street.toUpperCase(), 'Overpass', 100, .02);
    const end = label(suffix.toUpperCase(), 'Overpass', 75);
    const numbers = label(range ? `${range.from}–${range.to}` : '', 'Overpass', 50);
    const width = Math.max(main.width + (end.width ? 38 + end.width : 0), numbers.width);
    const d = plate(Math.max(500, Math.ceil((width + 130) / 50) * 50), 200, .2, '#004da0', 0);
    const x = 60 + (d.width - 60 - width) / 2;
    rect(d, 0, 0, 60, 200, 0, '#ffcd00');
    put(d, main, x, range ? 129 : 150);
    put(d, end, x + main.width + 38, range ? 104 : 125);
    put(d, numbers, x + width, 190, '#ffcd00', 'right');
    return d;
}
// Perth 1105.00: number above the street type on the end of the blade.
function perth({ name, block }) {
    const [street, suffix] = splitStreet(name);
    const main = label(street.toUpperCase(), 'Barlow Condensed', 110, .04);
    const number = label(String(block ?? '').trim(), 'Barlow Condensed', 49);
    const end = label(suffix.toUpperCase(), 'Barlow Condensed', 58, .035);
    const tail = Math.max(number.width, end.width);
    const width = main.width + (tail ? 42 + tail : 0);
    const d = plate(Math.max(820, width + 110), 200, .2, '#fafaf7', 0);
    const ink = '#191d21';
    const x = (d.width - width) / 2;
    put(d, main, x, 155, ink);
    put(d, number, x + width, end.width ? 85 : 124, ink, 'right');
    put(d, end, x + width, number.width ? 158 : 129, ink, 'right');
    return d;
}
function adelaide({ name, name2 }) {
    const main = label(name.trim().toUpperCase(), 'DINish', 98, .035);
    const second = label(name2?.trim() ?? '', 'DINish', 65, .01);
    const h = second.width ? 275 : 200;
    const d = plate(Math.max(680, Math.max(main.width, second.width) + 108), h, h / 1000, '#fdfbf1', 10);
    const ink = '#202322';
    frame(d, 10, ink, 5, 6);
    center(d, main, second.width ? 136 : 149, ink);
    center(d, second, 232, ink);
    return d;
}
// Auckland Transport drawing 1009 uses a top-aligned, mixed-case classifier.
// Other profiles use the same blade construction with local proportions.
const blades = {
    auckland: { height: 225, cap: 125, type: 60, face: 'Barlow Condensed', blue: '#00449a', tracking: .035, top: true },
    christchurch: { height: 250, cap: 150, type: 82, face: 'Overpass', blue: '#003a80', tracking: .01, top: false },
    'hamilton-nz': { height: 200, cap: 100, type: 62, face: 'Overpass', blue: '#00509c', tracking: .025, top: false },
    tauranga: { height: 200, cap: 112, type: 58, face: 'Archivo Narrow', blue: '#00428a', tracking: .035, top: true },
};
function nzBlade(city, { name, arrow: direction }) {
    const { height, cap, type, face, blue, tracking, top } = blades[city];
    const [street, suffix] = splitStreet(name);
    // Christchurch CSS 24.3.1 specifies mixed case for major arterials.
    const main = label(city === 'christchurch' ? street : street.toUpperCase(), face, cap, tracking);
    const end = label(suffix === 'La' ? 'Lane' : suffix, face, type);
    const text = main.width + (end.width ? 38 + end.width : 0);
    const space = direction ? 155 : 0;
    const d = plate(Math.max(640, text + 106) + space, height, height / 1000, blue, 2);
    const x = (d.width - space - text) / 2 + (direction === 'left' ? space : 0);
    const baseline = (height + cap) / 2 - (city === 'christchurch' ? 10 : 0);
    put(d, main, x, baseline);
    put(d, end, x + main.width + 38, top ? baseline - cap + type : baseline);
    if (direction)
        arrow(d, direction === 'left' ? 38 : d.width - 166, height / 2, direction === 'right', '#fff', 4);
    return d;
}
export const oceania = {
    melbourne, brisbane, perth, adelaide,
    auckland: sign => nzBlade('auckland', sign),
    christchurch: sign => nzBlade('christchurch', sign),
    'hamilton-nz': sign => nzBlade('hamilton-nz', sign),
    tauranga: sign => nzBlade('tauranga', sign),
};
