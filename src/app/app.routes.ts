import { Routes } from '@angular/router';
import { Login } from './pages/login/login'; // 💡 Changed to match the exact exported class name
import { Dashboard } from './pages/dashboard/dashboard';
import { Category } from './pages/inventory/category/category';
import { MobilePhoneComponent } from './pages/inventory/mobile-phone/mobile-phone';
import { AccessoryComponent } from './pages/inventory/accessory/accessory';
import { RepairJobComponent } from './pages/repairs/repair-job/repair-job';
import { BillingComponent } from './pages/billing/billing';
import { OrderHistoryComponent } from './pages/order-history/order-history';

/**
 * Global application routing configuration.
 * Defines navigation paths and their corresponding components.
 */
export const routes: Routes = [
  // Route for the authentication portal
  { path: 'login', component: Login }, // 💡 Updated the component reference here as well

  // 💡 The new route for the dashboard
  { path: 'dashboard', component: Dashboard },

  // 💡 Added new route for the Inventory Category management page
  { path: 'inventory/categories', component: Category },

  // Default route redirects users directly to the login page
  { path: '', redirectTo: '/login', pathMatch: 'full' },

  { path: 'inventory/mobile-phones', component: MobilePhoneComponent },

  { path: 'inventory/accessories', component: AccessoryComponent },

  { path: 'repairs', component: RepairJobComponent },

  { path: 'billing', component: BillingComponent },

  { path: 'order-history', component: OrderHistoryComponent },
];
