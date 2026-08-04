import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Dashboard } from './pages/dashboard/dashboard';
import { Category } from './pages/inventory/category/category';
import { MobilePhoneComponent } from './pages/inventory/mobile-phone/mobile-phone';
import { AccessoryComponent } from './pages/inventory/accessory/accessory';
import { RepairJobComponent } from './pages/repairs/repair-job/repair-job';
import { BillingComponent } from './pages/billing/billing';
import { OrderHistoryComponent } from './pages/order-history/order-history';

// Importing the newly created Return component for the refund process
import { ReturnComponent } from './pages/return/return';

// Importing the public tracking component to render the customer-facing UI
import { TrackRepairComponent } from './pages/repairs/track-repair/track-repair';

/**
 * Global application routing configuration for the POS frontend.
 * Defines secure navigation paths for authenticated staff and public accessibility routes for customers.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
export const routes: Routes = [
  // Authentication Portal
  { path: 'login', component: Login },

  // Dashboard & Analytics (Protected)
  { path: 'dashboard', component: Dashboard },

  // Inventory Management Routes (Protected)
  { path: 'inventory/categories', component: Category },
  { path: 'inventory/mobile-phones', component: MobilePhoneComponent },
  { path: 'inventory/accessories', component: AccessoryComponent },

  // Core POS, Repair & Financial Operations (Protected)
  { path: 'repairs', component: RepairJobComponent },
  { path: 'billing', component: BillingComponent },
  { path: 'order-history', component: OrderHistoryComponent },

  // 💡 NEW: Dedicated route for processing returns and financial refunds
  { path: 'returns', component: ReturnComponent },

  // Public Customer Route: Repair Tracking via QR code UUID.
  // The ':trackingCode' acts as a dynamic URL parameter extracted by the TrackRepairComponent.
  { path: 'track/:trackingCode', component: TrackRepairComponent },

  // Fallback route: Redirects unauthorized or unrecognized paths directly to the login portal
  { path: '', redirectTo: '/login', pathMatch: 'full' },
];
