export const defaultRecipientName = 'رحمة';
export const defaultRecipientNickname = 'أم عائشة';
export const recipientNameLimit = 32;

// Older builds shipped «ولاء» as the starter name. A save that still carries
// it is moved to the current default instead of greeting her with a stranger's name.
const legacyNames = ['ولاء', 'ولاء جمعة'];
export function migrateRecipientName(value: string) {
  return legacyNames.includes(value.trim()) ? defaultRecipientName : value;
}

export function normalizeRecipientName(value: unknown, fallback = defaultRecipientName): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/[\u0000-\u001f\u007f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().replace(/\s+/g, ' ');
  return Array.from(cleaned).slice(0, recipientNameLimit).join('').trimEnd();
}

export function recipientDisplay(name?: string, nickname?: string) {
  return [...new Set([name, nickname].filter(Boolean))].join(' · ');
}
