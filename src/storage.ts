import { dailyDefaults, normalizeDaily, type DailyData } from './daily';
import { defaultRecipientName, defaultRecipientNickname, migrateRecipientName, normalizeRecipientName } from './personalization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { starterDeck } from './data/cards';
import { morningCore } from './data/content';
import { ThemeName } from './theme';
import { isPaletteKey, type PaletteKey } from './palettes';

const KEY = 'shifa.v2';

export type MoodEntry = { mood: string; at: number; note?: string };
export type Task = { id: string; text: string; done: boolean; priority?: 'normal' | 'high' | 'urgent'; due?: string | null };
export type Reading = { value: string; at: number };

export type Reminders = {
  water: boolean;
  waterEveryHours: number;
  morning: boolean;
  morningAt: string;
  evening: boolean;
  eveningAt: string;
};

export const defaultReminders: Reminders = {
  water: false,
  waterEveryHours: 2,
  morning: false,
  morningAt: '07:00',
  evening: false,
  eveningAt: '18:30',
};

export type State = {
  daily: DailyData;
  recipientName: string;
  recipientNickname: string;
  theme: ThemeName;
  palette: PaletteKey;
  water: number;
  waterTarget: number;
  wird: boolean;
  adhkar: Record<string, boolean>;
  // How many taps each dhikr has taken today. A dhikr is done when the taps
  // reach its own count, and `adhkar` mirrors that as a boolean so the garden
  // rule, the home counter and old saves keep working unchanged.
  adhkarCount: Record<string, number>;
  mood: string;
  moodHistory: MoodEntry[];
  tasks: Task[];
  readings: Reading[];
  lastDay: string;
  onboarded: boolean;
  reminders: Reminders;
  tasbeeh: number;
  khatma: number;
  nameIndex: number;
  days: Record<string, boolean>;
  streak: number;
  bestStreak: number;
};

const pad = (n: number) => String(n).padStart(2, '0');

export const today = (d = new Date()) => {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const emptyState: State = {
  daily: dailyDefaults,
  recipientName: defaultRecipientName,
  recipientNickname: defaultRecipientNickname,
  theme: 'night',
  palette: 'plum',
  water: 0,
  waterTarget: 8,
  wird: false,
  adhkar: {},
  adhkarCount: {},
  mood: '',
  moodHistory: [],
  tasks: [],
  readings: [],
  lastDay: today(),
  onboarded: false,
  reminders: defaultReminders,
  tasbeeh: 0,
  khatma: 0,
  nameIndex: 0,
  days: {},
  streak: 0,
  bestStreak: 0,
};

// Water, wird, adhkar and the tasbeeh count reset each day; everything else is kept.
export function withDailyReset(state: State): State {
  if (state.lastDay === today()) return state;
  return { ...state, water: 0, wird: false, adhkar: {}, adhkarCount: {}, tasbeeh: 0, lastDay: today() };
}

// A day counts when the water is finished, the wird is done, and the seven
// short morning adhkar are ticked. The evening set is a bonus, not a condition,
// so a longer list can never put the rose out of reach.
export function isFullDay(state: State): boolean {
  return state.water >= state.waterTarget && state.wird && morningCore.every((key) => state.adhkar[key]);
}

// The garden: every full day opens one rose, and the count is always derived
// from the recorded days so it can never drift from the streak data.
export const rosesOf = (state: State) => Object.values(state.days).filter(Boolean).length;

function streakOf(days: Record<string, boolean>): { streak: number; best: number } {
  const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  let streak = 0;
  const cursor = new Date();
  if (!days[key(cursor)]) cursor.setDate(cursor.getDate() - 1);
  while (days[key(cursor)]) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  let best = 0;
  let run = 0;
  let previous: Date | null = null;
  for (const day of Object.keys(days).filter((d) => days[d]).sort()) {
    const current = new Date(`${day}T00:00:00Z`);
    run = previous && current.getTime() - previous.getTime() === 86400000 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = current;
  }
  return { streak, best };
}

// Streak maths is the same for the same day map, so it is computed once per
// change to the map instead of once per tap.
const streakCache = new WeakMap<Record<string, boolean>, { streak: number; best: number }>();

// Records today's result and recomputes the streak. Called on every save.
export function stampDay(state: State): State {
  const key = today();
  const flag = isFullDay(state);
  if (state.days[key] === flag) {
    const known = streakCache.get(state.days);
    if (known) {
      if (known.streak === state.streak && Math.max(known.best, state.bestStreak) === state.bestStreak) return state;
      return { ...state, streak: known.streak, bestStreak: Math.max(known.best, state.bestStreak) };
    }
  }
  const days = { ...state.days, [key]: flag };
  const { streak, best } = streakOf(days);
  streakCache.set(days, { streak, best });
  return { ...state, days, streak, bestStreak: Math.max(best, state.bestStreak) };
}

// The study deck grows between releases. A saved deck keeps its own cards and
// its review marks, and picks up whatever the new release added; the four
// placeholder cards from the first release are dropped, not duplicated.
function withStarterDeck(daily: ReturnType<typeof normalizeDaily> extends null ? never : NonNullable<ReturnType<typeof normalizeDaily>>) {
  const kept = daily.cards.filter((card) => !card.id.startsWith('starter-'));
  const ids = new Set(kept.map((card) => card.id));
  const missing = starterDeck.filter((card) => !ids.has(card.id));
  if (!missing.length && kept.length === daily.cards.length) return daily;
  return { ...daily, cards: [...missing, ...kept] };
}

export async function loadState(): Promise<State> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return emptyState;
    const stored = JSON.parse(raw) as Partial<State>;
    return withDailyReset({
      ...emptyState,
      ...stored,
      daily: withStarterDeck(normalizeDaily(stored.daily) ?? dailyDefaults),
      recipientName: migrateRecipientName(normalizeRecipientName(stored.recipientName)),
      recipientNickname: normalizeRecipientName(stored.recipientNickname, defaultRecipientNickname),
      reminders: { ...defaultReminders, ...(stored.reminders ?? {}) },
      palette: isPaletteKey(stored.palette) ? stored.palette : 'plum',
      waterTarget: Number.isSafeInteger(stored.waterTarget) && (stored.waterTarget as number) >= 4 && (stored.waterTarget as number) <= 12 ? (stored.waterTarget as number) : 8,
      days: stored.days ?? {},
    });
  } catch {
    return emptyState;
  }
}

let writes: Promise<boolean> = Promise.resolve(true);
let lastSaved: State | null = null;

// The stringify and the write both happen after the tap has been drawn, so
// saving never stands between a press and the screen updating.
export function saveState(state: State): Promise<boolean> {
  if (lastSaved === state) return writes;
  lastSaved = state;
  writes = writes.then(async () => {
    try { await AsyncStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch { return false; }
  });
  return writes;
}
