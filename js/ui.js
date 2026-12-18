// ui.js — everything outside the island: login, top bar (HUD), toolbar and the panels
// (focus timer, typed-in hours, shop, daily reward, planner, revision reminders, progress).
// It talks to a "backend" (demo or Supabase) and tells the world what to draw.

import { t, setLang, getLang, applyI18n, onLangChange, hasKey } from './i18n.js';
import {
  RULES, stageOf, isReady, isWilted, wateredRecently, minutesToNextStage, todayKey, daysBetween,
  dailyReward, canClaimDaily, nextStreak, currentStreak, manualUsedToday, manualCoins, reminderDue, SEED_KINDS, seedTotal,
} from './rules.js';
import { suggestSchedule, minutesPerDay, minutesPerSubject, totalMinutes } from './planner.js';
import { spriteCanvas } from './art.js';
import { createWorld, plantTexture } from './world.js';
import { NPCS } from './village.js';
import { THEMES, THEME_ID, MOODS } from './themes.js';
import { fxReduced, fxChoiceMade, setFxReduced, systemReducesMotion } from './effects.js';

const seedIcon = kind => plantTexture(kind, 3, false);   // the "ready" picture of a plant

const $ = sel => document.querySelector(sel);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtClock = sec => String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
const fmtMin = m => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60 ? (m % 60) + 'm' : ''}`.trim() : `${m}m`);
// ?dev&day=2026-12-20 pretends it is another day (demo mode only), to show streaks and reminders.
const params = new URLSearchParams(location.search);
const fakeDay = params.has('dev') && /^\d{4}-\d{2}-\d{2}$/.test(params.get('day') || '') ? params.get('day') : null;
const today = () => fakeDay || todayKey();
const dateLocale = () => (getLang() === 'ar' ? 'ar-u-ca-gregory-nu-latn' : 'en-GB');
function fmtDay(key, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(dateLocale(), opts);
}

// Copy a pixel sprite into every <canvas data-sprite="..."> (CSS scales it up, pixelated).
function paintSprites(root = document) {
  root.querySelectorAll('canvas[data-sprite]').forEach(cv => {
    const src = spriteCanvas(cv.dataset.sprite);
    cv.width = src.width; cv.height = src.height;
    cv.getContext('2d').drawImage(src, 0, 0);
  });
}

// ---------- browser notifications (optional, only while the game is open) ----------
const NOTIFY_KEY = 'studyfarm.notify';
function notifyState() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' && localStorage.getItem(NOTIFY_KEY) === 'on' ? 'on' : 'off';
}
function notify(body) {
  if (notifyState() !== 'on') return;
  try { new Notification(t('appName'), { body, icon: 'favicon.svg', tag: 'studyfarm' }); } catch { /* some phones need a service worker */ }
}

export async function startUI(backend) {
  const dev = new URLSearchParams(location.search).has('dev');   // ?dev adds a 1-minute session for testing
  let state = null, busy = false, finishing = false, retryAt = 0, modalView = null, lastDay = today();
  let phase = 'afternoon', authMode = 'login', toastTimer = null, ticker = null;
  let chosenMin = 25, draft = { subject: '', topic: '' }, logDraft = { h: 0, m: 30 };
  let focusTab = 'timer', plannerTab = 'subjects';

  // ---------- helpers ----------
  function toast(msg, isErr = false) {
    const el = $('#toast'); el.textContent = msg; el.classList.toggle('err', isErr); el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 4500);
  }
  function errorText(e) { const key = e && (e.key || e.message); return hasKey(key) ? t(key) : t('error', { e: (e && e.message) || e }); }
  async function act(fn) {
    if (busy) return; busy = true;
    try { await fn(); } catch (e) { console.error(e); toast(errorText(e), true); } finally { busy = false; }
  }
  const remainingSec = () => {
    const o = state && state.openSession; if (!o) return null;
    return Math.max(0, Math.ceil(o.plannedMinutes * 60 - (Date.now() - Date.parse(o.startedAt)) / 1000));
  };
  const dueReminders = () => (state ? state.reminders.filter(r => reminderDue(r, today())) : []);
  function refresh(newState) { state = newState; world.render(state); updateHUD(); }
  function tabs(list, current, attr) {
    return `<div class="tabs" role="tablist">${list.map(([id, label]) =>
      `<button type="button" role="tab" class="tab ${id === current ? 'active' : ''}" aria-selected="${id === current}" ${attr}="${id}">${label}</button>`).join('')}</div>`;
  }
  const subjectOptions = () => `<datalist id="subj-list">${state.subjects.map(s => `<option value="${esc(s.name)}">`).join('')}</datalist>`;

  // ---------- language ----------
  paintSprites(); applyI18n();
  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  onLangChange(() => { renderAuth(); updateHUD(); if (modalView) modalView(); });

  // ---------- world ----------
  const worldEvents = {
    onPlot: slot => { if (state) act(() => plotAction(slot)); },
    onPhase: p => { phase = p; updateHUD(); },
    onDoor: place => { if (state && !modalView) openModal({ house: houseView, shop: shopView, school: schoolView }[place]); },
    onNpc: id => { if (state) { talk = { id, line: 1 }; openModal(npcView); } },
  };
  const world = createWorld($('#game'), worldEvents);
  let talk = { id: 'salem', line: 1 };
  // Testing only (?dev): the same as tapping a plot, a door or a person, e.g. studyFarmDev.npc('reem')
  if (dev) window.studyFarmDev = { plot: worldEvents.onPlot, door: worldEvents.onDoor, npc: worldEvents.onNpc, walkTo: world.walkTo, player: world.player };

  // ---------- login ----------
  function renderAuth() {
    const local = backend.mode === 'local';
    $('#account-fields').hidden = local;
    $('#demo-note').hidden = !local;
    if (local) {
      $('#btn-main').textContent = t(backend.hasSave() ? 'continueDemo' : 'playDemo');
      $('#btn-switch').hidden = true;
      $('#char-pick').hidden = backend.hasSave();
    } else {
      $('#btn-main').textContent = t(authMode === 'login' ? 'login' : 'createAccount');
      $('#btn-switch').hidden = false;
      $('#btn-switch').textContent = t(authMode === 'login' ? 'signup' : 'haveAccount');
      $('#char-pick').hidden = authMode === 'login';
      $('#no-reset').hidden = authMode === 'login';               // "remember your password" warning
      $('#password').autocomplete = authMode === 'login' ? 'current-password' : 'new-password';
    }
  }
  function authMsg(text, isErr) { const m = $('#auth-msg'); m.textContent = text; m.className = 'msg' + (isErr ? ' err' : ''); }
  $('#btn-switch').addEventListener('click', () => { authMode = authMode === 'login' ? 'signup' : 'login'; authMsg(''); renderAuth(); });
  $('#auth-form').addEventListener('submit', ev => {
    ev.preventDefault();
    act(async () => {
      authMsg('');
      const character = document.querySelector('input[name=character]:checked').value;
      try {
        if (backend.mode === 'local') { await backend.startDemo(character); return await enterGame(); }
        // Username: 3–20 English letters, numbers or _ (no email needed).
        const username = $('#username').value.trim().toLowerCase(), password = $('#password').value;
        if (!/^[a-z0-9_]{3,20}$/.test(username) || password.length < 6) return authMsg(t('fillBoth'), true);
        if (authMode === 'signup') await backend.signUp(username, password, character);
        else await backend.signIn(username, password);
        await enterGame();
      } catch (e) { authMsg(errorText(e), true); }
    });
  });
  function showLogin() { renderAuth(); $('#login').hidden = false; $('#hud').hidden = true; }

  async function enterGame() {
    const s = await backend.loadState(today());
    $('#login').hidden = true; $('#hud').hidden = false;
    refresh(s);
    if (!ticker) ticker = setInterval(tick, 1000);
    if (!localStorage.getItem(GUIDE_KEY)) openModal(guideView);       // first time: how to play
    else welcomeBack();
    remindIfDue();
  }
  function welcomeBack() {
    if (canClaimDaily(state, today())) openModal(dailyView);
    else if (!state.plots.length) toast(t('hintStart'));
  }

  // ----- how to play (shown once, and from the "?" button) -----
  const GUIDE_KEY = 'studyfarm.guideSeen';
  function guideView() {
    $('#modal-title').textContent = t('howToPlay');
    const steps = [['timer', 'guide1'], ['shop', 'guide2'], ['seeds', 'guide3'], ['crop-tomato', 'guide6'], ['planner', 'guide4'], ['flame', 'guide5']];
    $('#modal-body').innerHTML = `
      <ol class="guide">${steps.map(([sprite, key]) => `<li><canvas class="px" data-sprite="${sprite}"></canvas><span>${t(key)}</span></li>`).join('')}</ol>
      <p class="caption muted">${t('guideWilt')}</p>
      <p class="caption muted">${t('guideMove')}</p>
      <button class="btn primary" id="g-go">${t('guideGo')}</button>`;
    paintSprites($('#modal-body'));
    $('#g-go').addEventListener('click', () => {
      const first = !localStorage.getItem(GUIDE_KEY);
      localStorage.setItem(GUIDE_KEY, '1'); closeModal();
      if (first) welcomeBack();
    });
  }
  $('#btn-help').addEventListener('click', () => openModal(guideView));

  // ----- mood (color preset) and the "Reduce effects" switch — look only, saved on this device -----
  function moodView() {
    $('#modal-title').textContent = t('moodTitle');
    const body = $('#modal-body');
    const swatch = id => ['G', 'h', 'B', 's', 'o', 'y'].map(k => `<i style="background:${THEMES[id].pal[k]}"></i>`).join('');
    body.innerHTML = `
      <div class="mood-list">${MOODS.map(id => `
        <button type="button" class="mood-opt" aria-pressed="${id === THEME_ID}" data-mood="${id}">
          <span class="mood-sw" aria-hidden="true">${swatch(id)}</span>
          <span class="mood-text"><b>${t('mood_' + id)}</b><span class="caption muted">${t('moodDesc_' + id)}</span></span>
        </button>`).join('')}</div>
      <p class="caption muted">${t('moodReload')}</p>
      <label class="check"><input type="checkbox" id="fx-reduce" ${fxReduced() ? 'checked' : ''}><span>${t('fxReduce')}</span></label>
      <p class="caption muted">${t(systemReducesMotion() && !fxChoiceMade() ? 'fxMotionOS' : 'fxReduceHint')}</p>`;
    body.querySelectorAll('[data-mood]').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.mood === THEME_ID) return;
      localStorage.setItem('studyfarm.theme', b.dataset.mood);
      const u = new URL(location.href); u.searchParams.delete('theme');      // so an old ?theme= link doesn't win
      location.replace(u.href);
    }));
    $('#fx-reduce').addEventListener('change', e => { setFxReduced(e.target.checked); world.setEffectsReduced(e.target.checked); });
  }
  $('#btn-mood').addEventListener('click', () => openModal(moodView));
  $('#btn-logout').addEventListener('click', () => act(async () => { await backend.signOut(); location.reload(); }));

  // ---------- HUD ----------
  function updateHUD() {
    const locale = getLang() === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US';
    $('#time-chip').textContent = t(phase) + ' · ' + new Date().toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
    if (!state) return;
    $('#coins').textContent = state.coins;
    $('#seed-count').textContent = seedTotal(state.seeds);
    $('#today').textContent = fmtMin(state.todayMinutes);
    $('#streak').textContent = currentStreak(state, today());
    $('#streak-chip').classList.toggle('glow', canClaimDaily(state, today()));
    const r = remainingSec();
    $('#tool-focus').classList.toggle('running', r !== null);
    $('#tool-focus-label').textContent = r !== null ? fmtClock(r) : t('focus');
    // Revision reminders that are due today: a card on the island + a badge on the Planner button.
    const due = dueReminders();
    $('#due-badge').hidden = !due.length; $('#due-badge').textContent = due.length;
    $('#review-card').hidden = !due.length;
    $('#review-list').innerHTML = due.slice(0, 2).map(r => `<span class="review-item">${esc(r.topic)}</span>`).join('') +
      (due.length > 2 ? `<span class="caption muted">${t('moreN', { n: due.length - 2 })}</span>` : '');
  }

  function remindIfDue() {
    const n = dueReminders().length, k = 'studyfarm.notifiedDay';
    if (n && notifyState() === 'on' && localStorage.getItem(k) !== today()) { notify(t('notifBody', { n })); localStorage.setItem(k, today()); }
  }

  // Runs every second: countdown, finishing the session, and a fresh start after midnight.
  function tick() {
    updateHUD();
    if (state && lastDay !== today()) {
      lastDay = today();
      act(async () => { refresh(await backend.loadState(today())); if (canClaimDaily(state, today()) && !modalView) openModal(dailyView); remindIfDue(); });
    }
    const r = remainingSec();
    if (r === null) return;
    const clock = $('#f-clock'); if (clock && modalView === focusView) clock.textContent = fmtClock(r);
    if (r === 0 && Date.now() >= retryAt) finishSession();
  }
  async function finishSession() {
    if (finishing || !state || !state.openSession) return;
    finishing = true;
    try {
      const r = await backend.finishFocus(state.openSession.id, today());
      refresh(r.state);
      toast(r.minutes > 0 ? t('sessionDone', { c: r.coins, m: r.minutes }) : t('sessionShort'));
      if (document.hidden && r.minutes > 0) notify(t('notifSession', { c: r.coins }));
      if (modalView === focusView) focusView();
    } catch (e) { retryAt = Date.now() + 15000; toast(errorText(e), true); }
    finally { finishing = false; }
  }

  // ---------- panels ----------
  function openModal(view) { modalView = view; $('#modal').hidden = false; view(); }
  function closeModal() { modalView = null; $('#modal').hidden = true; }
  $('#modal-close').addEventListener('click', closeModal);
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && modalView) closeModal(); });
  $('#tool-focus').addEventListener('click', () => openModal(focusView));
  $('#tool-shop').addEventListener('click', () => openModal(bagView));
  $('#tool-planner').addEventListener('click', () => { if (dueReminders().length) plannerTab = 'review'; openModal(plannerView); });
  $('#tool-progress').addEventListener('click', () => openModal(progressView));
  $('#review-card').addEventListener('click', () => { plannerTab = 'review'; openModal(plannerView); });
  $('#streak-chip').addEventListener('click', () => {
    if (canClaimDaily(state, today())) openModal(dailyView); else toast(t('alreadyClaimed'));
  });

  // ----- focus timer + typed-in hours -----
  function focusView() {
    $('#modal-title').textContent = t('focusTimer');
    const body = $('#modal-body'), o = state.openSession;
    if (o) {
      body.innerHTML = `
        <div class="clock"><span class="time" id="f-clock">${fmtClock(remainingSec())}</span><span class="caption muted" id="f-what"></span></div>
        <p class="caption muted">${t('keepGoing')}</p>
        <button class="btn quiet" id="f-end">${t('endEarly')}</button>`;
      $('#f-what').textContent = t('runningOn', { s: o.subject || t('studying') }) + (o.topic ? ' · ' + o.topic : '');
      $('#f-end').addEventListener('click', () => finishSession());
      return;
    }
    const fields = `
      <div class="row">
        <label class="field"><span>${t('subject')}</span><input type="text" id="f-subject" maxlength="40" list="subj-list" autocomplete="off"></label>
        <label class="field"><span>${t('topic')}</span><input type="text" id="f-topic" maxlength="80" autocomplete="off"></label>
      </div>${subjectOptions()}`;
    if (focusTab === 'timer') {
      const presets = [25, 45, 60].concat(dev ? [1] : []);
      body.innerHTML = tabs([['timer', t('tabTimer')], ['log', t('tabLog')]], focusTab, 'data-ftab') + fields + `
        <div class="field"><span>${t('length')}</span><div class="presets">${presets.map(m =>
          `<button type="button" class="btn ${m === chosenMin ? 'primary' : 'quiet'}" data-min="${m}">${t('minutes', { n: m })}</button>`).join('')}</div></div>
        <div class="clock"><span class="time">${fmtClock(chosenMin * 60)}</span></div>
        <div class="reward"><canvas class="px" data-sprite="coin"></canvas><p class="caption">${t('reward')}</p></div>
        <p class="caption muted">${t('today', { m: fmtMin(state.todayMinutes) })}</p>
        <button class="btn primary" id="f-start">${t('start')}</button>`;
    } else {
      const left = RULES.manual.dailyCapMinutes - manualUsedToday(state, today());
      body.innerHTML = tabs([['timer', t('tabTimer')], ['log', t('tabLog')]], focusTab, 'data-ftab') + fields + `
        <div class="row">
          <label class="field"><span>${t('hours')}</span><input type="number" id="l-h" min="0" max="3" step="1" inputmode="numeric"></label>
          <label class="field"><span>${t('mins')}</span><input type="number" id="l-m" min="0" max="59" step="5" inputmode="numeric"></label>
        </div>
        <div class="reward"><canvas class="px" data-sprite="coin"></canvas><p class="caption">${t('logHelp')}</p></div>
        <p class="caption muted">${left > 0 ? t('logLeft', { m: fmtMin(left) }) : t('logFull')}</p>
        <button class="btn primary" id="l-add"></button>`;
      const h = $('#l-h'), m = $('#l-m'), btn = $('#l-add');
      h.value = logDraft.h; m.value = logDraft.m;
      const total = () => Math.max(0, Math.floor(Number(h.value) || 0)) * 60 + Math.max(0, Math.floor(Number(m.value) || 0));
      const sync = () => {
        logDraft = { h: h.value, m: m.value };
        btn.textContent = t('logBtn', { c: manualCoins(total()) });
        btn.disabled = total() < 1 || total() > left;
      };
      h.addEventListener('input', sync); m.addEventListener('input', sync); sync();
      btn.addEventListener('click', () => act(async () => {
        const r = await backend.logManual(total(), draft.subject.trim(), draft.topic.trim(), today());
        refresh(r.state); toast(t('logged', { m: fmtMin(r.minutes), c: r.coins }));
        draft.topic = ''; logDraft = { h: 0, m: 30 }; focusView();
      }));
    }
    paintSprites(body);
    body.querySelectorAll('[data-ftab]').forEach(b => b.addEventListener('click', () => { focusTab = b.dataset.ftab; focusView(); }));
    const subj = $('#f-subject'), top = $('#f-topic');
    subj.placeholder = t('subjectPh'); top.placeholder = t('topicPh');
    subj.value = draft.subject; top.value = draft.topic;
    subj.addEventListener('input', () => { draft.subject = subj.value; });
    top.addEventListener('input', () => { draft.topic = top.value; });
    body.querySelectorAll('[data-min]').forEach(b => b.addEventListener('click', () => { chosenMin = Number(b.dataset.min); focusView(); }));
    const start = $('#f-start');
    if (start) start.addEventListener('click', () => act(async () => {
      refresh(await backend.startFocus(chosenMin, draft.subject.trim(), draft.topic.trim(), today()));
      draft.topic = ''; focusView();
    }));
  }

  // ----- the village: plant shop, seed bag, planting, school, people -----
  const speech = (sprite, name, text) => `
    <div class="speech"><canvas class="px portrait" data-sprite="${sprite}"></canvas>
      <div class="bubble"><b>${esc(name)}</b><p>${esc(text)}</p></div></div>`;
  const seedRow = (kind, right) => {
    const s = RULES.seeds[kind];
    return `<li class="shop-item"><canvas class="px" data-sprite="${seedIcon(kind)}"></canvas>
      <div><h3>${t('plant_' + kind)}</h3><p class="caption muted">${t('desc_' + kind)}</p>
        <p class="caption">${t('seedInfo', { m: s.stages[3], c: s.harvestCoins })}</p></div>${right}</li>`;
  };

  function shopView() {
    $('#modal-title').textContent = t('shop');
    const body = $('#modal-body');
    body.innerHTML = speech('npc-salem', t('npc_salem'), t('shopHello')) +
      `<ul class="seed-list">${SEED_KINDS.map(kind => seedRow(kind, `
        <div class="buy-col"><span class="caption">${t('owned', { n: state.seeds[kind] || 0 })}</span>
          <button class="btn primary small" data-buy="${kind}" ${state.coins < RULES.seeds[kind].price ? 'disabled' : ''}>
            <canvas class="px coin-i" data-sprite="coin"></canvas>${RULES.seeds[kind].price}</button></div>`)).join('')}</ul>
      <p class="caption muted">${state.coins < RULES.seeds.sage.price ? t('notEnough') : ''}</p>` + sellSection();
    paintSprites(body);
    body.querySelectorAll('[data-sell]').forEach(b => b.addEventListener('click', () => act(async () => {
      const r = await backend.sellCrops(b.dataset.sell, Number(b.dataset.n), today());
      refresh(r.state); toast(t('sold', { c: r.coins })); shopView();
    })));
    body.querySelectorAll('[data-buy]').forEach(b => {
      b.setAttribute('aria-label', t('buy', { p: RULES.seeds[b.dataset.buy].price }) + ' · ' + t('plant_' + b.dataset.buy));
      b.addEventListener('click', () => act(async () => {
        const kind = b.dataset.buy;
        refresh(await backend.buySeed(kind, today())); toast(t('bought', { s: t('plant_' + kind) })); shopView();
      }));
    });
  }

  // Crops you are carrying, with "sell 1" and "sell all" buttons (shown in the shop).
  function sellSection() {
    const crops = SEED_KINDS.filter(k => state.crops[k] > 0);
    if (!crops.length) return '';
    return `<h3 class="sub-h">${t('sellTitle')}</h3><ul class="seed-list">${crops.map(kind => {
      const n = state.crops[kind], each = RULES.seeds[kind].harvestCoins;
      return `<li class="shop-item"><canvas class="px" data-sprite="crop-${kind}"></canvas>
        <div><h3>${t('plant_' + kind)} <b class="count">×${n}</b></h3></div>
        <div class="buy-col"><button class="btn primary small" data-sell="${kind}" data-n="1">${t('sellOne', { c: each })}</button>
          ${n > 1 ? `<button class="btn quiet small" data-sell="${kind}" data-n="${n}">${t('sellAll', { c: each * n })}</button>` : ''}</div></li>`;
    }).join('')}</ul>`;
  }

  function bagView() {
    $('#modal-title').textContent = t('bag');
    const body = $('#modal-body'), owned = SEED_KINDS.filter(k => state.seeds[k] > 0), crops = SEED_KINDS.filter(k => state.crops[k] > 0);
    body.innerHTML = (owned.length || crops.length
      ? `<ul class="seed-list">${owned.map(kind => seedRow(kind, `<b class="count">×${state.seeds[kind]}</b>`)).join('')}</ul>` +
        (crops.length ? `<h3 class="sub-h">${t('storeCrops')}</h3><ul class="seed-list">${crops.map(kind =>
          `<li class="shop-item"><canvas class="px" data-sprite="crop-${kind}"></canvas><div><h3>${t('plant_' + kind)}</h3></div>
            <b class="count">×${state.crops[kind]}</b></li>`).join('')}</ul><p class="caption muted">${t('sellHint')}</p>` : '')
      : `<p class="muted">${t('bagEmpty')}</p>`) +
      `<p class="caption muted">${t('bagShopHint')}</p>
       <div class="row"><button class="btn secondary" id="b-walk">${t('walkShop')}</button>
         <button class="btn quiet" id="b-home">${t('walkHome')}</button></div>`;
    paintSprites(body);
    $('#b-walk').addEventListener('click', () => { closeModal(); world.goTo('shop'); });
    $('#b-home').addEventListener('click', () => { closeModal(); world.goTo('house'); });
  }

  // ----- your house: storage only. Move seeds and crops between your bag and the house. -----
  function houseView() {
    $('#modal-title').textContent = t('house');
    const body = $('#modal-body'), h = state.house;
    const group = (what, title, icon) => {
      const bag = state[what], kinds = SEED_KINDS.filter(k => bag[k] > 0 || h[what][k] > 0);
      if (!kinds.length) return '';
      return `<h3 class="sub-h">${title}</h3><ul class="seed-list">${kinds.map(kind => `
        <li class="shop-item store-row"><canvas class="px" data-sprite="${icon(kind)}"></canvas>
          <div><h3>${t('plant_' + kind)}</h3>
            <p class="caption">${t('inBag', { n: bag[kind] || 0 })} · ${t('inHouse', { n: h[what][kind] || 0 })}</p></div>
          <div class="buy-col">
            <button class="btn primary small" data-move="${what}" data-kind="${kind}" data-to="house" ${bag[kind] > 0 ? '' : 'disabled'}>${t('storeOne')}</button>
            <button class="btn quiet small" data-move="${what}" data-kind="${kind}" data-to="bag" ${h[what][kind] > 0 ? '' : 'disabled'}>${t('takeOne')}</button>
          </div></li>`).join('')}</ul>`;
    };
    const lists = group('seeds', t('storeSeeds'), seedIcon) + group('crops', t('storeCrops'), k => 'crop-' + k);
    const carrying = SEED_KINDS.some(k => state.seeds[k] > 0 || state.crops[k] > 0);
    body.innerHTML = `<div class="reward"><canvas class="px" data-sprite="chest"></canvas><p class="caption">${t('houseHello')}</p></div>` +
      (lists || `<p class="muted">${t('houseEmpty')}</p>`) +
      (carrying ? `<button class="btn secondary" id="h-all">${t('storeAll')}</button>` : '');
    paintSprites(body);
    body.querySelectorAll('[data-move]').forEach(b => b.addEventListener('click', () => act(async () => {
      refresh(await backend.moveItem(b.dataset.move, b.dataset.kind, 1, b.dataset.to === 'house', today())); houseView();
    })));
    const all = $('#h-all');
    if (all) all.addEventListener('click', () => act(async () => {
      for (const what of ['seeds', 'crops']) for (const kind of SEED_KINDS) {
        const n = state[what][kind] || 0;
        if (n > 0) refresh(await backend.moveItem(what, kind, n, true, today()));
      }
      toast(t('storedAll')); houseView();
    }));
  }

  function pickSeedView(slot) {
    return function view() {
      $('#modal-title').textContent = t('pickSeed');
      const body = $('#modal-body'), owned = SEED_KINDS.filter(k => state.seeds[k] > 0);
      body.innerHTML = `<ul class="seed-list">${owned.map(kind => seedRow(kind, `
        <div class="buy-col"><span class="caption">×${state.seeds[kind]}</span>
          <button class="btn primary small" data-plant="${kind}">${t('plantBtn')}</button></div>`)).join('')}</ul>`;
      paintSprites(body);
      body.querySelectorAll('[data-plant]').forEach(b => b.addEventListener('click', () => act(async () => {
        refresh(await backend.plant(slot, b.dataset.plant, today())); closeModal(); toast(t('planted'));
      })));
    };
  }

  function schoolView() {
    $('#modal-title').textContent = t('school');
    const body = $('#modal-body'), due = dueReminders().length;
    const plan = state.subjects.length ? suggestSchedule(state.subjects, today())[0] : null;   // same as Planner → Today
    body.innerHTML = speech('npc-khaled', t('npc_khaled'), t('schoolHello')) + `
      <h3 class="sub-h">${t('todayPlan')}</h3>
      ${plan && plan.items.length ? `<div class="plan-today">${plan.items.map(it =>
        `<button type="button" class="block-chip go" data-subj="${esc(it.name)}">${esc(it.name)} · ${fmtMin(it.minutes)}</button>`).join('')}</div>`
        : `<p class="caption muted">${t('noPlanToday')}</p>`}
      ${due ? `<button type="button" class="btn quiet" id="sc-review">${t('reviewsDue', { n: due })}</button>` : ''}
      <div class="row">
        <button class="btn primary" id="sc-focus">${t('startFocus')}</button>
        <button class="btn secondary" id="sc-plan">${t('openPlanner')}</button>
      </div>`;
    paintSprites(body);
    body.querySelectorAll('.block-chip.go').forEach(b => b.addEventListener('click', () => {
      draft.subject = b.dataset.subj; focusTab = 'timer'; chosenMin = 25; openModal(focusView);
    }));
    $('#sc-focus').addEventListener('click', () => { focusTab = 'timer'; openModal(focusView); });
    $('#sc-plan').addEventListener('click', () => { plannerTab = 'week'; openModal(plannerView); });
    const rv = $('#sc-review'); if (rv) rv.addEventListener('click', () => { plannerTab = 'review'; openModal(plannerView); });
  }

  function npcView() {
    const npc = NPCS.find(n => n.id === talk.id); if (!npc) return closeModal();
    const name = t('npc_' + npc.id);
    $('#modal-title').textContent = name;
    const body = $('#modal-body'), last = talk.line >= npc.lines;
    body.innerHTML = speech(npc.sprite, name, t(`npc_${npc.id}_${talk.line}`)) +
      `<div class="row">${npc.id === 'salem' ? `<button class="btn secondary" id="n-shop">${t('shop')}</button>`
        : npc.id === 'khaled' ? `<button class="btn secondary" id="n-school">${t('school')}</button>` : ''}
        <button class="btn primary" id="n-next">${last ? t('bye') : t('next')}</button></div>`;
    paintSprites(body);
    $('#n-next').addEventListener('click', () => { if (last) closeModal(); else { talk.line++; npcView(); } });
    const s = $('#n-shop'); if (s) s.addEventListener('click', () => openModal(shopView));
    const sc = $('#n-school'); if (sc) sc.addEventListener('click', () => openModal(schoolView));
  }

  // ----- daily reward -----
  function dailyView() {
    $('#modal-title').textContent = t('dailyTitle');
    const body = $('#modal-body'), next = nextStreak(state, today()), claimable = canClaimDaily(state, today());
    const shown = Math.min(next, RULES.daily.maxBonusDays + 1);
    body.innerHTML = `
      <div class="daily-hero"><canvas class="px" data-sprite="gift"></canvas><p>${t('dailyText', { d: next })}</p></div>
      <ol class="streak-strip">${Array.from({ length: RULES.daily.maxBonusDays + 1 }, (_, i) => i + 1).map(d => `
        <li class="${d < shown ? 'done' : d === shown ? 'now' : ''}"><span>${t('dayN', { n: d === RULES.daily.maxBonusDays + 1 ? d + '+' : d })}</span>
          <b><canvas class="px" data-sprite="coin"></canvas>${dailyReward(d)}</b></li>`).join('')}</ol>
      <p class="caption muted">${t('dailyNote')}</p>
      <button class="btn primary" id="d-claim" ${claimable ? '' : 'disabled'}>${claimable ? t('dailyClaim', { c: dailyReward(next) }) : t('alreadyClaimed')}</button>`;
    paintSprites(body);
    $('#d-claim').addEventListener('click', () => act(async () => {
      const r = await backend.claimDaily(today());
      refresh(r.state); toast(t('dailyClaimed', { c: r.coins, d: r.streak })); closeModal();
      if (!state.plots.length) setTimeout(() => toast(t('hintStart')), 4600);
    }));
  }

  // ----- planner: subjects, suggested week, revision reminders -----
  function examText(s) {
    if (!s.examDate) return t('noExam');
    const n = daysBetween(today(), s.examDate);
    return n < 0 ? t('examPassed') : n === 0 ? t('examToday') : n === 1 ? t('examTomorrow') : t('examIn', { n });
  }
  function plannerView() {
    $('#modal-title').textContent = t('planner');
    const body = $('#modal-body'), due = dueReminders().length;
    let html = tabs([['subjects', t('tabSubjects')], ['week', t('tabWeek')], ['review', t('tabReview') + (due ? ` (${due})` : '')]], plannerTab, 'data-ptab');

    if (plannerTab === 'subjects') {
      html += state.subjects.length ? `<ul class="subj-list">${state.subjects.map(s => `
        <li class="subj-row" data-id="${s.id}">
          <div class="subj-name"><b>${esc(s.name)}</b><span class="caption muted">${examText(s)}</span></div>
          <label class="field mini"><span>${t('examDate')}</span><input type="date" class="s-exam" value="${s.examDate || ''}"></label>
          <label class="field mini"><span>${t('weeklyGoal')}</span><input type="number" class="s-goal" min="0" max="50" step="0.5" value="${s.weeklyGoalMinutes / 60}"></label>
          <button type="button" class="close s-del" aria-label="${esc(t('removeSubject', { s: s.name }))}">x</button>
        </li>`).join('')}</ul>` : `<p class="muted">${t('noSubjects')}</p>`;
      html += `
        <form class="subj-add" id="p-add">
          <label class="field"><span>${t('subjectName')}</span><input type="text" id="p-name" maxlength="40" required></label>
          <label class="field"><span>${t('examDate')}</span><input type="date" id="p-exam" min="${today()}"></label>
          <label class="field"><span>${t('weeklyGoal')}</span><input type="number" id="p-goal" min="0" max="50" step="0.5" value="3"></label>
          <button class="btn secondary" type="submit">${t('addSubject')}</button>
        </form>`;
    } else if (plannerTab === 'week') {
      if (!state.subjects.length) html += `<p class="muted">${t('noSubjects')}</p>`;
      else {
        html += `<p class="caption muted">${t('weekHelp')}</p><div class="week">${suggestSchedule(state.subjects, today()).map((d, i) => `
          <div class="day-card ${i === 0 ? 'today' : ''}">
            <div class="day-head"><b>${i === 0 ? t('todayWord') : esc(fmtDay(d.day, { weekday: 'short' }))}</b><span class="caption muted">${esc(fmtDay(d.day, { day: 'numeric', month: 'short' }))}</span></div>
            ${d.exams.map(n => `<span class="exam-badge">${t('examBadge', { s: esc(n) })}</span>`).join('')}
            ${d.items.length ? d.items.map(it => i === 0
              ? `<button type="button" class="block-chip go" data-subj="${esc(it.name)}">${esc(it.name)} · ${fmtMin(it.minutes)}</button>`
              : `<span class="block-chip">${esc(it.name)} · ${fmtMin(it.minutes)}</span>`).join('')
              : `<span class="caption muted">${t('freeDay')}</span>`}
          </div>`).join('')}</div>`;
      }
    } else {
      const dueList = dueReminders(), later = state.reminders.filter(r => !reminderDue(r, today()));
      const ns = notifyState();
      html += `<p class="caption muted">${t('reviewHelp')}</p>`;
      if (!state.reminders.length) html += `<p class="muted">${t('noReviews')}</p>`;
      else {
        html += `<h3 class="sub-h">${t('dueNow')}</h3>` + (dueList.length ? `<ul class="rem-list">${dueList.map(r => `
          <li class="rem due"><div><b>${esc(r.topic)}</b><span class="caption muted">${esc(r.subject || '')}${r.subject ? ' · ' : ''}${t('reviewN', { n: r.step + 1 })}</span></div>
            <button type="button" class="btn primary small r-done" data-id="${r.id}">${t('doneBtn')} +${RULES.reminderCoins}</button></li>`).join('')}</ul>`
          : `<p class="caption muted">${t('nothingDue')}</p>`);
        if (later.length) html += `<h3 class="sub-h">${t('upcoming')}</h3><ul class="rem-list">${later.map(r => `
          <li class="rem"><div><b>${esc(r.topic)}</b><span class="caption muted">${t('reviewN', { n: r.step + 1 })}</span></div>
            <span class="caption">${esc(fmtDay(r.nextDue))}</span></li>`).join('')}</ul>`;
      }
      html += `<div class="notify-row">${
        ns === 'on' ? `<p class="caption">${t('notifyIsOn')}</p>`
        : ns === 'blocked' ? `<p class="caption muted">${t('notifyBlocked')}</p>`
        : ns === 'unsupported' ? `<p class="caption muted">${t('notifyUnsupported')}</p>`
        : `<button type="button" class="btn quiet" id="r-notify">${t('notifyOn')}</button>`}
        <p class="caption muted">${t('notifyNote')}</p></div>`;
    }
    body.innerHTML = html;
    body.querySelectorAll('[data-ptab]').forEach(b => b.addEventListener('click', () => { plannerTab = b.dataset.ptab; plannerView(); }));

    // subjects
    const add = $('#p-add');
    if (add) add.addEventListener('submit', ev => {
      ev.preventDefault();
      act(async () => {
        const name = $('#p-name').value.trim(); if (!name) return toast(t('badInput'), true);
        const goal = Math.round((Number($('#p-goal').value) || 0) * 60);
        refresh(await backend.addSubject(name, $('#p-exam').value || null, goal, today())); plannerView();
      });
    });
    body.querySelectorAll('.subj-row').forEach(row => {
      const id = Number(row.dataset.id);
      const save = () => act(async () => {
        const goal = Math.round((Number(row.querySelector('.s-goal').value) || 0) * 60);
        refresh(await backend.updateSubject(id, row.querySelector('.s-exam').value || null, goal, today()));
        toast(t('saved')); plannerView();
      });
      row.querySelector('.s-exam').addEventListener('change', save);
      row.querySelector('.s-goal').addEventListener('change', save);
      row.querySelector('.s-del').addEventListener('click', () => act(async () => { refresh(await backend.deleteSubject(id, today())); plannerView(); }));
    });
    // week: start a block from today's plan
    body.querySelectorAll('.block-chip.go').forEach(b => b.addEventListener('click', () => {
      draft.subject = b.dataset.subj; focusTab = 'timer'; chosenMin = 25; openModal(focusView);
    }));
    // review
    body.querySelectorAll('.r-done').forEach(b => b.addEventListener('click', () => act(async () => {
      const r = await backend.completeReminder(Number(b.dataset.id), today());
      refresh(r.state); toast(t(r.finished ? 'reviewAllDone' : 'reviewDone', { c: r.coins })); plannerView();
    })));
    const nb = $('#r-notify');
    if (nb) nb.addEventListener('click', async () => {
      const p = await Notification.requestPermission();
      if (p === 'granted') { localStorage.setItem(NOTIFY_KEY, 'on'); localStorage.removeItem('studyfarm.notifiedDay'); remindIfDue(); }
      plannerView();
    });
  }

  // ----- progress -----
  function progressView() {
    $('#modal-title').textContent = t('progress');
    const body = $('#modal-body'), hist = state.history, total = totalMinutes(hist);
    const days = minutesPerDay(hist, today()), week = days.reduce((a, d) => a + d.minutes, 0);
    const maxDay = Math.max(...days.map(d => d.minutes)), subjects = minutesPerSubject(hist, t('otherSubject'));
    const top = subjects.slice(0, 7), rest = subjects.slice(7).reduce((a, s) => a + s.minutes, 0);
    if (rest) top.push({ name: t('otherSubject'), minutes: rest });
    const maxSubj = Math.max(1, ...top.map(s => s.minutes));
    const exams = state.subjects.filter(s => s.examDate && s.examDate >= today()).sort((a, b) => (a.examDate < b.examDate ? -1 : 1));
    const tile = (label, value, sprite) => `<div class="stat"><canvas class="px" data-sprite="${sprite}"></canvas><b>${value}</b><span class="caption muted">${label}</span></div>`;

    body.innerHTML = `
      <div class="stats">
        ${tile(t('totalStudied'), fmtMin(total), 'timer')}
        ${tile(t('last7'), fmtMin(week), 'planner')}
        ${tile(t('streak'), currentStreak(state, today()), 'flame')}
        ${tile(t('sessions'), hist.filter(s => s.minutes > 0).length, 'book')}
      </div>
      ${total ? `
      <h3 class="sub-h">${t('perDay')}</h3>
      <div class="bars" role="list">${days.map((d, i) => {
        const tip = t('barTip', { d: fmtDay(d.day), m: fmtMin(d.minutes) });
        const showVal = d.minutes > 0 && (i === days.length - 1 || d.minutes === maxDay);
        return `<div class="bar-col" role="listitem" title="${esc(tip)}" aria-label="${esc(tip)}">
          <span class="bar-val">${showVal ? fmtMin(d.minutes) : ''}</span>
          <span class="bar" style="height:${maxDay ? Math.max(d.minutes ? 4 : 0, Math.round(d.minutes / maxDay * 100)) : 0}%"></span>
          <span class="bar-day ${i === days.length - 1 ? 'today' : ''}">${i === days.length - 1 ? t('todayWord') : esc(fmtDay(d.day, { weekday: 'short' }))}</span></div>`;
      }).join('')}</div>
      <h3 class="sub-h">${t('perSubject')}</h3>
      <ul class="hbars">${top.map(s => `
        <li><span class="hbar-name">${esc(s.name)}</span><span class="hbar-track"><span class="hbar" style="width:${Math.max(2, Math.round(s.minutes / maxSubj * 100))}%"></span></span><span class="hbar-val">${fmtMin(s.minutes)}</span></li>`).join('')}</ul>`
      : `<p class="muted">${t('noData')}</p>`}
      ${exams.length ? `<h3 class="sub-h">${t('upcomingExams')}</h3><ul class="rem-list">${exams.map(s => `
        <li class="rem"><div><b>${esc(s.name)}</b><span class="caption muted">${esc(fmtDay(s.examDate))}</span></div><span class="caption">${examText(s)}</span></li>`).join('')}</ul>` : ''}
      <div class="account-row">
        <a class="caption" href="privacy.html" target="_blank" rel="noopener">${t('privacyLink')}</a>
        <button type="button" class="btn quiet small danger" id="p-delete">${t('deleteData')}</button>
      </div>
      <div class="confirm-box" id="p-confirm" hidden>
        <p>${t(backend.mode === 'local' ? 'deleteConfirmLocal' : 'deleteConfirm')}</p>
        <div class="row"><button type="button" class="btn secondary" id="p-cancel">${t('cancel')}</button>
          <button type="button" class="btn primary danger" id="p-yes">${t('deleteYes')}</button></div>
      </div>`;
    paintSprites(body);
    // Deleting needs two taps: the first only shows the warning.
    $('#p-delete').addEventListener('click', () => { $('#p-confirm').hidden = false; $('#p-delete').hidden = true; $('#p-cancel').focus(); });
    $('#p-cancel').addEventListener('click', () => { $('#p-confirm').hidden = true; $('#p-delete').hidden = false; });
    $('#p-yes').addEventListener('click', () => act(async () => { await backend.deleteAccount(); location.reload(); }));
  }

  // ---------- tapping a farm plot ----------
  async function plotAction(slot) {
    const plot = state.plots.find(p => p.slot === slot);
    if (!plot) {
      const owned = SEED_KINDS.filter(k => state.seeds[k] > 0);
      if (!owned.length) return toast(t('noSeeds'));
      if (owned.length > 1) return openModal(pickSeedView(slot));       // choose which seed
      refresh(await backend.plant(slot, owned[0], today())); return toast(t('planted'));
    }
    if (isReady(plot)) { const r = await backend.harvest(slot, today()); refresh(r.state); return toast(t('harvested', { p: t('plant_' + r.kind) })); }
    if (!wateredRecently(plot)) { refresh(await backend.water(slot, today())); return toast(isWilted(plot, state.lastStudyAt) ? t('wilting') : t('watered')); }
    if (isWilted(plot, state.lastStudyAt)) return toast(t('wilting'));
    toast(t('growing', { p: t('plant_' + plot.plant), s: stageOf(plot), m: minutesToNextStage(plot) }));
  }

  // ---------- start ----------
  let user = null;
  try { user = await backend.getUser(); } catch (e) { console.error(e); }
  if (user) { try { await enterGame(); } catch (e) { toast(errorText(e), true); showLogin(); } }
  else showLogin();
}
