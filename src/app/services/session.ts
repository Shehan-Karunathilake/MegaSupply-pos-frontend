/** The browser-storage keys that belong to a login session. */
export const SESSION_KEYS = ['accessToken', 'refreshToken', 'userRole'];

/**
 * Removes ONLY the login session from the browser storage.
 *
 * The offline order queue, the refused orders, held bills and the theme are deliberately kept:
 * they are the shop's data, not the user's session, and localStorage.clear() would destroy them
 * (for example orders that were taken offline and have not been sent to the server yet).
 */
export function clearSession(): void {
  SESSION_KEYS.forEach((key) => localStorage.removeItem(key));
}
