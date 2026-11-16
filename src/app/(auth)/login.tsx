import { useState } from 'react';
import { ActivityIndicator, Pressable, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useAppTheme } from '@/theme';

/**
 * Mensajes simples para el usuario -- nunca el mensaje crudo del backend
 * (que puede incluir detalle interno) ni un stack trace. Fuera de alcance
 * de M2: recuperar contraseña, MFA, biometría, registro, social login.
 */
function describeLoginError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Email o contraseña incorrectos.';
    if (error.status === 429) return 'Demasiados intentos. Espera un minuto e inténtalo de nuevo.';
    if (error.status >= 500) return 'El servidor no está disponible. Intenta más tarde.';
    return 'No se pudo iniciar sesión. Intenta de nuevo.';
  }
  return 'No se pudo conectar. Revisa tu conexión e intenta de nuevo.';
}

export default function LoginScreen() {
  const theme = useAppTheme();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = email.trim().length > 0 && password.length > 0 && !isSubmitting;

  async function handleSubmit() {
    if (!canSubmit) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await login(email.trim(), password);
      // La navegación al área autenticada la resuelve `RootNavigator`
      // (src/app/_layout.tsx) en cuanto `isAuthenticated` pasa a true --
      // esta pantalla no navega por su cuenta.
    } catch (err) {
      setError(describeLoginError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ThemedView surface="background" style={{ flex: 1 }} testID="screen-login">
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', paddingHorizontal: theme.spacing.lg }}>
        <ThemedText variant="title" style={{ marginBottom: theme.spacing.xs }}>
          ORIVON Mobile
        </ThemedText>
        <ThemedText variant="secondary" style={{ marginBottom: theme.spacing.xl }}>
          Inicia sesión con tu cuenta ORIVON.
        </ThemedText>

        <ThemedText variant="secondary" style={{ marginBottom: theme.spacing.xs }}>
          Email
        </ThemedText>
        <TextInput
          testID="input-email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="username"
          editable={!isSubmitting}
          style={{
            borderWidth: 1,
            borderColor: theme.colors.border,
            borderRadius: theme.radius.md,
            padding: theme.spacing.sm,
            marginBottom: theme.spacing.md,
            color: theme.colors.text,
            backgroundColor: theme.colors.surface,
          }}
        />

        <ThemedText variant="secondary" style={{ marginBottom: theme.spacing.xs }}>
          Contraseña
        </ThemedText>
        <TextInput
          testID="input-password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType="password"
          editable={!isSubmitting}
          style={{
            borderWidth: 1,
            borderColor: theme.colors.border,
            borderRadius: theme.radius.md,
            padding: theme.spacing.sm,
            marginBottom: theme.spacing.md,
            color: theme.colors.text,
            backgroundColor: theme.colors.surface,
          }}
        />

        {error ? (
          <ThemedText
            testID="login-error"
            style={{ color: theme.colors.danger, marginBottom: theme.spacing.md }}>
            {error}
          </ThemedText>
        ) : null}

        <Pressable
          testID="button-login"
          onPress={handleSubmit}
          disabled={!canSubmit}
          style={{
            backgroundColor: canSubmit ? theme.colors.accent : theme.colors.border,
            borderRadius: theme.radius.md,
            paddingVertical: theme.spacing.sm,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            gap: theme.spacing.xs,
          }}>
          {isSubmitting ? <ActivityIndicator color={theme.colors.surface} /> : null}
          <ThemedText style={{ color: theme.colors.surface, fontWeight: '700' }}>
            {isSubmitting ? 'Ingresando…' : 'Ingresar'}
          </ThemedText>
        </Pressable>
      </SafeAreaView>
    </ThemedView>
  );
}
