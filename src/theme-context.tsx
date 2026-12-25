import { Platform } from 'react-native';
import React, { createContext, useContext, useMemo } from 'react';
import { Palette, ThemeName } from './theme';
import { isPaletteKey, palettes, type PaletteKey } from './palettes';

type ThemeValue = { name: ThemeName; palette: PaletteKey; colors: Palette; toggle: () => void };

const ThemeContext = createContext<ThemeValue>({ name: 'night', palette: 'plum', colors: palettes.plum.night, toggle: () => {} });

// Preview-only overrides for browser screenshots: ?palette=paper&mode=day.
// Ignored everywhere except the web build.
function previewOverride() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return { palette: null, mode: null };
  const params = new URLSearchParams(window.location.search);
  const palette = params.get('palette');
  const mode = params.get('mode');
  return {
    palette: isPaletteKey(palette) ? palette : null,
    mode: mode === 'day' || mode === 'night' ? mode : null,
  };
}

export function ThemeProvider({ name, palette, toggle, children }: { name: ThemeName; palette: PaletteKey; toggle: () => void; children: React.ReactNode }) {
  const override = previewOverride();
  const mode = (override.mode ?? name) as ThemeName;
  const key = override.palette ?? palette;
  // The value is memoised on purpose: a fresh object here would re-render every
  // screen in the app on any change at the top, which is what made taps feel
  // heavy. With a stable value, only the screen whose props changed renders.
  const value = useMemo(() => ({ name: mode, palette: key, colors: palettes[key][mode], toggle }), [mode, key, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
