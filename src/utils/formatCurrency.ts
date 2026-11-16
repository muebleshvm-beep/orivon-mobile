/**
 * Formateador de moneda para cifras de Ventas (WooCommerce). Mismo
 * criterio que `frontend/src/lib/formatMarketingNumber.ts::
 * formatCurrencyCLP` (auditoría, releído en M4), reescrito acá en vez de
 * importado para no acoplar mobile al bundle web: WooCommerce de Muebles
 * HVM factura en CLP confirmado, así que SÍ es correcto mostrar "$" acá.
 *
 * Distinto de las métricas de `marketing/dashboard` (kpiCards/
 * performanceCards): esas vienen de cuentas de Ads/Analytics con moneda no
 * confirmada por fila -- nunca aplicar este formateador a esos valores
 * (ver `src/app/(tabs)/marketing.tsx`, que a propósito muestra
 * "Conversiones: N" sin símbolo de moneda).
 */
export function formatCurrencyCLP(value: number): string {
  return `$${new Intl.NumberFormat('es-CL', { notation: 'compact', maximumFractionDigits: 1 }).format(value)}`;
}
