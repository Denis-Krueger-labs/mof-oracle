// The room and the things in it, drawn as hard-edged pixel art.
type Ctx = CanvasRenderingContext2D;
const BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function rng(seed: number){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
const dot = (c: Ctx, x: number, y: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
/** A filled block with a one-pixel outline and lit top-left edge. */
function block(c: Ctx, x: number, y: number, w: number, h: number, fill: string, light: string, line = '#1c1018') {
  dot(c, x, y, w, h, line); dot(c, x + 1, y + 1, w - 2, h - 2, fill);
  dot(c, x + 1, y + 1, w - 2, 1, light); dot(c, x + 1, y + 1, 1, h - 2, light);
}

/** Where something stands on the table: centre of its base and how wide it is. */
export interface Shadow { x: number; y: number; w: number }
export interface Room { width: number; height: number; table: number; lamp: {x: number; y: number}; shadows?: Shadow[] }

/** Plank wall, ceiling beam, table top, and the lantern's dithered amber light. */
export function paintRoom(c: Ctx, {width, height, table, lamp, shadows = []}: Room) {
  const r = rng(418);
  const plank = 22, shades = ['#2a1a22', '#2d1c23', '#261820', '#30202a'];
  for (let x = 0; x < width; x += plank) {
    dot(c, x, 0, plank, table, shades[Math.floor(r() * shades.length)]);
    dot(c, x, 0, 1, table, '#160d14'); dot(c, x + 1, 0, 1, table, '#3a2830');
    for (let i = 0; i < table / 26; i++) dot(c, x + 3 + Math.floor(r() * (plank - 7)), Math.floor(r() * table), 1, 4 + Math.floor(r() * 12), r() > .5 ? '#1e121a' : '#38252c');
    if (r() > .6) { const ky = Math.floor(r() * table); dot(c, x + 8, ky, 5, 3, '#1b1017'); dot(c, x + 9, ky + 1, 3, 1, '#46303a'); }
  }
  // Ceiling beam with pegs.
  dot(c, 0, 0, width, 9, '#3b2420'); dot(c, 0, 8, width, 2, '#170d10'); dot(c, 0, 1, width, 1, '#5a3a2c');
  for (let x = 14; x < width; x += 74) block(c, x, 3, 4, 4, '#8a6248', '#b98d66');
  // A string of tiny lamps, swagged under the beam.
  const bulbs = ['#ffd27a', '#ff9ec4', '#9fe0c0', '#c3a3ff'];
  for (let x = 0; x < width; x++) {
    const t = (x % 68) / 68, y = 10 + Math.round(Math.sin(t * Math.PI) * 4);
    dot(c, x, y, 1, 1, '#140b10');
    if (x % 17 === 8) {
      const color = bulbs[Math.floor(x / 17) % bulbs.length];
      for (let dy = -3; dy <= 6; dy++) for (let dx = -4; dx <= 5; dx++) if (Math.hypot(dx - .5, dy - 2) < 4.6 && (dx + dy) % 2 === 0) dot(c, x + dx, y + dy, 1, 1, color + '30');
      dot(c, x, y + 1, 2, 1, '#6a4a3a'); dot(c, x, y + 2, 2, 3, color); dot(c, x, y + 2, 1, 1, '#fff8e8');
    }
  }
  // Table: a lit front edge, then boards running sideways.
  const rows = ['#5b382a', '#633e2d', '#553427'];
  for (let y = table, i = 0; y < height; y += 14, i++) {
    dot(c, 0, y, width, 14, rows[i % rows.length]);
    dot(c, 0, y, width, 1, '#241418');
    for (let k = 0; k < width / 30; k++) dot(c, Math.floor(r() * width), y + 3 + Math.floor(r() * 9), 5 + Math.floor(r() * 18), 1, r() > .5 ? '#472a22' : '#76503a');
  }
  dot(c, 0, table - 2, width, 2, '#140b0f'); dot(c, 0, table, width, 3, '#a0704c'); dot(c, 0, table + 3, width, 1, '#2a1718');
  // Lantern light: a few flat rings, blended by ordered dithering so no gradient appears.
  const reach = Math.max(60, Math.min(width, height) * .62);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const d = Math.hypot(x - lamp.x, (y - lamp.y) * 1.15) / reach;
    if (d >= 1) continue;
    const level = (1 - d) * 4, band = Math.floor(level) + (((level % 1) * 16 > BAYER[(y % 4) * 4 + x % 4]) ? 1 : 0);
    if (band) dot(c, x, y, 1, 1, `rgba(255,170,74,${(band * .045).toFixed(3)})`);
  }
  // Soft contact shadows, so nothing floats. The light is on the left, so they lean right.
  for (const {x, y, w} of shadows) {
    const rx = w / 2 + 3, ry = Math.max(3, Math.min(7, w / 11)), cx = x + 3;
    for (let dy = -Math.ceil(ry); dy <= ry; dy++) for (let dx = -Math.ceil(rx); dx <= rx; dx++) {
      const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (d <= 1 && (d < .55 || (dx + dy) % 2 === 0)) dot(c, Math.round(cx + dx), Math.round(y + dy), 1, 1, '#14070b66');
    }
  }
  // Night settles in the corners.
  for (let y = 0; y < table; y++) for (let x = 0; x < width; x++) {
    const d = Math.max(0, Math.abs(x / width - .5) * 2 - .55) / .45;
    if (d * 10 > BAYER[(y % 4) * 4 + x % 4]) dot(c, x, y, 1, 1, '#0b061166');
  }
}

export type Prop = 'book' | 'note' | 'lantern' | 'mug' | 'steam' | 'plant' | 'shelf' | 'herbs' | 'silk' | 'mori' | 'candle' | 'frame' | 'books' | 'ivy' | 'magnifier' | 'biscuit' | 'leaf';
export const PROP_SIZE: Record<Prop, [number, number]> = {
  book: [80, 60], note: [60, 62], lantern: [48, 92], mug: [56, 48], steam: [36, 32], plant: [82, 110], shelf: [74, 52], herbs: [64, 46], silk: [19, 15],
  mori: [84, 66], candle: [38, 54], frame: [46, 58], books: [62, 52], ivy: [44, 96],
  magnifier: [40, 18], biscuit: [22, 14], leaf: [16, 9],
};
/** Sprites with more than one frame are painted as a vertical strip and stepped with CSS. */
export const FRAMES: Partial<Record<Prop, number>> = {steam: 8, candle: 4, mori: 4};

const LINE = '#1c1018';
/** A pixel ellipse, optionally tilted, with outline and a lit upper-left. */
function oval(c: Ctx, cx: number, cy: number, rx: number, ry: number, fill: string, light: string, tilt = 0) {
  const cos = Math.cos(tilt), sin = Math.sin(tilt), reach = Math.ceil(Math.max(rx, ry));
  const inside = (x: number, y: number) => { const u = x * cos + y * sin, v = y * cos - x * sin; return u * u / (rx * rx) + v * v / (ry * ry) <= 1; };
  for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) {
    if (!inside(x, y)) continue;
    const edge = !inside(x + 1, y) || !inside(x - 1, y) || !inside(x, y + 1) || !inside(x, y - 1);
    dot(c, cx + x, cy + y, 1, 1, edge ? LINE : (x / rx + y / ry < -.45) ? light : fill);
  }
}
/** Rows of [inset-left, y, width] bars, used for round-bellied shapes. */
function turned(c: Ctx, center: number, top: number, halves: number[], tones: [string, string, string, string]) {
  const [dark, mid, light, shine] = tones;
  halves.forEach((half, row) => {
    const y = top + row, x = center - half, w = half * 2;
    dot(c, x - 1, y, w + 2, 1, LINE); dot(c, x, y, w, 1, mid);
    dot(c, x, y, Math.ceil(w * .28), 1, light); dot(c, x + Math.floor(w * .12), y, 1, 1, shine); dot(c, x + Math.floor(w * .7), y, Math.floor(w * .3), 1, dark);
  });
  dot(c, center - halves[0], top - 1, halves[0] * 2, 1, LINE); dot(c, center - halves[halves.length - 1], top + halves.length, halves[halves.length - 1] * 2, 1, LINE);
}

