import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

const mockLogin = jest.fn();

jest.mock('@/auth/AuthContext', () => ({
  useAuth: () => ({ login: mockLogin }),
}));

import LoginScreen from '@/app/(auth)/login';
import { ApiError } from '@/api/client';
import { AppThemeProvider } from '@/theme';

function renderScreen() {
  return render(
    <AppThemeProvider>
      <LoginScreen />
    </AppThemeProvider>,
  );
}

afterEach(() => {
  mockLogin.mockReset();
});

describe('LoginScreen (M2)', () => {
  it('sin email ni contraseña, presionar "Ingresar" no dispara login()', () => {
    renderScreen();

    fireEvent.press(screen.getByTestId('button-login'));

    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('login exitoso llama a login() con los valores ingresados', async () => {
    mockLogin.mockResolvedValue(undefined);
    renderScreen();

    fireEvent.changeText(screen.getByTestId('input-email'), 'demo@orivon.cl');
    fireEvent.changeText(screen.getByTestId('input-password'), 'secret123');
    fireEvent.press(screen.getByTestId('button-login'));

    await waitFor(() => expect(mockLogin).toHaveBeenCalledWith('demo@orivon.cl', 'secret123'));
    expect(screen.queryByTestId('login-error')).toBeNull();
  });

  it('credenciales inválidas (401): muestra un mensaje simple, nunca el detalle interno del backend', async () => {
    mockLogin.mockRejectedValue(new ApiError('Usuario no encontrado en tabla users (detalle interno)', 401, {}));
    renderScreen();

    fireEvent.changeText(screen.getByTestId('input-email'), 'demo@orivon.cl');
    fireEvent.changeText(screen.getByTestId('input-password'), 'bad');
    fireEvent.press(screen.getByTestId('button-login'));

    const error = await screen.findByTestId('login-error');
    expect(error.props.children).toBe('Email o contraseña incorrectos.');
  });

  it('error de red: muestra un mensaje simple sin stack trace', async () => {
    mockLogin.mockRejectedValue(new TypeError('Network request failed'));
    renderScreen();

    fireEvent.changeText(screen.getByTestId('input-email'), 'demo@orivon.cl');
    fireEvent.changeText(screen.getByTestId('input-password'), 'x');
    fireEvent.press(screen.getByTestId('button-login'));

    const error = await screen.findByTestId('login-error');
    expect(error.props.children).toBe('No se pudo conectar. Revisa tu conexión e intenta de nuevo.');
  });

  it('backend no disponible (5xx): muestra un mensaje simple', async () => {
    mockLogin.mockRejectedValue(new ApiError('Internal Server Error', 500, {}));
    renderScreen();

    fireEvent.changeText(screen.getByTestId('input-email'), 'demo@orivon.cl');
    fireEvent.changeText(screen.getByTestId('input-password'), 'x');
    fireEvent.press(screen.getByTestId('button-login'));

    const error = await screen.findByTestId('login-error');
    expect(error.props.children).toBe('El servidor no está disponible. Intenta más tarde.');
  });
});
