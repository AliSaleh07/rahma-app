import type { Palette, ThemeName } from './theme';

export type PaletteKey = 'paper' | 'glass' | 'plum';
export const paletteKeys: PaletteKey[] = ['paper', 'glass', 'plum'];
export const isPaletteKey = (v: unknown): v is PaletteKey => v === 'paper' || v === 'glass' || v === 'plum';

// Three shipped colour themes. The layout is the same in all of them: editorial
// rules, thin lines, Amiri display type, generous space. Only the colours move.
// Night variants are warm or violet darks, never black.
const build = (
  bg: string, card: string, cardAlt: string, border: string, text: string, muted: string,
  faint: string, accent: string, accentSoft: string, accentInk: string, onAccent: string,
  heroTo: string, shadow: string,
): Palette => ({
  bg, heroFrom: bg, heroTo, card, cardAlt, border, hairline: border, text, muted, faint,
  accent, accentSoft, accentInk, onAccent, shadow, ringTrack: border,
});

export const palettes: Record<PaletteKey, Record<ThemeName, Palette>> = {
  paper: {
    day: build('#F8EFE1', '#F5ECDE', '#EFE5D4', '#D2C8B8', '#382D29', '#6E5B4A', '#93806E',
      '#944B36', '#EBDCCB', '#7C3C2A', '#FFF8EF', '#F3E7D6', 'rgba(120,86,60,0.10)'),
    night: build('#382D29', '#42352F', '#4A3C34', '#5E4C42', '#FBEFE2', '#CDB8A6', '#A08C7B',
      '#E2A184', '#4E3D33', '#F0BFA5', '#3A2118', '#42352F', 'rgba(0,0,0,0.35)'),
  },
  glass: {
    day: build('#F1EEF7', '#EFEEF7', '#E6E1F0', '#B9AAC2', '#332C46', '#665C7A', '#8C82A0',
      '#7C498A', '#E3DAF0', '#6A3C7A', '#FDF9FF', '#E8E3F4', 'rgba(74,58,96,0.10)'),
    night: build('#3B3851', '#443F5D', '#4C4768', '#6A6386', '#F7F1FB', '#C6BCDA', '#9C93B0',
      '#C39BD6', '#514768', '#DDB8EC', '#2E2340', '#443F5D', 'rgba(0,0,0,0.35)'),
  },
  plum: {
    day: build('#F5E6EB', '#F1E2E9', '#EAD8E1', '#D2B9C6', '#3D2432', '#775366', '#9B7C8C',
      '#974E60', '#EBD3DC', '#80384B', '#FFF6F8', '#F0DCE4', 'rgba(96,52,70,0.10)'),
    night: build('#37243B', '#422C46', '#4A3350', '#6E5077', '#FDEFF3', '#D8BCC6', '#A98C99',
      '#E0A0AC', '#52385A', '#F2BCC6', '#3A1C28', '#422C46', 'rgba(0,0,0,0.35)'),
  },
};

export const paletteNames: Record<PaletteKey, string> = {
  paper: 'ورق دافئ',
  glass: 'بنفسجي',
  plum: 'وردي',
};

export const eyebrow = 'دفتر شفاء';
