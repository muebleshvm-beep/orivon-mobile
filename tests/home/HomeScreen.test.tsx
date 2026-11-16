import { RefreshControl as RNRefreshControl } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('@/features/home/useHomeOrganization', () => ({
  useHomeOrganization: jest.fn(),
}));
jest.mock('@/features/home/useHomeAttention', () => ({
  useHomeAttention: jest.fn(),
}));
jest.mock('@/features/home/useHomeSales', () => ({
  useHomeSales: jest.fn(),
}));
jest.mock('@/features/marketing/useMarketingDashboard', () => ({
  useMarketingDashboard: jest.fn(),
}));
jest.mock('@/auth/AuthContext', () => ({
  useAuth: jest.fn(),
}));

import { useHomeOrganization } from '@/features/home/useHomeOrganization';
import { useHomeAttention } from '@/features/home/useHomeAttention';
import { useHomeSales } from '@/features/home/useHomeSales';
import { useMarketingDashboard } from '@/features/marketing/useMarketingDashboard';
import { useAuth } from '@/auth/AuthContext';
import { AppThemeProvider } from '@/theme';
import InicioScreen from '@/app/(tabs)/index';

const mockedOrg = useHomeOrganization as jest.Mock;
const mockedAttention = useHomeAttention as jest.Mock;
const mockedSales = useHomeSales as jest.Mock;
const mockedMarketing = useMarketingDashboard as jest.Mock;
const mockedUseAuth = useAuth as jest.Mock;

function baseMocks(overrides: Record<string, any> = {}) {
  const o = overrides;
  mockedUseAuth.mockReturnValue({ user: { email: 'demo@orivon.cl' } });
  mockedOrg.mockReturnValue(Object.assign({
    canRead: true,
    isFetching: false,
    data: { id: 'org-1', name: 'Muebles HVM' },
    refetch: jest.fn(),
  }, o.org));
  mockedAttention.mockReturnValue(Object.assign({
    canRead: true,
    isLoading: false,
    isError: false,
    isFetching: false,
    data: { count: 0 },
    refetch: jest.fn(),
  }, o.attention));
  mockedSales.mockReturnValue(Object.assign({
    canRead: true,
    isLoading: false,
    isError: false,
    isFetching: false,
    hasNoSite: false,
    data: {
      hoy: { ventas: 150000, pedidos: 3, ticketPromedio: 50000 },
      semana: { ventas: 900000, pedidos: 12, variacionVsPeriodoAnterior: 8.5 },
      mes: { ventas: 3000000, pedidos: 40 },
      porEstado: {},
    },
    refetch: jest.fn(),
  }, o.sales));
  mockedMarketing.mockReturnValue(Object.assign({
    canRead: true,
    isLoading: false,
    isError: false,
    isFetching: false,
    data: {
      periodDays: 30,
      kpiCards: [
        { key: 'google_ads', label: 'Google Ads', provider: 'GOOGLE_ADS', status: 'CONECTADO', connected: true, lastSync: null, metrics: null, variation: null },
      ],
      performanceCards: [],
      lastUpdatedAt: '2026-09-27T12:00:00.000Z',
    },
    refetch: jest.fn(),
  }, o.marketing));
}

function renderScreen() {
  return render(
    <AppThemeProvider>
      <InicioScreen />
    </AppThemeProvider>,
  );
}

afterEach(() => {
  jest.clearAllMocks();
});

