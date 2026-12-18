// rules.js — the game's rules in one place.
// The same numbers are used in supabase/schema.sql, where the server enforces them.

export const RULES = {
  startCoins: 20,          // coins a new player starts with
  coinsPerMinute: 1,       // coins earned per focused minute
  maxSessionMinutes: 120,
  plotCount: 12,           // the 6×2 farm plot
  dryGrowthFactor: 0.5,    // plants not watered in the last 24h grow at half speed
  wiltAfterHours: 48,      // no study for 48h → plants look wilted (they never die)
  seeds: {
    // stages[i] = study minutes needed to reach stage i (3 = ready to harvest)
    // Slower plants cost more but pay more per minute, so saving up is worth it.
    sage:      { price: 10, harvestCoins: 25,  stages: [0, 10, 25, 50] },
    mint:      { price: 15, harvestCoins: 40,  stages: [0, 15, 35, 70] },
    tomato:    { price: 25, harvestCoins: 70,  stages: [0, 20, 50, 100] },
    sunflower: { price: 40, harvestCoins: 120, stages: [0, 30, 75, 150] },
  },
  manual: { dailyCapMinutes: 180, coinFactor: 0.5, growthFactor: 0.5 }, // typed-in hours: smaller reward
  daily: { base: 5, perStreakDay: 2, maxBonusDays: 5 },                  // 5, 7, 9 … up to 15 coins
  reminderDays: [1, 3, 7, 14],                                           // revise after 1, 3, 7, 14 days
  reminderCoins: 2,
  maxSubjects: 12,
};

// ---------- dates (always the player's LOCAL calendar day, as "YYYY-MM-DD") ----------
export function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return todayKey(new Date(y, m - 1, d + n));
}
export function daysBetween(a, b) {
  const utc = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((utc(b) - utc(a)) / 864e5);
}
export const dayOfSession = s => s.localDay || todayKey(new Date(s.startedAt));

// ---------- daily reward & streak ----------
export const dailyReward = streak => RULES.daily.base + RULES.daily.perStreakDay * Math.min(streak - 1, RULES.daily.maxBonusDays);
export const canClaimDaily = (state, today) => !state.lastClaimDate || state.lastClaimDate < today;
export const nextStreak = (state, today) => (state.lastClaimDate === addDays(today, -1) ? state.streak + 1 : 1);
// The streak still counts if you claimed today or yesterday; otherwise it is broken.
export const currentStreak = (state, today) =>
  (state.lastClaimDate === today || state.lastClaimDate === addDays(today, -1) ? state.streak : 0);

// ---------- typed-in hours ----------
export const manualUsedToday = (state, today) =>
  state.history.filter(s => s.source === 'manual' && dayOfSession(s) === today).reduce((a, s) => a + s.minutes, 0);
export const manualCoins = minutes => Math.floor(minutes * RULES.manual.coinFactor);

// ---------- revision reminders ----------
export const reminderDue = (r, today) => !r.doneAt && r.nextDue <= today;
// After finishing review number `step` (0-based), when is the next one due?
export const nextDueAfter = (r, today) => {
  const next = r.step + 1;
  if (next >= RULES.reminderDays.length) return null;                     // all 4 reviews done
  const planned = addDays(r.loggedOn, RULES.reminderDays[next]);
  return planned > today ? planned : addDays(today, 1);                   // late? then tomorrow
};

export const SEED_KINDS = Object.keys(RULES.seeds);
export const seedTotal = seeds => SEED_KINDS.reduce((a, k) => a + (seeds[k] || 0), 0);

export function stageOf(plot) {
  const st = RULES.seeds[plot.plant].stages;
  let stage = 0;
  for (let i = 0; i < st.length; i++) if (plot.growth >= st[i]) stage = i;
  return stage;
}
export const isReady = plot => stageOf(plot) === RULES.seeds[plot.plant].stages.length - 1;

export function minutesToNextStage(plot) {
  const st = RULES.seeds[plot.plant].stages, s = stageOf(plot);
  return s >= st.length - 1 ? 0 : Math.ceil(st[s + 1] - plot.growth);
}

export function wateredRecently(plot, now = Date.now()) {
  return !!plot.wateredAt && now - Date.parse(plot.wateredAt) < 24 * 3600e3;
}

export function isWilted(plot, lastStudyAt, now = Date.now()) {
  if (isReady(plot)) return false;
  const lastCare = Math.max(lastStudyAt ? Date.parse(lastStudyAt) : 0, Date.parse(plot.plantedAt));
  return now - lastCare > RULES.wiltAfterHours * 3600e3;
}

// Time of day from the player's own clock.
export function phaseOf(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 11) return 'morning';
  if (h >= 11 && h < 16) return 'afternoon';
  if (h >= 16 && h < 19) return 'sunset';
  return 'night';
}
