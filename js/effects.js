// effects.js — gentle magic on top of the world (art only, no gameplay):
//   • warm glow around lit windows and lamps, light pools under the lamps (dusk and night)
//   • glowing mushrooms by the trees (night)
//   • fireflies (dusk and night), floating golden motes (day), drifting mist (morning)
//   • a soft sparkle and glow on crops that are ready to harvest
//   • a soft vignette around the edges (CSS, stronger at night)
// Everything is a few dozen tiny pixel images moved in one loop, so it stays cheap on phones.
// "Reduce effects" turns off everything that moves. It starts ticked when the device asks for less
// motion, but the player can untick it.

import { PALETTE, pixelCanvas, LIGHT_SPOTS, WORLD_W, WORLD_H, tileAt } from './art.js';

// ---------- the player's setting ----------
const FX_KEY = 'studyfarm.fx';
const motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
// Testing only: ?dev&fx=motion shows the moving effects even when the device asks for less motion.
const testMotion = (() => { const q = new URLSearchParams(location.search); return q.has('dev') && q.get('fx') === 'motion'; })();
export const systemReducesMotion = () => !testMotion && !!(motionQuery && motionQuery.matches);
// The player's own choice wins ('reduced' or 'full'). With no choice yet, follow the device's setting.
export const fxChoiceMade = () => ['reduced', 'full'].includes(localStorage.getItem(FX_KEY));
export const fxReduced = () => fxChoiceMade() ? localStorage.getItem(FX_KEY) === 'reduced' : systemReducesMotion();
export function setFxReduced(on) { localStorage.setItem(FX_KEY, on ? 'reduced' : 'full'); }

