import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useAppTheme } from '@/theme';

export interface HomeHeaderProps {
  email: string;
  organizationName?: string;
}

/** Cabecera de Inicio: identidad ORIVON + saludo con el usuario real (de
 * `/auth/me`) + organización real si `useHomeOrganization` ya la resolvió
 * (nunca un nombre inventado mientras carga). */
export function HomeHeader({ email, organizationName }: HomeHeaderProps) {
  const theme = useAppTheme();

  return (
    <ThemedView surface="background" style={{ gap: theme.spacing.xs }} testID="home-header">
      <ThemedText variant="secondary" style={{ letterSpacing: 1 }}>
        ORIVON
      </ThemedText>
      <ThemedText variant="title" testID="home-greeting">
        Hola, {email}
      </ThemedText>
      {organizationName ? (
        <ThemedText variant="secondary" testID="home-organization">
          {organizationName}
        </ThemedText>
      ) : null}
    </ThemedView>
  );
}
