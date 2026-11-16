import { RefreshCoordinator } from '@/auth/refreshCoordinator';

function buildDeps(overrides: Partial<ConstructorParameters<typeof RefreshCoordinator>[0]> = {}) {
  return {
    refresh: jest.fn(),
    getStoredRefreshToken: jest.fn(),
    setStoredRefreshToken: jest.fn(),
    clearStoredRefreshToken: jest.fn(),
    setAccessToken: jest.fn(),
    ...overrides,
  };
}

// Un refresh exitoso programa un timer proactivo real (setTimeout de
// verdad fuera del describe de fake timers). Si no se detiene, Jest queda
// con handles abiertos al terminar el archivo -- se registra cada
// coordinator creado para pararlo siempre en afterEach.
const activeCoordinators: RefreshCoordinator[] = [];
function createCoordinator(deps: ConstructorParameters<typeof RefreshCoordinator>[0]) {
  const coordinator = new RefreshCoordinator(deps);
  activeCoordinators.push(coordinator);
  return coordinator;
}

afterEach(() => {
  activeCoordinators.splice(0).forEach((coordinator) => coordinator.stop());
});

describe('RefreshCoordinator', () => {
  it('sin refresh token guardado: expira la sesión y NO llama a refresh()', async () => {
    const deps = buildDeps({ getStoredRefreshToken: jest.fn().mockResolvedValue(null) });
    const coordinator = createCoordinator(deps);
    const onExpired = jest.fn();
    coordinator.onSessionExpired(onExpired);

    const result = await coordinator.ensureFreshAccessToken();

    expect(result).toBeNull();
    expect(deps.refresh).not.toHaveBeenCalled();
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('con refresh token guardado: refresca y persiste el nuevo par de tokens', async () => {
    const deps = buildDeps({
      getStoredRefreshToken: jest.fn().mockResolvedValue('old-refresh'),
      refresh: jest.fn().mockResolvedValue({ access_token: 'new-access', refresh_token: 'new-refresh', expires_in: 900 }),
    });
    const coordinator = createCoordinator(deps);

    const result = await coordinator.ensureFreshAccessToken();

    expect(result).toEqual({ accessToken: 'new-access', expiresIn: 900 });
    expect(deps.refresh).toHaveBeenCalledWith('old-refresh');
    expect(deps.setStoredRefreshToken).toHaveBeenCalledWith('new-refresh');
    expect(deps.setAccessToken).toHaveBeenCalledWith('new-access');
  });

  it('refresh token inválido/expirado/revocado: limpia todo y expira la sesión (nunca una excepción sin manejar)', async () => {
    const deps = buildDeps({
      getStoredRefreshToken: jest.fn().mockResolvedValue('stale-refresh'),
      refresh: jest.fn().mockRejectedValue(new Error('Refresh token inválido')),
    });
    const coordinator = createCoordinator(deps);
    const onExpired = jest.fn();
    coordinator.onSessionExpired(onExpired);

    const result = await coordinator.ensureFreshAccessToken();

    expect(result).toBeNull();
    expect(deps.clearStoredRefreshToken).toHaveBeenCalledTimes(1);
    expect(deps.setAccessToken).toHaveBeenCalledWith(null);
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('mutex: llamadas concurrentes (ej. tres 401 casi simultáneos) disparan UN SOLO refresh real', async () => {
    let resolveRefresh: (value: { access_token: string; refresh_token: string; expires_in: number }) => void;
    const refreshPromise = new Promise<{ access_token: string; refresh_token: string; expires_in: number }>((resolve) => {
      resolveRefresh = resolve;
    });
    const deps = buildDeps({
      getStoredRefreshToken: jest.fn().mockResolvedValue('old-refresh'),
      refresh: jest.fn().mockReturnValue(refreshPromise),
    });
    const coordinator = createCoordinator(deps);

    const callA = coordinator.ensureFreshAccessToken();
    const callB = coordinator.ensureFreshAccessToken();
    const callC = coordinator.ensureFreshAccessToken();

    // Deja correr el microtask de getStoredRefreshToken() antes de afirmar
    // -- las tres llamadas ya comparten la MISMA promesa in-flight (eso es
    // lo que importa), pero deps.refresh() recién se invoca después de ese
    // await interno.
    await Promise.resolve();
    await Promise.resolve();
    expect(deps.refresh).toHaveBeenCalledTimes(1);

    resolveRefresh!({ access_token: 'a', refresh_token: 'r', expires_in: 900 });
    const [resultA, resultB, resultC] = await Promise.all([callA, callB, callC]);

    expect(resultA).toEqual(resultB);
    expect(resultB).toEqual(resultC);
    expect(deps.refresh).toHaveBeenCalledTimes(1);
  });

  it('después de resolverse un refresh, la siguiente llamada SÍ dispara una nueva (el mutex no queda pegado)', async () => {
    const deps = buildDeps({
      getStoredRefreshToken: jest.fn().mockResolvedValue('old-refresh'),
      refresh: jest.fn().mockResolvedValue({ access_token: 'a', refresh_token: 'r', expires_in: 900 }),
    });
    const coordinator = createCoordinator(deps);

    await coordinator.ensureFreshAccessToken();
    await coordinator.ensureFreshAccessToken();

    expect(deps.refresh).toHaveBeenCalledTimes(2);
  });

  describe('timer proactivo (usa expires_in real, nunca un valor hardcodeado)', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('adoptFreshSession programa el próximo refresh al ~80% de expires_in', async () => {
      const deps = buildDeps({
        getStoredRefreshToken: jest.fn().mockResolvedValue('r1'),
        refresh: jest.fn().mockResolvedValue({ access_token: 'a2', refresh_token: 'r2', expires_in: 900 }),
      });
      const coordinator = createCoordinator(deps);

      coordinator.adoptFreshSession('r1', 'a1', 900);

      expect(deps.setAccessToken).toHaveBeenCalledWith('a1');
      expect(deps.refresh).not.toHaveBeenCalled();

      await jest.advanceTimersByTimeAsync(900 * 0.8 * 1000 - 1);
      expect(deps.refresh).not.toHaveBeenCalled();

      await jest.advanceTimersByTimeAsync(2);
      expect(deps.refresh).toHaveBeenCalledTimes(1);
    });

    it('stop() cancela el timer programado -- no dispara un refresh tardío', async () => {
      const deps = buildDeps({
        getStoredRefreshToken: jest.fn().mockResolvedValue('r1'),
        refresh: jest.fn().mockResolvedValue({ access_token: 'a2', refresh_token: 'r2', expires_in: 900 }),
      });
      const coordinator = createCoordinator(deps);

      coordinator.adoptFreshSession('r1', 'a1', 900);
      coordinator.stop();

      await jest.advanceTimersByTimeAsync(900 * 1000);

      expect(deps.refresh).not.toHaveBeenCalled();
    });

    it('tras un refresh proactivo exitoso se reprograma el siguiente timer (no se duplica ni desaparece)', async () => {
      const deps = buildDeps({
        getStoredRefreshToken: jest.fn().mockResolvedValue('r1'),
        refresh: jest
          .fn()
          .mockResolvedValueOnce({ access_token: 'a2', refresh_token: 'r2', expires_in: 900 })
          .mockResolvedValueOnce({ access_token: 'a3', refresh_token: 'r3', expires_in: 900 }),
      });
      const coordinator = createCoordinator(deps);

      coordinator.adoptFreshSession('r1', 'a1', 900);

      await jest.advanceTimersByTimeAsync(900 * 0.8 * 1000);
      expect(deps.refresh).toHaveBeenCalledTimes(1);

      await jest.advanceTimersByTimeAsync(900 * 0.8 * 1000);
      expect(deps.refresh).toHaveBeenCalledTimes(2);
    });
  });
});
