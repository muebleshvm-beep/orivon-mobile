/**
 * Paleta base de ORIVON Mobile.
 *
 * Inspirada en la identidad ORIVON/HVM (acento verde-azulado, superficies
 * neutras) pero definida desde cero para React Native — no es una copia de
 * los estilos del frontend web.
 */

const brand = {
  primary: '#1D6E63',
  primaryDark: '#54D6C4',
  primaryInkLight: '#0E4A42',
  primaryInkDark: '#8DEADB',
} as const;

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textSecondary: string;
  textFaint: string;
  border: string;
  accent: string;
  accentInk: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
}

export const light: ThemeColors = {
  background: '#F4F6F8',
  surface: '#FFFFFF',
  surfaceAlt: '#EBEFF3',
  text: '#14202B',
  textSecondary: '#55677A',
  textFaint: '#8496A6',
  border: '#D8DEE4',
  accent: brand.primary,
  accentInk: brand.primaryInkLight,
  success: '#1D7A4C',
  successBg: '#E4F3EA',
  warning: '#9C6A12',
  warningBg: '#FBF0DD',
  danger: '#A82E23',
  dangerBg: '#FBE7E5',
};

export const dark: ThemeColors = {
  background: '#0F1620',
  surface: '#161F2B',
  surfaceAlt: '#1D2836',
  text: '#E8EDF2',
  textSecondary: '#93A3B4',
  textFaint: '#5E7082',
  border: '#26313F',
  accent: brand.primaryDark,
  accentInk: brand.primaryInkDark,
  success: '#6FDB9B',
  successBg: '#12251C',
  warning: '#E8B85B',
  warningBg: '#2A2013',
  danger: '#F0847A',
  dangerBg: '#2A1614',
};

export type ColorToken = keyof ThemeColors;
