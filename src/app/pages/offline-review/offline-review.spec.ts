import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { OfflineReviewComponent } from './offline-review';

describe('OfflineReviewComponent', () => {
  let httpMock: HttpTestingController;

  const isRejectedOrders = (method: string) => (request: any) =>
    request.method === method && request.url.endsWith('/rejected-orders');

  const waitingEntry = {
    order: { clientOrderId: 'c1', customerId: 1, totalAmount: 500, timestamp: 11, orderDetails: [{ orderQty: 2 }] },
    reason: 'Too much discount',
    rejectedAt: '2026-10-08T10:00:00.000Z',
  };

  const serverRow = {
    rejectedId: 7,
    clientOrderId: 'c2',
    customerId: 2,
    totalAmount: 900,
    reason: 'Out of stock',
    orderJson: JSON.stringify({ orderDetails: [{ orderQty: 2 }, { orderQty: 3 }] }),
    status: 'PENDING',
    reportedBy: 'cashier1',
    reportedAt: '2026-10-08T10:00:00',
  };

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [OfflineReviewComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(OfflineReviewComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('loads the refused orders from the server', async () => {
    const component = await createComponent();

    httpMock.expectOne(isRejectedOrders('GET')).flush({ code: 200, data: [serverRow] });

    expect(component.rejections.length).toBe(1);
    expect(component.unitCount(component.rejections[0])).toBe(5);
  });

  it('uploads orders that only exist in this browser, then removes them from the browser', async () => {
    localStorage.setItem('rejectedOfflineOrders', JSON.stringify([waitingEntry]));

    await createComponent();

    const upload = httpMock.expectOne(isRejectedOrders('POST'));
    expect(upload.request.body.clientOrderId).toBe('c1');
    upload.flush({ code: 200, data: {} });

    expect(JSON.parse(localStorage.getItem('rejectedOfflineOrders') || '[]')).toEqual([]);

    httpMock.expectOne(isRejectedOrders('GET')).flush({ code: 200, data: [] });
  });

  it('keeps an order in the browser when the upload fails', async () => {
    localStorage.setItem('rejectedOfflineOrders', JSON.stringify([waitingEntry]));

    await createComponent();

    httpMock.expectOne(isRejectedOrders('POST')).flush('error', { status: 500, statusText: 'Server Error' });

    expect(JSON.parse(localStorage.getItem('rejectedOfflineOrders') || '[]').length).toBe(1);

    httpMock.expectOne(isRejectedOrders('GET')).flush({ code: 200, data: [] });
  });

  it('tolerates damaged order data', async () => {
    const component = await createComponent();
    httpMock.expectOne(isRejectedOrders('GET')).flush({ code: 200, data: [] });

    expect(component.parseOrder({ ...serverRow, orderJson: '{not json' } as any)).toBeNull();
    expect(component.unitCount({ ...serverRow, orderJson: '{not json' } as any)).toBe(0);
  });
});
