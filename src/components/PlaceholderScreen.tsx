import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/theme';

import { ThemedText } from './ThemedText';
import { ThemedView } from './ThemedView';

export interface PlaceholderScreenProps {
  section: string;
  testID?: string;
}

/**
 * Pantalla de relleno para M1: confirma que la navegación llega a cada tab
 * antes de conectar datos reales (Fase M4+).
 */
export function PlaceholderScreen({ section, testID }: PlaceholderScreenProps) {
  const theme = useAppTheme();

  return (
    <ThemedView surface="background" style={{ flex: 1 }} testID={testID}>
      <SafeAreaView
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.spacing.sm,
          paddingHorizontal: theme.spacing.lg,
        }}>
        <ThemedText variant="title">ORIVON Mobile</ThemedText>
        <ThemedText variant="secondary">{section}</ThemedText>
      </SafeAreaView>
    </ThemedView>
  );
}
