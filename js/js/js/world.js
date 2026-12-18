// world.js — the world you can walk around, drawn with Phaser:
// the home island with your farm, a bridge, and the village (plant shop, school, people).
// One screen shows 320×180 real pixels, scaled up by a whole number (×2, ×3, ×4…)
// so every pixel stays a sharp square. The camera follows you around the 640×224 world.

import {
  spriteCanvas, SPRITE_NAMES, renderWorld, renderNightLights, tileAt, WORLD_W, WORLD_H, VIEW_W, VIEW_H,
  HOUSE, SHOP, SCHOOL, OBSTACLES, PALETTE,
} from './art.js';
import { RULES, stageOf, isWilted, wateredRecently, isReady, phaseOf } from './rules.js';
import { NPCS } from './village.js';
import { TIME_GRADES, gradeAt, phaseWeights } from './themes.js';
import { createEffects } from './effects.js';

const PLOT_TILE = { x: 7, y: 6, cols: 6 };            // the tilled soil starts at tile (7, 6)
export const slotPos = slot => ({ x: (PLOT_TILE.x + slot % PLOT_TILE.cols) * 16, y: (PLOT_TILE.y + Math.floor(slot / PLOT_TILE.cols)) * 16 });
// Seed and sprout look the same for every plant; young and ready plants have their own picture.
export const plantTexture = (kind, stage, wilted) =>
  wilted ? 'plant-wilt' : stage <= 1 || kind === 'sage' ? 'plant-' + stage : `${kind}-${stage}`;

// Where you stand to go through a door (feet position). Standing there opens the building.
const DOORS = {
  house: { x: HOUSE.door, y: HOUSE.y + HOUSE.h + 4 },
  shop: { x: SHOP.door, y: SHOP.y + SHOP.h + 4 },
  school: { x: SCHOOL.door, y: SCHOOL.y + SCHOOL.h + 4 },
};
const BRIDGE_Y = 90, BRIDGE_L = 248, BRIDGE_R = 344;
// Walking animation: step, lift, other step, lift (pictures -w1 -w2 -w3 -w2 from art.js).
const WALK = ['-w1', '-w2', '-w3', '-w2'], FRAME_MS = 130;
const walkFrame = (base, ms) => base + WALK[Math.floor(ms / FRAME_MS) % WALK.length];

// Time-of-day light (colors in themes.js). Each color channel becomes
//   out = in × light × (1 − a·shadow) + a·shadow
// i.e. the light color multiplies the world, and dark areas are lifted toward the shadow color.
// On WebGL this is one cheap color-matrix pass over the camera; on old canvas-only devices
// we fall back to tinting each sprite with the light color.
// Saturation (sat) is applied first: each channel is pulled toward or away from the pixel's brightness.
const LUMA = [0.2126, 0.7152, 0.0722];
const gradeMatrix = ({ mul, lift, a, sat = 1 }) => {
  const m = [];
  for (let i = 0; i < 3; i++) {
    const scale = mul[i] * (1 - a * lift[i]);
    const row = LUMA.map((l, j) => scale * ((1 - sat) * l + (i === j ? sat : 0)));
    m.push(...row, 0, a * lift[i] * 255);
  }
  return [...m, 0, 0, 0, 1, 0];
};
const toInt = c => (Math.round(c[0] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[2] * 255);

// How many REAL screen pixels one game pixel gets: always a whole number, so every game pixel is a
// sharp square. (Screens set to 125% or 150%, or browser zoom, have devicePixelRatio 1.25, 1.5 …)
// The canvas is drawn at the screen's real resolution, so the camera can glide one screen pixel at
// a time instead of jumping a whole game pixel (3–4 screen pixels), which made the map wiggle.
const dprNow = () => window.devicePixelRatio || 1;
const pixelScale = () => {
  const css = Math.max(2, Math.floor(Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H)));
  return Math.max(1, Math.round(css * dprNow()));
};

