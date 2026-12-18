// backend-supabase.js — online mode. Login and saving with Supabase.
// The browser can only READ its own rows. Every change (coins, seeds, plants, subjects, reminders)
// goes through a database function in supabase/schema.sql, which checks the rules and uses the
// server's clock, so players cannot give themselves coins.

import { dayOfSession } from './rules.js';

export async function createSupabaseBackend(url, anonKey) {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  const sb = createClient(url, anonKey);

  const rpc = async (fn, args) => {
    const { data, error } = await sb.rpc(fn, args);
    if (error) { const e = new Error(error.message); e.key = error.message; throw e; }
    return data;
  };
  const check = r => { if (r.error) throw new Error(r.error.message); return r.data; };
  const fail = key => { const e = new Error(key); e.key = key; throw e; };

  // Players log in with a username, never an email. Supabase's login needs something shaped like
  // an email, so the game builds one that is not real and can never receive mail:
  // "sara_12" → "sara_12@players.study-farm.invalid" (".invalid" is a name reserved for exactly this).
  const loginFor = username => `${username.toLowerCase()}@players.study-farm.invalid`;
  const authError = error => {
    const m = (error.message || '').toLowerCase();
    if (m.includes('already registered') || m.includes('already exists')) return Object.assign(new Error('usernameTaken'), { key: 'usernameTaken' });
    if (m.includes('invalid login credentials')) return Object.assign(new Error('wrongLogin'), { key: 'wrongLogin' });
    return error;
  };

  async function loadState(today) {
    const [profile, plots, open, history, subjects, reminders] = await Promise.all([
      sb.from('profiles').select('character, coins, seeds, crops, house, last_study_at, streak, last_claim_date').single(),
      sb.from('plots').select('slot, plant, growth, watered_at, planted_at'),
      sb.from('focus_sessions').select('id, started_at, planned_minutes, subject, topic')
        .is('ended_at', null).order('started_at', { ascending: false }).limit(1),
      sb.from('focus_sessions').select('subject, topic, minutes, started_at, source, local_day')
        .not('minutes', 'is', null).order('started_at', { ascending: false }).limit(1000),
      sb.from('subjects').select('id, name, exam_date, weekly_goal_minutes').order('created_at'),
      sb.from('reminders').select('id, topic, subject, step, logged_on, next_due, done_at').is('done_at', null).order('next_due'),
    ]);
    const p = check(profile), o = check(open)[0];
    const hist = check(history).map(r => ({ subject: r.subject, topic: r.topic, minutes: r.minutes, startedAt: r.started_at, source: r.source, localDay: r.local_day }));
    return {
      character: p.character, coins: p.coins, seeds: { ...(p.seeds || {}) }, lastStudyAt: p.last_study_at,
      crops: { ...(p.crops || {}) },
      house: { seeds: { ...((p.house || {}).seeds || {}) }, crops: { ...((p.house || {}).crops || {}) } },
      streak: p.streak, lastClaimDate: p.last_claim_date,
      plots: check(plots).map(r => ({ slot: r.slot, plant: r.plant, growth: Number(r.growth), wateredAt: r.watered_at, plantedAt: r.planted_at })),
      openSession: o ? { id: o.id, startedAt: o.started_at, plannedMinutes: o.planned_minutes, subject: o.subject, topic: o.topic } : null,
      subjects: check(subjects).map(r => ({ id: r.id, name: r.name, examDate: r.exam_date, weeklyGoalMinutes: r.weekly_goal_minutes })),
      reminders: check(reminders).map(r => ({ id: r.id, topic: r.topic, subject: r.subject, step: r.step, loggedOn: r.logged_on, nextDue: r.next_due, doneAt: r.done_at })),
      history: hist,
      todayMinutes: hist.filter(s => dayOfSession(s) === today).reduce((a, s) => a + s.minutes, 0),
    };
  }

  return {
    mode: 'supabase',
    async getUser() {
      const { data } = await sb.auth.getSession();
      return data.session ? { label: data.session.user.email.split('@')[0] } : null;
    },
    async signUp(username, password, character) {
      const { data, error } = await sb.auth.signUp({ email: loginFor(username), password, options: { data: { character } } });
      if (error) throw authError(error);
      // "Confirm email" must be OFF in Supabase: there is no real inbox to confirm.
      if (!data.session) fail('signupNotReady');
      return { needsConfirm: false };
    },
    async signIn(username, password) {
      const { error } = await sb.auth.signInWithPassword({ email: loginFor(username), password });
      if (error) throw authError(error);
    },
    async signOut() { await sb.auth.signOut(); },
    // Deletes the login and, through "on delete cascade", every row that belongs to this player.
    async deleteAccount() { await rpc('delete_account', {}); await sb.auth.signOut(); },
    loadState,

    async startFocus(minutes, subject, topic, today) {
      await rpc('start_focus', { p_minutes: minutes, p_subject: subject || null, p_topic: topic || null });
      return loadState(today);
    },
    async finishFocus(id, today) {
      const r = await rpc('finish_focus', { p_id: id, p_today: today });
      return { minutes: r.minutes, coins: r.coins, state: await loadState(today) };
    },
    async logManual(minutes, subject, topic, today) {
      const r = await rpc('log_manual', { p_minutes: minutes, p_subject: subject || null, p_topic: topic || null, p_today: today });
      return { minutes: r.minutes, coins: r.coins, state: await loadState(today) };
    },
    async claimDaily(today) {
      const r = await rpc('claim_daily', { p_today: today });
      return { coins: r.coins, streak: r.streak, state: await loadState(today) };
    },
    async addSubject(name, examDate, weeklyGoalMinutes, today) {
      await rpc('add_subject', { p_name: name, p_exam: examDate || null, p_goal: weeklyGoalMinutes });
      return loadState(today);
    },
    async updateSubject(id, examDate, weeklyGoalMinutes, today) {
      await rpc('update_subject', { p_id: id, p_exam: examDate || null, p_goal: weeklyGoalMinutes });
      return loadState(today);
    },
    async deleteSubject(id, today) { await rpc('delete_subject', { p_id: id }); return loadState(today); },
    async completeReminder(id, today) {
      const r = await rpc('complete_reminder', { p_id: id, p_today: today });
      return { coins: r.coins, finished: r.finished, state: await loadState(today) };
    },
    async buySeed(kind, today) { await rpc('buy_seed', { p_kind: kind }); return loadState(today); },
    async plant(slot, kind, today) { await rpc('plant_seed', { p_slot: slot, p_kind: kind }); return loadState(today); },
    async water(slot, today) { await rpc('water_plot', { p_slot: slot }); return loadState(today); },
    async harvest(slot, today) { const kind = await rpc('harvest_plot', { p_slot: slot }); return { kind, state: await loadState(today) }; },
    async sellCrops(kind, count, today) {
      const coins = await rpc('sell_crops', { p_kind: kind, p_count: count }); return { coins, state: await loadState(today) };
    },
    async moveItem(what, kind, count, toHouse, today) {
      await rpc('move_item', { p_what: what, p_kind: kind, p_count: count, p_to_house: toHouse }); return loadState(today);
    },
  };
}
