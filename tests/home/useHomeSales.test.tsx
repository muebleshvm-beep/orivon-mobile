import type { PropsWithChildren } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';

jest.mock('@/api/endpoints/sites', () => ({
  getSites: jest.fn(),
}));

jest.mock('@/api/endpoints/sales', () => ({
  getOrderStats: jest.fn(),
}));

jest.mock('@/auth/AuthContext', () => ({
  useAuth: jest.fn(),
}));

import { getSites } from '@/api/endpoints/sites';
import { getOrderStats } from '@/api/endpoints/sales';
import { useAuth } from '@/auth/AuthContext';
import { useHomeSales } from '@/features/home/useHomeSales';

const mockedGetSites = getSites as jest.Mock;
const mockedGetOrderStats = getOrderStats as jest.Mock;
const mockedUseAuth = useAuth as jest.Mock;

const STATS = {
  hoy: { ventas: 150000, pedidos: 3, ticketPromedio: 50000 },
  semana: { ventas: 900000, pedidos: 12, variacionVsPeriodoAnterior: 8.5 },
  mes: { ventas: 3000000, pedidos: 40 },
  porEstado: { processing: 2, completed: 10 },
};

function withPermissions(perms: string[]) {
  mockedUseAuth.mockReturnValue({ hasPermission: (p: string) => perms.includes(p) });
}

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: PropsWithChildren) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

afterEach(() => {
  jest.clearAllMocks();
});

describe('useHomeSales (M4)', () => {
  it('sin sales.read: no pide sitios ni stats', () => {
    withPermissions(['connectors.read']);
    mockedGetSites.mockResolvedValue([]);
    const { result } = renderHook(() => useHomeSales(), { wrapper: createWrapper() });

    expect(result.current.canRead).toBe(false);
    expect(mockedGetOrderStats).not.toHaveBeenCalled();
  });

  it('sin connectors.read: no puede resolver el sitio, no pide stats', () => {
    withPermissions(['sales.read']);
    const { result } = renderHook(() => useHomeSales(), { wrapper: createWrapper() });

    expect(result.current.canRead).toBe(false);
    expect(mockedGetSites).not.toHaveBeenCalled();
  });

  it('con ambos permisos y un sitio conectado: resuelve el primer sitio y pide sus stats reales', async () => {
    withPermissions(['sales.read', 'connectors.read']);
    mockedGetSites.mockResolvedValue([
      { id: 'site-1', name: 'muebleshvm.cl', status: 'CONNECTED' },
      { id: 'site-2', name: 'otro.cl', status: 'CONNECTED' },
    ]);
    mockedGetOrderStats.mockResolvedValue(STATS);

    const { result } = renderHook(() => useHomeSales(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockedGetOrderStats).toHaveBeenCalledWith('site-1');
    expect(result.current.data).toEqual(STATS);
    expect(result.current.hasNoSite).toBe(false);
  });

  it('sin ningun sitio conectado: hasNoSite=true, nunca pide stats', async () => {
    withPermissions(['sales.read', 'connectors.read']);
    mockedGetSites.mockResolvedValue([]);

    const { result } = renderHook(() => useHomeSales(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.hasNoSite).toBe(true));
    expect(mockedGetOrderStats).not.toHaveBeenCalled();
  });
});
