import { ActivityIndicator, Pressable } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useAppTheme } from '@/theme';

export interface SectionStatusProps {
  isLoading: boolean;
  isError: boolean;
  isEmpty: boolean;
  onRetry: () => void;
  errorLabel?: string;
  emptyLabel?: string;
  testIDPrefix: string;
}

/**
 * Wrapper de estado compartido por las secciones de Inicio (Fase 7/8/9 de
 * M4): loading/error/empty consistentes, sin duplicar la misma UI en cada
 * tarjeta. Un fallo en una sección nunca debe tumbar el resto de Inicio --
 * cada sección monta su propio `SectionStatus` de forma independiente.
 */
export function SectionStatus({
  isLoading,
  isError,
  isEmpty,
  onRetry,
  errorLabel = 'No pudimos actualizar esta información.',
  emptyLabel = 'Sin datos disponibles todavía.',
  testIDPrefix,
}: SectionStatusProps) {
  const theme = useAppTheme();

  if (isLoading) {
    return (
      <ThemedView surface="surface" style={{ padding: theme.spacing.md, alignItems: 'center' }}>
        <ActivityIndicator testID={`${testIDPrefix}-loading`} color={theme.colors.accent} />
      </ThemedView>
    );
  }

  if (isError) {
    return (
      <ThemedView surface="surface" style={{ padding: theme.spacing.md, gap: theme.spacing.sm }}>
        <ThemedText testID={`${testIDPrefix}-error`} variant="secondary">
          {errorLabel}
        </ThemedText>
        <Pressable testID={`${testIDPrefix}-retry`} onPress={onRetry}>
          <ThemedText style={{ color: theme.colors.accentInk, fontWeight: '700' }}>Reintentar</ThemedText>
        </Pressable>
      </ThemedView>
    );
  }

  if (isEmpty) {
    return (
      <ThemedView surface="surface" style={{ padding: theme.spacing.md }}>
        <ThemedText testID={`${testIDPrefix}-empty`} variant="secondary">
          {emptyLabel}
        </ThemedText>
      </ThemedView>
    );
  }

  return null;
}
