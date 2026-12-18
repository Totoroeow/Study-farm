// art.js — all pixel art in the game, drawn in code.
// Every sprite is a grid of letters. Each letter is one color from our palette,
// and "." means transparent. This is the same art we approved in Figma.

import { THEME } from './themes.js';

export const PALETTE = THEME.pal;   // the colors come from the chosen theme (themes.js)
const RGB = Object.fromEntries(Object.entries(PALETTE).map(([k, h]) =>
  [k, [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]]));
// z = the little grains in sand and paths: only part of the way from sand (s) toward dark sand (S),
// so the dots stay soft. Raise GRAIN_DARKNESS (0–1) for darker dots, lower it for lighter ones.
const GRAIN_DARKNESS = 0.35;
RGB.z = RGB.s.map((v, i) => Math.round(v + (RGB.S[i] - v) * GRAIN_DARKNESS));

const E = '................';
const SOIL = ['......UUUU......', '.....UuuuuU.....'];

// Characters (16×24). Boy A = white thobe, Girl A = maryool over a white blouse.
const SPRITES = {
  'char-boy': [E, '.....kkkkkk.....', '....kkkkkkkk....', '...kkkkkkkkkk...', '...kkkkkkkkkk...',
    '...kkffkkffkk...', '...kffffffffk...', '...kfkffffkfk...', '...kfkffffkfk...', '...kffffffffk...',
    '....kFffffFk....', '.....kFFFFk.....', '...kwwwwcwwwk...', '..kwwwwwcwwwck..', '..kwkwwwcwwkck..',
    '..kwkwwwwwwkck..', '..kwkwwwwwwkck..', '..kfkwwwwwwkfk..', '...kkwwwwwcck...', '...kwwwwwwcck...',
    '...kwwwwwwcck...', '...kwwwwwwcck...', '...kkkkkkkkkk...', '....kUUk.kUUk...'],
  'char-girl': [E, '.....kkkkkk.....', '....kUUUUUUk....', '...kUUUUUUUUk...', '...kUUUUUUUUk...',
    '...kUUUffUUUk...', '...kUffffffUk...', '...kUfkffkfUk...', '...kUfkffkfUk...', '...kUffffffUk...',
    '..kUUkFffFkUUk..', '..kUUwkFFkwUUk..', '..kUwwNwwNwwUk..', '..kwkNNNNNNkwk..', '..kwkNNNNNNkwk..',
    '..kwkNnNNNNkwk..', '..kwkNNNNNNkwk..', '..kfkNNNNNNkfk..', '...kNNNNNNNNk...', '...kNNnNNnNNk...',
    '..kNNnNNNNnNNk..', '..kkkkkkkkkkkk..', '....kwk..kwk....', '....kkk..kkk....'],
  // Sage plant: seed → sprout → young → ready, plus wilted.
  'plant-0': [E, E, E, E, E, E, E, E, E, E, E, E, '......kkkk......', '.....kSssSk.....', '....kuuSSuuk....', '....kkkkkkkk....'],
  'plant-1': [E, E, E, E, E, E, E, E, '.....HH..HH.....', '....HgGH.HGgH...', '.....HGGHGGH....',
    '......HHhHH.....', '.......Hh.......', ...SOIL, E],
  'plant-2': [E, E, E, E, E, '.......HH.......', '......HgGH......', '..HH..HGGH..HH..', '.HgGH..HH..HGgH.',
    '.HGGGH.Hh.HGGGH.', '..HHGGHHhHGGHH..', '....HHHhHhHHH...', '.......hH.......', ...SOIL, E],
  'plant-3': [E, '......HbBH......', '....HHgggGHH....', '...HggGGGGgGH...', '..HgGGHGGHGGGH..',
    '..HGGHhHHhHGGH..', '.HgGGGHhhHGGgGH.', '.HGGgGGHHGGGGGH.', '.HGHGGGgGGHGGGH.', '..HhHGGGGHhHGH..',
    '...HHhHGHhHHH...', '.....HHhHHH.....', '.......hH.......', ...SOIL, E],
  'plant-wilt': [E, E, E, E, E, '.......UU.......', '......UsSU......', '...UU.USSU.UU...', '..UsSU.UU.USsU..',
    '..USSSU.U.USSSU.', '...UUSU.U.USUU..', '....UUUUUUUU....', '.......Uu.......', ...SOIL, E],
  drop: ['..k..', '.kbk.', 'kbbBk', 'kbwBk', '.kkk.'],
  // UI icons (16×16)
  coin: [E, E, '......kkkk......', '....kkyyyykk....', '...kyywyyyyYk...', '...kywyyYyyYk...', '..kyyyyYyyyyYk..',
    '..kyyyyYyyyyYk..', '..kyyyyYyyyyYk..', '..kyyyyYyyyyYk..', '...kyyyYyyyYk...', '...kYyyyyyYYk...',
    '....kkYYYYkk....', '......kkkk......', E, E],
  seeds: [E, '...kkkkkkkkkk...', '...kSssssssSk...', '...kkkkkkkkkk...', '...kcccccccck...', '...kcccGGccck...',
    '...kccGgGGcck...', '...kcccGhccck...', '...kccccHccck...', '...kttttttttk...', '...kttttttttk...',
    '...kTTTTTTTTk...', '...kkkkkkkkkk...', E, E, E],
  timer: [E, E, '....kkkkkkkk....', '....kuuuuuuk....', '....kkkkkkkk....', '.....kwwwwk.....', '.....kwyywk.....',
    '......kyyk......', '.......kk.......', '......kwyk......', '.....kwwywk.....', '.....kwyyyk.....',
    '....kkkkkkkk....', '....kuuuuuuk....', '....kkkkkkkk....', E],
  shop: [E, E, '..kkkkkkkkkkkk..', '..ktwtwtwtwtwk..', '..ktwtwtwtwtwk..', '..kkkkkkkkkkkk..', '...kuccccccuk...',
    '...kcccccccck...', '...kcuuuuuuck...', '...kcuyGGyuck...', '...kcuuuuuuck...', '...kkkkkkkkkk...', E, E, E, E],
  planner: [E, '....k.....k.....', '..kkkkkkkkkkkk..', '..kttttttttttk..', '..kttttttttttk..', '..kkkkkkkkkkkk..',
    '..kwwwwwwwwwwk..', '..kwBwBwBwBwwk..', '..kwwwwwwwwwwk..', '..kwBwBwtwBwwk..', '..kwwwwwwwwwwk..',
    '..kwBwBwBwwwwk..', '..kwwwwwwwwwwk..', '..kkkkkkkkkkkk..', E, E],
  progress: [E, E, '.........kkk....', '.........kGk....', '.....kkk.kGk....', '.....kBk.kGk....', '.....kBk.kGk....',
    '.kkk.kBk.kGk....', '.kyk.kBk.kGk....', '.kyk.kBk.kGk....', '.kyk.kBk.kGk....', '.kyk.kBk.kGk....',
    'kkkkkkkkkkkkkk..', E, E, E],
  flame: [E, '.......k........', '......kok.......', '......kook......', '.....kotok......', '....kottok.k....',
    '....kottTokok...', '...kotyytTotk...', '...kotyyytTok...', '...ktyywyytTk...', '...ktyywwyytk...',
    '...ktyywwyytk...', '....ktyyyytk....', '.....kkkkkk.....', E, E],
  gift: [E, '.....kk..kk.....', '....kyykkyyk....', '.....kyyyyk.....', '..kkkkkkkkkkkk..', '..kttttyyttttk..',
    '..kkkkkkkkkkkk..', '...ktttyytttk...', '...ktttyytttk...', '...ktttyytttk...', '...kTTTyyTTTk...',
    '...kkkkkkkkkk...', E, E, E, E],
  book: [E, E, '..kkkkk.kkkkk...', '.kwwwwwkwwwwwk..', '.kwBBBwkwBBBwk..', '.kwwwwwkwwwwwk..', '.kwBBBwkwBBwwk..',
    '.kwwwwwkwwwwwk..', '.kwBBwwkwBBBwk..', '.kwwwwwkwwwwwk..', '.kkkkkkkkkkkkk..', '..knnnnnnnnnk...',
    '...kkkkkkkkk....', E, E, E],
};

