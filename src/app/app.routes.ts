import { Routes } from '@angular/router';
import { Login } from './pages/login/login'; // 💡 Changed to match the exact exported class name
import { Dashboard } from './pages/dashboard/dashboard';

/**
 * Global application routing configuration.
 * Defines navigation paths and their corresponding components.
 */
export const routes: Routes = [
  // Route for the authentication portal
  { path: 'login', component: Login }, // 💡 Updated the component reference here as well

  // 💡 The new route for the dashboard
  { path: 'dashboard', component: Dashboard },

  // Default route redirects users directly to the login page
  { path: '', redirectTo: '/login', pathMatch: 'full' },
];