export function createWorld(parent, { onPlot, onPhase, onDoor, onNpc }) {
  let scene = null, pending = null, pendingGo = null;

  class WorldScene extends Phaser.Scene {
    constructor() { super('world'); }

    create() {
      scene = this;
      this.textures.addCanvas('world', renderWorld());
      this.textures.addCanvas('night-lights', renderNightLights());
      for (const name of SPRITE_NAMES) this.textures.addCanvas(name, spriteCanvas(name));

      this.ground = this.add.image(0, 0, 'world').setOrigin(0).setDepth(0);
      this.plots = [];
      for (let slot = 0; slot < RULES.plotCount; slot++) {
        const { x, y } = slotPos(slot);
        const plant = this.add.image(x, y + 16, 'plant-0').setOrigin(0, 1).setVisible(false).setDepth(y + 16);
        const drop = this.add.image(x + 11, y - 2, 'drop').setOrigin(0).setVisible(false).setDepth(y + 17);
        this.add.zone(x, y, 16, 16).setOrigin(0).setInteractive({ useHandCursor: true })
          .on('pointerdown', () => onPlot(slot));
        this.plots.push({ plant, drop, stage: -1 });
      }
      // Tap a building to walk to its door (your house opens your storage).
      for (const [name, b] of [['house', HOUSE], ['shop', SHOP], ['school', SCHOOL]]) {
        this.add.zone(b.x, b.y, b.w, b.h).setOrigin(0).setInteractive({ useHandCursor: true })
          .on('pointerdown', () => this.goTo(name));
      }
      // The villagers. Tap one to talk; a speech bubble shows when you are close.
      this.npcs = NPCS.map(n => {
        const img = this.add.image(n.x, n.y, n.sprite).setOrigin(0.5, 1).setDepth(n.y)
          .setInteractive({ useHandCursor: true }).on('pointerdown', () => onNpc && onNpc(n.id));
        const bubble = this.add.image(n.x + 5, n.y - 30, 'talk').setOrigin(0.5, 1).setDepth(2000).setVisible(false);
        if (n.patrol) {
          const [a, b] = n.patrol;
          this.tweens.add({ targets: img, x: b, duration: (b - a) / 12 * 1000, yoyo: true, repeat: -1, hold: 1800, repeatDelay: 1800 });
        }
        return { img, bubble, sprite: n.sprite, lastX: n.x, walkMs: 0 };
      });

      // You walk at fractions of a pixel (this.pos), but the picture is always drawn on a whole
      // pixel, so you and the camera move together and the screen never twitches.
      this.pos = { x: 100, y: 92 };
      this.player = this.add.image(100, 92, 'char-boy').setOrigin(0.5, 1);
      this.charKey = 'char-boy'; this.walkMs = 0;
      this.lights = this.add.image(0, 0, 'night-lights').setOrigin(0).setDepth(79).setVisible(false);
      // Lit windows and lamps get their own camera on top, so the time-of-day grade never dims them.
      const cam = this.cameras.main;
      this.P = pixelScale();
      cam.setOrigin(0, 0).setZoom(this.P);              // zoom from the top-left corner: screen = P × (world − scroll)
      this.grade = this.renderer.type === Phaser.WEBGL && cam.postFX ? cam.postFX.addColorMatrix() : null;
      if (this.grade) {
        this.lightCam = this.cameras.add(0, 0, cam.width, cam.height).setOrigin(0, 0).setZoom(this.P);
        this.lightCam.ignore(this.children.list.filter(o => o !== this.lights));
        cam.ignore(this.lights);
      }
      // Glows, fireflies, mist and sparkles (effects.js). Art only: it never changes the game.
      this.fx = createEffects(this, { cam, lightCam: this.lightCam });

      this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT', false);
      this.target = null; this.path = []; this.atDoor = null;
      this.input.on('pointerdown', (pointer, over) => {
        if (over.length) return;                      // tapped a plot, building or person
        this.routeTo(pointer.worldX, pointer.worldY + 4);
      });
      this.scale.on('resize', size => {
        this.P = pixelScale(); this.camAt = null;
        this.cameras.main.setSize(size.width, size.height).setZoom(this.P);
        if (this.lightCam) this.lightCam.setSize(size.width, size.height).setZoom(this.P);
      });

      this.applyTime();      // every 30 s, so the 30-minute blend between times of day moves smoothly
      this.time.addEvent({ delay: 30000, loop: true, callback: () => this.applyTime() });
      if (pending) this.renderState(pending);
      if (pendingGo) { this.goTo(pendingGo); pendingGo = null; }
    }

    // Walk to a point. If it is on the other island, go over the bridge first.
    routeTo(tx, ty) {
      const side = x => (x < 262 ? 0 : x > 330 ? 2 : 1);        // 0 home, 1 bridge, 2 village
      const from = side(this.pos.x), to = side(tx), L = { x: BRIDGE_L, y: BRIDGE_Y }, R = { x: BRIDGE_R, y: BRIDGE_Y };
      const path = [];
      if (to > from) { if (from === 0) path.push(L); if (to === 2) path.push(R); }
      else if (to < from) { if (from === 2) path.push(R); if (to === 0) path.push(L); }
      path.push({ x: tx, y: ty });
      this.path = path; this.target = null;
    }
    goTo(place) {
      if (place === 'home') return this.routeTo(100, 92);     // the path in front of the house
      const d = DOORS[place]; if (!d) return;
      this.atDoor = null;
      this.routeTo(d.x, d.y);
    }

    applyTime() {
      const forced = new URLSearchParams(location.search).get('time');   // e.g. ?time=afternoon for testing
      const phase = Object.hasOwn(TIME_GRADES, forced) ? forced : phaseOf();
      const g = gradeAt(new Date(), Object.hasOwn(TIME_GRADES, forced) ? forced : null);
      const cam = this.cameras.main, water = Phaser.Display.Color.HexStringToColor(PALETTE.B);
      if (this.grade) {
        this.grade.set(gradeMatrix(g));
        cam.setBackgroundColor(PALETTE.B);                 // the sea outside the world gets graded too
      } else {
        const tint = toInt(g.mul);
        const all = [this.ground, this.player, ...this.plots.flatMap(p => [p.plant, p.drop]), ...this.npcs.map(n => n.img)];
        for (const img of all) tint === 0xffffff ? img.clearTint() : img.setTint(tint);
        cam.setBackgroundColor(toInt([water.redGL * g.mul[0], water.greenGL * g.mul[1], water.blueGL * g.mul[2]]));
      }
      this.lights.setAlpha(g.glow).setVisible(g.glow > 0.02);
      this.fx.setLight(g, phaseWeights(new Date(), Object.hasOwn(TIME_GRADES, forced) ? forced : null));
      onPhase && onPhase(phase);
    }

    renderState(state) {
      this.charKey = state.character === 'girl' ? 'char-girl' : 'char-boy';
      if (!this.walkMs) this.player.setTexture(this.charKey);
      this.plots.forEach((p, slot) => {
        const plot = state.plots.find(x => x.slot === slot);
        if (!plot) { p.plant.setVisible(false); p.drop.setVisible(false); p.stage = -1; return; }
        const wilted = isWilted(plot, state.lastStudyAt);
        const stage = stageOf(plot);
        p.plant.setTexture(plantTexture(plot.plant, stage, wilted)).setVisible(true);
        p.drop.setVisible(!wilted && !isReady(plot) && !wateredRecently(plot));
        if (p.stage >= 0 && stage > p.stage) {   // grew a stage: blink to celebrate
          this.tweens.add({ targets: p.plant, alpha: { from: 0.2, to: 1 }, duration: 250, repeat: 3 });
        }
        p.stage = stage;
      });
      // Ready crops get a soft glow and a sparkle.
      this.fx.setReady(state.plots.filter(pl => pl.slot < this.plots.length && isReady(pl) && !isWilted(pl, state.lastStudyAt))
        .map(pl => ({ slot: pl.slot, ...slotPos(pl.slot) })));
    }

    blocked(x, y) {
      if (x < 4 || x > WORLD_W - 4 || y < 8 || y > WORLD_H - 2) return true;
      for (const dx of [-4, 4]) if (tileAt(x + dx, y - 1) === '~') return true;
      // Feet are about 6px wide, so check a little to each side too.
      return OBSTACLES.some(([x0, y0, x1, y1]) => x + 3 >= x0 && x - 3 <= x1 && y >= y0 && y <= y1);
    }

    update(time, dtMs) {
      this.fx.update(time, dtMs);
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      const modalOpen = !document.getElementById('modal').hidden;
      // 60 pixels a second = exactly one pixel per frame on a normal 60 Hz screen, so walking
      // steps evenly instead of skipping a pixel every few frames.
      const k = this.keys, speed = 60 * Math.min(dtMs, 50) / 1000;
      let dx = 0, dy = 0;
      if (!typing && !modalOpen) {
        dx = (k.D.isDown || k.RIGHT.isDown) - (k.A.isDown || k.LEFT.isDown);
        dy = (k.S.isDown || k.DOWN.isDown) - (k.W.isDown || k.UP.isDown);
      }
      if (dx || dy) { this.target = null; this.path = []; }
      else {
        if (!this.target && this.path.length) this.target = this.path.shift();
        if (this.target) {
          const tx = this.target.x - this.pos.x, ty = this.target.y - this.pos.y, dist = Math.hypot(tx, ty);
          if (dist < 1.5) this.target = null; else { dx = tx / dist; dy = ty / dist; }
        }
      }
      let moved = false;
      const pos = this.pos;
      if (dx || dy) {
        const len = Math.hypot(dx, dy) || 1, nx = pos.x + dx / len * speed, ny = pos.y + dy / len * speed;
        if (dx && !this.blocked(nx, pos.y)) { pos.x = nx; moved = true; }
        if (dy && !this.blocked(pos.x, ny)) { pos.y = ny; moved = true; }
        if (!moved) { this.target = null; this.path = []; }
        if (dx < -0.2) this.player.setFlipX(true); else if (dx > 0.2) this.player.setFlipX(false);
      }
      const P = this.P;                                   // drawn on the nearest screen pixel
      this.player.setPosition(Math.round(pos.x * P) / P, Math.round(pos.y * P) / P);
      // Walking animation while moving; standing picture when still.
      if (moved) { this.walkMs += dtMs; this.player.setTexture(walkFrame(this.charKey, this.walkMs)); }
      else if (this.walkMs) { this.walkMs = 0; this.player.setTexture(this.charKey); }
      this.player.setDepth(this.player.y);

      // Standing at a door opens the shop or the school (once, until you step away).
      let at = null;
      for (const [name, d] of Object.entries(DOORS)) {
        if (Math.abs(this.player.x - d.x) <= 8 && Math.abs(this.player.y - d.y) <= 4) at = name;
      }
      if (at && at !== this.atDoor) { this.target = null; this.path = []; onDoor && onDoor(at); }
      this.atDoor = at;

      for (const n of this.npcs) {
        const step = n.img.x - n.lastX; n.lastX = n.img.x;         // villagers who walk get the same animation
        if (Math.abs(step) > 0.01) { n.walkMs += dtMs; n.img.setTexture(walkFrame(n.sprite, n.walkMs)).setFlipX(step < 0); }
        else if (n.walkMs) { n.walkMs = 0; n.img.setTexture(n.sprite); }
        n.img.setDepth(n.img.y);
        n.bubble.setPosition(n.img.x + 5, n.img.y - 25).setVisible(Math.hypot(n.img.x - this.player.x, n.img.y - this.player.y) < 44);
      }

      // Camera: show the whole world if it fits, otherwise follow the player.
      //  • a small free zone in the middle: small steps and quick turns move only you;
      //  • outside it the camera eases after you instead of snapping, so turns feel soft;
      //  • it moves in whole SCREEN pixels, so it glides instead of jumping 3–4 pixels at a time.
      // All camera maths is in screen pixels (P per game pixel).
      const cam = this.cameras.main, W = cam.width, H = cam.height, vw = W / P, vh = H / P;
      const Clamp = Phaser.Math.Clamp, FREE_X = 12, FREE_Y = 6;
      const px = pos.x, py = pos.y - 12;
      if (!this.focus) this.focus = { x: px, y: py };
      const f = this.focus;
      f.x = Clamp(f.x, px - FREE_X, px + FREE_X);
      f.y = Clamp(f.y, py - FREE_Y, py + FREE_Y);
      // Keep the free zone from drifting past the edge of the world, so turning there is instant too.
      if (vw < WORLD_W) f.x = Clamp(f.x, vw / 2, WORLD_W - vw / 2);
      if (vh < WORLD_H) f.y = Clamp(f.y, vh / 2, WORLD_H - vh / 2);
      const maxX = WORLD_W * P - W, maxY = WORLD_H * P - H;          // furthest scroll, in screen pixels
      const tx = maxX <= 0 ? Math.round(maxX / 2) : Clamp(Math.round((f.x - vw / 2) * P), 0, maxX);
      const ty = maxY <= 0 ? Math.round(maxY / 2) : Clamp(Math.round((f.y - vh / 2) * P), 0, maxY);
      if (!this.camAt) this.camAt = { x: tx, y: ty };
      const c = this.camAt, ease = 1 - Math.exp(-Math.min(dtMs, 100) / 140);
      c.x += (tx - c.x) * ease; if (Math.abs(tx - c.x) < 0.5) c.x = tx;
      c.y += (ty - c.y) * ease; if (Math.abs(ty - c.y) < 0.5) c.y = ty;
      // Measure the camera from the player's own screen pixel, so the two never shake against each other.
      const sx = maxX <= 0 ? tx : Clamp(Math.round(pos.x * P) - Math.round(pos.x * P - c.x), 0, maxX);
      const sy = maxY <= 0 ? ty : Clamp(Math.round(pos.y * P) - Math.round(pos.y * P - c.y), 0, maxY);
      cam.setScroll(sx / P, sy / P);
      if (this.lightCam) this.lightCam.setScroll(cam.scrollX, cam.scrollY);
    }
  }

  // The canvas has one pixel per real screen pixel; the camera zoom makes the game pixels big.
  const dpr = dprNow();
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, backgroundColor: PALETTE.B, pixelArt: true, roundPixels: true,
    scale: { mode: Phaser.Scale.NONE, width: Math.ceil(window.innerWidth * dpr), height: Math.ceil(window.innerHeight * dpr), zoom: 1 / dpr },
    scene: [WorldScene],
  });
  window.addEventListener('resize', () => {
    const d = dprNow();
    game.scale.setZoom(1 / d);
    game.scale.resize(Math.ceil(window.innerWidth * d), Math.ceil(window.innerHeight * d));
  });

  return {
    render(state) { pending = state; if (scene) scene.renderState(state); },
    goTo(place) { if (scene) scene.goTo(place); else pendingGo = place; },
    setEffectsReduced(on) { if (scene) scene.fx.setReduced(on); },          // the "Reduce effects" switch
    walkTo(x, y) { if (scene) scene.routeTo(x, y); },                       // testing only (?dev)
    player() { return scene ? { x: Math.round(scene.player.x), y: Math.round(scene.player.y), frame: scene.player.texture.key } : null; },
  };
}