// ---------- tiny textures ----------
const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => '#' + rgbOf(a).map((v, i) => Math.round(v + (rgbOf(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

// A soft glow made of flat rings with a checker dither between them, so it still reads as pixel art.
function ringCanvas(color, rx, ry, alphas) {
  const w = rx * 2 + 1, h = ry * 2 + 1, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(w, h), [R, G, B] = rgbOf(color), n = alphas.length;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot((x - rx) / rx, (y - ry) / ry); if (d >= 1) continue;
    const ring = d * n, step = Math.floor(ring);
    const s = ring - step > 0.6 && (x + y) % 2 ? step + 1 : step;
    const i = (y * w + x) * 4;
    img.data[i] = R; img.data[i + 1] = G; img.data[i + 2] = B; img.data[i + 3] = Math.round((alphas[s] || 0) * 255);
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
function dotCanvas(core, edge) {             // 3×3: a bright pixel with a soft cross around it
  const cv = document.createElement('canvas'); cv.width = cv.height = 3;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = edge; ctx.globalAlpha = 0.45; ctx.fillRect(1, 0, 1, 3); ctx.fillRect(0, 1, 3, 1);
  ctx.globalAlpha = 1; ctx.fillStyle = core; ctx.fillRect(1, 1, 1, 1);
  return cv;
}

// Small pixel sprites (palette letters, '.' = transparent, 'k' = outline).
const SHROOMS = ['.kkk.....', 'kbwbk....', 'kbbbk.kk.', '.kck.kbbk', '.kck..kck'];
const SPARKLE_BIG = ['..w..', '..w..', 'wwyww', '..w..', '..w..'];
const SPARKLE_SMALL = ['.....', '..w..', '.wyw.', '..w..', '.....'];

// Glowing mushrooms grow at the foot of the trees and one palm (feet position).
const MUSHROOM_SPOTS = [[58, 124], [190, 50], [210, 142], [574, 152]];

export function createEffects(scene, { cam, lightCam }) {
  const ADD = Phaser.BlendModes.ADD;
  const tex = (key, make) => { if (!scene.textures.exists(key)) scene.textures.addCanvas(key, make()); return key; };
  // Light objects go on the light camera, so the time-of-day grade never dims them.
  const onLight = o => { if (lightCam) cam.ignore(o); return o; };
  const onWorld = o => { if (lightCam) lightCam.ignore(o); return o; };

  const warm = mixHex(PALETTE.y, PALETTE.o, 0.35), mossGlow = mixHex(PALETTE.b, PALETTE.B, 0.5), cream = PALETTE.w;
  const halo = r => tex(`fx-halo-${r}`, () => ringCanvas(warm, r, r, [0.5, 0.32, 0.18, 0.08]));

  // Window and lamp glow (the lit windows themselves are drawn in art.js → renderNightLights).
  const halos = LIGHT_SPOTS.map(([x, y, r]) => onLight(scene.add.image(x, y, halo(r)).setDepth(78).setBlendMode(ADD).setVisible(false)));

  // Mushrooms: the little caps are always there; at night they glow teal.
  const shroomKey = tex('fx-shroom', () => pixelCanvas(SHROOMS));
  const shroomGlow = tex('fx-shroom-glow', () => ringCanvas(mossGlow, 11, 8, [0.55, 0.32, 0.14]));
  const shrooms = MUSHROOM_SPOTS.map(([x, y]) => {
    onWorld(scene.add.image(x, y, shroomKey).setOrigin(0.5, 1).setDepth(y));
    return onLight(scene.add.image(x, y - 3, shroomGlow).setDepth(78).setBlendMode(ADD).setVisible(false));
  });

  // Ready crops: a faint golden glow and a sparkle that hops around the plant.
  const sparkleBig = tex('fx-sparkle', () => pixelCanvas(SPARKLE_BIG));
  const sparkleSmall = tex('fx-sparkle-s', () => pixelCanvas(SPARKLE_SMALL));
  const cropGlow = tex('fx-crop-glow', () => ringCanvas(warm, 12, 9, [0.4, 0.24, 0.1]));
  const crops = new Map();   // slot → { glow, star, x, y, next }

  // Fireflies, motes and mist are made once and simply hidden when not needed.
  const land = () => { for (let i = 0; i < 60; i++) { const x = 8 + Math.random() * (WORLD_W - 16), y = 16 + Math.random() * (WORLD_H - 32); if (tileAt(x, y) !== '~') return [x, y]; } return [100, 100]; };
  const flyKey = tex('fx-firefly', () => dotCanvas(mixHex(PALETTE.y, cream, 0.5), mixHex(PALETTE.y, PALETTE.g, 0.4)));
  const flies = Array.from({ length: 26 }, () => {
    const [x, y] = land();
    return { img: onLight(scene.add.image(x, y, flyKey).setDepth(81).setVisible(false)), x, y, ph: Math.random() * 6.3, sp: 0.25 + Math.random() * 0.35, r: 6 + Math.random() * 10 };
  });
  const moteKey = tex('fx-mote', () => dotCanvas(mixHex(cream, PALETTE.y, 0.3), PALETTE.y));
  const motes = Array.from({ length: 14 }, () => ({ img: onWorld(scene.add.image(0, 0, moteKey).setDepth(2500).setVisible(false)), x: 0, y: -99, vx: 0, vy: 0, ph: Math.random() * 6.3 }));
  const mists = [[120, 14], [96, 12], [150, 16], [110, 12], [132, 14]].map(([rx, ry], i) => ({
    img: onWorld(scene.add.image(0, 0, tex(`fx-mist-${i}`, () => ringCanvas(cream, rx, ry, [0.4, 0.26, 0.12]))).setDepth(2400).setVisible(false)),
    x: Math.random() * WORLD_W, y: 24 + i * 40 + Math.random() * 12, v: 2 + Math.random() * 3,
  }));

  // Vignette (CSS, see #game::after in style.css): its color comes from the palette's ink.
  const root = document.documentElement.style;
  root.setProperty('--vig-rgb', rgbOf(PALETTE.k).join(', '));

  let light = { glow: 0 }, w = { morning: 0, afternoon: 1, sunset: 0, night: 0 }, reduced = fxReduced(), t = 0;
  const motion = () => !reduced;
  if (motionQuery && motionQuery.addEventListener) motionQuery.addEventListener('change', () => { reduced = fxReduced(); api.refresh(); });

  const api = {
    // Called whenever the time-of-day light changes (every 30 s).
    setLight(g, weights) { light = g; w = weights; api.refresh(); },
    setReduced(on) { reduced = on; api.refresh(); },
    refresh() {
      const glow = light.glow, moving = motion();
      halos.forEach(h => h.setAlpha(glow * 0.28).setVisible(glow > 0.02));
      shrooms.forEach(s => s.setAlpha(w.night * 0.6 + w.sunset * 0.2).setVisible(w.night + w.sunset > 0.05));
      const flyOn = moving && w.night + w.sunset * 0.4 > 0.05, moteOn = moving && w.night < 0.95, mistOn = moving && w.morning > 0.05;   // mist only in the morning
      flies.forEach(f => f.img.setVisible(flyOn));
      motes.forEach(m => m.img.setVisible(moteOn));
      mists.forEach(m => m.img.setVisible(mistOn));
      for (const c of crops.values()) api.placeCrop(c, true);
      root.setProperty('--vig', (0.16 + w.sunset * 0.12 + w.night * 0.24).toFixed(3));
    },
    // Which plots have a ready crop: [{ slot, x, y }] (top-left of the plot's tile).
    setReady(list) {
      const keep = new Set(list.map(p => p.slot));
      for (const [slot, c] of crops) if (!keep.has(slot)) { c.glow.destroy(); c.star.destroy(); crops.delete(slot); }
      for (const { slot, x, y } of list) {
        if (crops.has(slot)) continue;
        const c = {
          glow: onLight(scene.add.image(x + 8, y + 6, cropGlow).setDepth(77).setBlendMode(ADD)),
          star: onLight(scene.add.image(x + 12, y - 2, sparkleBig).setDepth(82)), x, y, next: 0,
        };
        crops.set(slot, c); api.placeCrop(c, true);
      }
    },
    placeCrop(c, reset) {
      c.glow.setAlpha(0.35 + 0.3 * (w.night + w.sunset * 0.5));
      if (!motion() || reset) { c.star.setTexture(sparkleSmall).setPosition(c.x + 13, c.y - 1).setAlpha(0.9); c.next = t + 0.4 + Math.random(); }
    },
    // Every frame (time in ms): only the moving things.
    update(time, dtMs) {
      t = time / 1000;
      if (!motion()) return;
      // What the camera shows, in world pixels (the camera zooms from its top-left corner).
      const vwid = cam.width / cam.zoom, vhgt = cam.height / cam.zoom;
      const view = { x: cam.scrollX, y: cam.scrollY, width: vwid, height: vhgt, right: cam.scrollX + vwid, bottom: cam.scrollY + vhgt };
      const dt = Math.min(dtMs, 100) / 1000;
      if (flies[0].img.visible) {
        const strength = Math.min(1, w.night + w.sunset * 0.4);
        for (const f of flies) {
          const blink = Math.max(0, Math.sin(t * 1.3 + f.ph * 3)) ** 2;
          f.img.setPosition(Math.round(f.x + Math.sin(t * f.sp + f.ph) * f.r), Math.round(f.y + Math.cos(t * f.sp * 0.7 + f.ph * 1.3) * f.r * 0.6))
            .setAlpha(strength * (0.25 + 0.75 * blink));
        }
      }
      if (motes[0].img.visible) {
        const strength = (w.morning + w.afternoon) * 0.6 + w.sunset * 0.5;
        for (const m of motes) {
          if (m.y < view.y - 4 || m.x < view.x - 8 || m.x > view.right + 8) {          // float back in from below
            const first = m.y === -99;                                               // first time: anywhere on screen
            m.x = view.x + Math.random() * view.width; m.y = first ? view.y + Math.random() * view.height : view.bottom + Math.random() * 20;
            m.vx = (Math.random() - 0.5) * 4; m.vy = -(3 + Math.random() * 4);
          }
          m.x += (m.vx + Math.sin(t * 0.8 + m.ph) * 2) * dt; m.y += m.vy * dt;
          m.img.setPosition(Math.round(m.x), Math.round(m.y)).setAlpha(strength * (0.5 + 0.5 * Math.sin(t * 2 + m.ph)));
        }
      }
      if (mists[0].img.visible) {
        const strength = w.morning;
        for (const m of mists) {
          m.x += m.v * dt; if (m.x - 160 > WORLD_W) m.x = -160;
          m.img.setPosition(Math.round(m.x), m.y).setAlpha(strength * 0.8);
        }
      }
      for (const c of crops.values()) {
        if (t < c.next) continue;                     // hop to a new spot around the plant
        const big = Math.random() < 0.5;
        c.star.setTexture(big ? sparkleBig : sparkleSmall)
          .setPosition(Math.round(c.x + 3 + Math.random() * 10), Math.round(c.y - 6 + Math.random() * 12))
          .setAlpha(0.65 + Math.random() * 0.35);
        c.next = t + 0.5 + Math.random() * 0.7;
      }
    },
  };
  return api;
}
