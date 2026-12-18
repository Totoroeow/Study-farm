// backend-local.js — demo mode. Saves the game in this browser (localStorage).
// It follows exactly the same rules as the Supabase version, so the rest of the game
// does not need to know which one it is talking to.

import {
  RULES, isReady, wateredRecently, addDays, dayOfSession, dailyReward, manualCoins, nextDueAfter,
} from './rules.js';

// ?save=test in the address bar uses a separate save slot (handy for testing without losing your farm).
const slot = (new URLSearchParams(location.search).get('save') || '').replace(/[^a-z0-9]/gi, '').slice(0, 20);
const KEY = 'studyfarm.save.v1' + (slot ? '.' + slot : '');
const read = () => { try { return normalize(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } };
const write = s => localStorage.setItem(KEY, JSON.stringify(s));
const fail = key => { const e = new Error(key); e.key = key; throw e; };
const isDay = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
const clean = (text, max) => (text || '').trim().slice(0, max);

// Older saves (Stage 1) get the new Stage 2 fields.
function normalize(s) {
  if (!s) return null;
  s.streak ??= 0; s.lastClaimDate ??= null; s.subjects ??= []; s.reminders ??= [];
  for (const x of s.sessions) x.source ??= 'timer';
  s.crops ??= {};                                   // harvested plants in your bag, waiting to be sold
  s.house ??= {}; s.house.seeds ??= {}; s.house.crops ??= {};   // the storage in your house
  return s;
}

function view(s, today) {
  return {
    character: s.character, coins: s.coins, seeds: { ...s.seeds }, lastStudyAt: s.lastStudyAt,
    crops: { ...s.crops }, house: { seeds: { ...s.house.seeds }, crops: { ...s.house.crops } },
    streak: s.streak, lastClaimDate: s.lastClaimDate,
    plots: s.plots.map(p => ({ ...p })),
    openSession: s.openSession ? { ...s.openSession } : null,
    subjects: s.subjects.map(x => ({ ...x })),
    reminders: s.reminders.filter(r => !r.doneAt).map(r => ({ ...r })),
    history: s.sessions.map(x => ({ ...x })),
    todayMinutes: s.sessions.filter(x => dayOfSession(x) === today).reduce((a, x) => a + x.minutes, 0),
  };
}

// Studying (timer or typed-in) pays coins, grows plants and starts revision reminders for the topic.
function addStudy(s, { minutes, coins, growthFactor, subject, topic, source, today, startedAt }) {
  s.sessions.push({ startedAt, minutes, subject, topic, source, localDay: today });
  s.sessions = s.sessions.slice(-1000);
  if (minutes <= 0) return;
  s.coins += coins;
  s.lastStudyAt = new Date().toISOString();
  for (const p of s.plots) p.growth += minutes * growthFactor * (wateredRecently(p) ? 1 : RULES.dryGrowthFactor);
  if (topic && !s.reminders.some(r => !r.doneAt && r.topic.toLowerCase() === topic.toLowerCase())) {
    s.reminders.push({ id: s.nextId++, topic, subject, step: 0, loggedOn: today, nextDue: addDays(today, RULES.reminderDays[0]), doneAt: null });
  }
}

export function createLocalBackend() {
  const change = (today, fn) => { const s = read(); if (!s) fail('notLoggedIn'); const out = fn(s); write(s); return out; };
  const findPlot = (s, slot) => s.plots.find(p => p.slot === slot);

  return {
    mode: 'local',
    hasSave: () => !!read(),
    async getUser() { const s = read(); return s && s.loggedIn ? { label: 'demo' } : null; },
    async startDemo(character) {
      let s = read();
      if (!s) s = normalize({ character, coins: RULES.startCoins, seeds: { sage: 0 }, lastStudyAt: null, plots: [], sessions: [], openSession: null, nextId: 1 });
      s.loggedIn = true; write(s);
    },
    async signOut() { const s = read(); if (s) { s.loggedIn = false; write(s); } },
    async deleteAccount() { localStorage.removeItem(KEY); },          // forget this farm completely
    async loadState(today) { const s = read(); if (!s) fail('notLoggedIn'); return view(s, today); },

    // ----- focus timer -----
    async startFocus(minutes, subject, topic, today) {
      if (!(minutes >= 1 && minutes <= RULES.maxSessionMinutes)) fail('badInput');
      return change(today, s => {
        if (!s.openSession) s.openSession = { id: s.nextId++, startedAt: new Date().toISOString(), plannedMinutes: minutes, subject: clean(subject, 40), topic: clean(topic, 80) };
        return view(s, today);
      });
    },
    async finishFocus(id, today) {
      return change(today, s => {
        const o = s.openSession; if (!o || o.id !== id) fail('noSession');
        const elapsedSec = (Date.now() - Date.parse(o.startedAt)) / 1000 + 5; // 5s grace for slow networks
        const minutes = Math.max(0, Math.min(o.plannedMinutes, Math.floor(elapsedSec / 60)));
        s.openSession = null;
        const coins = minutes * RULES.coinsPerMinute;
        addStudy(s, { minutes, coins, growthFactor: 1, subject: o.subject, topic: o.topic, source: 'timer', today, startedAt: o.startedAt });
        return { minutes, coins, state: view(s, today) };
      });
    },
    // ----- typed-in hours (daily cap, half coins) -----
    async logManual(minutes, subject, topic, today) {
      if (!isDay(today) || !Number.isInteger(minutes) || minutes < 1 || minutes > RULES.manual.dailyCapMinutes) fail('badInput');
      return change(today, s => {
        const used = s.sessions.filter(x => x.source === 'manual' && dayOfSession(x) === today).reduce((a, x) => a + x.minutes, 0);
        if (used + minutes > RULES.manual.dailyCapMinutes) fail('manualCap');
        const coins = manualCoins(minutes);
        addStudy(s, { minutes, coins, growthFactor: RULES.manual.growthFactor, subject: clean(subject, 40), topic: clean(topic, 80), source: 'manual', today, startedAt: new Date().toISOString() });
        return { minutes, coins, state: view(s, today) };
      });
    },
    // ----- daily reward -----
    async claimDaily(today) {
      if (!isDay(today)) fail('badInput');
      return change(today, s => {
        if (s.lastClaimDate && s.lastClaimDate >= today) fail('alreadyClaimed');
        s.streak = s.lastClaimDate === addDays(today, -1) ? s.streak + 1 : 1;
        s.lastClaimDate = today;
        const coins = dailyReward(s.streak); s.coins += coins;
        return { coins, streak: s.streak, state: view(s, today) };
      });
    },
    // ----- planner subjects -----
    async addSubject(name, examDate, weeklyGoalMinutes, today) {
      name = clean(name, 40);
      if (!name || (examDate && !isDay(examDate)) || !(weeklyGoalMinutes >= 0 && weeklyGoalMinutes <= 3000)) fail('badInput');
      return change(today, s => {
        if (s.subjects.length >= RULES.maxSubjects) fail('tooMany');
        if (s.subjects.some(x => x.name.toLowerCase() === name.toLowerCase())) fail('subjectExists');
        s.subjects.push({ id: s.nextId++, name, examDate: examDate || null, weeklyGoalMinutes: Math.round(weeklyGoalMinutes) });
        return view(s, today);
      });
    },
    async updateSubject(id, examDate, weeklyGoalMinutes, today) {
      if ((examDate && !isDay(examDate)) || !(weeklyGoalMinutes >= 0 && weeklyGoalMinutes <= 3000)) fail('badInput');
      return change(today, s => {
        const x = s.subjects.find(v => v.id === id); if (!x) fail('badInput');
        x.examDate = examDate || null; x.weeklyGoalMinutes = Math.round(weeklyGoalMinutes);
        return view(s, today);
      });
    },
    async deleteSubject(id, today) {
      return change(today, s => { s.subjects = s.subjects.filter(v => v.id !== id); return view(s, today); });
    },
    // ----- revision reminders -----
    async completeReminder(id, today) {
      if (!isDay(today)) fail('badInput');
      return change(today, s => {
        const r = s.reminders.find(v => v.id === id && !v.doneAt); if (!r) fail('badInput');
        if (r.nextDue > today) fail('notDue');
        const next = nextDueAfter(r, today);
        r.step += 1;
        if (next) r.nextDue = next; else r.doneAt = new Date().toISOString();
        s.coins += RULES.reminderCoins;
        return { coins: RULES.reminderCoins, finished: !next, state: view(s, today) };
      });
    },
    // ----- farm -----
    async buySeed(kind, today) {
      if (!Object.hasOwn(RULES.seeds, kind)) fail('badInput');
      return change(today, s => {
        const price = RULES.seeds[kind].price;
        if (s.coins < price) fail('notEnough');
        s.coins -= price; s.seeds[kind] = (s.seeds[kind] || 0) + 1;
        return view(s, today);
      });
    },
    async plant(slot, kind, today) {
      return change(today, s => {
        if (!Number.isInteger(slot) || slot < 0 || slot >= RULES.plotCount || !Object.hasOwn(RULES.seeds, kind)) fail('badInput');
        if (findPlot(s, slot)) fail('plotTaken');
        if (!(s.seeds[kind] > 0)) fail('noSeeds');
        s.seeds[kind]--;
        s.plots.push({ slot, plant: kind, growth: 0, wateredAt: null, plantedAt: new Date().toISOString() });
        return view(s, today);
      });
    },
    async water(slot, today) {
      return change(today, s => { const p = findPlot(s, slot); if (!p) fail('badInput'); p.wateredAt = new Date().toISOString(); return view(s, today); });
    },
    // Harvesting puts the crop in your bag. You sell it at the shop when you want.
    async harvest(slot, today) {
      return change(today, s => {
        const p = findPlot(s, slot); if (!p || !isReady(p)) fail('notReady');
        s.plots = s.plots.filter(x => x !== p);
        s.crops[p.plant] = (s.crops[p.plant] || 0) + 1;
        return { kind: p.plant, state: view(s, today) };
      });
    },
    async sellCrops(kind, count, today) {
      if (!Object.hasOwn(RULES.seeds, kind) || !Number.isInteger(count) || count < 1 || count > 999) fail('badInput');
      return change(today, s => {
        if ((s.crops[kind] || 0) < count) fail('noCrops');
        const coins = RULES.seeds[kind].harvestCoins * count;
        s.crops[kind] -= count; s.coins += coins;
        return { coins, state: view(s, today) };
      });
    },
    // ----- house storage: move seeds or crops between your bag and your house -----
    async moveItem(what, kind, count, toHouse, today) {
      if (!['seeds', 'crops'].includes(what) || !Object.hasOwn(RULES.seeds, kind) || !Number.isInteger(count) || count < 1 || count > 999) fail('badInput');
      return change(today, s => {
        const bag = s[what], home = s.house[what], from = toHouse ? bag : home, to = toHouse ? home : bag;
        if ((from[kind] || 0) < count) fail('nothingToMove');
        from[kind] -= count; to[kind] = (to[kind] || 0) + count;
        return view(s, today);
      });
    },
  };
}
