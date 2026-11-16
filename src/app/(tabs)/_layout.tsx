import { Tabs } from 'expo-router';

import { useAppTheme } from '@/theme';

/**
 * Tabs principales de ORIVON Mobile V1 (auditoría Fase 0, §11).
 * Ventas/Cotizaciones/Despachos viven agrupados bajo "Operación" — decisión
 * de producto pendiente de confirmar si merecen tab propio (ver informe).
 *
 * Usa `Tabs` estándar de expo-router (estable, multiplataforma) en vez de
 * `expo-router/unstable-native-tabs` que trae el template por defecto —
 * evitamos una API marcada "unstable" para el scaffold base.
 */
export default function TabsLayout() {
  const theme = useAppTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.accent,
        tabBarInactiveTintColor: theme.colors.textFaint,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
        },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Inicio' }} />
      <Tabs.Screen name="marketing" options={{ title: 'Marketing' }} />
      <Tabs.Screen name="mensajes" options={{ title: 'Mensajes' }} />
      <Tabs.Screen name="crm" options={{ title: 'CRM' }} />
      <Tabs.Screen name="operacion" options={{ title: 'Operación' }} />
      <Tabs.Screen name="mas" options={{ title: 'Más' }} />
    </Tabs>
  );
}
