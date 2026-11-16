/**
 * Modela `GET /marketing/dashboard` (backend/src/marketing/marketing-dashboard.service.ts,
 * método `getDashboard`) -- releído línea por línea en M3, no asumido de la
 * auditoría Fase 0. Solo se tipan los campos que M3 realmente consume
 * (`periodDays`, `kpiCards`/`performanceCards`, `lastUpdatedAt`) para la UI
 * mínima de validación de esta fase.
 *
 * El backend devuelve además: `business`, `topContent`, `alerts`,
 * `aiRecommendations`, `traffic`, `conversions`, `investment`,
 * `salesSeries`, `acquisitionChannels`, `campaigns`, `recentEvents` -- no
 * modelados aquí a propósito porque nada de M3 los usa. Ampliar este tipo
 * cuando Marketing completo (M5) los necesite, releyendo el shape real en
 * ese momento -- no antes, para no inventar campos que nadie verificó.
 */

/** Confirmado en `statusFor()` del service real: solo estos 4 valores. */
export type MarketingConnectionStatus = 'SIN_CONFIGURAR' | 'PENDIENTE' | 'ERROR' | 'CONECTADO';

export interface MarketingProviderMetrics {
  impressions: number;
  clicks: number;
  spend: number;
  conversions: number;
  revenue: number;
  reach: number;
  engagement: number;
  users: number;
  sessions: number;
  engagementRate: number | null;
  position: number | null;
  ctr: number;
  cpc: number;
  roas: number;
  cpa: number;
}

export interface MarketingProviderVariation {
  spend: number | null;
  clicks: number | null;
  conversions: number | null;
  users: number | null;
  sessions: number | null;
  impressions: number | null;
}

/**
 * Item de `kpiCards`/`performanceCards` (`buildProviderCard()` real).
 * `provider` se tipa como `string`, no como el enum `MarketingProvider` de
 * Prisma -- mobile no tiene el schema de Prisma disponible y no gana nada
 * fijando ese literal aquí (nada en la UI de M3 bifurca por proveedor
 * específico, solo por `status`/`connected`).
 *
 * `metrics`/`variation` son `null` cuando `connected === false` (canal sin
 * configurar, pendiente de sincronizar, o con error) -- el backend
 * deliberadamente NUNCA manda métricas reales de un proveedor no conectado
 * (ver comentario real en `buildProviderCard`), así que la UI no debe
 * convertir esa ausencia en ceros.
 */
export interface MarketingProviderCard {
  key: string;
  label: string;
  provider: string;
  status: MarketingConnectionStatus;
  connected: boolean;
  /** Fecha ISO (el backend serializa `Date` a string sobre JSON), o `null`. */
  lastSync: string | null;
  metrics: MarketingProviderMetrics | null;
  variation: MarketingProviderVariation | null;
}

export interface MarketingDashboardResponse {
  periodDays: number;
  kpiCards: MarketingProviderCard[];
  performanceCards: MarketingProviderCard[];
  /** Fecha ISO del canal sincronizado más recientemente, o `null` si
   * ninguno tiene `lastSync`. */
  lastUpdatedAt: string | null;
}
