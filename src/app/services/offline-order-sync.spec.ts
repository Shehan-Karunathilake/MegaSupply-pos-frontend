import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { PosShell } from '../layout/pos-shell';
import { BillingComponent } from '../pages/billing/billing';
import { OfflineReviewComponent } from '../pages/offline-review/offline-review';
import { NetworkService } from './network.service';
import { ToastService } from './toast.service';
import { OfflineOrderSync } from './offline-order-sync';

describe('Offline billing and reconnect', () => {
  let http: HttpTestingController;
  let online: BehaviorSubject<boolean>;
  let success: string[], warnings: string[], errors: string[];
  const sale = (id: string) => ({
    clientOrderId: id,
    timestamp: 17,
    customerId: 1,
    orderDetails: [{ phoneId: 2, orderQty: 1 }],
  });
  const pending = () => JSON.parse(localStorage.getItem('offlineOrders') || '[]');
  const rejected = () => JSON.parse(localStorage.getItem('rejectedOfflineOrders') || '[]');
  const seed = (...ids: string[]) =>
    localStorage.setItem('offlineOrders', JSON.stringify(ids.map(sale)));
  const checkout = () =>
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/order/place-order'));
  const report = () =>
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/rejected-orders'));
  const fail = (status: number) =>
    [{ message: 'Test refusal' }, { status, statusText: 'Test' }] as const;
  const refresh = () =>
    http
      .match((r) => r.method === 'GET' && r.url.endsWith('/get-all'))
      .forEach((r) => r.flush({ data: [] }));
  function openBilling() {
    const view = TestBed.createComponent(BillingComponent);
    view.detectChanges();
    refresh();
    return view;
  }

  beforeEach(async () => {
    localStorage.clear();
    online = new BehaviorSubject(false);
    success = [];
    warnings = [];
    errors = [];
    await TestBed.configureTestingModule({
      imports: [PosShell, BillingComponent, OfflineReviewComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: NetworkService,
          useValue: {
            isOnline$: online.asObservable(),
            get isOnline() {
              return online.value;
            },
          },
        },
        {
          provide: ToastService,
          useValue: {
            showSuccess: (text: string) => success.push(text),
            showError: (text: string) => errors.push(text),
            showWarning: (text: string) => warnings.push(text),
          },
        },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    refresh();
    http.verify();
    localStorage.clear();
  });

  it('submits once after six Billing visits and ignores overlapping triggers', () => {
    TestBed.createComponent(PosShell);
    for (let i = 0; i < 5; i++) openBilling().destroy();
    const last = openBilling();
    seed('one');
    online.next(true);
    online.next(true);
    last.destroy();
    openBilling();
    const request = checkout();
    expect(request.request.body.clientOrderId).toBe('one');
    request.flush({ code: 201 });
    expect(pending()).toEqual([]);
    expect(success.length).toBe(1);
  });

  it('syncs away from Billing while the shell is active and stops on shell destruction', () => {
    const shell = TestBed.createComponent(PosShell);
    openBilling().destroy();
    seed('one');
    online.next(true);
    checkout().flush({ code: 201 });
    shell.destroy();
    online.next(false);
    seed('two');
    online.next(true);
    expect(pending()).toEqual([sale('two')]);
  });

  it('processes entries serially by ID, even with equal timestamps and a later append', () => {
    seed('one', 'two');
    openBilling();
    online.next(true);
    const first = checkout();
    expect(first.request.body.clientOrderId).toBe('one');
    TestBed.inject(OfflineOrderSync).enqueue(sale('three'));
    first.flush({ code: 201 });
    expect(pending()).toEqual([sale('two'), sale('three')]);
    checkout().flush(...fail(503));
    expect(pending()).toEqual([sale('two'), sale('three')]);
    expect(warnings.length).toBe(1);
    expect(success.length).toBe(0);
  });

  it('reports a mixed outcome without an all-synced success message', () => {
    seed('one', 'two');
    openBilling();
    online.next(true);
    checkout().flush({ code: 201 });
    checkout().flush(...fail(400));
    expect(rejected()[0].order.clientOrderId).toBe('two');
    report().flush({ code: 200 });
    expect(rejected()).toEqual([]);
    expect(pending()).toEqual([]);
    expect(errors[0]).toContain('Synced: 1. Rejected: 1.');
    expect(success.length).toBe(0);
  });

  it('retains the refused sale locally if reporting fails', () => {
    seed('one');
    openBilling();
    online.next(true);
    checkout().flush(...fail(422));
    report().flush(...fail(500));
    expect(pending()).toEqual([]);
    expect(rejected()[0].order).toEqual(sale('one'));
    expect(errors.length).toBe(1);
    expect(success.length).toBe(0);
  });

  it('keeps a generic 409 and retries with the same key on a later visit', () => {
    seed('one');
    online.next(true);
    const view = openBilling();
    checkout().flush(...fail(409));
    expect(pending()).toEqual([sale('one')]);
    expect(success.length).toBe(0);
    refresh();
    view.destroy();
    openBilling();
    const retry = checkout();
    expect(retry.request.body.clientOrderId).toBe('one');
    retry.flush({ code: 201, data: 'Order already received.' });
    expect(pending()).toEqual([]);
  });

  it('does not resolve a rejected order on an ambiguous conflict', () => {
    const view = TestBed.createComponent(OfflineReviewComponent);
    view.detectChanges();
    const row = { rejectedId: 8, clientOrderId: 'one', orderJson: JSON.stringify(sale('one')) };
    http
      .expectOne((r) => r.method === 'GET' && r.url.endsWith('/rejected-orders'))
      .flush({ data: [row] });
    const component = view.componentInstance;
    component.retry(component.rejections[0]);
    checkout().flush(...fail(409));
    expect(component.retryingId).toBeNull();
    expect(component.rejections.length).toBe(1);
    expect(warnings.length).toBe(1);
  });

  it('does not send bills with missing or ambiguous IDs', () => {
    seed('', 'same', 'same');
    openBilling();
    online.next(true);
    expect(pending().length).toBe(3);
    expect(errors.length).toBe(1);
  });

  it('keeps both a damaged queue and the active cart intact', () => {
    localStorage.setItem('offlineOrders', '{broken');
    const page = openBilling().componentInstance;
    page.selectedCustomerId = 1;
    page.addCatalogItem({ phoneId: 1, stockQuantity: 1, sellingPrice: 100 }, 'phone');
    page.placeOrder();
    expect(page.isProcessing).toBe(false);
    expect(page.cartQuantity).toBe(1);
    expect(localStorage.getItem('offlineOrders')).toBe('{broken');
    online.next(true);
    expect(errors.length).toBe(2);
  });

  it('uploads a saved rejection once if Offline Review opens during reporting', () => {
    TestBed.createComponent(PosShell);
    seed('one');
    const page = openBilling();
    online.next(true);
    checkout().flush(...fail(400));
    page.destroy();
    const review = TestBed.createComponent(OfflineReviewComponent);
    review.detectChanges();
    report().flush({ code: 200 });
    const lists = http.match((r) => r.method === 'GET' && r.url.endsWith('/rejected-orders'));
    expect(lists.length).toBe(1);
    lists[0].flush({ data: [] });
    expect(rejected()).toEqual([]);
    expect(review.componentInstance.localReviewCount).toBe(0);
  });
});