// ---------- Stage 3 sprites, built from small helpers ----------
const SOIL3 = [...SOIL, E];
// Put a little stamp (rows of letters) onto a copy of a sprite.
function overlay(rows, stamp, ox, oy) {
  const g = rows.map(r => r.padEnd(16, '.').split(''));
  stamp.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.' && g[oy + y]) g[oy + y][ox + x] = c; }));
  return g.map(r => r.join(''));
}
// Swap colors only inside some rows / columns (used to dress the students differently).
function recolor(rows, map, y0 = 0, y1 = rows.length, x0 = 0, x1 = 16) {
  return rows.map((r, y) => (y < y0 || y >= y1) ? r : [...r].map((c, x) => (x >= x0 && x < x1 && map[c]) || c).join(''));
}
// Draw with a function, then add a 1px ink outline around everything (pixel-art style).
function drawn(w, h, paint) {
  const g = Array.from({ length: h }, () => Array(w).fill('.'));
  paint((x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; });
  const add = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (g[y][x] !== '.') continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy] && g[y + dy][x + dx] && !'.k'.includes(g[y + dy][x + dx]))) add.push([x, y]);
  }
  add.forEach(([x, y]) => { g[y][x] = 'k'; });
  return g.map(r => r.join(''));
}

const TOMATO = ['.kk.', 'kotk', 'kttk', '.kk.'];
SPRITES['mint-2'] = [E, E, E, E, E, '......kk.kk.....', '.....kggkggk....', '..kk.kgGkGgk.kk.', '.kggk.kkhkk.kggk',
  '.kgGGk.khk.kGGgk', '..kkGGkkhkkGGkk.', '....kkGGhGGkk...', '......kkhkk.....', ...SOIL3];
SPRITES['mint-3'] = [E, '......kwk.......', '.....kpwpk..kk..', '..kk..kpk..kwpk.', '.kggk.kGk...kpk.', '.kgGgkkGkk..kGk.',
  '..kGGggGggkkkGk.', '.kkgGGgGGgGgGgk.', 'kggGgkGhGkgGGGk.', 'kgGGGkGhGkGGggk.', '.kkGGGkhkGGGkk..', '...kkGGhGGkk....',
  '.....kkhkk......', ...SOIL3];
SPRITES['tomato-2'] = [E, E, '.......ku.......', '.......ku.......', '....kk.ku.kk....', '...kGGkkukGGk...',
  '..kGgGGkuGGgGk..', '...kkGhkuhGkk...', '....kGGkuGGk....', '...kGgGkukGgGk..', '...kkkhkuhkkk...',
  '......kkuk......', '.......ku.......', ...SOIL3];
SPRITES['tomato-3'] = overlay(overlay(overlay(SPRITES['tomato-2'], TOMATO, 2, 4), TOMATO, 10, 6), TOMATO, 3, 9);
const sunflower = bloom => drawn(16, 22, set => {
  for (let y = 9; y < 22; y++) { set(7, y, 'h'); set(8, y, 'G'); }
  for (const [cx, cy, dir] of [[4, 15, -1], [11, 12, 1]]) for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++)
    if ((x / 3.4) ** 2 + (y / 1.8) ** 2 <= 1) set(cx + x, cy + y, y > 0 ? 'h' : 'G');
  if (bloom) {
    for (let y = 0; y < 12; y++) for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 6);
      if (d <= 3) set(x, y, (x + y) % 2 ? 'U' : 'u'); else if (d <= 5.6) set(x, y, (x * 3 + y) % 5 === 0 ? 'Y' : 'y');
    }
  } else {
    for (let y = 4; y < 11; y++) for (let x = 4; x < 12; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d <= 3) set(x, y, x < 7 && y < 7 ? 'g' : 'G'); }
    set(7, 4, 'y'); set(8, 4, 'y');
  }
});
SPRITES['sunflower-2'] = [...sunflower(false), ...SOIL];
SPRITES['sunflower-3'] = [...sunflower(true), ...SOIL];

