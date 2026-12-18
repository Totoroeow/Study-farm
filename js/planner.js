// planner.js — the suggested study schedule and the progress numbers.
// Pure functions (no screen code), so they are easy to test and to explain.

import { addDays, daysBetween, dayOfSession } from './rules.js';

export const BLOCK = 25;   // one study block = 25 minutes (a "pomodoro")

// Suggest a schedule for the next `days` days.
// 1. Each subject needs its weekly goal (or 2h if it only has an exam date).
// 2. Subjects with an exam in the next 14 days get extra time: up to ×3 the day before.
// 3. No studying a subject after its exam; the day before the exam always gets a block.
// 4. Blocks are spread out: each one goes to the allowed day with the least work so far.
export function suggestSchedule(subjects, today, days = 7) {
  const plan = Array.from({ length: days }, (_, i) => ({ day: addDays(today, i), items: {}, load: 0, exams: [] }));
  const list = subjects.map(s => {
    const toExam = s.examDate ? daysBetween(today, s.examDate) : null;
    const upcoming = toExam !== null && toExam >= 0;
    const goal = s.weeklyGoalMinutes || (upcoming ? 120 : 0);
    const boost = upcoming && toExam <= 14 ? 1 + (14 - toExam) / 7 : 1;
    return { s, toExam, upcoming, blocks: Math.ceil((goal * boost * days / 7) / BLOCK) };
  }).filter(x => x.blocks > 0)
    .sort((a, b) => (a.upcoming ? a.toExam : 999) - (b.upcoming ? b.toExam : 999));

  for (const x of list) {
    if (x.upcoming && x.toExam < days) plan[x.toExam].exams.push(x.s.name);
    const lastDay = x.upcoming ? Math.min(days, x.toExam) : days;   // days 0 … lastDay-1 are allowed
    if (lastDay <= 0) continue;                                      // exam is today: nothing left to plan
    const put = i => { plan[i].items[x.s.name] = (plan[i].items[x.s.name] || 0) + BLOCK; plan[i].load += BLOCK; };
    let left = x.blocks;
    if (x.upcoming && x.toExam - 1 < days) { put(x.toExam - 1); left--; }   // the day before the exam
    while (left-- > 0) {
      let best = 0;
      for (let i = 1; i < lastDay; i++) {
        const score = d => plan[d].load + (plan[d].items[x.s.name] || 0);    // prefer quiet days, avoid repeats
        if (score(i) < score(best)) best = i;
      }
      put(best);
    }
  }
  return plan.map(p => ({ day: p.day, exams: p.exams, total: p.load,
    items: Object.entries(p.items).map(([name, minutes]) => ({ name, minutes })) }));
}

// ---------- progress ----------
export function minutesPerDay(history, today, days = 7) {
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(today, i - days + 1);
    return { day, minutes: history.filter(s => dayOfSession(s) === day).reduce((a, s) => a + s.minutes, 0) };
  });
}
export function minutesPerSubject(history, otherLabel) {
  const map = {};
  for (const s of history) { const k = s.subject || otherLabel; map[k] = (map[k] || 0) + s.minutes; }
  return Object.entries(map).map(([name, minutes]) => ({ name, minutes })).sort((a, b) => b.minutes - a.minutes);
}
export const totalMinutes = history => history.reduce((a, s) => a + s.minutes, 0);
