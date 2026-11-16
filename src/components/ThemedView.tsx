import { View, ViewProps } from 'react-native';

import { useAppTheme } from '@/theme';

export type ThemedViewSurface = 'background' | 'surface' | 'surfaceAlt';

export interface ThemedViewProps extends ViewProps {
  surface?: ThemedViewSurface;
}

export function ThemedView({ surface = 'background', style, ...rest }: ThemedViewProps) {
  const theme = useAppTheme();
  const backgroundColor = {
    background: theme.colors.background,
    surface: theme.colors.surface,
    surfaceAlt: theme.colors.surfaceAlt,
  }[surface];

  return <View style={[{ backgroundColor }, style]} {...rest} />;
}