// People in the village. Students wear the school uniform (white thobe / navy maryool).
const BOY = SPRITES['char-boy'], GIRL = SPRITES['char-girl'];
const GHUTRA = ['.....kkkkkk.....', '....kwwwwwwk....', '...kddddddddk...', '...kwwwwwwwwk...', '..kwwwwwwwwwwk..',
  '..kwkffffffkwk..', '..kwkfkffkfkwk..', '..kwkfkffkfkwk..', '..kwkffffffkwk..', '..kwwkFffFkwwk..', '..kwwwkFFkwwwk..', '...kwwwwwwwwk...'];
SPRITES['npc-fahad'] = [E, ...GHUTRA.slice(0, 11), ...BOY.slice(12)];
SPRITES['npc-yousef'] = [E, BOY[1], '....kUUUUUUk....', '...kUUUUUUUUk...', '...kUUUUUUUUk...', '...kUffUUffUk...', ...BOY.slice(6)];
SPRITES['npc-noura'] = recolor(GIRL, { U: 'd' }, 1, 12);
SPRITES['npc-reem'] = recolor(GIRL, { U: 'm' }, 1, 12);
SPRITES['npc-khaled'] = recolor([E, ...GHUTRA.slice(0, 9), '..kwwkdffdkwwk..', '..kwwwkddkwwwk..', ...BOY.slice(12)],
  { w: 'u', c: 'u' }, 12, 22, 2, 5).map((r, y) => (y >= 12 && y < 22 ? [...r].map((c, x) => (x >= 11 && x < 14 && 'wc'.includes(c) ? 'u' : c)).join('') : r));
SPRITES['npc-salem'] = recolor([E, '....ktwtwtwk....', '...kddddddddk...', '...kwtwtwtwtk...', '..ktwtwtwtwtwk..',
  '..kwkffffffktk..', '..ktkfkffkfkwk..', '..kwkfkffkfktk..', '..ktkffffffkwk..', '..kwkdffffdktk..', '..ktwkddddkwtk..',
  '...kwtwtwtwtk...', ...BOY.slice(12)], { w: 'G', c: 'h' }, 14, 22, 5, 11);
// Harvested crops (icons for the bag, the house storage and the shop).
const leaf = (set, cx, cy, rx, ry, tilt) => {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const u = x * Math.cos(tilt) + y * Math.sin(tilt), v = -x * Math.sin(tilt) + y * Math.cos(tilt);
    if ((u / rx) ** 2 + (v / ry) ** 2 <= 1) set(cx + x, cy + y, v < 0 ? 'g' : 'G');
  }
};
SPRITES['crop-sage'] = drawn(16, 16, set => {                  // a bunch of sage leaves tied with string
  leaf(set, 5, 6, 2, 4, -0.5); leaf(set, 11, 6, 2, 4, 0.5); leaf(set, 8, 4, 2, 4, 0);
  for (let y = 9; y < 15; y++) { set(7, y, 'h'); set(8, y, 'H'); }
  for (let x = 6; x < 10; x++) set(x, 11, 'u');
});
SPRITES['crop-mint'] = drawn(16, 16, set => {                  // a mint sprig
  for (let y = 2; y < 15; y++) set(8, y, 'h');
  leaf(set, 5, 5, 2, 3, -0.9); leaf(set, 11, 5, 2, 3, 0.9); leaf(set, 5, 10, 2, 3, -0.9); leaf(set, 11, 10, 2, 3, 0.9);
  set(8, 1, 'g'); set(8, 2, 'g');
});
SPRITES['crop-tomato'] = drawn(16, 16, set => {                // a big ripe tomato
  for (let y = 3; y < 15; y++) for (let x = 1; x < 15; x++) {
    const d = ((x - 7.5) / 6.3) ** 2 + ((y - 9) / 5.6) ** 2;
    if (d <= 1) set(x, y, d > 0.55 && (x > 8 || y > 10) ? 'T' : 't');
  }
  set(4, 7, 'w'); set(5, 6, 'w'); set(4, 8, 'o');
  [[6, 3], [7, 2], [8, 3], [9, 3], [5, 4], [10, 4], [7, 4], [8, 4]].forEach(([x, y]) => set(x, y, 'G'));
  set(8, 1, 'h'); set(8, 2, 'h');
});
SPRITES['crop-sunflower'] = drawn(16, 16, set => {             // a sunflower head
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.hypot(x - 7.5, y - 7.5), a = Math.atan2(y - 7.5, x - 7.5);
    if (d <= 3.2) set(x, y, (x + y) % 2 ? 'U' : 'u');
    else if (d <= 5.2 + Math.cos(a * 8) * 1.3) set(x, y, d > 5 ? 'Y' : 'y');
  }
});

SPRITES.chest = [E, E, '..kkkkkkkkkkkk..', '.kuuUuuuuuUuuuk.', '.kuuUuuuuuUuuuk.', '.kUUUUUUUUUUUUk.',
  '.kkkkkkyykkkkkk.', '.kuuUuuyYuuUuuk.', '.kuuUuukkuuUuuk.', '.kuuUuuuuuUuuuk.', '.kuuUuuuuuUuuuk.', '.kUUUUUUUUUUUUk.',
  '.kkkkkkkkkkkkkk.', E, E, E];

// Walking: 3 extra pictures per person. Step with the left foot, a "passing" picture lifted 1px
// (the body bobs up), then step with the right foot. The game plays them 1-2-3-2 while you move.
const STEP = {
  boy: [['....kUUk........'], ['.........kUUk...']],                                     // shoes under the thobe
  girl: [['....kwk..kkk....', '....kkk.........'], ['....kkk..kwk....', '.........kkk....']],  // legs + shoes
};
for (const name of ['char-boy', 'char-girl', 'npc-fahad', 'npc-yousef', 'npc-noura', 'npc-reem', 'npc-khaled', 'npc-salem']) {
  const rows = SPRITES[name], legs = /girl|noura|reem/.test(name) ? STEP.girl : STEP.boy, n = legs[0].length;
  SPRITES[name + '-w1'] = [...rows.slice(0, rows.length - n), ...legs[0]];
  SPRITES[name + '-w2'] = [...rows.slice(1), E];
  SPRITES[name + '-w3'] = [...rows.slice(0, rows.length - n), ...legs[1]];
}
SPRITES.talk = ['.kkkkkk.', 'kwwwwwwk', 'kwdwdwdk', 'kwwwwwwk', '.kkwkkk.', '..kk....'];
// UI icons for the bag / school
SPRITES.school = [E, '..k.k.k..k.k.k..', '..kkkkkkkkkkkk..', '..koooooooooook.', '..kwwwwwwwwwwk..', '..kwbbwwwwbbwk..',
  '..kwbbwkkwbbwk..', '..kwwwkuukwwwk..', '..kwwwkuukwwwk..', '..kkkkkkkkkkkk..', E, E, E, E, E, E];

