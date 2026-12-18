// themes.js — color palettes. Every sprite letter (k, w, G, B …), every UI color and the
// time-of-day lighting come from here, so changing a palette restyles the whole game.
// Letters: k ink · d ink2 · w white · c light · s/S sand · o/t/T roof · g/G/h/H greens · b/B/n water
//          N navy (uniform) · u/U wood · f/F/m skin · y/Y gold · p plum
//
// Ramps shift hue: light shades lean warm and golden, dark shades lean cool (teal, plum, indigo),
// so shadows never go grey. Outlines are not pure black: art.js darkens each object's own color.
//
// grades: how each time of day lights the world.
//   mul  – the light color (the world is multiplied by it)
//   lift – the shadow color (dark areas are lifted toward it, so night is indigo, never black)
//   a    – how strong the lift is (0–1). Lift toward DARK colors only: a pale lift washes everything out.
//   sat  – color strength (1 = as painted; a little above 1 in daylight keeps it lush)
//   glow – how bright the lit windows and lamps are (0–1)

const SKIN = { f: '#f2c19b', F: '#d6956c', m: '#a8694a' };

export const THEMES = {
  // ---------- the storybook moods (default: Enchanted Forest) ----------
  forest: {
    label: 'Enchanted Forest',
    pal: { k: '#1d1626', d: '#43385a', w: '#fbf6e8', c: '#efe0b6', s: '#dfba72', S: '#a17d5a', o: '#f4ac62', t: '#d26a3c', T: '#843638',
      g: '#bcd85a', G: '#62a646', h: '#3b7f4d', H: '#1f4f46', b: '#a2dccc', B: '#3f93a3', n: '#265a7c', N: '#2f3a78',
      u: '#ab6f36', U: '#5e3a23', ...SKIN, y: '#ffd048', Y: '#d68d24', p: '#8159a0' },
    ui: { panel: '#f8f2e2', panel2: '#efe7d0', header: '#d6dfb8', header2: '#b9c793', accent: '#9a4426', danger: '#982d22',
      primary: '#3b6646', primaryLight: '#9dbb86', secondary: '#365d73', focus: '#e9b949' },
    grades: {
      morning:   { mul: '#fff8e0', lift: '#24403a', a: 0.05, sat: 1.08, glow: 0 },
      afternoon: { mul: '#ffffff', lift: '#1c2a3c', a: 0.02, sat: 1.12, glow: 0 },
      sunset:    { mul: '#f5bb88', lift: '#583864', a: 0.22, sat: 1.05, glow: 0.7 },
      night:     { mul: '#6480c4', lift: '#0e2a3c', a: 0.22, sat: 1.18, glow: 1 },
    },
  },
  cottage: {
    label: 'Candlelit Cottage',
    pal: { k: '#22171b', d: '#4d3842', w: '#fdf5e4', c: '#f3dfb0', s: '#e4b86a', S: '#a87e55', o: '#f8ab55', t: '#d65e30', T: '#8a3434',
      g: '#c9cc52', G: '#7fa142', h: '#4f7b42', H: '#2b4c37', b: '#b1d8c6', B: '#468996', n: '#2d586e', N: '#363466',
      u: '#b47434', U: '#663c24', ...SKIN, y: '#ffcd48', Y: '#de8b20', p: '#925a86' },
    ui: { panel: '#fbf3e2', panel2: '#f3e6ca', header: '#ecd5a6', header2: '#d9b878', accent: '#953f22', danger: '#922a20',
      primary: '#4a6638', primaryLight: '#b2bd7c', secondary: '#55466e', focus: '#f0bf4f' },
    grades: {
      morning:   { mul: '#fff3d6', lift: '#3a2a2c', a: 0.05, sat: 1.08, glow: 0.15 },
      afternoon: { mul: '#fffaee', lift: '#2a2030', a: 0.02, sat: 1.10, glow: 0 },
      sunset:    { mul: '#f4ad7c', lift: '#673849', a: 0.22, sat: 1.0,  glow: 0.85 },
      night:     { mul: '#6a6ebe', lift: '#1c1638', a: 0.20, sat: 1.18, glow: 1 },
    },
  },
  moonlit: {
    label: 'Moonlit Meadow',
    pal: { k: '#161a2c', d: '#3d4262', w: '#f8f7f0', c: '#e4e2c8', s: '#d0c290', S: '#8f8676', o: '#eaa872', t: '#c46a4c', T: '#7a3c4c',
      g: '#a9d07a', G: '#5c9c6e', h: '#357570', H: '#1d4854', b: '#a8d6e8', B: '#4282b6', n: '#25528e', N: '#2d377a',
      u: '#9a6e46', U: '#523a34', ...SKIN, y: '#fbd85c', Y: '#d09c36', p: '#8170bc' },
    ui: { panel: '#f5f4ec', panel2: '#e9e9de', header: '#d3dbea', header2: '#adbcd6', accent: '#8f4a38', danger: '#962d2d',
      primary: '#365f59', primaryLight: '#9ebdb0', secondary: '#3b5785', focus: '#e8c35c' },
    grades: {
      morning:   { mul: '#fbf9e6', lift: '#1e3448', a: 0.05, sat: 1.06, glow: 0 },
      afternoon: { mul: '#ffffff', lift: '#1a2440', a: 0.02, sat: 1.10, glow: 0 },
      sunset:    { mul: '#ecb595', lift: '#4a3c6c', a: 0.24, sat: 1.0,  glow: 0.6 },
      night:     { mul: '#6e88d4', lift: '#10284a', a: 0.24, sat: 1.15, glow: 1 },
    },
  },

  // ---------- earlier palettes, still available with ?theme=meadow etc. ----------
  meadow: {
    label: 'Meadow (bright)',
    pal: { k: '#1f2a33', d: '#3b4a56', w: '#ffffff', c: '#e8f4fb', s: '#f6dc85', S: '#dcb450', o: '#ffab76', t: '#f0703c', T: '#b94a26',
      g: '#9be06a', G: '#5cbf48', h: '#3d9a3a', H: '#23652c', b: '#93def7', B: '#3fb0e3', n: '#2b84c0', N: '#2c4a8c',
      u: '#b07444', U: '#7a4b2a', ...SKIN, y: '#ffd23f', Y: '#e5a50a', p: '#6b4f8f' },
    ui: { panel: '#ffffff', panel2: '#eef7fc', header: '#cfeeff', header2: '#93def7', accent: '#f0703c', danger: '#c23b1c',
      primary: '#3d9a3a', primaryLight: '#5cbf48', secondary: '#2b84c0', focus: '#ffd23f' },
  },
  cozy: {
    label: 'Cozy (old)',
    pal: { k: '#2f2b2a', d: '#4a4240', w: '#fbf6ec', c: '#f4ead5', s: '#e3cfa4', S: '#c9ad7c', o: '#e0a383', t: '#c9765a', T: '#9e5642',
      g: '#a9bf8e', G: '#7f9a6b', h: '#5b7553', H: '#3f5545', b: '#a7c0cc', B: '#7d9cad', n: '#5b7688', N: '#3d4f60',
      u: '#8b6a4f', U: '#64493a', f: '#e8b996', F: '#c98e6a', m: '#a36b4b', y: '#e7c46a', Y: '#c79a3e', p: '#6b5266' },
    ui: { panel: '#fbf6ec', panel2: '#f4ead5', header: '#e3cfa4', header2: '#c9ad7c', accent: '#c9765a', danger: '#9e5642',
      primary: '#5b7553', primaryLight: '#7f9a6b', secondary: '#7d9cad', focus: '#e7c46a' },
  },
};

