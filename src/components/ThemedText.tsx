import { Text, TextProps } from 'react-native';

import { useAppTheme } from '@/theme';

export type ThemedTextVariant = 'title' | 'body' | 'secondary' | 'code';

export interface ThemedTextProps extends TextProps {
  variant?: ThemedTextVariant;
}

export function ThemedText({ variant = 'body', style, ...rest }: ThemedTextProps) {
  const theme = useAppTheme();

  const variantStyle = {
    title: {
      color: theme.colors.text,
      fontSize: theme.typography.size.xl,
      fontWeight: theme.typography.weight.bold as '700',
    },
    body: {
      color: theme.colors.text,
      fontSize: theme.typography.size.md,
      fontWeight: theme.typography.weight.regular as '400',
    },
    secondary: {
      color: theme.colors.textSecondary,
      fontSize: theme.typography.size.sm,
      fontWeight: theme.typography.weight.regular as '400',
    },
    code: {
      color: theme.colors.accentInk,
      fontFamily: theme.typography.family.mono,
      fontSize: theme.typography.size.sm,
    },
  }[variant];

  return <Text style={[variantStyle, style]} {...rest} />;
}
