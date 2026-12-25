// Web-only instrumentation: counts how many times each screen actually renders,
// so a change can be judged by numbers instead of by eye. No effect on Android.
import { Platform } from 'react-native';

type Counters = Record<string, number>;

const counters: Counters = {};

export function bump(screen: string) {
  if (Platform.OS !== 'web') return;
  counters[screen] = (counters[screen] ?? 0) + 1;
  (globalThis as any).__shifaRenders = counters;
}

export function mark(name: string) {
  if (Platform.OS !== 'web') return;
  const list: { name: string; at: number }[] = ((globalThis as any).__shifaMarks ??= []);
  list.push({ name, at: Date.now() });
}