// Outlines ("k") are not one flat black: each outline pixel becomes a deep, slightly cooler
// version of the color it wraps (dark moss around leaves, dark wood around a trunk …).
// Old palettes keep their plain outlines.
const TINTED_OUTLINES = !!THEME.grades;
const OUTLINE = {};
const outlineOf = ch => OUTLINE[ch] || (OUTLINE[ch] = RGB[ch].map((v, i) => Math.round(v + (RGB.k[i] - v) * 0.86)));
function outlineColor(rows, x, y) {
  const count = {};
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const c = (rows[y + dy] || '')[x + dx];
    if (c && c !== '.' && c !== 'k') count[c] = (count[c] || 0) + (dx && dy ? 1 : 2);   // sides count double
  }
  let best = null; for (const c in count) if (!best || count[c] > count[best]) best = c;
  return best ? outlineOf(best) : RGB.k;
}

function gridToCanvas(rows) {
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'); const img = ctx.createImageData(w, h);
  rows.forEach((row, y) => {
    for (let x = 0; x < w; x++) {
      const ch = row[x] || '.'; if (ch === '.') continue;
      const [r, g, b] = ch === 'k' && TINTED_OUTLINES ? outlineColor(rows, x, y) : RGB[ch]; const i = (y * w + x) * 4;
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
  });
  ctx.putImageData(img, 0, 0);
  return cv;
}

const cache = {};
export function spriteCanvas(name) {
  if (!cache[name]) cache[name] = gridToCanvas(SPRITES[name]);
  return cache[name];
}
export const SPRITE_NAMES = Object.keys(SPRITES);

// ---------- The world: home island (left) + village (right), tiles of 16px ----------
// ~ water, s sand, . grass, p path, d tilled soil (the farm plot), = bridge
const HOME = [
  '~~~~~~~~~~~~~~~~~~~~', '~~~sssssssssss~~~~~~', '~~ss..........ss~~~~', '~~s............s~~~~',
  '~s.............s~~~~', '~s..pppppppppppp====', '~s.....dddddd...s~~~', '~s.....dddddd...s~~~',
  '~~s............s~~~~', '~~~ss........ss~~~~~', '~~~~~ssssssss~~~~~~~', '~~~~~~~~~~~~~~~~~~~~',
  '~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~',
];
const VILLAGE = [
  '~ssssssssssssssssss~', '~s................s~', '~s................s~', '~s................s~',
  '~s................s~', '=pppppppppppppppppp~', '~s.....pppppp.....s~', '~s.....pppppp.....s~',
  '~s.....pppppp.....s~', '~s................s~', '~ss..............ss~', '~~ssssssssssssssss~~',
  '~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~',
];
export const MAP = HOME.map((r, i) => r + VILLAGE[i]);
export const WORLD_W = MAP[0].length * 16, WORLD_H = MAP.length * 16;   // 640 × 224
export const VIEW_W = 320, VIEW_H = 180;                                // what one screen shows
export const HOUSE = { x: 48, y: 22, w: 64, h: 58, door: 80 };
export const SHOP = { x: 344, y: 22, w: 72, h: 56, door: 390 };
export const SCHOOL = { x: 440, y: 18, w: 120, h: 60, door: 500 };
export const FOUNTAIN = { x: 466, y: 106, w: 36, h: 26 };
export const PALMS = [[548, 92], [586, 6], [336, 116], [580, 134], [404, 140]];
export const LAMPS = [[426, 98], [538, 98], [338, 66]];
const TREES = [[28, 88], [196, 14], [214, 108]];
const SIGNS = [[236, 60], [352, 104]];
const PATCHES = [[110, 148], [170, 46], [62, 98], [592, 60], [592, 126]];   // little flower patches (you can walk through them)
const BENCHES = [[438, 150], [512, 150]];
const BEDS = [[572, 102, 22], [380, 118, 18]];               // flower beds: x, y, width
// Everything you cannot walk through, as rectangles [left, top, right, bottom] around the picture.
// The game checks the player's feet against these (world.js).
export const OBSTACLES = [
  [HOUSE.x - 1, HOUSE.y, HOUSE.x + HOUSE.w, HOUSE.y + HOUSE.h],
  [SHOP.x - 7, SHOP.y, SHOP.x + SHOP.w + 7, SHOP.y + SHOP.h + 1],
  [SCHOOL.x - 1, SCHOOL.y, SCHOOL.x + SCHOOL.w, SCHOOL.y + SCHOOL.h + 1],
  [FOUNTAIN.x, FOUNTAIN.y + 2, FOUNTAIN.x + FOUNTAIN.w, FOUNTAIN.y + FOUNTAIN.h],
  ...TREES.map(([x, y]) => [x + 1, y + 2, x + 31, y + 36]),
  ...PALMS.map(([x, y]) => [x + 4, y + 4, x + 30, y + 47]),
  ...SIGNS.map(([x, y]) => [x - 1, y + 1, x + 14, y + 16]),
  ...BENCHES.map(([x, y]) => [x - 1, y - 1, x + 20, y + 10]),
  ...LAMPS.map(([x, y]) => [x - 2, y + 1, x + 3, y + 23]),
  ...BEDS.map(([x, y, w]) => [x - 1, y - 1, x + w, y + 8]),
];
export const tileAt = (x, y) => {
  const row = MAP[Math.floor(y / 16)]; return (row && row[Math.floor(x / 16)]) || '~';
};

export function renderWorld() {
  const W = WORLD_W, H = WORLD_H, buf = new Array(W * H).fill(null);
  const set = (x, y, ch) => { if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = ch; };
  const get = (x, y) => (x >= 0 && y >= 0 && x < W && y < H) ? buf[y * W + x] : null;
  const T = (tx, ty) => (ty < 0 || ty >= MAP.length || tx < 0 || tx >= MAP[0].length) ? '~' : MAP[ty][tx];
  const land = c => c !== '~' && c !== '=';
  const hsh = (x, y) => { let v = (x * 374761393 + y * 668265263) >>> 0; v = Math.imul(v ^ (v >>> 13), 1274126177) >>> 0; return v; };

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const tx = x >> 4, ty = y >> 4, lx = x & 15, ly = y & 15, c = T(tx, ty), r = hsh(x, y);
    let ch;
    if (c === '~') {
      ch = 'B';
      if (y % 7 === 0 && ((x + y * 3) % 29) < 3) ch = 'b';
      if (land(T(tx - 1, ty)) && lx === 0) ch = 'b';
      if (land(T(tx + 1, ty)) && lx === 15) ch = 'b';
      if (land(T(tx, ty + 1)) && ly === 15) ch = 'b';
      const up = T(tx, ty - 1); if ((land(up) || up === '=') && ly < 3) ch = ly < 2 ? 'n' : 'B';
    } else if (c === 's') {
      ch = (r % 71 === 0) ? 'z' : 's';   // a few dark grains (higher number = fewer dots)
      if ((T(tx - 1, ty) === '~' && lx === 0) || (T(tx + 1, ty) === '~' && lx === 15) || (T(tx, ty + 1) === '~' && ly === 15) || (T(tx, ty - 1) === '~' && ly === 0)) ch = 'S';
      if ((T(tx, ty + 1) === '.' && ly === 15) || (T(tx, ty - 1) === '.' && ly === 0) || (T(tx + 1, ty) === '.' && lx === 15) || (T(tx - 1, ty) === '.' && lx === 0)) ch = ((x + y) % 2) ? 'g' : 's';
    } else if (c === '.') {
      ch = (r % 31 === 0) ? 'g' : 'G';
    } else if (c === 'p') {
      ch = (r % 41 === 0) ? 'z' : 's';   // dark grains on the path (higher number = fewer dots)
      if ((T(tx, ty - 1) !== 'p' && ly === 0) || (T(tx, ty + 1) !== 'p' && ly === 15)) ch = ((x + y) % 2) ? 'g' : 'S';
    } else if (c === 'd') {
      ch = (ly % 4 === 3) ? 'U' : (ly % 4 === 0 ? 'm' : 'u');
      if ((T(tx - 1, ty) !== 'd' && lx === 0) || (T(tx + 1, ty) !== 'd' && lx === 15) || (T(tx, ty + 1) !== 'd' && ly === 15) || (T(tx, ty - 1) !== 'd' && ly === 0)) ch = 'U';
    } else if (c === '=') {
      ch = (lx % 4 === 3) ? 'U' : 'u';
      if (ly === 0 || ly === 15) ch = 'k'; else if (ly === 1 || ly === 14) ch = 'U'; else if (ly === 2) ch = 'S';
      if ((lx === 0 || lx === 8) && (ly <= 3 || ly >= 12)) ch = 'k';
    }
    set(x, y, ch);
  }
  // grass tufts and little flowers
  for (let ty = 0; ty < MAP.length; ty++) for (let tx = 0; tx < MAP[0].length; tx++) {
    if (T(tx, ty) !== '.') continue;
    for (let k = 0; k < 2; k++) {
      const r = hsh(tx * 7 + k, ty * 13 + k), x = tx * 16 + 2 + (r % 11), y = ty * 16 + 3 + ((r >>> 8) % 11);
      set(x, y, 'h'); set(x + 1, y - 1, 'h'); set(x + 2, y, 'h'); set(x + 1, y, 'g');
    }
    // Little tulips on a stem with a leaf, in three colors (no plain yellow dots).
    const r = hsh(tx, ty * 31);
    if (r % 5 === 0) {
      const x = tx * 16 + 4 + (r >>> 4) % 8, y = ty * 16 + 6 + (r >>> 12) % 6;
      const [c, dark] = [['t', 'T'], ['p', 'N'], ['w', 'c']][(r >>> 20) % 3];
      set(x - 1, y - 4, c); set(x + 1, y - 4, c);                              // petal tips
      set(x - 1, y - 3, c); set(x, y - 3, c); set(x + 1, y - 3, dark);         // flower cup
      set(x, y - 2, 'h'); set(x, y - 1, 'h'); set(x - 1, y - 1, 'G'); set(x, y, 'h');  // stem and leaf
      if (r % 3 === 0) {                                                       // sometimes a second, smaller one
        set(x + 3, y - 2, c); set(x + 4, y - 2, dark); set(x + 3, y - 1, 'h'); set(x + 3, y, 'h');
      }
    }
  }
  const tree = (ox, oy) => {
    for (let y = 0; y < 6; y++) for (let x = 0; x < 26; x++) {
      const dx = (x - 13) / 13, dy = (y - 3) / 3;
      if (dx * dx + dy * dy <= 1) { const px = ox + 3 + x, py = oy + 32 + y, cur = get(px, py); if (cur === 'G' || cur === 'g') set(px, py, 'h'); else if (cur === 's' || cur === 'S') set(px, py, 'S'); }
    }
    for (let y = 24; y < 36; y++) for (let x = 13; x < 19; x++) { let c = 'U'; if (x === 14) c = 'u'; if (x === 13 || x === 18 || y === 35) c = 'k'; set(ox + x, oy + y, c); }
    const circ = [[10, 14, 9], [22, 14, 9], [16, 10, 9], [16, 18, 8]];
    const ins = (x, y) => circ.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r);
    for (let y = 0; y < 28; y++) for (let x = 0; x < 32; x++) {
      if (!ins(x, y)) continue; let c = 'h';
      if (!ins(x + 3, y + 3)) c = 'H'; else if (!ins(x - 3, y - 3)) c = 'G';
      if (!ins(x + 1, y) || !ins(x - 1, y) || !ins(x, y + 1) || !ins(x, y - 1)) c = 'k';
      set(ox + x, oy + y, c);
    }
    [[8, 8], [9, 8], [8, 9], [15, 4], [16, 4], [22, 9], [23, 9], [5, 13], [12, 12], [19, 15]].forEach(([x, y]) => set(ox + x, oy + y, 'g'));
    [[12, 18], [20, 20], [17, 11], [9, 15]].forEach(([x, y]) => set(ox + x, oy + y, 'H'));
  };
  const house = (ox, oy) => {
    for (let x = 4; x < 60; x++) for (let y = 56; y < 59; y++) { const c = get(ox + x, oy + y); if (c === 'G' || c === 'g') set(ox + x, oy + y, 'h'); else if (c === 's' || c === 'S') set(ox + x, oy + y, 'S'); }
    for (let y = 28; y < 56; y++) for (let x = 5; x < 59; x++) { let c = 'c'; if (x <= 7) c = 'w'; if (y <= 29 || y >= 53) c = 'S'; if (x === 5 || x === 58 || y === 55) c = 'k'; set(ox + x, oy + y, c); }
    for (let y = 0; y < 28; y++) {
      const l = Math.round(7 - y * 6 / 27), r = 63 - l;
      for (let x = l; x <= r; x++) { let c = 't'; if (y % 6 === 5) c = 'T'; else if (((x + (Math.floor(y / 6) % 2) * 4) % 8) === 0) c = 'T'; if (y >= 1 && y <= 2) c = 'o'; if (y >= 25) c = 'T'; if (x === l || x === r || y === 0 || y === 27) c = 'k'; set(ox + x, oy + y, c); }
    }
    for (let y = 1; y < 12; y++) for (let x = 46; x < 53; x++) { let c = 'T'; if (y === 2 && x > 46 && x < 52) c = 'o'; if (x === 46 || x === 52 || y === 1) c = 'k'; set(ox + x, oy + y, c); }
    for (let y = 36; y < 56; y++) for (let x = 27; x < 37; x++) { let c = 'u'; if (x === 31 || x === 32 || x === 28 || y === 37) c = 'U'; if (x === 27 || x === 36 || y === 36) c = 'k'; set(ox + x, oy + y, c); }
    set(ox + 34, oy + 46, 'y');
    for (const wx of [11, 43]) {
      for (let y = 34; y < 44; y++) for (let x = wx; x < wx + 10; x++) { let c = 'b'; if (x === wx + 1 || y === 35) c = 'w'; if (x === wx + 5 || y === 39) c = 'U'; if (x === wx || x === wx + 9 || y === 34 || y === 43) c = 'k'; set(ox + x, oy + y, c); }
      for (let x = wx - 1; x < wx + 11; x++) { set(ox + x, oy + 45, 'U'); set(ox + x, oy + 46, 'k'); set(ox + x, oy + 44, (x % 2) ? 'G' : 'h'); }
      for (let x = wx + 1; x < wx + 10; x += 3) set(ox + x, oy + 43, 'o');
    }
  };
  const sign = (ox, oy) => {
    for (let y = 0; y < 16; y++) for (let x = 6; x < 8; x++) set(ox + x, oy + y, x === 6 ? 'U' : 'k');
    for (let y = 2; y < 8; y++) for (let x = 0; x < 14; x++) { let c = 'u'; if (y === 3) c = 's'; if (x === 0 || x === 13 || y === 2 || y === 7) c = 'k'; set(ox + x, oy + y, c); }
    [[4, 5], [5, 5], [6, 5], [7, 5], [8, 5], [9, 5], [8, 4], [8, 6]].forEach(([x, y]) => set(ox + x, oy + y, 'k'));
  };
  // Two white daisies and a red tulip, with stems, leaves and a soft shadow.
  const PATCH = [
    '..w......t.t.',
    '.wow.....ttt.',
    '..w...w..tTt.',
    '..h..wow..h..',
    '.Gh...w..hG..',
    '..h...h..h...',
    '..hG..h.Gh...',
    '...hhhhhhh...',
  ];
  const patch = (ox, oy) => PATCH.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') set(ox + x, oy + y, c); }));

  // A soft shadow on the ground under a building.
  const shadow = (ox, oy, w) => {
    for (let x = 0; x < w; x++) for (let y = 0; y < 3; y++) {
      const c = get(ox + x, oy + y); if (c === 'G' || c === 'g') set(ox + x, oy + y, 'h'); else if (c === 's' || c === 'S') set(ox + x, oy + y, 'S');
    }
  };
  const box = (x0, y0, x1, y1, fill, edge = 'k') => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, (x === x0 || x === x1 || y === y0 || y === y1) ? edge : fill);
  };

  // Plant shop: green tiled roof, striped awning, big window full of pots, blue door.
  const shop = ({ x: ox, y: oy, w, h }) => {
    shadow(ox + 2, oy + h, w - 2);
    for (let y = 0; y < 18; y++) {
      const l = Math.round(6 - y * 5 / 17), r = w - 1 - l;
      for (let x = l; x <= r; x++) { let c = (y % 5 === 4) ? 'H' : ((x + (Math.floor(y / 5) % 2) * 3) % 6 === 0 ? 'H' : 'h'); if (y <= 1) c = 'G'; if (x === l || x === r || y === 0 || y === 17) c = 'k'; set(ox + x, oy + y, c); }
    }
    box(ox + 22, oy + 3, ox + 49, oy + 12, 'w');                          // sign board with a leaf
    [[33, 8], [34, 7], [35, 6], [36, 6], [37, 6], [38, 7], [36, 7], [35, 8], [36, 8], [37, 8], [34, 9], [33, 10]].forEach(([x, y]) => set(ox + x, oy + y, 'h'));
    box(ox + 2, oy + 18, ox + w - 3, oy + h - 1, 'w');                     // front wall
    for (let x = ox + 3; x < ox + w - 3; x++) set(x, oy + h - 2, 'c');
    for (let y = 19; y < 26; y++) for (let x = 0; x < w; x++) {             // striped awning
      const scallop = y === 25 && x % 6 >= 4; if (scallop) continue;
      set(ox + x, oy + y, (x === 0 || x === w - 1 || y === 19 || (y === 24 && x % 6 < 4) || (y === 25)) ? 'k' : (Math.floor(x / 6) % 2 ? 'w' : 't'));
    }
    box(ox + 6, oy + 30, ox + 32, oy + 47, 'b');                           // window with pots
    for (let x = ox + 7; x < ox + 32; x++) { set(x, oy + 31, 'w'); set(x, oy + 44, 'u'); }
    for (const px of [9, 17, 25]) {
      box(ox + px, oy + 40, ox + px + 4, oy + 43, 't');
      for (let y = 34; y < 40; y++) for (let x = -1; x < 6; x++) if (Math.hypot(x - 2, y - 37) < 3.2) set(ox + px + x, oy + y, (x + y) % 3 ? 'G' : 'g');
    }
    box(ox + 39, oy + 31, ox + 53, oy + h - 1, 'n');                       // door
    box(ox + 41, oy + 33, ox + 51, oy + 40, 'b'); set(ox + 50, oy + 46, 'y');
    box(ox + 57, oy + 31, ox + 66, oy + 42, 'b'); for (let x = ox + 58; x < ox + 66; x++) set(x, oy + 36, 'k');
    for (const sx of [ox - 6, ox + w + 1]) { box(sx, oy + h - 9, sx + 5, oy + h - 1, 'u'); set(sx + 1, oy + h - 11, 'h'); set(sx + 2, oy + h - 12, 'G'); set(sx + 3, oy + h - 11, 'h'); set(sx + 2, oy + h - 10, 'h'); }
  };

  // School: inspired by Najdi buildings: white walls, a flat roof with triangle crenellations,
  // small triangle vents, wooden door with a painted frame.
  const school = ({ x: ox, y: oy, w, h }) => {
    shadow(ox + 2, oy + h, w - 2);
    box(ox, oy + 8, ox + w - 1, oy + h - 1, 'w');
    for (let x = 1; x < w - 1; x++) {                                       // crenellations
      const m = x % 8, top = Math.abs(m - 3.5) < 1 ? 0 : Math.abs(m - 3.5) < 2 ? 2 : Math.abs(m - 3.5) < 3 ? 4 : 6;
      for (let y = top; y < 8; y++) set(ox + x, oy + y, y === top ? 'k' : 'w');
      if (m === 0) for (let y = 6; y < 8; y++) set(ox + x, oy + y, 'k');
    }
    for (let x = 1; x < w - 1; x++) { set(ox + x, oy + 9, 'o'); set(ox + x, oy + 10, 't'); set(ox + x, oy + h - 2, 'c'); }
    for (let vx = 8; vx < w - 8; vx += 12) {                                // triangle vents
      [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [1, 1], [2, 1], [3, 1], [2, 2]].forEach(([x, y]) => set(ox + vx + x, oy + 14 + y, 'd'));
    }
    for (const wx of [10, 30, 78, 98]) {                                    // windows
      box(ox + wx, oy + 24, ox + wx + 11, oy + 40, 'b', 'k');
      for (let y = oy + 25; y < oy + 40; y++) set(ox + wx + 6, y, 'u');
      for (let x = ox + wx + 1; x < ox + wx + 11; x++) { set(x, oy + 32, 'u'); set(x, oy + 41, 'o'); }
      set(ox + wx + 2, oy + 26, 'w'); set(ox + wx + 3, oy + 26, 'w');
    }
    box(ox + 46, oy + 26, ox + 73, oy + h - 1, 'o', 'k');                   // door frame
    box(ox + 50, oy + 30, ox + 69, oy + h - 1, 'u', 'k');
    for (let y = oy + 31; y < oy + h - 1; y++) set(ox + 59, y, 'U');
    for (const [dx, dy] of [[54, 36], [64, 36], [54, 48], [64, 48]]) { set(ox + dx, oy + dy, 'y'); set(ox + dx - 1, oy + dy + 1, 'y'); set(ox + dx + 1, oy + dy + 1, 'y'); }
    set(ox + 57, oy + 44, 'y'); set(ox + 61, oy + 44, 'y');
    box(ox + 44, oy + 13, ox + 75, oy + 22, 'N');                           // sign with a book
    box(ox + 54, oy + 15, ox + 59, oy + 20, 'w'); box(ox + 60, oy + 15, ox + 65, oy + 20, 'w');
    for (let y = oy + 16; y < oy + 20; y += 2) { set(ox + 56, y, 'B'); set(ox + 57, y, 'B'); set(ox + 62, y, 'B'); set(ox + 63, y, 'B'); }
  };

  // Date palm: ringed trunk, drooping fronds, a cluster of dates.
  const palm = (ox, oy) => {
    const pts = [];
    for (let y = 16; y < 46; y++) for (let x = 14; x < 19; x++) pts.push([x, y, x === 14 || x === 18 ? 'k' : (y % 3 === 0 ? 'U' : (x === 15 ? 'm' : 'u'))]);
    for (const a of [-2.7, -2.1, -1.4, -0.7, 0.7, 1.4, 2.1, 2.7, 0]) {
      for (let t = 0; t <= 1; t += 0.04) {
        const L = 17, x = 16.5 + Math.sin(a) * L * t, y = 14 - Math.cos(a) * L * t * 0.55 + 9 * t * t * Math.abs(Math.sin(a));
        pts.push([x, y, 'G'], [x, y + 1, 'h']);
        if (Math.round(t * 25) % 3 === 0 && t > 0.2) pts.push([x, y + 2, 'H']);
      }
    }
    [[14, 17], [15, 18], [17, 17], [18, 18], [16, 19], [15, 16], [17, 16]].forEach(([x, y]) => pts.push([x, y, (x + y) % 2 ? 'T' : 'o']));
    const g = drawn(34, 48, put => pts.forEach(([x, y, c]) => put(x, y, c)));
    g.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') set(ox + x, oy + y, c); }));
    for (let x = 8; x < 26; x++) { const c = get(ox + x, oy + 47); if (c === 'G' || c === 'g') set(ox + x, oy + 47, 'h'); else if (c === 's' || c === 'S') set(ox + x, oy + 47, 'S'); }
  };

  // Fountain in the middle of the plaza.
  const fountain = ({ x: ox, y: oy, w, h }) => {
    const g = drawn(w, h, put => {
      for (let y = 6; y < h - 1; y++) for (let x = 0; x < w; x++) {
        const d = ((x - w / 2 + 0.5) / (w / 2 - 1)) ** 2 + ((y - 15) / 9) ** 2;
        if (d <= 1) put(x, y, d > 0.62 ? (y > 16 ? 'n' : 'c') : ((x * 7 + y * 3) % 11 === 0 ? 'b' : 'B'));
      }
      for (let y = 4; y < 16; y++) for (let x = w / 2 - 2; x < w / 2 + 2; x++) put(x, y, x < w / 2 - 1 ? 'c' : 'w');
      for (const [x, y] of [[w / 2 - 4, 3], [w / 2 + 3, 3], [w / 2 - 5, 5], [w / 2 + 4, 5], [w / 2 - 1, 1], [w / 2, 1]]) put(x, y, 'b');
    });
    g.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') set(ox + x, oy + y, c); }));
  };
  const bench = (ox, oy) => {
    box(ox, oy, ox + 19, oy + 3, 'u'); for (let x = ox + 1; x < ox + 19; x++) set(x, oy + 1, 'm');
    box(ox, oy + 5, ox + 19, oy + 7, 'U'); for (const x of [ox + 2, ox + 17]) { set(x, oy + 8, 'k'); set(x, oy + 9, 'k'); }
  };
  const lamp = (ox, oy) => {
    for (let y = oy + 5; y < oy + 22; y++) { set(ox, y, 'k'); set(ox + 1, y, 'd'); }
    box(ox - 2, oy, ox + 3, oy + 5, 'w'); set(ox, oy + 2, 'y'); set(ox + 1, oy + 2, 'y');
    box(ox - 1, oy + 21, ox + 2, oy + 22, 'd');
  };
  const flowers = (ox, oy, w) => {
    box(ox, oy, ox + w - 1, oy + 7, 'U');
    for (let x = ox + 2; x < ox + w - 2; x += 3) { const c = 'ytwp'[(x >> 1) % 4]; set(x, oy + 2, c); set(x + 1, oy + 4, 'G'); set(x - 1, oy + 4, c === 'y' ? 'w' : 'y'); set(x, oy + 5, 'h'); }
  };

  house(HOUSE.x, HOUSE.y);
  for (const [x, y] of TREES) tree(x, y);
  for (const [x, y] of PATCHES) patch(x, y);
  for (const [x, y] of SIGNS) sign(x, y);

  // the village
  shop(SHOP); school(SCHOOL); fountain(FOUNTAIN);
  for (const [x, y] of PALMS) palm(x, y);
  for (const [x, y] of LAMPS) lamp(x, y);
  for (const [x, y] of BENCHES) bench(x, y);
  for (const [x, y, w] of BEDS) flowers(x, y, w);

  const rows = []; for (let y = 0; y < H; y++) { let s = ''; for (let x = 0; x < W; x++) s += buf[y * W + x] || '.'; rows.push(s); }
  return gridToCanvas(rows);
}

