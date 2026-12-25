export type ThemeName = 'day' | 'night';

export type Palette = {
  bg: string;
  heroFrom: string;
  heroTo: string;
  card: string;
  cardAlt: string;
  border: string;
  hairline: string;
  text: string;
  muted: string;
  faint: string;
  accent: string;
  accentSoft: string;
  accentInk: string;
  onAccent: string;
  shadow: string;
  ringTrack: string;
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 12, md: 16, lg: 20, xl: 26, pill: 999 };
export const fonts = {
  display: 'Amiri_700Bold',
  displayRegular: 'Amiri_400Regular',
  body: 'Cairo_400Regular',
  bodyBold: 'Cairo_700Bold',
};

// iOS conventions this build follows: inset grouped surfaces, a larger type
// ramp with tighter leading, and controls that sit on a recessed track.
export const ios = {
  groupRadius: 14,
  controlRadius: 10,
  searchRadius: 11,
  inset: 16,
  rowMin: 46,
  type: { largeTitle: 30, title2: 20, headline: 16, body: 15, subhead: 14, footnote: 13, caption: 11.5 },
};

// A grouped table background is the tone the cards sit on. In the light themes
// that is the deeper of the two surfaces; in the night themes it is the page
// colour, so cards always read as lighter than what holds them.
export const groupedBg = (colors: Palette, dark: boolean) => (dark ? colors.bg : colors.cardAlt);
