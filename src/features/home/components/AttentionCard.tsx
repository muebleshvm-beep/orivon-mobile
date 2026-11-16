import { Pressable } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useAppTheme } from '@/theme';

export interface AttentionCardProps {
  pendingCount: number;
  onPress?: () => void;
}

/**
 * Sección "Requiere atención" (Fase 3 de M4): solo situaciones reales.
 * `pendingCount > 0` viene de `GET /marketing/whatsapp/pending-count` --
 * nunca se inventa una alerta que el backend no reportó. Con `0`
 * conversaciones pendientes, el mensaje es "Todo al día", tal como pidió
 * el usuario literalmente.
 */
export function AttentionCard({ pendingCount, onPress }: AttentionCardProps) {
  const theme = useAppTheme();
  const hasPending = pendingCount > 0;

  const content = (
    <ThemedView
      surface="surface"
      testID="home-attention"
      style={{
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: hasPending ? theme.colors.warning : theme.colors.border,
        backgroundColor: hasPending ? theme.colors.warningBg : theme.colors.surface,
        padding: theme.spacing.md,
        gap: theme.spacing.xs,
      }}>
      <ThemedText style={{ fontWeight: '700', color: hasPending ? theme.colors.warning : theme.colors.text }}>
        {hasPending ? 'Requiere atención' : 'Todo al día'}
      </ThemedText>
      {hasPending ? (
        <ThemedText testID="home-attention-count" variant="secondary">
          {pendingCount === 1
            ? '1 conversación de WhatsApp sin atender'
            : `${pendingCount} conversaciones de WhatsApp sin atender`}
        </ThemedText>
      ) : (
        <ThemedText testID="home-attention-empty" variant="secondary">
          No hay conversaciones pendientes.
        </ThemedText>
      )}
    </ThemedView>
  );

  if (hasPending && onPress) {
    return <Pressable onPress={onPress}>{content}</Pressable>;
  }
  return content;
}
