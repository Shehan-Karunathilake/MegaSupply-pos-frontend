import { Routes } from '@angular/router';
import { PosShell } from './layout/pos-shell';
import { Login } from './pages/login/login';
import { Dashboard } from './pages/dashboard/dashboard';
import { Category } from './pages/inventory/category/category';
import { MobilePhoneComponent } from './pages/inventory/mobile-phone/mobile-phone';
import { AccessoryComponent } from './pages/inventory/accessory/accessory';
import { RepairJobComponent } from './pages/repairs/repair-job/repair-job';
import { BillingComponent } from './pages/billing/billing';
import { OrderHistoryComponent } from './pages/order-history/order-history';
import { TrackRepairComponent } from './pages/repairs/track-repair/track-repair';
import { ReturnComponent } from './pages/return/return';
import { authGuard } from './guards/auth.guard';
import { OfflineReviewComponent } from './pages/offline-review/offline-review';
import { CustomersComponent } from './pages/customers/customers';
import { adminGuard } from './guards/admin.guard';
import { ReportsComponent } from './pages/reports/reports';
import { ReturnHistoryComponent } from './pages/return-history/return-history';

export const routes: Routes = [
  // Public pages
  { path: 'login', component: Login },
  { path: 'track/:trackingCode', component: TrackRepairComponent },

  { path: '', redirectTo: '/login', pathMatch: 'full' },

  // Protected pages share the POS workspace shell.
  { path: '', component: PosShell, canActivate: [authGuard], children: [
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },
  { path: 'inventory/categories', component: Category, canActivate: [authGuard] },
  { path: 'inventory/mobile-phones', component: MobilePhoneComponent, canActivate: [authGuard] },
  { path: 'inventory/accessories', component: AccessoryComponent, canActivate: [authGuard] },
  { path: 'repairs', component: RepairJobComponent, canActivate: [authGuard] },
  { path: 'billing', component: BillingComponent, canActivate: [authGuard] },
  { path: 'order-history', component: OrderHistoryComponent, canActivate: [authGuard] },
  { path: 'returns', component: ReturnComponent, canActivate: [adminGuard] },
  { path: 'offline-review', component: OfflineReviewComponent, canActivate: [authGuard] },
  { path: 'customers', component: CustomersComponent, canActivate: [authGuard] },
  { path: 'reports', component: ReportsComponent, canActivate: [adminGuard] },
  { path: 'return-history', component: ReturnHistoryComponent, canActivate: [adminGuard] },

  ] },

  { path: '**', redirectTo: '/login' },
];
