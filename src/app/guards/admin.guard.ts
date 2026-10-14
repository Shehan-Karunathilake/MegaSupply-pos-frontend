import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

/**
 * Lets only administrators open a page.
 *  - Not logged in      -> the login page
 *  - Logged in, cashier -> back to the dashboard
 *
 * This only hides pages in the browser. The server checks the role again for every request.
 */
export const adminGuard: CanActivateFn = () => {
  const router = inject(Router);

  if (!localStorage.getItem('accessToken')) {
    return router.createUrlTree(['/login']);
  }
  return localStorage.getItem('userRole') === 'ADMIN' ? true : router.createUrlTree(['/dashboard']);
};
