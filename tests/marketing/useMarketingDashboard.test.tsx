import type { PropsWithChildren } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';

jest.mock('@/api/endpoints/marketing', () => ({
  getMarketingDashboard: jest.fn(),
}));

jest.mock('@/auth/AuthContext', () => ({
  useAuth: jest.fn(),
}));

import { getMarketingDashboard } from '@/api/endpoints/marketing';
import { useAuth } from '@/auth/AuthContext';
import { useMarketingDashboard } from '@/features/marketing/useMarketingDashboard';
import { ApiError } from '@/api/client';
import type { MarketingDashboardResponse } from '@/types/marketing';

const mockedGetDashboard = getMarketingDashboard as jest.Mock;
const mockedUseAuth = useAuth as jest.Mock;

const SAMPLE: MarketingDashboardResponse = {
  periodDays: 30,
  kpiCards: [
    {
      key: 'google_ads',
      label: 'Google Ads',
      provider: 'GOOGLE_ADS',
      status: 'CONECTADO',
      connected: true,
      lastSync: '2026-09-27T12:00:00.000Z',
      metrics: {
        impressions: 100,
        clicks: 10,
        spend: 50,
        conversions: 3,
        revenue: 200,
        reach: 90,
        engagement: 0,
        users: 0,
        sessions: 0,
        engagementRate: null,
        position: null,
        ctr: 10,
        cpc: 5,
        roas: 4,
        cpa: 16.67,
      },
      variation: null,
    },
  ],
  performanceCards: [],
  lastUpdatedAt: '2026-09-27T12:00:00.000Z',
};

function withPermission(hasPermissionResult: boolean) {
  mockedUseAuth.mockReturnValue({ hasPermission: jest.fn().mockReturnValue(hasPermissionResult) });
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

describe('useMarketingDashboard (M3)', () => {
  it('sin permiso marketing.read: no dispara la request, canRead=false', async () => {
    withPermission(false);
    const { result } = renderHook(() => useMarketingDashboard(), { wrapper: createWrapper() });

    expect(result.current.canRead).toBe(false);
    expect(result.current.isLoading).toBe(false);
    expect(mockedGetDashboard).not.toHaveBeenCalled();
  });

  it('con permiso: loading -> success con datos reales', async () => {
    withPermission(true);
    mockedGetDashboard.mockResolvedValue(SAMPLE);

    const { result } = renderHook(() => useMarketingDashboard(30), { wrapper: createWrapper() });

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(SAMPLE);
    expect(mockedGetDashboard).toHaveBeenCalledWith(30);
  });

  it('error de red/servidor: isError=true, data queda undefined', async () => {
    withPermission(true);
    mockedGetDashboard.mockRejectedValue(new Error('network down'));

    const { result } = renderHook(() => useMarketingDashboard(), { wrapper: createWrapper() });

    // Un error genérico (no 401/403) SÍ permite un reintento (ver `retry`
    // del hook) con el backoff por defecto de TanStack Query (~1s) -- el
    // timeout default de `waitFor` (1000ms) queda justo en el límite.
    await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 3000 });
    expect(result.current.data).toBeUndefined();
    expect(mockedGetDashboard).toHaveBeenCalledTimes(2);
  }, 10000);

  it('401/403: no reintenta (son errores de autorización, no transitorios)', async () => {
    withPermission(true);
    mockedGetDashboard.mockRejectedValue(new ApiError('No autorizado', 401, null));

    const { result } = renderHook(() => useMarketingDashboard(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
    // Un solo intento: la queryFn se llama una vez, nunca reintenta un 401.
    expect(mockedGetDashboard).toHaveBeenCalledTimes(1);
  });

  it('no dispara requests duplicados en un segundo render con la misma queryKey (respeta staleTime)', async () => {
    withPermission(true);
    mockedGetDashboard.mockResolvedValue(SAMPLE);

    const wrapper = createWrapper();
    const { result, rerender } = renderHook(() => useMarketingDashboard(30), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    rerender({});
    rerender({});

    expect(mockedGetDashboard).toHaveBeenCalledTimes(1);
  });
});
