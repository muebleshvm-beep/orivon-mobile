import { useRouter } from 'expo-router';
import { RefreshControl, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { AttentionCard } from '@/features/home/components/AttentionCard';
import { HomeHeader } from '@/features/home/components/HomeHeader';
import { KPI } from '@/features/home/components/KPI';
import { QuickAction } from '@/features/home/components/QuickAction';
import { SectionHeader } from '@/features/home/components/SectionHeader';
import { SectionStatus } from '@/features/home/components/SectionStatus';
import { useHomeAttention } from '@/features/home/useHomeAttention';
import { useHomeOrganization } from '@/features/home/useHomeOrganization';
import { useHomeSales } from '@/features/home/useHomeSales';
import { useMarketingDashboard } from '@/features/marketing/useMarketingDashboard';
import { useAppTheme } from '@/theme';
import { formatCurrencyCLP } from '@/utils/formatCurrency';
import { useAuth } from '@/auth/AuthContext';

export default function InicioScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const { user } = useAuth();

  const organization = useHomeOrganization();
  const attention = useHomeAttention();
  const sales = useHomeSales();
  const marketing = useMarketingDashboard();

  const isRefreshing =
    organization.isFetching || attention.isFetching || sales.isFetching || marketing.isFetching;

  function handleRefresh() {
    if (organization.canRead) void organization.refetch();
    if (attention.canRead) void attention.refetch();
    if (sales.canRead) void sales.refetch();
    if (marketing.canRead) void marketing.refetch();
  }

  const connectedChannels = marketing.data ? marketing.data.kpiCards.filter((card) => card.connected).length : 0;
  const totalChannels = marketing.data ? marketing.data.kpiCards.length : 0;

  return (
    <ThemedView surface="background" style={{ flex: 1 }} testID="screen-inicio">
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          testID="home-scroll"
          contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.lg }}
          refreshControl={
            <RefreshControl
              testID="home-refresh-control"
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={theme.colors.accent}
            />
          }>
          <HomeHeader email={user ? user.email : ''} organizationName={organization.data ? organization.data.name : undefined} />

          {attention.canRead ? (
            attention.isLoading || attention.isError ? (
              <SectionStatus
                isLoading={attention.isLoading}
                isError={attention.isError}
                isEmpty={false}
                onRetry={() => attention.refetch()}
                testIDPrefix="home-attention-section"
              />
            ) : (
              <AttentionCard
                pendingCount={attention.data ? attention.data.count : 0}
                onPress={() => router.push('/mensajes')}
              />
            )
          ) : null}

          {sales.canRead ? (
            <ThemedView surface="background" style={{ gap: theme.spacing.sm }}>
              <SectionHeader title="Ventas" testID="home-sales-section" />
              {sales.hasNoSite ? (
                <SectionStatus
                  isLoading={false}
                  isError={false}
                  isEmpty
                  onRetry={() => sales.refetch()}
                  emptyLabel="No hay ningun sitio conectado todavia."
                  testIDPrefix="home-sales"
                />
              ) : sales.isLoading || sales.isError ? (
                <SectionStatus
                  isLoading={sales.isLoading}
                  isError={sales.isError}
                  isEmpty={false}
                  onRetry={() => sales.refetch()}
                  testIDPrefix="home-sales"
                />
              ) : sales.data ? (
                <ThemedView surface="background" style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
                  <KPI
                    testID="home-kpi-ventas-hoy"
                    label="Ventas hoy"
                    value={formatCurrencyCLP(sales.data.hoy.ventas)}
                  />
                  <KPI
                    testID="home-kpi-pedidos-semana"
                    label="Pedidos (7 dias)"
                    value={String(sales.data.semana.pedidos)}
                    variationPct={sales.data.semana.variacionVsPeriodoAnterior}
                  />
                </ThemedView>
              ) : null}
            </ThemedView>
          ) : null}

          {marketing.canRead ? (
            <ThemedView surface="background" style={{ gap: theme.spacing.sm }}>
              <SectionHeader
                title="Marketing"
                actionLabel="Ver Marketing"
                onPressAction={() => router.push('/marketing')}
                testID="home-marketing-section"
              />
              {marketing.isLoading || marketing.isError ? (
                <SectionStatus
                  isLoading={marketing.isLoading}
                  isError={marketing.isError}
                  isEmpty={false}
                  onRetry={() => marketing.refetch()}
                  testIDPrefix="home-marketing"
                />
              ) : totalChannels === 0 ? (
                <SectionStatus
                  isLoading={false}
                  isError={false}
                  isEmpty
                  onRetry={() => marketing.refetch()}
                  testIDPrefix="home-marketing"
                />
              ) : (
                <ThemedView
                  surface="surface"
                  testID="home-marketing-summary"
                  style={{
                    borderRadius: theme.radius.md,
                    borderWidth: 1,
                    borderColor: theme.colors.border,
                    padding: theme.spacing.md,
                    gap: theme.spacing.xs,
                  }}>
                  <ThemedText>
                    {connectedChannels} de {totalChannels} canales conectados
                  </ThemedText>
                  {marketing.data && marketing.data.lastUpdatedAt ? (
                    <ThemedText variant="secondary">
                      Ultima sincronizacion: {marketing.data.lastUpdatedAt}
                    </ThemedText>
                  ) : null}
                </ThemedView>
              )}
            </ThemedView>
          ) : null}

          <ThemedView surface="background" style={{ gap: theme.spacing.sm }}>
            <SectionHeader title="Accesos rapidos" testID="home-quick-actions-section" />
            <ThemedView
              surface="background"
              style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
              <QuickAction testID="home-quickaction-marketing" label="Marketing" onPress={() => router.push('/marketing')} />
              <QuickAction testID="home-quickaction-mensajes" label="Mensajes" onPress={() => router.push('/mensajes')} />
              <QuickAction testID="home-quickaction-crm" label="CRM" onPress={() => router.push('/crm')} />
              <QuickAction testID="home-quickaction-operacion" label="Operacion" onPress={() => router.push('/operacion')} />
            </ThemedView>
          </ThemedView>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}
