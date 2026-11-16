import { Pressable } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useAppTheme } from '@/theme';

export interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onPressAction?: () => void;
  testID?: string;
}

/** Encabezado compacto de sección para Inicio: título + acción opcional
 * ("Ver Marketing", etc.) alineados a los extremos. */
export function SectionHeader({ title, actionLabel, onPressAction, testID }: SectionHeaderProps) {
  const theme = useAppTheme();

  return (
    <ThemedView
      surface="background"
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
      testID={testID}>
      <ThemedText style={{ fontWeight: theme.typography.weight.bold as '700' }}>{title}</ThemedText>
      {actionLabel && onPressAction ? (
        <Pressable onPress={onPressAction} hitSlop={8} testID={testID ? `${testID}-action` : undefined}>
          <ThemedText variant="secondary" style={{ color: theme.colors.accentInk }}>
            {actionLabel}
          </ThemedText>
        </Pressable>
      ) : null}
    </ThemedView>
  );
}