// Pick the theme: ?theme=moonlit in the address bar (remembered), otherwise the saved one.
const fromUrl = new URLSearchParams(location.search).get('theme');
if (fromUrl && THEMES[fromUrl]) localStorage.setItem('studyfarm.theme', fromUrl);
export const THEME_ID = THEMES[localStorage.getItem('studyfarm.theme')] ? localStorage.getItem('studyfarm.theme') : 'cottage';   // default: Candlelit Cottage (chosen by the team)
export const THEME = THEMES[THEME_ID];
export const MOODS = ['forest', 'cottage', 'moonlit'];     // the three switchable storybook presets

// ---------- color helpers ----------
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgba = (hex, a) => `rgba(${rgb(hex).map(v => Math.round(v * 255)).join(', ')}, ${a})`;

// Old palettes had a simple tint per time of day; express it as a grade.
function legacyGrades(pal) {
  const tint = (key, amount) => '#' + rgb(pal[key]).map(v => Math.round((1 - (1 - v) * amount) * 255).toString(16).padStart(2, '0')).join('');
  return {
    morning: { mul: tint('y', 0.22), lift: '#000000', a: 0, glow: 0 },
    afternoon: { mul: '#ffffff', lift: '#000000', a: 0, glow: 0 },
    sunset: { mul: tint('o', 0.55), lift: '#000000', a: 0, glow: 0 },
    night: { mul: tint('N', 0.8), lift: '#000000', a: 0, glow: 1 },
  };
}
export const TIME_GRADES = THEME.grades || legacyGrades(THEME.pal);

