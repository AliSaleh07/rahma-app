import type { Palette, ThemeName } from './theme';
export type Direction = 'paper' | 'glass' | 'plum';
function p(bg: string, heroFrom: string, heroTo: string, card: string, cardAlt: string, border: string, text: string, muted: string, accent: string, accentSoft: string, accentInk: string, onAccent: string): Palette {
  return { bg, heroFrom, heroTo, card, cardAlt, border, hairline: border, text, muted, faint: muted, accent, accentSoft, accentInk, onAccent, shadow: '#68456126', ringTrack: border };
}
export const directions: Record<Direction,Record<ThemeName,Palette>> = {
  paper: {
    day: p('#F8EFE1','#F8EFE1','#F8EFE1','#F8EFE1','#ECECD7','#C9BAA5','#372C24','#695745','#97503B','#EEDBCB','#55613C','#FFF7E9'),
    night: p('#382D29','#382D29','#382D29','#382D29','#464736','#776153','#FAEAD7','#D3BCA7','#E5A28A','#574034','#CCD4A4','#412B25'),
  },
  glass: {
    day: p('#F5EEF9','#F1DDF4','#DDEEF1','#FFFFFFAE','#F8F1FA','#FFFFFF','#382944','#604F6D','#82518F','#EEDDF2','#643969','#FFF7FA'),
    night: p('#3B364F','#49405D','#465569','#61556CAF','#4D435F','#A08DAF','#FFF2FA','#E1CDDF','#EAB6DC','#664D6E','#F9D3F2','#4D2E50'),
  },
  plum: {
    day: p('#F5E6EB','#EEE0E8','#E4CEDF','#FAEDF2','#EEDDE7','#C8A7B9','#47283F','#745165','#995163','#EAD2DD','#803C53','#FFF3F6'),
    night: p('#38253C','#553044','#3C2845','#462F48','#50344E','#80546E','#FFEBF0','#E4BFCE','#E9AD9D','#654052','#FFD1BD','#4C2A3D'),
  },
};
export const ornament = { paper: 'دفتر شفاء', glass: 'مساحة ليكي', plum: '✧     تذكرة شفاء     ✧' };
