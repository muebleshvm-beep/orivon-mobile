import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';

jest.mock('@/auth/authApi', () => ({
  login: jest.fn(),
  refresh: jest.fn(),
  logout: jest.fn(),
  fetchMe: jest.fn(),
}));

import * as authApi from '@/auth/authApi';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { refreshCoordinator } from '@/auth/refreshCoordinator';
import { AuthUser } from '@/types/auth';

const mockedAuthApi = authApi as jest.Mocked<typeof authApi>;

const sampleUser: AuthUser = {
  id: 'user-1',
  email: 'demo@orivon.cl',
  organizationId: 'org-1',
  roles: ['Viewer'],
  permissions: ['marketing.read', 'clients.read'],
};

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider });
}

afterEach(() => {
  jest.restoreAllMocks();
  refreshCoordinator.stop();
});

describe('AuthContext', () => {
  it('sin refresh token guardado: isLoading termina en false y no queda en un loading infinito', async () => {
    jest.spyOn(SecureStore, 'getItemAsync').mockResolvedValue(null);

    const { result } = renderAuth();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });

  it('restauración de sesión: con refresh token guardado y refresh exitoso, restaura usuario y permisos', async () => {
    jest.spyOn(SecureStore, 'getItemAsync').mockResolvedValue('stored-refresh');
    jest.spyOn(SecureStore, 'setItemAsync').mockResolvedValue();
    mockedAuthApi.refresh.mockResolvedValue({ access_token: 'a1', refresh_token: 'r2', expires_in: 900 });
    mockedAuthApi.fetchMe.mockResolvedValue(sampleUser);

    const { result } = renderAuth();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user).toEqual(sampleUser);
    expect(result.current.permissions).toEqual(sampleUser.permissions);
  });

  it('restauración de sesión: refresh token inválido/expirado/revocado termina en no-autenticado (login)', async () => {
    jest.spyOn(SecureStore, 'getItemAsync').mockResolvedValue('stale-refresh');
    jest.spyOn(SecureStore, 'deleteItemAsync').mockResolvedValue();
    mockedAuthApi.refresh.mockRejectedValue(new Error('invalid'));

    const { result } = renderAuth();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });

  it('login exitoso: guarda el refresh token en SecureStore, carga /auth/me y marca autenticado', async () => {
    jest.spyOn(SecureStore, 'getItemAsync').mockResolvedValue(null);
    const setItemSpy = jest.spyOn(SecureStore, 'setItemAsync').mockResolvedValue();
    mockedAuthApi.login.mockResolvedValue({ access_token: 'a1', refresh_token: 'r1', expires_in: 900 });
    mockedAuthApi.fetchMe.mockResolvedValue(sampleUser);

    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.login('demo@orivon.cl', 'secret');
    });

    expect(mockedAuthApi.login).toHaveBeenCalledWith('demo@orivon.cl', 'secret');
    expect(setItemSpy).toHaveBeenCalledWith('orivon.auth.refreshToken', 'r1');
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user).toEqual(sampleUser);
  });

  it('login inválido: propaga el error y la sesión queda como no autenticada', async () => {
    jest.spyOn(SecureStore, 'getItemAsync').mockResolvedValue(null);
    mockedAuthApi.login.mockRejectedValue(new Error('Credenciales inválidas'));

    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await expect(
      act(async () => {
        await result.current.login('demo@orivon.cl', 'bad');
      }),
    ).rejects.toThrow('Credenciales inválidas');

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });

  it('permisos: hasPermission/hasAnyPermission/hasAllPermissions reflejan exactamente lo que devolvió /auth/me', async () => {
    jest.spyOn(SecureStore, 'getItemAsync').mockResolvedValue('stored-refresh');
    jest.spyOn(SecureStore, 'setItemAsync').mockResolvedValue();
    mockedAuthApi.refresh.mockResolvedValue({ access_token: 'a1', refresh_token: 'r2', expires_in: 900 });
    mockedAuthApi.fetchMe.mockResolvedValue(sampleUser);

    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.hasPermission('marketing.read')).toBe(true);
    expect(result.current.hasPermission('sales.read')).toBe(false);
    expect(result.current.hasAnyPermission(['sales.read', 'clients.read'])).toBe(true);
    expect(result.current.hasAllPermissions(['marketing.read', 'sales.read'])).toBe(false);
  });

  it('logout exitoso: llama al backend con el refresh token VIGENTE, limpia SecureStore/estado y detiene el coordinator', async () => {
    // Stateful: getItemAsync debe reflejar el último setItemAsync, porque
    // la restauración de sesión rota el refresh token (stored-refresh -> r2)
    // antes de que logout() lea el actual -- si el mock fuera estático,
    // este test no distinguiría un bug real de rotación.
    let stubbedRefreshToken: string | null = 'stored-refresh';
    jest.spyOn(SecureStore, 'getItemAsync').mockImplementation(async () => stubbedRefreshToken);
    jest.spyOn(SecureStore, 'setItemAsync').mockImplementation(async (_key, value) => {
      stubbedRefreshToken = value;
    });
    const deleteSpy = jest.spyOn(SecureStore, 'deleteItemAsync').mockImplementation(async () => {
      stubbedRefreshToken = null;
    });
    mockedAuthApi.refresh.mockResolvedValue({ access_token: 'a1', refresh_token: 'r2', expires_in: 900 });
    mockedAuthApi.fetchMe.mockResolvedValue(sampleUser);
    mockedAuthApi.logout.mockResolvedValue();
    const stopSpy = jest.spyOn(refreshCoordinator, 'stop');

    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    await act(async () => {
      await result.current.logout();
    });

    expect(mockedAuthApi.logout).toHaveBeenCalledWith('r2');
    expect(deleteSpy).toHaveBeenCalledWith('orivon.auth.refreshToken');
    expect(stopSpy).toHaveBeenCalled();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });

  it('logout con error de red: igual limpia la sesión local -- nunca deja al usuario atrapado', async () => {
    jest.spyOn(SecureStore, 'getItemAsync').mockResolvedValue('stored-refresh');
    jest.spyOn(SecureStore, 'setItemAsync').mockResolvedValue();
    jest.spyOn(SecureStore, 'deleteItemAsync').mockResolvedValue();
    mockedAuthApi.refresh.mockResolvedValue({ access_token: 'a1', refresh_token: 'r2', expires_in: 900 });
    mockedAuthApi.fetchMe.mockResolvedValue(sampleUser);
    mockedAuthApi.logout.mockRejectedValue(new Error('network down'));

    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isAuthenticated).toBe(true));

    await act(async () => {
      await result.current.logout();
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });

  it('el access token nunca se persiste: SecureStore.setItemAsync jamás recibe la key ni el valor del access token', async () => {
    jest.spyOn(SecureStore, 'getItemAsync').mockResolvedValue(null);
    const setItemSpy = jest.spyOn(SecureStore, 'setItemAsync').mockResolvedValue();
    mockedAuthApi.login.mockResolvedValue({ access_token: 'super-secret-access', refresh_token: 'r1', expires_in: 900 });
    mockedAuthApi.fetchMe.mockResolvedValue(sampleUser);

    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => {
      await result.current.login('demo@orivon.cl', 'secret');
    });

    for (const call of setItemSpy.mock.calls) {
      expect(call[1]).not.toBe('super-secret-access');
      expect(call[0]).not.toMatch(/access/i);
    }
  });
});
