import * as SecureStore from 'expo-secure-store';

import { secureStorage } from '@/auth/secureStorage';

afterEach(() => jest.restoreAllMocks());

describe('secureStorage', () => {
  it('getRefreshToken lee la key correcta de SecureStore', async () => {
    const spy = jest.spyOn(SecureStore, 'getItemAsync').mockResolvedValue('stored-value');

    const value = await secureStorage.getRefreshToken();

    expect(value).toBe('stored-value');
    expect(spy).toHaveBeenCalledWith('orivon.auth.refreshToken');
  });

  it('setRefreshToken persiste bajo la misma key', async () => {
    const spy = jest.spyOn(SecureStore, 'setItemAsync').mockResolvedValue();

    await secureStorage.setRefreshToken('new-token');

    expect(spy).toHaveBeenCalledWith('orivon.auth.refreshToken', 'new-token');
  });

  it('deleteRefreshToken elimina la key', async () => {
    const spy = jest.spyOn(SecureStore, 'deleteItemAsync').mockResolvedValue();

    await secureStorage.deleteRefreshToken();

    expect(spy).toHaveBeenCalledWith('orivon.auth.refreshToken');
  });

  it('no expone ningún método de access token (M2: el access token nunca toca SecureStore)', () => {
    expect((secureStorage as unknown as Record<string, unknown>).getAccessToken).toBeUndefined();
    expect((secureStorage as unknown as Record<string, unknown>).setAccessToken).toBeUndefined();
  });
});
