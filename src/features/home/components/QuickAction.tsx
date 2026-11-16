import { Pressable } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useAppTheme } from '@/theme';

export interface QuickActionProps {
  label: string;
  onPress: () => void;
  testID?: string;
}

/** Acceso rápido de Inicio (Fase 3/12 de M4): navega a una tab ya
 * existente. No construye la funcionalidad del destino -- si la pantalla
 * de destino sigue siendo un placeholder, sigue siéndolo. */
export function QuickAction({ label, onPress, testID }: QuickActionProps) {
  const theme = useAppTheme();

  return (
    <Pressable onPress={onPress} testID={testID} hitSlop={4} style={{ flex: 1, minWidth: 140 }}>
      <ThemedView
        surface="surface"
        style={{
          borderRadius: theme.radius.md,
          borderWidth: 1,
          borderColor: theme.colors.border,
          paddingVertical: theme.spacing.md,
          paddingHorizontal: theme.spacing.md,
          alignItems: 'center',
        }}>
        <ThemedText style={{ fontWeight: '600' }}>{label}</ThemedText>
      </ThemedView>
    </Pressable>
  );
}