// Phase boundaries (hours, the player's own clock), same as phaseOf() in rules.js.
// Around each boundary the light blends from one grade to the next over 30 minutes.
const BOUNDS = [[5, 'night', 'morning'], [11, 'morning', 'afternoon'], [16, 'afternoon', 'sunset'], [19, 'sunset', 'night']];
const BLEND_HOURS = 0.5;

const asNumbers = g => ({ mul: rgb(g.mul), lift: rgb(g.lift), a: g.a, sat: g.sat ?? 1, glow: g.glow });
function blendGrades(from, to, t) {
  const A = asNumbers(TIME_GRADES[from]), B = asNumbers(TIME_GRADES[to]), lerp = k => A[k] + (B[k] - A[k]) * t;
  return { mul: mix(A.mul, B.mul, t), lift: mix(A.lift, B.lift, t), a: lerp('a'), sat: lerp('sat'), glow: lerp('glow') };
}

// The light right now: { mul: [r,g,b], lift: [r,g,b], a, sat, glow } with channels 0–1.
// `forced` (e.g. 'sunset' from ?time=sunset) shows one time of day exactly.
export function gradeAt(date = new Date(), forced = null) {
  if (forced && TIME_GRADES[forced]) return asNumbers(TIME_GRADES[forced]);
  const h = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  for (const [b, from, to] of BOUNDS) {
    const t = (h - (b - BLEND_HOURS / 2)) / BLEND_HOURS;
    if (t > 0 && t < 1) return blendGrades(from, to, t);
  }
  const phase = h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 16 ? 'afternoon' : h >= 16 && h < 19 ? 'sunset' : 'night';
  return asNumbers(TIME_GRADES[phase]);
}

// How much of each time of day it is right now, e.g. { morning: 0.3, afternoon: 0.7, sunset: 0, night: 0 }.
// The effects use this so mist fades out with the morning and fireflies fade in with the night.
export function phaseWeights(date = new Date(), forced = null) {
  const w = { morning: 0, afternoon: 0, sunset: 0, night: 0 };
  if (forced && forced in w) { w[forced] = 1; return w; }
  const h = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  for (const [b, from, to] of BOUNDS) {
    const t = (h - (b - BLEND_HOURS / 2)) / BLEND_HOURS;
    if (t > 0 && t < 1) { w[from] = 1 - t; w[to] = t; return w; }
  }
  w[h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 16 ? 'afternoon' : h >= 16 && h < 19 ? 'sunset' : 'night'] = 1;
  return w;
}

// Send the UI colors to the CSS.
export function applyThemeCss() {
  const { pal, ui } = THEME, st = document.documentElement.style;
  const vars = { '--ink': pal.k, '--ink-2': pal.d, '--cream': ui.panel, '--cream-2': ui.panel2, '--sand': ui.header, '--sand-2': ui.header2,
    '--terra': ui.accent, '--terra-2': ui.danger, '--sage': ui.primaryLight, '--sage-2': ui.primary, '--blue': pal.B, '--gold': ui.focus,
    '--secondary': ui.secondary, '--on-color': ui.panel, '--scrim': rgba(pal.k, 0.35), '--scrim-strong': rgba(pal.k, 0.45) };
  for (const [k, v] of Object.entries(vars)) st.setProperty(k, v);
  const meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = pal.B;
}
