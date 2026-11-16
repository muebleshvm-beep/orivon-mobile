import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useMarketingDashboard } from '@/features/marketing/useMarketingDashboard';
import { useAppTheme } from '@/theme';
import type { MarketingProviderCard } from '@/types/marketing';
import { formatDate } from '@/utils/formatDate';

/**
 * UI MÍNIMA de validación (M3) -- no es el Marketing definitivo (M5).
 * Demuestra únicamente que Mobile puede autenticarse y consumir
 * `GET /marketing/dashboard` real: 1-2 tarjetas representativas + estado de
 * sincronización, sin gráficos ni diseño final.
 */
export default function MarketingScreen() {
  const theme = useAppTheme();
  const { data, isLoading, isError, refetch, canRead } = useMarketingDashboard();

  if (!canRead) {
    return (
      <Screen theme={theme} testID="screen-marketing">
        <ThemedText variant="title">Marketing</ThemedText>
        <ThemedText variant="secondary" testID="marketing-no-access">
          No tienes acceso a Marketing.
        </ThemedText>
      </Screen>
    );
  }

  if (isLoading) {
    return (
      <Screen theme={theme} center testID="screen-marketing">
        <ActivityIndicator testID="marketing-loading" color={theme.colors.accent} />
      </Screen>
    );
  }

  if (isError) {
    return (
      <Screen theme={theme} center testID="screen-marketing">
        <ThemedText testID="marketing-error" style={{ marginBottom: theme.spacing.md }}>
          No pudimos cargar Marketing.
        </ThemedText>
        <Pressable
          testID="marketing-retry"
          onPress={() => refetch()}
          style={{
            backgroundColor: theme.colors.accent,
            borderRadius: theme.radius.md,
            paddingVertical: theme.spacing.sm,
            paddingHorizontal: theme.spacing.lg,
          }}>
          <ThemedText style={{ color: theme.colors.surface, fontWeight: '700' }}>Reintentar</ThemedText>
        </Pressable>
      </Screen>
    );
  }

  const cards = data?.kpiCards ?? [];

  if (cards.length === 0) {
    return (
      <Screen theme={theme} center testID="screen-marketing">
        <ThemedText testID="marketing-empty" variant="secondary">
          Sin datos disponibles todavía.
        </ThemedText>
      </Screen>
    );
  }

  return (
    <ThemedView surface="background" style={{ flex: 1 }} testID="screen-marketing">
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
          <ThemedText variant="title">Marketing</ThemedText>
          <ThemedText variant="secondary">Últimos {data!.periodDays} días</ThemedText>

          {cards.slice(0, 2).map((card) => (
            <ProviderCardView key={card.key} card={card} />
          ))}

          <ThemedText variant="secondary" testID="marketing-last-updated">
            {data!.lastUpdatedAt
              ? `Última sincronización: ${formatDate(data!.lastUpdatedAt)}`
              : 'Sin sincronizaciones registradas todavía.'}
          </ThemedText>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function ProviderCardView({ card }: { card: MarketingProviderCard }) {
  const theme = useAppTheme();
  return (
    <ThemedView
      surface="surface"
      testID={`marketing-card-${card.key}`}
      style={{
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: theme.colors.border,
        padding: theme.spacing.md,
        gap: theme.spacing.xs,
      }}>
      <ThemedText>{card.label}</ThemedText>
      {card.connected && card.metrics ? (
        <ThemedText variant="secondary">Conversiones: {card.metrics.conversions}</ThemedText>
      ) : (
        <ThemedText variant="secondary">No conectado</ThemedText>
      )}
    </ThemedView>
  );
}

function Screen({
  theme,
  center,
  testID,
  children,
}: {
  theme: ReturnType<typeof useAppTheme>;
  center?: boolean;
  testID?: string;
  children: ReactNode;
}) {
  return (
    <ThemedView surface="background" style={{ flex: 1 }} testID={testID}>
      <SafeAreaView
        style={{
          flex: 1,
          paddingHorizontal: theme.spacing.lg,
          alignItems: center ? 'center' : 'flex-start',
          justifyContent: center ? 'center' : 'flex-start',
          paddingTop: center ? 0 : theme.spacing.xl,
          gap: theme.spacing.sm,
        }}>
        {children}
      </SafeAreaView>
    </ThemedView>
  );
}
