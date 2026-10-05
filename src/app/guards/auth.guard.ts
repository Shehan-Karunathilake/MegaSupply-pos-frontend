import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

/**
 * Doorkeeper: allows entry only if the user has logged in (has an access token).
 */
export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  const token = localStorage.getItem('accessToken');

  if (token) {
    return true; // ticket තියෙනවා, ඇතුල් වෙන්න
  }
  return router.createUrlTree(['/login']); // ticket නෑ, login එකට යන්න
};
