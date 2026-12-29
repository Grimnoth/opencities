import { center, drawing, frame, panel, path, plate, polygon, put, rect } from './drawing.js';
import { label } from './fonts.js';
import { inscription } from './inscription.js';
const cream = '#faf8ed', ink = '#232325', white = '#fafbfa';
const text = (value) => String(value ?? '').trim().replace(/\s+/g, ' ');
const capitals = (value) => text(value).toUpperCase();
function enamel(w, h, metres, color, radius) {
    const d = plate(w, h, metres, color, radius);
    frame(d, 1, '#00000038', 1, Math.max(0, radius - 1));
    frame(d, 2, '#ffffff40', .9, Math.max(0, radius - 2));
    return d;
}
function studs(d, inset, y = d.height / 2) {
    for (const x of [inset, d.width - inset]) {
        rect(d, x - 2.4, y - 2, 4.8, 4.8, 2.4, '#00000065');
        rect(d, x - 2, y - 2, 4, 4, 2, '#c2bfb5');
        path(d, 'M-1.3 .7L1.3 -.7', '#635f57', .65, x, y);
    }
}
function stone(w, h, metres, color) {
    const d = drawing(w, h, metres);
    panel(d, color);
    polygon(d, [[0, 0], [w, 0], [w - 4, 4], [4, 4], [4, h - 4], [0, h]], '#ffffff70');
    polygon(d, [[w, 0], [w, h], [0, h], [4, h - 4], [w - 4, h - 4], [w - 4, 4]], '#35281745');
    frame(d, 4, '#58412a50', .8);
    // Fixed irregular pores keep the stone identical across canvas and SVG renders.
    let pores = '';
    for (let i = 1; i < w * h / 110; i++) {
        const x = 6 + Math.floor((i * 137.13) % (w - 14));
        const y = 6 + Math.floor((i * i * 3.71) % (h - 12));
        pores += `M${x} ${y}l${1 + i % 3} -.4l-1 1.3Z`;
    }
    path(d, pores, '#38271320');
    return d;
}
function tiles(d, size) {
    let seams = '';
    for (let x = size; x < d.width; x += size)
        seams += `M${x} 0V${d.height}`;
    for (let y = size; y < d.height; y += size)
        seams += `M0 ${y}H${d.width}`;
    path(d, seams, '#433c3145', 1.2);
    path(d, seams, '#ffffff70', .7, .9, .9);
    frame(d, .8, '#312a2059', 1.6);
}
function lisbon({ name }) {
    const blue = '#194989', sky = '#548ac1';
    const main = label(capitals(name), 'Cinzel', 22, .04);
    const w = Math.max(6, Math.ceil((main.width + 94) / 48)) * 48;
    const d = drawing(w, 144, .42);
    panel(d, '#fffdf2');
    frame(d, 4, blue, 3);
    frame(d, 26, sky, 1.5, 8);
    frame(d, 30, blue, 2, 6);
    const flower = (x, y) => {
        path(d, 'M0 0Q-7 -5 0 -9Q7 -5 0 0Q5 -7 9 0Q5 7 0 0Q7 5 0 9Q-7 5 0 0Q-5 7 -9 0Q-5 -7 0 0Z', blue, 0, x, y);
        rect(d, x - 2, y - 2, 4, 4, 2, '#edb83c');
    };
    for (const y of [15, 129]) {
        for (let x = 24; x < w; x += 48) {
            flower(x, y);
            if (x + 48 < w) {
                path(d, 'M9 0Q16 -12 24 0Q16 6 9 0M24 0Q32 -6 39 0Q32 12 24 0', sky, 0, x, y);
                path(d, 'M9 0Q24 -4 39 0', blue, 1.2, x, y);
            }
        }
    }
    for (const x of [15, w - 15]) {
        for (let y = 36; y <= 108; y += 36)
            flower(x, y);
        for (const y of [54, 90])
            path(d, 'M0 -9Q10 0 0 9Q-10 0 0 -9', sky, 0, x, y);
    }
    center(d, main, 83, blue);
    tiles(d, 48);
    return d;
}
function rome({ name }) {
    const parts = /^(VIA|VIALE|PIAZZA|PIAZZALE|VICOLO|CORSO|LARGO) (.+)$/.exec(capitals(name));
    const kind = label(parts?.[1] ?? '', 'Cinzel', 16, .1);
    const main = label(parts?.[2] ?? capitals(name), 'Cinzel', 28, .045);
    const w = Math.max(216, main.width + 66, kind.width + 60);
    const d = stone(w, 112, .4, '#e7d6b8');
    frame(d, 10, '#9a8466', 1.5);
    frame(d, 12, '#ffedd0', 1);
    for (let y = 17; y < 108; y += 14) {
        path(d, `M5 ${y}q${w / 4} -4 ${w / 2} -1t${w / 2 - 10} -2`, '#936d4019', 2);
    }
    for (const [run, y] of [[kind, 38], [main, parts ? 84 : 71]]) {
        center(d, run, y + 1.1, '#fff5df', w / 2 + .7);
        center(d, run, y, '#3e3025');
    }
    return d;
}
function venice({ name }) {
    const main = label(capitals(name), 'Stardos Stencil', 32, .035);
    const w = Math.max(175, main.width + 50);
    const d = drawing(w, 72, .26);
    polygon(d, [[1, 1], [w * .4, 0], [w, 1], [w - 1, 39], [w, 71], [w * .7, 72], [0, 71]], '#fffcf1', true);
    path(d, `M7 7Q${w * .5} 8 ${w - 7} 6L${w - 6} 65Q${w / 2} 64 6 66Z`, '#282624', 3.1);
    center(d, main, 52, '#25211e');
    return d;
}
function florence({ name }) {
    const main = label(capitals(name), 'Cinzel', 22, .055);
    const d = stone(Math.max(208, main.width + 64), 104, .35, '#dedbd2');
    frame(d, 10, '#68645b', 1);
    const red = '#922a2f';
    path(d, 'M0 -11C-8 -3 1 -3 -1 5C-3 -6 -14 -4 -9 4Q-7 -1 -3 4H3Q7 -1 9 4C14 -4 3 -6 1 5C-1 -3 8 -3 0 -11M-4 6H4L0 11Z', red, 0, d.width / 2, 26);
    rect(d, d.width / 2 - 5, 30, 10, 1.6, 0, red);
    center(d, main, 76, '#35332e');
    return d;
}
function madrid({ name }) {
    const words = capitals(name).match(/^(CALLE DE LA|CALLE DEL|CALLE DE|PLAZA DE|CALLE|PLAZA) (.+)$/);
    const w = 192;
    const d = drawing(w, w, .6);
    panel(d, '#fffbea');
    const blue = '#214e85', ochre = '#d19432', x = w / 2;
    frame(d, 5, blue, 4);
    frame(d, 10, ochre, 2);
    // A hand-painted city gate with terracotta rooftops and a low sun.
    rect(d, x + 18, 19, 27, 27, 13.5, '#edb449');
    path(d, 'M-69 0Q-48 -11 -31 -7L0 -22L32 -8Q49 -16 69 0Z', '#8b9e68', 0, x, 76);
    path(d, 'M-52 0V-15H-32V-30H-19V-22H19V-30H32V-15H52V0Z', '#e6bc7e', 0, x, 76);
    path(d, 'M-56 -15L-46 -23L-34 -15ZM-36 -30L-25 -46L-15 -30ZM-19 -22L0 -34L19 -22ZM15 -30L25 -46L36 -30ZM34 -15L46 -23L56 -15Z', '#ae5237', 0, x, 76);
    path(d, 'M-9 0V-10A9 9 0 0 1 9 -10V0ZM-28 -22H-23V-12H-28ZM23 -22H28V-12H23ZM-42 -10H-37V-4H-42ZM37 -10H42V-4H37Z', blue, 0, x, 76);
    rect(d, x - 70, 76, 140, 2, 1, blue);
    inscription(d, words?.[1] ?? '', 112, 16, 156, blue);
    inscription(d, words?.[2] ?? capitals(name), words ? 157 : 140, 28, 158, blue);
    tiles(d, 64);
    return d;
}
function barcelona({ name }) {
    const d = stone(300, 174, .4, '#f1efed');
    studs(d, 20, 17);
    studs(d, 20, 157);
    // Quartered shield and crown sit beside the street type, not the name.
    const red = '#b7372e';
    path(d, 'M32 42H76V78L54 89L32 78Z', '#fff9eb');
    path(d, 'M54 42H76V62H54ZM32 62H54V88L32 78Z', '#e6ae52');
    path(d, 'M43 42V62M32 52H54M65 62V83M54 72H76', red, 4);
    for (let i = 0; i < 4; i++) {
        rect(d, 56 + 5 * i, 42, 2.5, 20, 0, red);
        rect(d, 34 + 5 * i, 62, 2.5, 16 + 2.5 * i, 0, red);
    }
    path(d, 'M32 42H76V78L54 89L32 78ZM54 42V89M32 62H76', ink, 1.3);
    path(d, 'M35 28L45 34L54 25L63 34L73 28L69 39H39Z', '#57544d');
    const title = capitals(name);
    const parts = title.match(/^(PLAÇA|CARRER|AVINGUDA|PASSEIG|RAMBLA|RONDA|VIA|TRAVESSERA) (?:(DE LA |DE LES |DELS |DEL |DE |D['’]))?(.+)$/);
    if (parts) {
        inscription(d, parts[1], parts[2] ? 51 : 68, 20, 135);
        if (parts[2])
            inscription(d, parts[2].trim(), 89, 18, 135);
    }
    inscription(d, parts?.[3] ?? title, 137, 25, 250);
    return d;
}
function amsterdam({ name }) {
    const main = label(capitals(name), 'Archivo Narrow', 32, .025);
    const d = enamel(Math.max(195, main.width + 58), 74, .22, '#163d89', 9);
    frame(d, 5, white, 2.4, 5);
    studs(d, 14);
    center(d, main, 53);
    return d;
}
function vienna({ name, district }) {
    const number = label(text(district).replace(/^(\d+)$/, '$1.'), 'Roboto Slab', 25);
    const main = label(text(name), 'Roboto Slab', 27, .005);
    const extra = number.width ? number.width + 15 : 0;
    const d = enamel(Math.max(253, main.width + extra + 46), 76, .27, '#182f62', 4);
    frame(d, 5, cream, 1.8, 1);
    const x = (d.width - main.width - extra) / 2;
    put(d, number, x, 51, cream);
    put(d, main, x + extra, 51, cream);
    return d;
}
function prague({ name, district }) {
    const main = label(capitals(name), 'Archivo Narrow', 30, .04);
    const area = label(capitals(district), 'Barlow Condensed', 15, .08);
    const d = enamel(Math.max(211, main.width + 56, area.width + 50), area.width ? 103 : 76, .32, '#b21e2b', 9);
    frame(d, 5, cream, 2.3, 5);
    frame(d, 9, cream, .9, 2);
    center(d, main, area.width ? 54 : 53, cream);
    center(d, area, 84, cream);
    return d;
}
function budapest({ name, district }) {
    const area = label(capitals(district), 'Overpass', 14, .07);
    const main = label(text(name), 'Archivo Narrow', 25, .025);
    const w = Math.max(188, main.width + 52, area.width + 42);
    const d = enamel(w, area.width ? 99 : 72, .3, '#fbfaf2', 3);
    frame(d, 5, ink, 2.5);
    if (area.width) {
        center(d, area, 28, ink);
        rect(d, 5, 36, w - 10, 1.7, 0, ink);
    }
    center(d, main, area.width ? 77 : 47, ink);
    return d;
}
function copenhagen({ name }) {
    const main = label(text(name), 'Overpass', 27, .012);
    const d = enamel(Math.max(155, main.width + 44), 60, .16, '#183751', 2);
    frame(d, 4, white, 1);
    center(d, main, 42);
    return d;
}
function stockholm({ name, block }) {
    const main = label(text(name), 'Barlow Condensed', 27);
    const range = label(text(block), 'Barlow Condensed', 16);
    const w = Math.max(155, main.width + 36, range.width + 36);
    const d = enamel(w, range.width ? 86 : 58, .2, white, 3);
    frame(d, 3, ink, 1.5, 1);
    center(d, main, 41, ink);
    if (range.width) {
        rect(d, 3, 51, w - 6, 2, 0, ink);
        center(d, range, 75, ink);
    }
    return d;
}
function helsinki({ name, name2 }) {
    const main = label(text(name), 'Overpass', 22);
    const other = label(text(name2), 'Overpass', 22);
    const d = enamel(Math.max(173, main.width + 44, other.width + 44), other.width ? 90 : 56, .23, white, 2);
    put(d, main, 19, 37, ink);
    put(d, other, 19, 73, ink);
    return d;
}
function brussels({ name, name2 }) {
    const main = label(capitals(name), 'Barlow Condensed', 24, .04);
    const other = label(capitals(name2), 'Barlow Condensed', 24, .04);
    const w = Math.max(214, main.width + 55, other.width + 55);
    const d = enamel(w, other.width ? 111 : 72, .36, '#173f73', 8);
    frame(d, 6, white, 2, 4);
    center(d, main, other.width ? 45 : 48);
    if (other.width) {
        rect(d, w * .3, 55, w * .4, 1, 0, white);
        center(d, other, 90);
    }
    return d;
}
function dublin({ name, name2 }) {
    const english = text(name2);
    const main = label(capitals(english || name), 'Archivo Narrow', 27, .03);
    const irish = label(english ? capitals(name) : '', 'Archivo Narrow', 27, .03);
    const d = enamel(Math.max(204, main.width + 56, irish.width + 56), irish.width ? 100 : 68, .227, '#007cb0', 6);
    frame(d, 5, white, 2.5, 3);
    studs(d, 13);
    center(d, irish, 43);
    center(d, main, irish.width ? 85 : 47);
    return d;
}
function edinburgh({ name }) {
    const main = label(capitals(name), 'Archivo Narrow', 24, .06);
    const w = Math.max(172, main.width + 56);
    const d = stone(w, 72, .24, '#d0c1a7');
    rect(d, 7, 7, w - 14, 58, 1, '#282c2c');
    frame(d, 11, '#e3daca', 1);
    center(d, main, 47, '#eee6d7');
    return d;
}
function liverpool({ name, district }) {
    const main = label(capitals(name), 'Archivo Narrow', 34, .025);
    const postcode = label(capitals(district), 'Overpass', 21);
    const extra = postcode.width ? postcode.width + 24 : 0;
    const w = Math.max(173, main.width + 48) + extra;
    const d = enamel(w, 75, .2, '#f7f7f0', 5);
    frame(d, 4, ink, 2.6, 2);
    center(d, main, 54, ink, (w - extra) / 2);
    put(d, postcode, w - 19, 54, '#bb182c', 'right');
    return d;
}
function athens({ name, name2 }) {
    const main = text(name).toLocaleUpperCase('el').replace(/^ΟΔΟΣ /, '');
    const other = capitals(name2);
    const d = plate(300, 150, .3, '#25528c', 2);
    path(d, 'M25 9H275Q278 22 290 22V128Q278 128 275 141H25Q22 128 10 128V22Q22 22 25 9Z', white, 2.5);
    studs(d, 6, 6);
    studs(d, 6, 144);
    inscription(d, 'ΟΔΟΣ', other ? 42 : 56, 22, 248, white, true);
    inscription(d, main, other ? 82 : 106, 27, 250, white, true);
    if (other) {
        rect(d, 75, 90, 150, 2, 0, white);
        inscription(d, other, 123, 23, 250, white, true);
    }
    return d;
}
function istanbul({ name, district }) {
    const main = label(text(name).toLocaleUpperCase('tr'), 'Barlow Condensed', 31, .02);
    const area = label(text(district).toLocaleUpperCase('tr'), 'Archivo Narrow', 13, .04);
    const w = Math.max(186, main.width + 46, area.width + 46);
    const d = enamel(w, area.width ? 95 : 68, .25, '#c51e32', 4);
    if (area.width) {
        rect(d, 3, 3, w - 6, 26, 1, '#922334');
        rect(d, 3, 29, w - 6, 1.3, 0, white);
        put(d, area, 20, 22);
    }
    put(d, main, 20, area.width ? 77 : 49);
    return d;
}
function zurich({ name }) {
    const main = label(text(name), 'Overpass', 29);
    const d = enamel(Math.max(150, main.width + 40), 64, .18, '#0055a4', 5);
    frame(d, 3.5, white, 2.5, 2.5);
    center(d, main, 45);
    return d;
}
function polishStreet({ name, range }) {
    const full = text(name).replace(/^al\.? Jerozolimskie$/i, 'Aleje Jerozolimskie');
    const parts = /^(ulica|ul\.?|aleja|al\.?|plac|pl\.?|rondo|skwer|bulwar|most|park|osiedle) (.+)$/i.exec(full);
    // Plural Aleje belongs to the name on the blade, unlike the singular type aleja.
    const prefix = parts?.[1] ?? '';
    const kind = prefix.replace(/^ul\.?$/i, 'ulica').replace(/^al\.?$/i, 'aleja').replace(/^pl\.?$/i, 'plac');
    const numbers = [text(range?.from), text(range?.to)].filter(Boolean);
    return { kind, street: parts?.[2] ?? full, numbers };
}
// ZDM Warszawa, MSI §6 (1997): Humanist 777 Roman Condensed. Commercial, so a local face only.
const humanist = '"Humnst777 Cn BT", "Frutiger LT 57 Cn"';
function warsaw(sign) {
    const { kind, street, numbers } = polishStreet(sign);
    const face = 'Encode Sans Condensed';
    const type = label(kind, face, 40);
    const range = label(numbers.join('-'), face, 40);
    const main = label(street, face, 97);
    const area = label(text(sign.district), face, 40);
    const runs = [type, range, main, area];
    // Older cuts lack Polish letters, and a blade must not mix two faces.
    if (!runs.some(run => /[^\x00-\xff]/.test(run.value))) {
        for (const run of runs)
            run.family = `${humanist}, ${run.family}`;
    }
    // 280 mm blades, 45 mm end margins, four stock lengths.
    const needed = Math.max(main.width, area.width, type.width + range.width + 40) + 90;
    const w = [550, 800, 1050, 1350].find(width => width >= needed) ?? needed;
    const d = plate(w, 280, .28, '#1352ac', 0);
    rect(d, 0, 215, w, 65, 0, '#da2925');
    put(d, type, 45, 54);
    put(d, range, w - 45, 54, white, 'right');
    center(d, main, 175);
    center(d, area, 264);
    return d;
}
function szczecin(sign) {
    const { kind, street, numbers } = polishStreet(sign);
    const type = label(kind, 'Cabin', 36);
    const range = label(numbers.join(' - '), 'Cabin', 36);
    const main = label(street, 'Cabin', 94);
    const area = label(text(sign.district), 'Cabin', 40);
    const w = Math.max(980, main.width + 100, area.width + 70, type.width + 70, range.width * 2 + 100);
    const d = plate(w, 420, .42, white, 0);
    const blue = '#159ed3', green = '#18856d';
    // The two overlapping waves form the top of Szczecin's SIM street panels.
    const cross = w * .39, end = w - 8;
    path(d, `M8 84Q${w * .16} 43 ${cross} 62Q${w * .65} 27 ${end} 38V332H8Z`, green);
    path(d, `M8 84Q${w * .16} 43 ${cross} 62Q${w * .16} 90 8 181Z`, blue);
    path(d, `M${cross} 62Q${w * .65} 27 ${end} 38V121Q${w * .69} 107 ${cross} 62Z`, '#90c961');
    rect(d, 8, 339, w - 16, 73, 0, blue);
    center(d, type, 165);
    put(d, range, w - 40, 97, white, 'right');
    center(d, main, 287);
    center(d, area, 394);
    return d;
}
// Moscow's rectangular address plates pair a street panel with a separate number.
function moscow({ name, name2, block }) {
    const street = capitals(name);
    const kinds = 'УЛИЦА|ПЕРЕУЛОК|ПРОСПЕКТ|ПЛОЩАДЬ|БУЛЬВАР|НАБЕРЕЖНАЯ|ШОССЕ|ПРОЕЗД|ТУПИК|АЛЛЕЯ';
    const prefix = new RegExp(`^(${kinds}) (.+)$`).exec(street);
    const suffix = new RegExp(`^(.+) (${kinds})$`).exec(street);
    const main = label(prefix?.[2] ?? suffix?.[1] ?? street, 'Overpass', 40, .025);
    const type = label(prefix?.[1] ?? suffix?.[2] ?? '', 'Overpass', 17, .115);
    const latin = label(text(name2), 'Overpass', 15);
    const number = label(capitals(block), 'Overpass', 58);
    const w = Math.max(320, main.width + 48, type.width + 48, latin.width + 48);
    const end = number.width ? Math.max(130, number.width + 40) : 0;
    const d = drawing(w + (end ? end + 34 : 0), 130, .3);
    const section = (x, width) => {
        panel(d, '#0b4376', 6, { x, y: 0, width, height: 130 });
        rect(d, x + 9, 9, width - 18, 112, 3, white, 2);
    };
    section(0, w);
    const baseline = 85 + (latin.width ? 13 : 0) - (type.width ? 15 : 0);
    center(d, latin, baseline - 53, white, w / 2);
    center(d, main, baseline, white, w / 2);
    center(d, type, baseline + 29, white, w / 2);
    if (end) {
        section(w + 34, end);
        center(d, number, 94, white, w + 34 + end / 2);
    }
    return d;
}
export const europe = {
    lisbon, rome, venice, florence, madrid, barcelona, amsterdam, vienna, prague, budapest,
    copenhagen, stockholm, helsinki, brussels, dublin, edinburgh, liverpool, athens, istanbul, zurich,
    warsaw, szczecin, moscow,
};
