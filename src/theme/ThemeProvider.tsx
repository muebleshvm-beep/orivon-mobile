import { createContext, PropsWithChildren, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { dark, light, ThemeColors } from './colors';
import { radius, spacing, typography } from './tokens';

export interface AppTheme {
  scheme: 'light' | 'dark';
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
}

const ThemeContext = createContext<AppTheme | null>(null);

function buildTheme(scheme: 'light' | 'dark'): AppTheme {
  return {
    scheme,
    colors: scheme === 'dark' ? dark : light,
    spacing,
    radius,
    typography,
  };
}

export function AppThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const theme = useMemo(() => buildTheme(systemScheme === 'dark' ? 'dark' : 'light'), [systemScheme]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): AppTheme {
  const theme = useContext(ThemeContext);
  if (!theme) {
    throw new Error('useAppTheme debe usarse dentro de <AppThemeProvider>');
  }
  return theme;
}
