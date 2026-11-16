import { tokenStore } from '@/auth/tokenStore';

describe('tokenStore', () => {
  afterEach(() => tokenStore.setAccessToken(null));

  it('guarda y devuelve el access token en memoria', () => {
    expect(tokenStore.getAccessToken()).toBeNull();
    tokenStore.setAccessToken('abc');
    expect(tokenStore.getAccessToken()).toBe('abc');
  });

  it('se puede limpiar explícitamente', () => {
    tokenStore.setAccessToken('abc');
    tokenStore.setAccessToken(null);
    expect(tokenStore.getAccessToken()).toBeNull();
  });
});
