import { clearSession } from './session';

describe('clearSession', () => {
  afterEach(() => localStorage.clear());

  it('removes only the login session and keeps the shop data', () => {
    localStorage.setItem('accessToken', 'a');
    localStorage.setItem('refreshToken', 'r');
    localStorage.setItem('userRole', 'ADMIN');
    localStorage.setItem('offlineOrders', '[1]');
    localStorage.setItem('rejectedOfflineOrders', '[2]');
    localStorage.setItem('mega-supply-theme', 'dark');

    clearSession();

    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('userRole')).toBeNull();
    expect(localStorage.getItem('offlineOrders')).toBe('[1]');
    expect(localStorage.getItem('rejectedOfflineOrders')).toBe('[2]');
    expect(localStorage.getItem('mega-supply-theme')).toBe('dark');
  });
});
