import type { PropsWithChildren } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';

jest.mock('@/api/endpoints/whatsapp', () => ({
  getWhatsAppPendingCount: jest.fn(),
}));

jest.mock('@/auth/AuthContext', () => ({
  useAuth: jest.fn(),
}));

import { getWhatsAppPendingCount } from '@/api/endpoints/whatsapp';
import { useAuth } from '@/auth/AuthContext';
import { useHomeAttention } from '@/features/home/useHomeAttention';

const mockedGetPending = getWhatsAppPendingCount as jest.Mock;
const mockedUseAuth = useAuth as jest.Mock;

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

describe('useHomeAttention (M4)', () => {
  it('sin permiso marketing.read: no dispara la request', () => {
    withPermission(false);
    const { result } = renderHook(() => useHomeAttention(), { wrapper: createWrapper() });

    expect(result.current.canRead).toBe(false);
    expect(mockedGetPending).not.toHaveBeenCalled();
  });

  it('con pendientes: count real mayor a 0', async () => {
    withPermission(true);
    mockedGetPending.mockResolvedValue({ count: 3 });

    const { result } = renderHook(() => useHomeAttention(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ count: 3 });
  });

  it('sin pendientes: count real es 0 (no se inventa)', async () => {
    withPermission(true);
    mockedGetPending.mockResolvedValue({ count: 0 });

    const { result } = renderHook(() => useHomeAttention(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ count: 0 });
  });
});