const MOTH = [
  '.....#.......#.....',
  '......#.....#......',
  '.###...#...#...###.',
  '######..###..######',
  '##.#####.#.#####.##',
  '.#################.',
  '..######.#.######..',
  '...####..#..####...',
  '..#####.###.#####..',
  '..##.##..#..##.##..',
  '...###.......###...',
];
// A very small Bombyx mori: cream wings, feathery antennae, black bead eyes.
const SILK = [
  '....a.........a....',
  '...a.a.......a.a...',
  '....aa.......aa....',
  '.....aa.....aa.....',
  '.oooo..offfo..oooo.',
  'owwwwo.fefef.owwwwo',
  'owwswwoffffffowwswo',
  'owwwswwfffffwwswwwo',
  '.owwwwwwfffwwwwwwo.',
  '..oowwwsffffswwoo..',
  '...owwwwofffowwwo..',
  '...owwwo.fff.owwwo.',
  '....ooo..ofo..ooo..',
  '.........ofo.......',
  '..........o........',
];
const SILK_TONES: Record<string, string> = {a: '#c9a878', o: '#8a7466', w: '#f7f0e2', s: '#d9cbb8', f: '#fffaf0', e: LINE};
const BRASS: [string, string, string, string] = ['#6e4a2c', '#a87a42', '#d3a55c', '#ffe2a0'];

