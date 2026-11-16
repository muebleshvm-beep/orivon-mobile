import { Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthContext';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useAppTheme } from '@/theme';

/**
 * Placeholder de M1 con una única pieza real añadida en M2: cerrar sesión.
 * El resto de "Más / Configuración" (perfil completo, sesiones activas,
 * organización, ayuda -- ver auditoría Fase 0 §9.5) queda fuera de esta
 * fase a propósito; M2 es solo autenticación y sesión.
 */
export default function MasScreen() {
  const theme = useAppTheme();
  const { user, logout } = useAuth();

  return (
    <ThemedView surface="background" style={{ flex: 1 }} testID="screen-mas">
      <SafeAreaView
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
        }}>
        <ThemedText variant="title">ORIVON Mobile</ThemedText>
        <ThemedText variant="secondary">Más / Configuración</ThemedText>
        {user ? <ThemedText variant="secondary">{user.email}</ThemedText> : null}

        <Pressable
          testID="button-logout"
          onPress={() => {
            void logout();
          }}
          style={{
            marginTop: theme.spacing.lg,
            borderWidth: 1,
            borderColor: theme.colors.danger,
            borderRadius: theme.radius.md,
            paddingVertical: theme.spacing.sm,
            paddingHorizontal: theme.spacing.lg,
          }}>
          <ThemedText style={{ color: theme.colors.danger, fontWeight: '700' }}>
            Cerrar sesión
          </ThemedText>
        </Pressable>
      </SafeAreaView>
    </ThemedView>
  );
}
