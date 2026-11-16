import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import Head from 'expo-router/head';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { queryClient } from '@/api/queryClient';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { AppThemeProvider } from '@/theme';

SplashScreen.preventAutoHideAsync();

/**
 * Guarda de rutas real (Fase 10, M2) con `Stack.Protected` -- API estable
 * de Expo Router (no `unstable_*`) pensada exactamente para este caso: a
 * diferencia de renderizar `<Stack.Screen>` condicionalmente (que NO
 * bloquea la navegación -- Expo Router sigue resolviendo rutas por
 * filesystem sin importar qué se declaró como hijo), `Stack.Protected`
 * hace que las rutas del grupo con `guard={false}` sean genuinamente
 * inalcanzables y redirige automáticamente. Verificado con un test que
 * intenta navegar a una tab sin sesión (ver tests/navigation.test.tsx).
 *
 * Mientras se restaura la sesión (`isLoading`), el splash sigue visible y
 * nada se monta debajo -- sin flash de login ni de tabs.
 */
function RootNavigator() {
  const { isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      void SplashScreen.hideAsync();
    }
  }, [isLoading]);

  if (isLoading) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={isAuthenticated}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={!isAuthenticated}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      {/* Marcha Blanca 1 (PWA, web only -- no-op en nativo): completa el
          <title> vía el mismo mecanismo de head management de Expo Router
          (react-helmet-async) que ya reserva un <title data-rh> vacío en el
          HTML estático exportado. Un <title> estático puesto directamente
          en `+html.tsx` queda DESPUÉS de ese placeholder en el DOM final y
          los navegadores usan el primer <title> del documento -- quedaría
          ignorado. Este es el único lugar correcto para fijarlo. */}
      <Head>
        <title>ORIVON</title>
      </Head>
      <AuthProvider>
        <AppThemeProvider>
          <RootNavigator />
        </AppThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
