import { render, screen } from '@testing-library/react-native';

import { PlaceholderScreen } from '@/components/PlaceholderScreen';
import { AppThemeProvider } from '@/theme';

function renderWithTheme(section: string) {
  return render(
    <AppThemeProvider>
      <PlaceholderScreen section={section} testID="screen-under-test" />
    </AppThemeProvider>,
  );
}

describe('PlaceholderScreen', () => {
  it('muestra el nombre de marca y la sección recibida', () => {
    renderWithTheme('Marketing');

    expect(screen.getByText('ORIVON Mobile')).toBeTruthy();
    expect(screen.getByText('Marketing')).toBeTruthy();
  });

  it('cambia el texto de sección según la prop, sin quedar fijo', () => {
    renderWithTheme('CRM');

    expect(screen.getByText('CRM')).toBeTruthy();
    expect(screen.queryByText('Marketing')).toBeNull();
  });

  it('expone el testID para que la navegación pueda verificar la pantalla activa', () => {
    renderWithTheme('Inicio');

    expect(screen.getByTestId('screen-under-test')).toBeTruthy();
  });
});