const PAINT: Record<Prop, (c: Ctx, frame: number) => void> = {
  // A closed leather field journal: one spine wraps the front cover, pages and back cover.
  book(c) {
    block(c, 14, 46, 60, 9, '#e3cfa6', '#fff0c8');                        // page edges
    for (const y of [49, 51]) dot(c, 16, y, 56, 1, y === 49 ? '#cdb488' : '#b39a70');
    block(c, 14, 53, 61, 6, '#43223a', '#6d3d5a');                        // back cover
    block(c, 14, 2, 61, 46, '#5a2f4a', '#8a4f70');                        // front cover
    const r = rng(12);
    for (let i = 0; i < 140; i++) dot(c, 18 + Math.floor(r() * 54), 4 + Math.floor(r() * 41), 1 + Math.floor(r() * 2), 1, r() > .5 ? '#6b3a58' : '#4b2640');
    // Spine: a single piece from the top of the book to the bottom.
    block(c, 3, 2, 13, 57, '#43223a', '#6d3d5a');
    dot(c, 3, 2, 1, 1, '#0000'); dot(c, 14, 3, 1, 55, '#2f1628');
    for (const y of [8, 15, 38, 45]) { dot(c, 4, y, 11, 2, '#d9a95f'); dot(c, 4, y, 11, 1, '#ffe2a0'); }
    // Tooled gold border and corner pieces.
    for (const [x, y, w, h] of [[20, 7, 50, 1], [20, 42, 50, 1], [20, 7, 1, 36], [69, 7, 1, 36]]) dot(c, x, y, w, h, '#b8864a');
    for (const [x, y, dx, dy] of [[18, 5, 1, 1], [71, 5, -1, 1], [18, 44, 1, -1], [71, 44, -1, -1]]) for (let i = 0; i < 6; i++) { dot(c, x + i * dx, y, 1, 1, '#ffd88a'); dot(c, x, y + i * dy, 1, 1, '#ffd88a'); dot(c, x + (i % 3) * dx, y + dy, 1, 1, '#d9a95f'); }
    MOTH.forEach((row, y) => [...row].forEach((v, x) => { if (v !== '#') return; dot(c, 36 + x, 20 + y, 1, 1, '#2f1628'); dot(c, 35 + x, 19 + y, 1, 1, y < 5 ? '#ffdf9c' : '#f0c675'); }));
    block(c, 68, 21, 11, 9, '#a87a42', '#ffe2a0'); dot(c, 72, 24, 3, 3, LINE);
    dot(c, 58, 48, 5, 12, '#c4525f'); dot(c, 58, 48, 2, 12, '#e07683'); dot(c, 60, 58, 1, 2, LINE);
  },
  // Creased paper with a pin, a few handwritten lines, a doodled moth and a wax seal.
  note(c) {
    dot(c, 8, 9, 50, 51, '#0d070b66');
    block(c, 4, 4, 52, 54, '#ead9b5', '#fff3d4');
    dot(c, 5, 31, 50, 1, '#d8c49c'); dot(c, 5, 32, 50, 1, '#f6e8c8');
    const r = rng(31);
    for (let i = 0; i < 90; i++) dot(c, 6 + Math.floor(r() * 48), 6 + Math.floor(r() * 50), 1, 1, '#d4bf95');
    for (let i = 0; i < 5; i++) for (let x = 10; x < 49 - (i === 4 ? 18 : 0); x += 2) if ((x * 7 + i * 13) % 11 > 2) { dot(c, x, 16 + i * 6 + ((x + i) % 3 === 0 ? -1 : 0), 2, 1, '#5a3c48'); if ((x + i * 5) % 9 === 0) dot(c, x, 14 + i * 6, 1, 2, '#5a3c48'); }
    for (const [x, y, w] of [[13, 46, 3], [20, 46, 3], [14, 47, 8], [15, 48, 6], [17, 49, 2], [16, 45, 1], [19, 45, 1]]) dot(c, x, y, w, 1, '#7a5566');
    oval(c, 42, 49, 6, 6, '#a63d52', '#d46a7c'); dot(c, 40, 48, 5, 1, '#6d2436'); dot(c, 42, 46, 1, 5, '#6d2436');
    dot(c, 49, 51, 7, 7, '#c9b48c'); dot(c, 49, 51, 7, 1, LINE); dot(c, 49, 51, 1, 7, LINE);
    oval(c, 30, 6, 5, 5, '#c99250', '#ffe9b0'); dot(c, 29, 4, 2, 1, '#fff6d8');
  },
  lantern(c) {
    // Carrying ring
    for (let a = 0; a < 40; a++) { const t = Math.PI + a / 39 * Math.PI; const x = Math.round(24 + Math.cos(t) * 10), y = Math.round(14 + Math.sin(t) * 12); dot(c, x - 1, y - 1, 3, 3, LINE); }
    for (let a = 0; a < 40; a++) { const t = Math.PI + a / 39 * Math.PI; dot(c, Math.round(24 + Math.cos(t) * 10), Math.round(14 + Math.sin(t) * 12), 1, 1, a < 18 ? '#ffe2a0' : '#a87a42'); }
    // Chimney, roof and collar
    turned(c, 24, 9, [4, 4, 5, 5], BRASS); dot(c, 20, 11, 8, 1, LINE);
    turned(c, 24, 14, [7, 9, 11, 13, 15, 17, 18, 19], BRASS);
    for (const x of [15, 22, 29]) dot(c, x, 19, 3, 2, LINE);
    turned(c, 24, 23, [20, 20, 19], BRASS);
    // Glass, brightest around the flame
    block(c, 7, 27, 34, 45, '#c06f2a', '#ffd384');
    const ring = (rx: number, ry: number, color: string) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry))); dot(c, Math.max(9, 24 - w), 51 + y, Math.min(30, w * 2), 1, color); } };
    ring(17, 21, '#d9832f'); ring(14, 18, '#ea9c3c'); ring(10, 15, '#f6b752'); ring(7, 12, '#ffd070');
    // Flame and wick
    ([[1, 40], [1, 42], [2, 44], [3, 46], [4, 48], [5, 50], [5, 52], [5, 54], [4, 56], [3, 58]] as const).forEach(([h, y]) => dot(c, 24 - h, y, h * 2, 2, '#ffe79a'));
    ([[1, 48], [2, 50], [3, 52], [3, 54], [2, 56]] as const).forEach(([h, y]) => dot(c, 24 - h, y, h * 2, 2, '#fffbe6'));
    dot(c, 23, 56, 2, 5, '#5a3020'); dot(c, 23, 58, 2, 1, '#8fb6ff');
    block(c, 17, 61, 14, 6, '#a87a42', '#ffe2a0'); block(c, 20, 66, 8, 5, '#6e4a2c', '#a87a42');
    // Reflections and the cage
    for (let i = 0; i < 16; i++) { dot(c, 11 + Math.floor(i / 3), 46 - i, 1, 2, '#fff3cf88'); if (i < 9) dot(c, 14 + Math.floor(i / 3), 40 - i, 1, 1, '#fff3cf66'); }
    for (const x of [7, 14, 32, 39]) { dot(c, x, 27, 2, 45, '#5a3c28'); dot(c, x, 27, 1, 45, x === 7 || x === 14 ? '#c99b55' : '#8a6236'); }
    dot(c, 8, 67, 32, 2, '#5a3c28'); dot(c, 8, 67, 32, 1, '#a87a42');
    // Foot with the wick key
    turned(c, 24, 73, [18, 19, 20], BRASS); turned(c, 24, 77, [13, 12, 12, 13], BRASS); turned(c, 24, 82, [16, 18, 20, 21, 22, 22, 22], BRASS);
    dot(c, 5, 85, 38, 1, '#6e4a2c'); for (let x = 9; x < 40; x += 6) dot(c, x, 87, 2, 1, '#ffe2a0');
    block(c, 39, 74, 7, 5, '#a87a42', '#ffe2a0');
  },
  mug(c) {
    // Saucer, handle, round belly, rim and coffee.
    turned(c, 24, 40, [23, 25, 24, 19], ['#5c3858', '#8c5a86', '#b985b0', '#e6bede']);
    oval(c, 43, 22, 11, 12, '#8c5a86', '#c99ac2'); oval(c, 43, 22, 6, 7, '#2d1b22', '#2d1b22');
    turned(c, 24, 10, [...Array<number>(22).fill(18), 17, 17, 16, 15, 14, 13, 11, 10], ['#5c3858', '#8c5a86', '#b985b0', '#f0d0ea']);
    dot(c, 7, 13, 34, 1, '#f4dfb5'); dot(c, 8, 35, 32, 1, '#f4dfb5');
    oval(c, 24, 9, 19, 6, '#e6bede', '#ffe4f8'); oval(c, 24, 9, 15, 4, '#4a2a1c', '#7a4a2e'); dot(c, 17, 7, 6, 1, '#d9a87a'); dot(c, 15, 8, 3, 1, '#b98a62');
    // A moth glazed on the front.
    MOTH.forEach((row, y) => [...row].forEach((v, x) => { if (v !== '#') return; dot(c, 16 + x, 21 + y, 1, 1, '#4b2e48'); dot(c, 15 + x, 20 + y, 1, 1, y < 5 ? '#fff0cc' : '#f4dfb5'); }));
  },
  // Three wisps climbing; eight frames loop seamlessly.
  steam(c, frame) {
    ([[9, 2.6, 0, 6], [19, 3.2, 2.4, 0], [28, 2.2, 4.4, 9]] as const).forEach(([base, amp, phase, start]) => {
      for (let y = 31; y >= start; y--) {
        if ((y + 2 * frame + start) % 16 >= 12) continue;
        const x = base + Math.round(Math.sin(y * Math.PI / 11 + frame * Math.PI / 4 + phase) * amp * .8);
        dot(c, x, y, y > 14 ? 2 : 1, 1, y > 20 ? '#f4ecfce0' : y > 11 ? '#e3d8f2a8' : '#d3c8e866');
      }
    });
  },
  // The big one: a leafy friend that stands at the back of the table.
  plant(c) {
    const stem = (x0: number, y0: number, x1: number, y1: number) => { for (let i = 0; i <= 44; i++) { const t = i / 44; dot(c, Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t * t), 2, 2, '#3b5a40'); } };
    const leaf = (x: number, y: number, rx: number, ry: number, tilt: number, fill: string, light: string) => {
      oval(c, x, y, rx, ry, fill, light, tilt);
      for (let i = -rx + 2; i < rx - 2; i++) { const px = x + Math.round(Math.cos(tilt) * i), py = y + Math.round(Math.sin(tilt) * i); dot(c, px, py, 1, 1, '#2f5540'); if (i % 3 === 0) for (let k = 2; k < ry - 1; k += 2) { dot(c, px + Math.round(Math.sin(tilt) * k + Math.cos(tilt) * k), py - Math.round(Math.cos(tilt) * k - Math.sin(tilt) * k), 1, 1, '#3d6b4f'); dot(c, px - Math.round(Math.sin(tilt) * k - Math.cos(tilt) * k), py + Math.round(Math.cos(tilt) * k + Math.sin(tilt) * k), 1, 1, '#3d6b4f'); } }
    };
    for (const [x, y] of [[14, 52], [66, 34], [36, 11], [68, 64], [20, 26], [57, 15], [46, 46], [12, 72]]) stem(40, 82, x, y);
    leaf(36, 14, 15, 9, -1.35, '#4f8263', '#8cc295');
    leaf(59, 19, 13, 8, -.85, '#447257', '#79ab84');
    leaf(20, 29, 16, 10, .75, '#447257', '#79ab84');
    leaf(64, 38, 17, 11, -.55, '#4f8263', '#8cc295');
    leaf(16, 54, 15, 10, .15, '#5d9270', '#9fd0a4');
    leaf(45, 46, 15, 10, -1.1, '#447257', '#79ab84');
    leaf(65, 67, 15, 9, .5, '#5d9270', '#9fd0a4');
    leaf(27, 68, 12, 8, .95, '#4f8263', '#8cc295');
    leaf(13, 75, 9, 6, -.3, '#447257', '#79ab84');
    turned(c, 40, 80, [22, 23, 23, 23, 22], ['#8f4e34', '#b96a46', '#d68a62', '#f2b48c']);
    dot(c, 21, 79, 38, 2, '#3a241c');
    turned(c, 40, 86, [20, 20, 19, 19, 19, 18, 18, 18, 17, 17, 17, 16, 16, 16, 15, 15, 15, 15], ['#7a3f2a', '#a9603f', '#c87c56', '#e8a47c']);
    for (let x = 24; x < 54; x += 5) { dot(c, x, 92, 3, 1, '#f4dfb5'); dot(c, x + 2, 93, 3, 1, '#f4dfb5'); }
    turned(c, 40, 105, [20, 21, 19], ['#7a3f2a', '#a9603f', '#c87c56', '#e8a47c']);
    stem(55, 80, 66, 94); leaf(68, 96, 9, 6, 1.1, '#5d9270', '#9fd0a4');
  },
  // Mori, very eepy, curled on a cushion on her own shelf. Do not wake: occasionally angry.
  mori(c, frame) {
    const up = frame >= 2 ? 1 : 0, fur = '#5a5070', lit = '#877aa6', dark = '#382f4a', cream = '#e6dacd';
    // Shelf and brackets
    block(c, 0, 50, 84, 7, '#6a4330', '#a0704c'); dot(c, 2, 54, 80, 1, '#54331f');
    for (const x of [9, 70]) { block(c, x, 56, 6, 8, '#4a2e24', '#6a4330'); dot(c, x + 1, 63, 4, 2, '#4a2e24'); }
    // Plump cushion with a piped seam and tassels
    turned(c, 42, 40, [33, 36, 38, 39, 39, 39, 38, 36, 33], ['#6d2b45', '#a8456a', '#cc6a8c', '#f0a3bd']);
    dot(c, 8, 45, 68, 1, '#f0c675');
    for (const x of [3, 79]) { dot(c, x, 46, 3, 2, '#f0c675'); dot(c, x, 48, 1, 4, '#f0c675'); dot(c, x + 2, 48, 1, 4, '#d9a95f'); }
    // Body, with tabby stripes and a lit back
    oval(c, 49, 30 - up, 27, 13 + up, fur, lit);
    for (const x of [44, 53, 62]) { dot(c, x, 18 - up, 3, 7, dark); dot(c, x + 2, 25 - up, 2, 3, dark); }
    // Ears
    for (const [x, lean] of [[10, 0], [28, 1]] as const) {
      const ear = (row: number) => ({left: x + (lean ? 8 - row : 0), w: 3 + row});
      for (let row = 0; row < 9; row++) { const {left, w} = ear(row); dot(c, left - 1, 15 + row, w + 2, 2, LINE); }
      for (let row = 0; row < 9; row++) { const {left, w} = ear(row); dot(c, left, 16 + row, w, 1, fur); if (row > 2) dot(c, left + 2, 16 + row, Math.max(1, w - 4), 1, '#e09aac'); }
    }
    // Head, stripes, closed eyes, muzzle, nose and whiskers
    oval(c, 24, 31, 16, 12, fur, lit);
    for (const x of [20, 24, 28]) dot(c, x, 21, 2, x === 24 ? 5 : 3, dark);
    for (const x of [14, 28]) { dot(c, x, 29, 1, 1, '#f4dfb5'); dot(c, x + 1, 30, 5, 1, '#f4dfb5'); dot(c, x + 6, 29, 1, 1, '#f4dfb5'); }
    for (const x of [12, 31]) dot(c, x, 33, 4, 2, '#e09aac88');
    oval(c, 24, 37, 8, 5, cream, '#fbf5ec'); dot(c, 22, 34, 5, 1, '#e08798'); dot(c, 23, 35, 3, 1, '#e08798'); dot(c, 24, 36, 1, 3, '#7a5a60'); dot(c, 22, 39, 2, 1, '#7a5a60'); dot(c, 25, 39, 2, 1, '#7a5a60');
    for (const x of [2, 38]) { dot(c, x, 35, 8, 1, '#efe6da99'); dot(c, x, 39, 8, 1, '#efe6da99'); }
    // Tail wrapped round the front, with a cream tip
    const tail = (i: number) => { const t = i / 44; return [Math.round(72 - 35 * t), Math.round(30 + Math.sin(t * Math.PI * .7) * 11)] as const; };
    for (let i = 0; i <= 44; i++) { const [x, y] = tail(i); dot(c, x - 1, y - 1, 8, 8, LINE); }
    for (let i = 0; i <= 44; i++) { const [x, y] = tail(i); dot(c, x, y, 6, 6, i > 36 ? cream : i % 10 < 4 ? dark : fur); }
    // One tucked paw
    oval(c, 36, 42, 6, 3, cream, '#fbf5ec');
    // Two drifting "z"s
    const z = (x: number, y: number, size: number) => { dot(c, x, y, size, 1, '#efe7fa'); for (let i = 1; i < size - 1; i++) dot(c, x + size - 1 - i, y + i, 1, 1, '#efe7fa'); dot(c, x, y + size - 1, size, 1, '#efe7fa'); };
    z(48 + frame * 2, 11 - frame * 2, 4); z(61 + frame * 2, 10 - frame, 6);
  },
  // A candlestick for the table: saucer, finger loop and a dripping candle.
  candle(c, frame) {
    const lean = [0, 1, 0, -1][frame], tall = [0, 2, -1, 1][frame];
    for (let y = 0; y < 30; y++) for (let x = 0; x < 28; x++) { const d = Math.hypot(x - 14, y - 14); if (d < 13.5 && (x + y) % 2 === 0) dot(c, x, y, 1, 1, d < 8 ? '#ffc86a40' : '#ffb04a22'); }
    oval(c, 30, 49, 7, 6, '#a87a42', '#ffe2a0'); oval(c, 30, 49, 3, 2, '#2d1b22', '#2d1b22');
    block(c, 10, 22, 9, 28, '#e8ddc6', '#fffaf0'); dot(c, 11, 26, 2, 8, '#fffaf0'); dot(c, 16, 23, 2, 6, '#cbbd9f'); dot(c, 9, 24, 2, 6, '#e8ddc6'); dot(c, 18, 33, 2, 5, '#e8ddc6');
    turned(c, 14, 47, [8, 9, 13, 14, 14, 12], BRASS);
    dot(c, 13, 18, 2, 5, '#3a241c');
    for (let y = 6 - tall; y <= 19; y++) { const t = (y - (6 - tall)) / (13 + tall); const half = Math.max(1, Math.round(Math.sin(Math.min(1, t) * Math.PI * .8) * 4)); const x = 14 + Math.round(lean * (1 - t) * 2); dot(c, x - half, y, half * 2, 1, '#ff9c3a'); if (t > .3) dot(c, x - Math.max(1, half - 1), y, Math.max(2, half * 2 - 2), 1, '#ffd766'); if (t > .55) dot(c, x - 1, y, 2, 1, '#fffbe6'); }
  },
  // A framed chart of moon phases.
  frame(c) {
    for (let i = 0; i <= 18; i++) { dot(c, 23 - i, 2 + Math.floor(i / 2.4), 1, 1, '#c9a878'); dot(c, 23 + i, 2 + Math.floor(i / 2.4), 1, 1, '#c9a878'); }
    dot(c, 22, 0, 3, 3, '#d3a55c');
    block(c, 1, 9, 44, 48, '#6a4330', '#a0704c'); block(c, 5, 13, 36, 40, '#231a3a', '#3d3060');
    // New, crescent, quarter, gibbous, full and back down again.
    const phases: [number, number, number, boolean?][] = [[14, 21, 0], [23, 19, 1], [32, 21, 2], [33, 32, 3], [23, 34, 4], [13, 32, 3, true]];
    phases.forEach(([cx, cy, phase, waning]) => {
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
        if (x * x + y * y > 17) continue;
        const half = Math.sqrt(17 - y * y), lit = phase > 0 && (waning ? -x : x) >= half * (1 - phase / 2);
        dot(c, cx + x, cy + y, 1, 1, lit ? '#ffe6b4' : '#4f4270');
      }
    });
    for (const [x, y] of [[9, 16], [37, 17], [9, 41], [36, 40], [23, 26]]) dot(c, x, y, 1, 1, '#d8c8f0');
    for (let x = 12; x < 35; x += 2) if (x % 8 !== 2) dot(c, x, 47, 2, 1, '#b7a6d8');
  },
  // Small clutter: the things that get put down and stay there.
  magnifier(c) {
    for (let i = 0; i < 17; i++) { const x = 21 + i, y = 9 + Math.floor(i * .35); dot(c, x, y - 1, 2, 5, LINE); if (i > 0 && i < 16) dot(c, x, y, 2, 3, i < 4 ? '#d3a55c' : '#7a4a30'); if (i > 3 && i < 16) dot(c, x, y, 1, 1, '#a0704c'); }
    oval(c, 12, 8, 11, 7, '#d3a55c', '#ffe2a0'); oval(c, 12, 8, 8, 5, '#56708a', '#a9cbe0'); dot(c, 8, 5, 4, 1, '#e8f6ff'); dot(c, 7, 6, 2, 1, '#e8f6ff');
  },
  biscuit(c) {
    oval(c, 11, 8, 10, 5, '#c98d4e', '#e8b877'); dot(c, 3, 11, 16, 1, '#8f5d31');
    for (const [x, y] of [[6, 7], [11, 5], [15, 8], [10, 10]]) { dot(c, x, y, 2, 2, '#4a2a1c'); dot(c, x, y, 1, 1, '#7a4a2e'); }
    dot(c, 20, 12, 2, 1, '#c98d4e'); dot(c, 1, 3, 1, 1, '#c98d4e');
  },
  leaf(c) {
    oval(c, 8, 4, 7, 3, '#5d9270', '#9fd0a4', -.2); for (let x = 3; x < 13; x++) dot(c, x, 5 - Math.floor((x - 3) / 4), 1, 1, '#2f5540'); dot(c, 1, 6, 2, 1, '#3b5a40');
  },
  // A small stack of reading, an inkwell and a quill.
  books(c) {
    const lying = (x: number, y: number, w: number, fill: string, light: string) => { block(c, x, y, w, 11, fill, light); dot(c, x + w - 7, y + 2, 6, 7, '#e3cfa6'); dot(c, x + w - 7, y + 4, 6, 1, '#b39a70'); dot(c, x + w - 7, y + 6, 6, 1, '#b39a70'); dot(c, x + 6, y + 1, 2, 9, '#f0c675'); dot(c, x + 11, y + 1, 1, 9, '#f0c675'); };
    lying(1, 40, 60, '#3f6a63', '#67998f'); lying(5, 30, 50, '#7a3f52', '#a76377'); lying(3, 20, 46, '#5a5486', '#8b84b8');
    for (let i = 0; i < 17; i++) { const x = 30 + i, y = 14 - Math.floor(i * .82); dot(c, x, y, 2, 2, '#f7f0e2'); if (i > 3) { dot(c, x - 1, y - 2, 2, 2, '#e3d8c8'); dot(c, x + 2, y + 1, 2, 1, '#cbbd9f'); } }
    block(c, 22, 10, 13, 11, '#2b2a4a', '#6b6a9a'); block(c, 25, 7, 7, 4, '#8a6248', '#c99b6d'); dot(c, 24, 13, 2, 5, '#c9c8f055');
  },
  // A hanging pot with trailing ivy.
  ivy(c) {
    for (let i = 0; i <= 28; i++) { dot(c, Math.round(22 - 14 * i / 28), i, 1, 1, '#c9a878'); dot(c, Math.round(22 + 14 * i / 28), i, 1, 1, '#c9a878'); dot(c, 22, i, 1, 1, '#a8895e'); }
    const r = rng(9);
    ([[6, 30, 46], [13, 36, 56], [30, 36, 40], [38, 30, 60], [22, 40, 26]] as const).forEach(([x, y, long]) => {
      for (let i = 0; i < long; i++) { const vx = x + Math.round(Math.sin(i / 6 + x) * 2), vy = y + i; dot(c, vx, vy, 1, 1, '#3b5a40'); if (i % 7 === 3) oval(c, vx + (r() > .5 ? 3 : -3), vy, 3, 2, r() > .5 ? '#4f8263' : '#5d9270', '#9fd0a4', r() - .5); }
    });
    turned(c, 22, 28, [16, 17, 17, 15, 14, 14, 13, 12, 11, 10, 9, 8, 6], ['#7a3f2a', '#a9603f', '#c87c56', '#e8a47c']);
    for (const [x, y] of [[10, 28], [18, 26], [27, 27], [34, 29], [23, 24]]) oval(c, x, y, 5, 3, '#4f8263', '#8cc295', (x - 22) / 30);
  },
  shelf(c) {
    const jar = (x: number, y: number, fill: string, shine: string) => {
      block(c, x + 3, y, 12, 5, '#8a6248', '#c99b6d'); dot(c, x + 5, y + 2, 8, 1, '#5a3c28');
      block(c, x, y + 4, 18, 27, '#4a4563', '#8d88ad');
      dot(c, x + 2, y + 13, 14, 16, fill); dot(c, x + 2, y + 13, 14, 1, shine);
      const r = rng(x + 3); for (let i = 0; i < 16; i++) dot(c, x + 3 + Math.floor(r() * 12), y + 15 + Math.floor(r() * 13), 1, 1, shine);
      block(c, x + 4, y + 18, 10, 7, '#ead9b5', '#fff3d4'); dot(c, x + 6, y + 21, 6, 1, '#6b4a55');
      dot(c, x + 2, y + 7, 2, 20, '#e3e6ff66');
    };
    jar(4, 9, '#7d5a9e', '#c7a6e6'); jar(24, 9, '#b9803c', '#ffd98a');
    ([[45, 17, 7, 23, '#3f6a63', '#67998f'], [52, 12, 7, 28, '#7a3f52', '#a76377'], [59, 19, 6, 21, '#5a5486', '#8b84b8']] as const).forEach(([x, y, w, h, fill, light]) => { block(c, x, y, w, h, fill, light); dot(c, x + 1, y + 4, w - 2, 1, '#f0c675'); dot(c, x + 1, y + h - 5, w - 2, 1, '#f0c675'); });
    block(c, 1, 40, 72, 6, '#6a4330', '#a0704c'); dot(c, 3, 43, 68, 1, '#54331f');
    for (const x of [7, 62]) { block(c, x, 45, 5, 6, '#4a2e24', '#6a4330'); dot(c, x + 1, 50, 3, 2, '#4a2e24'); }
  },
  herbs(c) {
    block(c, 1, 0, 62, 4, '#8a6248', '#c99b6d');
    const r = rng(77);
    ([[11, ['#4f7a5c', '#6f9e7a', '#9cc7a2']], [32, ['#7a5f99', '#9a7fb8', '#c9b0e4']], [53, ['#8a7a45', '#b09c58', '#dcc983']]] as const).forEach(([x, tones]) => {
      dot(c, x, 3, 1, 14, '#c9a878');
      for (let i = 0; i < 90; i++) { const y = 15 + Math.floor(r() * 28), spread = 1 + (y - 15) * .3; const px = Math.round(x + (r() - .5) * 2 * spread); dot(c, px, y, 2, 2, tones[Math.floor(r() * 3)]); if (i % 6 === 0) dot(c, Math.round((px + x) / 2), y - 2, 1, 3, '#3b5a40'); }
      block(c, x - 3, 12, 7, 4, '#c4525f', '#e07683');
    });
  },
  silk(c) {
    SILK.forEach((row, y) => [...row].forEach((v, x) => { if (v !== '.') dot(c, x, y, 1, 1, SILK_TONES[v]); }));
  },
};

export function paintProp(canvas: HTMLCanvasElement, prop: Prop) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let frame = 0; frame < (FRAMES[prop] ?? 1); frame++) {
    ctx.save(); ctx.translate(0, frame * PROP_SIZE[prop][1]); PAINT[prop](ctx, frame); ctx.restore();
  }
}
