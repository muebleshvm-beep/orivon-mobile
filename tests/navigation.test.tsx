import { within } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { renderRouter, screen } from 'expo-router/testing-library';

/**
 * Monta el árbol de rutas real de `src/app` (Expo Router auto-detecta esta
 * carpeta como raíz por la convención "src app dir"). Desde M2, el acceso a
 * las tabs depende de `isAuthenticated` (ver `src/app/_layout.tsx`,
 * `Stack.Protected`) -- estos tests mockean `authApi`/SecureStore para
 * ejercitar ambos caminos reales, nunca contra el backend.
 */
jest.mock('@/auth/authApi', () => ({
  login: jest.fn(),
  refresh: jest.fn(),
  logout: jest.fn(),
  fetchMe: jest.fn(),
}));

// Desde M3, /marketing hace una request de negocio real (`GET
// /marketing/dashboard`) en vez de mostrar un placeholder estático -- se
// mockea a nivel de `endpoints/marketing.ts` (no de `fetch`/expo-constants)
// para que este test de ROUTING no dependa de la infraestructura HTTP real,
// que ya está cubierta a fondo en `tests/marketing/*`.
jest.mock('@/api/endpoints/marketing', () => ({
  getMarketingDashboard: jest.fn(),
}));

import * as authApi from '@/auth/authApi';
import { getMarketingDashboard } from '@/api/endpoints/marketing';
import { refreshCoordinator } from '@/auth/refreshCoordinator';

const mockedAuthApi = authApi as jest.Mocked<typeof authApi>;
const mockedGetMarketingDashboard = getMarketingDashboard as jest.Mock;

function mockAuthenticatedSession() {
  jest.spyOn(SecureStore, 'getItemAsync').mockResolvedValue('stored-refresh-token');
  mockedAuthApi.refresh.mockResolvedValue({
    access_token: 'access-1',
    refresh_token: 'refresh-2',
    expires_in: 900,
  });
  mockedAuthApi.fetchMe.mockResolvedValue({
    id: 'user-1',
    email: 'demo@orivon.cl',
    organizationId: 'org-1',
    roles: ['Viewer'],
    permissions: ['marketing.read'],
  });
  mockedGetMarketingDashboard.mockResolvedValue({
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
          impressions: 0,
          clicks: 0,
          spend: 0,
          conversions: 0,
          revenue: 0,
          reach: 0,
          engagement: 0,
          users: 0,
          sessions: 0,
          engagementRate: null,
          position: null,
          ctr: 0,
          cpc: 0,
          roas: 0,
          cpa: 0,
        },
        variation: null,
      },
    ],
    performanceCards: [],
    lastUpdatedAt: '2026-09-27T12:00:00.000Z',
  });
}

function mockUnauthenticatedSession() {
  jest.spyOn(SecureStore, 'getItemAsync').mockResolvedValue(null);
}

afterEach(() => {
  jest.restoreAllMocks();
  // Cada bootstrap autenticado programa un refresh proactivo real (900s) en
  // el coordinator singleton -- si no se detiene, el proceso de Jest queda
  // con timers abiertos entre archivos de test.
  refreshCoordinator.stop();
});

describe('navegación sin sesión (M2)', () => {
  it('sin sesión, / muestra login', async () => {
    mockUnauthenticatedSession();
    renderRouter('src/app', { initialUrl: '/' });

    expect(await screen.findByTestId('screen-login')).toBeTruthy();
  });

  it('sin sesión, navegar directo a una tab también termina en login (no hay forma de esquivar la guarda)', async () => {
    mockUnauthenticatedSession();
    renderRouter('src/app', { initialUrl: '/marketing' });

    expect(await screen.findByTestId('screen-login')).toBeTruthy();
    expect(screen.queryByTestId('screen-marketing')).toBeNull();
  });
});

describe('navegación de tabs con sesión activa (M1 + M2)', () => {
  it('arranca en Inicio', async () => {
    mockAuthenticatedSession();
    renderRouter('src/app', { initialUrl: '/' });

    expect(await screen.findByTestId('screen-inicio')).toBeTruthy();
  });

  // Marketing quedó fuera de esta tabla desde M3: ya no es un placeholder
  // estático, así que su contenido no se valida acá (ver el test dedicado
  // debajo, y la cobertura completa de datos/estados en tests/marketing/*)
  // -- este bloque solo cubre las tabs que siguen siendo placeholders de M1.
  it.each([
    ['/mensajes', 'screen-mensajes', 'Mensajes'],
    ['/crm', 'screen-crm', 'CRM'],
    ['/operacion', 'screen-operacion', 'Operación'],
    ['/mas', 'screen-mas', 'Más / Configuración'],
  ])('navega a %s y muestra la pantalla correspondiente', async (url: string, testId: string, label: string) => {
    mockAuthenticatedSession();
    renderRouter('src/app', { initialUrl: url });

    const activeScreen = await screen.findByTestId(testId);
    expect(activeScreen).toBeTruthy();
    // Scoped a la pantalla activa: el tab bar también renderiza el mismo
    // texto como label del tab, así que un getByText global es ambiguo.
    expect(within(activeScreen).getByText(label)).toBeTruthy();
  });

  it('navega a /marketing y muestra la pantalla real de Marketing (M3) -- estados/datos cubiertos en tests/marketing/*', async () => {
    mockAuthenticatedSession();
    renderRouter('src/app', { initialUrl: '/marketing' });

    // La pantalla pasa por loading -> success (distintas subestructuras),
    // lo que remonta el `View` con `testID="screen-marketing"` -- esperar
    // primero a un nodo del estado FINAL antes de capturar el contenedor
    // evita usar una referencia obsoleta de un render intermedio.
    await screen.findByTestId('marketing-card-google_ads');
    const activeScreen = screen.getByTestId('screen-marketing');
    expect(within(activeScreen).getByText('Marketing')).toBeTruthy();
  });

  it('con sesión activa, /login ya no es alcanzable -- redirige al área autenticada', async () => {
    mockAuthenticatedSession();
    renderRouter('src/app', { initialUrl: '/login' });

    expect(await screen.findByTestId('screen-inicio')).toBeTruthy();
    expect(screen.queryByTestId('screen-login')).toBeNull();
  });
});
