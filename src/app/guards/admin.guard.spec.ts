import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { adminGuard } from './admin.guard';

describe('adminGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  afterEach(() => localStorage.clear());

  const run = (): string =>
    String(TestBed.runInInjectionContext(() => adminGuard({} as any, {} as any)));

  it('sends visitors who are not logged in to the login page', () => {
    expect(run()).toBe('/login');
  });

  it('sends cashiers back to the dashboard', () => {
    localStorage.setItem('accessToken', 'token');
    localStorage.setItem('userRole', 'CASHIER');

    expect(run()).toBe('/dashboard');
  });

  it('lets administrators in', () => {
    localStorage.setItem('accessToken', 'token');
    localStorage.setItem('userRole', 'ADMIN');

    expect(run()).toBe('true');
  });
});
