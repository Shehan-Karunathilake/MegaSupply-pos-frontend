import { Component, inject, signal, DestroyRef } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { OfflineOrderSync } from '../services/offline-order-sync';
import { AuthService } from '../services/auth';
import { clearSession } from '../services/session';

type NavItem = { label: string; path: string; icon: string; admin?: boolean };
@Component({
  selector: 'app-pos-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './pos-shell.html', styleUrl: './pos-shell.css',
})
export class PosShell {
  private router = inject(Router);
  private auth = inject(AuthService);
  private destroyRef = inject(DestroyRef);
  readonly role = localStorage.getItem('userRole');
  readonly isAdmin = this.role === 'ADMIN';
  readonly dark = signal(document.body.getAttribute('data-theme') === 'dark');
  readonly mobileOpen = signal(false);
  readonly url = signal(this.router.url);
  readonly groups: {label: string; items: NavItem[]}[] = [
    {label:'WORKSPACE', items:[{label:'Dashboard',path:'/dashboard',icon:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'}, {label:'Billing / POS',path:'/billing',icon:'M3 3h2l3 13h11l3-9H6 M9 21h.01 M19 21h.01'}, {label:'Order history',path:'/order-history',icon:'M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6'}, {label:'Offline review',path:'/offline-review',icon:'M3 12h18v8H3z M12 3v12 M8 11l4 4 4-4'}]},
    {label:'INVENTORY', items:[{label:'Categories',path:'/inventory/categories',icon:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'}, {label:'Mobile phones',path:'/inventory/mobile-phones',icon:'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M11 18h2'}, {label:'Accessories',path:'/inventory/accessories',icon:'M3 3h8l10 10-8 8L3 11z M7 7h.01'}]},
    {label:'OPERATIONS', items:[{label:'Repairs',path:'/repairs',icon:'M14 6l4 4 4-4a7 7 0 0 1-9 9l-7 7-4-4 7-7a7 7 0 0 1 9-9z'}, {label:'Customers',path:'/customers',icon:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-2a8 8 0 0 1 16 0v2'}]},
    {label:'MANAGEMENT', items:[{label:'Process returns',path:'/returns',icon:'M9 10H3V4 M3 10l5-5a9 9 0 1 1-2 13',admin:true},{label:'Return history',path:'/return-history',icon:'M4 4v6h6 M4 10a9 9 0 1 1 2 9 M12 7v5l3 2',admin:true},{label:'Reports',path:'/reports',icon:'M4 20V10h4v10 M10 20V4h4v16 M16 20v-7h4v7 M2 20h20',admin:true}]},
  ];
  constructor() {
    // Keep one queue worker alive when the cashier moves between signed-in pages.
    inject(OfflineOrderSync).completed$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    this.router.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(event => {
      if (event instanceof NavigationEnd) {
        this.url.set(event.urlAfterRedirects);
        this.mobileOpen.set(false);
      }
    });
  }
  get pageTitle(): string { return this.groups.flatMap(group => group.items).find(item => this.url().split(/[?#]/)[0] === item.path)?.label ?? 'Workspace'; }
  toggleTheme(): void { this.dark.update(value => !value); const theme = this.dark() ? 'dark' : 'light'; document.body.setAttribute('data-theme',theme); document.body.setAttribute('data-bs-theme',theme); localStorage.setItem('mega-supply-theme',theme); }
  logout(): void { const refreshToken = localStorage.getItem('refreshToken'); if (refreshToken) this.auth.logout({refreshToken}).subscribe({error:()=>{}}); clearSession(); void this.router.navigate(['/login']); }
}
