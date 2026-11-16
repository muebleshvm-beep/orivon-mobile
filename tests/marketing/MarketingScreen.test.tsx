import { fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('@/features/marketing/useMarketingDashboard', () => ({
  useMarketingDashboard: jest.fn(),
}));

import { useMarketingDashboard } from '@/features/marketing/useMarketingDashboard';
import { AppThemeProvider } from '@/theme';
import MarketingScreen from '@/app/(tabs)/marketing';

const mockedUseDashboard = useMarketingDashboard as jest.Mock;

function renderScreen() {
  return render(
    <AppThemeProvider>
      <MarketingScreen />
    </AppThemeProvider>,
  );
}

afterEach(() => {
  jest.clearAllMocks();
});

describe('MarketingScreen (UI mínima de validación, M3)', () => {
  it('sin permiso: muestra el estado de acceso denegado, no el de loading/error', () => {
    mockedUseDashboard.mockReturnValue({ canRead: false, isLoading: false, isError: false, data: undefined, refetch: jest.fn() });
    renderScreen();
    expect(screen.getByTestId('marketing-no-access')).toBeTruthy();
  });

  it('loading: muestra el indicador, sin datos falsos', () => {
    mockedUseDashboard.mockReturnValue({ canRead: true, isLoading: true, isError: false, data: undefined, refetch: jest.fn() });
    renderScreen();
    expect(screen.getByTestId('marketing-loading')).toBeTruthy();
  });

  it('error: mensaje simple + botón Reintentar que llama a refetch', () => {
    const refetch = jest.fn();
    mockedUseDashboard.mockReturnValue({ canRead: true, isLoading: false, isError: true, data: undefined, refetch });
    renderScreen();

    expect(screen.getByTestId('marketing-error').props.children).toBe('No pudimos cargar Marketing.');
    fireEvent.press(screen.getByTestId('marketing-retry'));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('empty: kpiCards vacío muestra el estado vacío, no fabrica datos', () => {
    mockedUseDashboard.mockReturnValue({
      canRead: true,
      isLoading: false,
      isError: false,
      data: { periodDays: 30, kpiCards: [], performanceCards: [], lastUpdatedAt: null },
      refetch: jest.fn(),
    });
    renderScreen();
    expect(screen.getByTestId('marketing-empty')).toBeTruthy();
  });

  it('success: muestra tarjetas reales; un proveedor no conectado dice "No conectado", nunca un 0 fabricado', () => {
    mockedUseDashboard.mockReturnValue({
      canRead: true,
      isLoading: false,
      isError: false,
      data: {
        periodDays: 30,
        kpiCards: [
          {
            key: 'google_ads',
            label: 'Google Ads',
            provider: 'GOOGLE_ADS',
            status: 'CONECTADO',
            connected: true,
            lastSync: '2026-09-27T12:00:00.000Z',
            metrics: { conversions: 7 } as any,
            variation: null,
          },
          {
            key: 'meta',
            label: 'Meta Ads',
            provider: 'META',
            status: 'SIN_CONFIGURAR',
            connected: false,
            lastSync: null,
            metrics: null,
            variation: null,
          },
        ],
        performanceCards: [],
        lastUpdatedAt: '2026-09-27T12:00:00.000Z',
      },
      refetch: jest.fn(),
    });
    renderScreen();

    expect(screen.getByTestId('marketing-card-google_ads')).toBeTruthy();
    expect(screen.getByTestId('marketing-card-meta')).toBeTruthy();
    expect(screen.getByText('No conectado')).toBeTruthy();
    expect(screen.getByText('Conversiones: 7')).toBeTruthy();
    expect(screen.getByTestId('marketing-last-updated')).toBeTruthy();
  });
});
