// themes.js — color palettes. Every sprite letter (k, w, G, B …) and every UI color comes from here,
// so changing a palette recolors the whole game.
// Letters: k ink · d ink2 · w white · c light · s/S sand · o/t/T roof · g/G/h/H greens · b/B/n water
//          N navy (uniform) · u/U wood · f/F/m skin · y/Y gold · p plum

const SKIN = { f: '#f2c19b', F: '#d6956c', m: '#a8694a' };

export const THEMES = {
  cozy: {
    label: 'Cozy (old)',
    pal: { k: '#2f2b2a', d: '#4a4240', w: '#fbf6ec', c: '#f4ead5', s: '#e3cfa4', S: '#c9ad7c', o: '#e0a383', t: '#c9765a', T: '#9e5642',
      g: '#a9bf8e', G: '#7f9a6b', h: '#5b7553', H: '#3f5545', b: '#a7c0cc', B: '#7d9cad', n: '#5b7688', N: '#3d4f60',
      u: '#8b6a4f', U: '#64493a', f: '#e8b996', F: '#c98e6a', m: '#a36b4b', y: '#e7c46a', Y: '#c79a3e', p: '#6b5266' },
    ui: { panel: '#fbf6ec', panel2: '#f4ead5', header: '#e3cfa4', header2: '#c9ad7c', accent: '#c9765a', danger: '#9e5642',
      primary: '#5b7553', primaryLight: '#7f9a6b', secondary: '#7d9cad', focus: '#e7c46a' },
  },
  meadow: {
    label: 'Meadow',
    pal: { k: '#1f2a33', d: '#3b4a56', w: '#ffffff', c: '#e8f4fb', s: '#f6dc85', S: '#dcb450', o: '#ffab76', t: '#f0703c', T: '#b94a26',
      g: '#9be06a', G: '#5cbf48', h: '#3d9a3a', H: '#23652c', b: '#93def7', B: '#3fb0e3', n: '#2b84c0', N: '#2c4a8c',
      u: '#b07444', U: '#7a4b2a', ...SKIN, y: '#ffd23f', Y: '#e5a50a', p: '#6b4f8f' },
    ui: { panel: '#ffffff', panel2: '#eef7fc', header: '#cfeeff', header2: '#93def7', accent: '#f0703c', danger: '#c23b1c',
      primary: '#3d9a3a', primaryLight: '#5cbf48', secondary: '#2b84c0', focus: '#ffd23f' },
  },
  tropical: {
    label: 'Tropical',
    pal: { k: '#22262e', d: '#444b57', w: '#ffffff', c: '#e6f8f4', s: '#ffe29a', S: '#f0bf62', o: '#ff9a7a', t: '#ef5b4b', T: '#b23a32',
      g: '#a5e86c', G: '#52c46a', h: '#2a9d5c', H: '#1b6b45', b: '#86f0e2', B: '#22c3c0', n: '#149b9f', N: '#284b8f',
      u: '#c4844f', U: '#8a5432', ...SKIN, y: '#ffcf3a', Y: '#f29e1a', p: '#5c4a99' },
    ui: { panel: '#ffffff', panel2: '#e6f8f4', header: '#b9f2e8', header2: '#86f0e2', accent: '#ef5b4b', danger: '#b23a32',
      primary: '#1f8f6a', primaryLight: '#52c46a', secondary: '#149b9f', focus: '#ffcf3a' },
  },
  bright: {
    label: 'Bright classic',
    pal: { k: '#2a2a33', d: '#474756', w: '#ffffff', c: '#eef2f8', s: '#f0d48a', S: '#d6ab5a', o: '#f2a272', t: '#d9623e', T: '#a8432a',
      g: '#a6d36f', G: '#6fae4f', h: '#4a8a3c', H: '#2f5e2e', b: '#9fd3ee', B: '#4ea3d8', n: '#2f78b0', N: '#2b4a80',
      u: '#a5703f', U: '#6e4628', ...SKIN, y: '#f5c842', Y: '#d9981c', p: '#6b5290' },
    ui: { panel: '#ffffff', panel2: '#eef2f8', header: '#d9e8f7', header2: '#9fd3ee', accent: '#d9623e', danger: '#a8432a',
      primary: '#4a8a3c', primaryLight: '#6fae4f', secondary: '#2f78b0', focus: '#f5c842' },
  },
};

// Pick the theme: ?theme=meadow in the address bar (remembered), otherwise the saved one.
const fromUrl = new URLSearchParams(location.search).get('theme');
if (fromUrl && THEMES[fromUrl]) localStorage.setItem('studyfarm.theme', fromUrl);
export const THEME_ID = THEMES[localStorage.getItem('studyfarm.theme')] ? localStorage.getItem('studyfarm.theme') : 'meadow';
export const THEME = THEMES[THEME_ID];

// Send the UI colors to the CSS.
export function applyThemeCss() {
  const { pal, ui } = THEME, st = document.documentElement.style;
  const vars = { '--ink': pal.k, '--ink-2': pal.d, '--cream': ui.panel, '--cream-2': ui.panel2, '--sand': ui.header, '--sand-2': ui.header2,
    '--terra': ui.accent, '--terra-2': ui.danger, '--sage': ui.primaryLight, '--sage-2': ui.primary, '--blue': pal.B, '--gold': ui.focus };
  for (const [k, v] of Object.entries(vars)) st.setProperty(k, v);
}
