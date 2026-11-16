/**
 * Modela `GET /sales/sites/:siteId/orders/stats` (backend/src/sales/
 * sales.service.ts, método `getOrderStats`, releído línea por línea en
 * M4 -- no asumido). Shape exacto confirmado en el código real, sin
 * campos inventados.
 */
export interface SalesOrderStats {
  hoy: {
    ventas: number;
    pedidos: number;
    ticketPromedio: number;
  };
  semana: {
    ventas: number;
    pedidos: number;
    /** Porcentaje vs. semana anterior, o `null` si la semana anterior no
     * tuvo ventas (el backend no puede calcular una variación real sin
     * base -- nunca inventa un 0/100% en ese caso). */
    variacionVsPeriodoAnterior: number | null;
  };
  mes: {
    ventas: number;
    pedidos: number;
  };
  porEstado: Record<string, number>;
}
