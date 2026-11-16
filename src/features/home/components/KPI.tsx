import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useAppTheme } from '@/theme';

export interface KPIProps {
  label: string;
  value: string;
  /** Variación de periodo ya calculada por el backend (ej.
   * `variacionVsPeriodoAnterior`), en puntos porcentuales. `null`/`undefined`
   * significa "sin base de comparación real" -- nunca se muestra un 0/flat
   * inventado en ese caso, simplemente se omite. */
  variationPct?: number | null;
  testID?: string;
}

/** Tarjeta de KPI compacta y genérica para Inicio -- un solo número con
 * contexto (etiqueta + variación real si existe), sin gráficos. */
export function KPI({ label, value, variationPct, testID }: KPIProps) {
  const theme = useAppTheme();
  const hasVariation = variationPct !== null && variationPct !== undefined;
  const isPositive = hasVariation && variationPct! >= 0;

  return (
    <ThemedView
      surface="surface"
      testID={testID}
      style={{
        flex: 1,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: theme.colors.border,
        padding: theme.spacing.md,
        gap: theme.spacing.xs,
        minWidth: 140,
      }}>
      <ThemedText variant="secondary">{label}</ThemedText>
      <ThemedText style={{ fontSize: theme.typography.size.lg, fontWeight: '700' }}>{value}</ThemedText>
      {hasVariation ? (
        <ThemedText
          variant="secondary"
          style={{ color: isPositive ? theme.colors.success : theme.colors.danger }}>
          {isPositive ? '+' : ''}
          {variationPct}% vs. semana anterior
        </ThemedText>
      ) : null}
    </ThemedView>
  );
}
