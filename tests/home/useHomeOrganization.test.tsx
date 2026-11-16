import type { PropsWithChildren } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';

jest.mock('@/api/endpoints/organizations', () => ({
  getOrganization: jest.fn(),
}));

jest.mock('@/auth/AuthContext', () => ({
  useAuth: jest.fn(),
}));

import { getOrganization } from '@/api/endpoints/organizations';
import { useAuth } from '@/auth/AuthContext';
import { useHomeOrganization } from '@/features/home/useHomeOrganization';

const mockedGetOrganization = getOrganization as jest.Mock;
const mockedUseAuth = useAuth as jest.Mock;

function withAuth(hasPermissionResult: boolean, user: { organizationId: string } | null = { organizationId: 'org-1' }) {
  mockedUseAuth.mockReturnValue({ user, hasPermission: jest.fn().mockReturnValue(hasPermissionResult) });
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

describe('useHomeOrganization (M4)', () => {
  it('sin permiso organizations.read: no dispara la request', () => {
    withAuth(false);
    const { result } = renderHook(() => useHomeOrganization(), { wrapper: createWrapper() });

    expect(result.current.canRead).toBe(false);
    expect(mockedGetOrganization).not.toHaveBeenCalled();
  });

  it('con permiso: pide la organizacion real del usuario autenticado', async () => {
    withAuth(true);
    mockedGetOrganization.mockResolvedValue({ id: 'org-1', name: 'Muebles HVM' });

    const { result } = renderHook(() => useHomeOrganization(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ id: 'org-1', name: 'Muebles HVM' });
    expect(mockedGetOrganization).toHaveBeenCalledWith('org-1');
  });
});
