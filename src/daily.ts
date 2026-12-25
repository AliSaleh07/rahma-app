import { starterDeck } from './data/cards';

export type StudyCard = { id: string; front: string; back: string; revisit: boolean; topic?: string };
export type Vitamin = { id: string; label: string; checked: string[] };
export type StudyClock = { phase: 'focus' | 'break'; remaining: number; endsAt: number | null };
export type Exam = { id: string; label: string; date: string };
export type Note = { id: string; title: string; body: string; at: number };
export type Garden = { seen: number };
export type CaseNote = { id: string; title: string; note: string; photos: string[]; at: number };
export type DailyData = {
  cards: StudyCard[]; vitamins: Vitamin[]; notes: Record<string, string>;
  clock: StudyClock; focusByDay: Record<string, number>;
  gratitude: Record<string, string>; exams: Exam[]; breathByDay: Record<string, number>;
  noteBook: Note[]; garden: Garden; cases: CaseNote[];
};
export const phaseMs = (phase: StudyClock['phase']) => (phase === 'focus' ? 25 : 5) * 60_000;
export const newClock = (phase: StudyClock['phase']): StudyClock => ({ phase, remaining: phaseMs(phase), endsAt: null });
export const dailyDefaults: DailyData = { cards: starterDeck, vitamins: [], notes: {}, clock: newClock('focus'), focusByDay: {}, gratitude: {}, exams: [], breathByDay: {}, noteBook: [], garden: { seen: 0 }, cases: [] };

const isDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);
const dict = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const txt = (x: unknown, max: number): x is string => typeof x === 'string' && !!x.trim() && x.length <= max;
const integer = (x: unknown, max: number): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 && x <= max;
function isCoreDaily(x: unknown): x is DailyData {
  if (!dict(x)) return false;
  const { cards, vitamins, notes, clock, focusByDay } = x;
  return Array.isArray(cards) && cards.length <= 200 && cards.every(v => dict(v) && txt(v.id, 80) && txt(v.front, 180) && txt(v.back, 400) && typeof v.revisit === 'boolean') && new Set(cards.map(v=>v.id)).size === cards.length &&
    Array.isArray(vitamins) && vitamins.length <= 30 && vitamins.every(v => dict(v) && txt(v.id, 80) && txt(v.label, 48) && Array.isArray(v.checked) && v.checked.every(d => typeof d === 'string' && isDate(d))) && new Set(vitamins.map(v=>v.id)).size === vitamins.length &&
    dict(notes) && Object.entries(notes).every(([d,v]) => isDate(d) && txt(v, 500)) &&
    dict(focusByDay) && Object.entries(focusByDay).every(([d,v]) => isDate(d) && integer(v, 10000)) &&
    dict(clock) && (clock.phase === 'focus' || clock.phase === 'break') && integer(clock.remaining, phaseMs(clock.phase)) &&
    (clock.endsAt === null || integer(clock.endsAt, 8640000000000000));
}
// Older saves and older backups have none of the newer day fields, so they are
// filled in here instead of being thrown away.
export function normalizeDaily(x: unknown): DailyData | null {
  if (!isCoreDaily(x)) return null;
  const raw = x as unknown as Record<string, unknown>;
  const entries = (value: unknown, check: (v: unknown) => boolean) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value as Record<string, unknown>).filter(([k, v]) => isDate(k) && check(v)).slice(0, 400))
      : {};
  const gratitude = entries(raw.gratitude, (v) => txt(v, 160)) as Record<string, string>;
  const breathByDay = entries(raw.breathByDay, (v) => integer(v, 100000)) as Record<string, number>;
  const exams: Exam[] = Array.isArray(raw.exams)
    ? raw.exams
        .filter((v) => dict(v) && txt(v.id, 80) && txt(v.label, 60) && typeof v.date === 'string' && isDate(v.date))
        .slice(0, 20)
        .map((v) => ({ id: v.id as string, label: v.label as string, date: v.date as string }))
    : [];
  const noteBook: Note[] = Array.isArray(raw.noteBook)
    ? raw.noteBook
        .filter((v) => dict(v) && txt(v.id, 80) && typeof v.title === 'string' && v.title.length <= 80 && typeof v.body === 'string' && v.body.length <= 4000 && integer(v.at, 8640000000000000))
        .slice(0, 300)
        .map((v) => ({ id: v.id as string, title: (v.title as string).trim(), body: v.body as string, at: v.at as number }))
    : [];
  const gardenRaw = raw.garden && typeof raw.garden === 'object' ? (raw.garden as Record<string, unknown>) : {};
  const garden: Garden = { seen: integer(gardenRaw.seen, 100000) ? (gardenRaw.seen as number) : 0 };
  const cases: CaseNote[] = Array.isArray(raw.cases)
    ? raw.cases
        .filter((v) => dict(v) && txt(v.id, 80) && txt(v.title, 80) && typeof v.note === 'string' && v.note.length <= 4000 && Array.isArray(v.photos) && integer(v.at, 8640000000000000))
        .slice(0, 100)
        .map((v) => ({
          id: v.id as string,
          title: (v.title as string).trim(),
          note: (v.note as string) ?? '',
          photos: (v.photos as unknown[]).filter((p): p is string => typeof p === 'string' && p.length <= 500).slice(0, 6),
          at: v.at as number,
        }))
    : [];
  return { ...(x as DailyData), gratitude, exams, breathByDay, noteBook, garden, cases };
}

export function settleClock(data: DailyData, at: number, dateFor: (d: Date) => string): DailyData {
  const { clock } = data;
  if (clock.endsAt === null || clock.endsAt > at) return data;
  const day = dateFor(new Date(clock.endsAt));
  const focusByDay = clock.phase === 'focus' ? { ...data.focusByDay, [day]: (data.focusByDay[day] ?? 0) + 1 } : data.focusByDay;
  return { ...data, focusByDay, clock: newClock(clock.phase === 'focus' ? 'break' : 'focus') };
}
