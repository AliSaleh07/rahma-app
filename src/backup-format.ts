import { normalizeDaily } from './daily';
import { normalizeRecipientName } from './personalization';
import type { State } from './storage';
import { isPaletteKey } from './palettes';

const dict = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const bool = (v: unknown): v is boolean => typeof v === 'boolean';
const text = (v: unknown): v is string => typeof v === 'string';
const count = (v: unknown, max = Number.MAX_SAFE_INTEGER): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max;
const day = (v: unknown): v is string => text(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);
const time = (v: unknown): v is string => text(v) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

export type RestorableState = Omit<State, 'recipientName' | 'recipientNickname' | 'daily' | 'palette' | 'waterTarget'> & Partial<Pick<State, 'recipientName' | 'recipientNickname' | 'daily' | 'palette' | 'waterTarget'>>;

export function decodeBackup(json: string): RestorableState {
  const v: unknown = JSON.parse(json);
  if (!dict(v) || v.app !== 'shifa' || v.version !== 1 || !dict(v.state)) throw new Error('Invalid backup');
  const s = v.state, r = s.reminders;
  const daily = s.daily === undefined ? null : normalizeDaily(s.daily);
  if ((s.daily !== undefined && !daily) || (s.recipientName !== undefined && !text(s.recipientName)) || (s.recipientNickname !== undefined && !text(s.recipientNickname)) || (s.theme !== 'night' && s.theme !== 'day') || !count(s.water, 8) || !bool(s.wird) ||
      !text(s.mood) || (s.palette !== undefined && !isPaletteKey(s.palette)) || !day(s.lastDay) || !bool(s.onboarded) || !count(s.tasbeeh) ||
      !count(s.khatma, 604) || !count(s.nameIndex, 11) || !count(s.streak) || !count(s.bestStreak) ||
      !dict(s.adhkar) || !Object.entries(s.adhkar).every(([k, x]) => /^[men]:.+/.test(k) && bool(x)) ||
      (s.adhkarCount !== undefined && (!dict(s.adhkarCount) || !Object.entries(s.adhkarCount).every(([k, x]) => /^[men]:.+/.test(k) && count(x, 1000)))) ||
      !dict(s.days) || !Object.entries(s.days).every(([k, x]) => day(k) && bool(x)) ||
      (s.waterTarget !== undefined && (!count(s.waterTarget, 12) || s.waterTarget < 4)) ||
      !Array.isArray(s.tasks) || !s.tasks.every(x => dict(x) && text(x.id) && text(x.text) && bool(x.done) &&
        (x.priority === undefined || x.priority === 'normal' || x.priority === 'high' || x.priority === 'urgent') &&
        (x.due === undefined || x.due === null || day(x.due))) ||
      !Array.isArray(s.moodHistory) || !s.moodHistory.every(x => dict(x) && text(x.mood) && count(x.at, 8640000000000000) && (x.note === undefined || (text(x.note) && x.note.length <= 160))) ||
      !Array.isArray(s.readings) || !s.readings.every(x => dict(x) && text(x.value) && count(x.at, 8640000000000000)) ||
      !dict(r) || !bool(r.water) || !count(r.waterEveryHours, 3) || r.waterEveryHours < 1 ||
      !bool(r.morning) || !bool(r.evening) || !time(r.morningAt) || !time(r.eveningAt)) throw new Error('Invalid data');
  return {
    ...(s.recipientName !== undefined ? { recipientName: normalizeRecipientName(s.recipientName) } : {}),
    ...(s.recipientNickname !== undefined ? { recipientNickname: normalizeRecipientName(s.recipientNickname, '') } : {}),
    ...(daily ? { daily } : {}),
    theme: s.theme, ...(isPaletteKey(s.palette) ? { palette: s.palette } : {}), water: s.water, wird: s.wird, mood: s.mood, lastDay: s.lastDay, onboarded: s.onboarded,
    tasbeeh: s.tasbeeh, khatma: s.khatma, nameIndex: s.nameIndex, streak: s.streak, bestStreak: s.bestStreak,
    adhkar: s.adhkar as State['adhkar'], days: s.days as State['days'],
    adhkarCount: (s.adhkarCount as State['adhkarCount']) ?? {},
    ...(s.waterTarget !== undefined ? { waterTarget: s.waterTarget as number } : {}),
    tasks: s.tasks.map((x) => ({ id: x.id as string, text: x.text as string, done: x.done as boolean,
      ...(x.priority ? { priority: x.priority as 'normal' | 'high' | 'urgent' } : {}),
      ...(x.due ? { due: x.due as string } : {}) })),
    moodHistory: s.moodHistory.map((x) => ({ mood: x.mood as string, at: x.at as number, ...(x.note ? { note: x.note as string } : {}) })),
    readings: s.readings.map(({ value, at }) => ({ value, at })),
    reminders: { water: r.water, waterEveryHours: r.waterEveryHours, morning: r.morning, morningAt: r.morningAt, evening: r.evening, eveningAt: r.eveningAt },
  };
}