// Any letter grid → a canvas (used by effects.js for its tiny sprites).
export const pixelCanvas = rows => gridToCanvas(rows);

// Where warm light glows at dusk and night: [x, y, radius] — window and lamp centers, plus light pools on the ground.
export const LIGHT_SPOTS = [
  [HOUSE.x + 16, HOUSE.y + 39, 14], [HOUSE.x + 48, HOUSE.y + 39, 14], [HOUSE.x + 25, HOUSE.y + 41, 8],
  [SHOP.x + 19, SHOP.y + 39, 20], [SHOP.x + 62, SHOP.y + 37, 12],
  ...[10, 30, 78, 98].map(wx => [SCHOOL.x + wx + 6, SCHOOL.y + 32, 14]),
  ...LAMPS.flatMap(([x, y]) => [[x + 1, y + 3, 16], [x + 1, y + 24, 12]]),
];

// Lit windows and lamps, drawn on top of the night tint (one picture the size of the world).
export function renderNightLights() {
  const rows = Array.from({ length: WORLD_H }, () => new Array(WORLD_W).fill('.'));
  const put = (x, y, c) => { if (rows[y] && x >= 0 && x < WORLD_W) rows[y][x] = c; };
  const win = (x0, y0, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x0 + x, y0 + y, (x === 0 || y === 0 || x === w - 1 || y === h - 1) ? 'k' : (x === 1 || y === 1 ? 'w' : 'y')); };
  const H0 = HOUSE;
  for (const wx of [11, 43]) {
    for (let y = 34; y < 44; y++) for (let x = wx; x < wx + 10; x++) {
      let c = 'y'; if (x === wx + 1 || y === 35) c = 'w'; if (x === wx + 5 || y === 39) c = 'U'; if (x === wx || x === wx + 9 || y === 34 || y === 43) c = 'k'; put(H0.x + x, H0.y + y, c);
    }
  }
  put(H0.x + 34, H0.y + 46, 'y'); put(H0.x + 25, H0.y + 40, 'k'); put(H0.x + 25, H0.y + 41, 'y'); put(H0.x + 25, H0.y + 42, 'y'); put(H0.x + 24, H0.y + 41, 'Y'); put(H0.x + 26, H0.y + 41, 'Y'); put(H0.x + 25, H0.y + 43, 'k');
  win(SHOP.x + 6, SHOP.y + 30, 27, 18); win(SHOP.x + 57, SHOP.y + 31, 10, 12);
  for (const wx of [10, 30, 78, 98]) win(SCHOOL.x + wx, SCHOOL.y + 24, 12, 17);
  for (const [x, y] of LAMPS) { for (let dy = 0; dy < 6; dy++) for (let dx = -2; dx < 4; dx++) put(x + dx, y + dy, (dx === -2 || dx === 3 || dy === 0 || dy === 5) ? 'k' : (dy === 1 ? 'w' : 'y')); }
  return gridToCanvas(rows.map(r => r.join('')));
}