describe('InicioScreen (M4)', () => {
  it('saluda con el usuario real y muestra la organizacion real', () => {
    baseMocks();
    renderScreen();

    expect(screen.getByTestId('home-greeting').props.children.join('')).toContain('demo@orivon.cl');
    expect(screen.getByTestId('home-organization').props.children).toBe('Muebles HVM');
  });

  it('sin pendientes: Todo al dia', () => {
    baseMocks();
    renderScreen();
    expect(screen.getByTestId('home-attention-empty')).toBeTruthy();
  });

  it('con pendientes reales: muestra el conteo, nunca inventado', () => {
    baseMocks({ attention: { data: { count: 5 } } });
    renderScreen();
    expect(screen.getByTestId('home-attention-count').props.children).toContain('5');
  });

  it('Ventas: loading no muestra numeros falsos', () => {
    baseMocks({ sales: { isLoading: true, data: undefined } });
    renderScreen();
    expect(screen.getByTestId('home-sales-loading')).toBeTruthy();
    expect(screen.queryByTestId('home-kpi-ventas-hoy')).toBeNull();
  });

  it('Ventas: error muestra mensaje mas Reintentar que llama refetch', () => {
    const refetch = jest.fn();
    baseMocks({ sales: { isError: true, data: undefined, refetch } });
    renderScreen();

    fireEvent.press(screen.getByTestId('home-sales-retry'));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('Ventas: sin sitio conectado muestra empty, no cero fabricado', () => {
    baseMocks({ sales: { hasNoSite: true, data: undefined } });
    renderScreen();
    expect(screen.getByTestId('home-sales-empty')).toBeTruthy();
  });

  it('Ventas: variacion null no se muestra (nunca se inventa 0%)', () => {
    baseMocks({
      sales: {
        data: {
          hoy: { ventas: 100, pedidos: 1, ticketPromedio: 100 },
          semana: { ventas: 100, pedidos: 1, variacionVsPeriodoAnterior: null },
          mes: { ventas: 100, pedidos: 1 },
          porEstado: {},
        },
      },
    });
    renderScreen();
    expect(screen.queryByText(/vs. semana anterior/)).toBeNull();
  });

  it('Marketing: resumen compacto con canales reales, boton Ver Marketing navega', () => {
    baseMocks();
    renderScreen();

    expect(screen.getByText('1 de 1 canales conectados')).toBeTruthy();
    fireEvent.press(screen.getByTestId('home-marketing-section-action'));
    expect(mockPush).toHaveBeenCalledWith('/marketing');
  });

  it('sin marketing.read: no muestra la seccion ni pide datos', () => {
    baseMocks({ marketing: { canRead: false } });
    renderScreen();
    expect(screen.queryByTestId('home-marketing-section')).toBeNull();
  });

  it('sin sales.read: no muestra la seccion de Ventas', () => {
    baseMocks({ sales: { canRead: false } });
    renderScreen();
    expect(screen.queryByTestId('home-sales-section')).toBeNull();
  });

  it('accesos rapidos navegan a las rutas reales de cada tab', () => {
    baseMocks();
    renderScreen();

    fireEvent.press(screen.getByTestId('home-quickaction-mensajes'));
    expect(mockPush).toHaveBeenCalledWith('/mensajes');
    fireEvent.press(screen.getByTestId('home-quickaction-crm'));
    expect(mockPush).toHaveBeenCalledWith('/crm');
    fireEvent.press(screen.getByTestId('home-quickaction-operacion'));
    expect(mockPush).toHaveBeenCalledWith('/operacion');
  });

  it('pull-to-refresh refresca todas las secciones con permiso', () => {
    const refetchOrg = jest.fn();
    const refetchAttention = jest.fn();
    const refetchSales = jest.fn();
    const refetchMarketing = jest.fn();
    baseMocks({
      org: { refetch: refetchOrg },
      attention: { refetch: refetchAttention },
      sales: { refetch: refetchSales },
      marketing: { refetch: refetchMarketing },
    });
    renderScreen();

    screen.UNSAFE_getByType(RNRefreshControl).props.onRefresh();

    expect(refetchOrg).toHaveBeenCalledTimes(1);
    expect(refetchAttention).toHaveBeenCalledTimes(1);
    expect(refetchSales).toHaveBeenCalledTimes(1);
    expect(refetchMarketing).toHaveBeenCalledTimes(1);
  });

  it('pull-to-refresh no intenta refrescar secciones sin permiso', () => {
    const refetchMarketing = jest.fn();
    baseMocks({ marketing: { canRead: false, refetch: refetchMarketing } });
    renderScreen();

    screen.UNSAFE_getByType(RNRefreshControl).props.onRefresh();
    expect(refetchMarketing).not.toHaveBeenCalled();
  });
});
