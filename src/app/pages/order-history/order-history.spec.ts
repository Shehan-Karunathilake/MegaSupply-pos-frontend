import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { OrderHistoryComponent } from './order-history';
import { toDateKey } from '../reports/report-builder';

describe('OrderHistoryComponent', () => {
  let httpMock: HttpTestingController;

  const urlEndsWith = (suffix: string) => (request: any) => request.url.endsWith(suffix);

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [OrderHistoryComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(OrderHistoryComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('asks for only the last 30 days by default, and does not ask a cashier for the return history', async () => {
    localStorage.setItem('userRole', 'CASHIER');
    const component = await createComponent();

    const search = httpMock.expectOne(urlEndsWith('/order/search'));
    const today = new Date();
    expect(search.request.params.get('to')).toBe(toDateKey(today));
    expect(search.request.params.get('from')).toBe(
      toDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29)),
    );
    search.flush({ code: 200, data: [{ orderId: 1, totalAmount: 100, orderDetails: [] }] });

    httpMock.expectOne(urlEndsWith('/mobile-phone/get-all')).flush({ data: [] });
    httpMock.expectOne(urlEndsWith('/accessory/get-all')).flush({ data: [] });
    httpMock.expectNone(urlEndsWith('/returns/history'));

    expect(component.ordersList.length).toBe(1);
  });

  it('shows how much of each order was refunded, for administrators', async () => {
    localStorage.setItem('userRole', 'ADMIN');
    const component = await createComponent();

    httpMock.expectOne(urlEndsWith('/order/search')).flush({ data: [] });
    httpMock.expectOne(urlEndsWith('/returns/history')).flush({
      data: [
        { orderId: 5, refundAmount: 30 },
        { orderId: 5, refundAmount: 20.5 },
        { orderId: 6, refundAmount: 99 },
      ],
    });
    httpMock.expectOne(urlEndsWith('/mobile-phone/get-all')).flush({ data: [] });
    httpMock.expectOne(urlEndsWith('/accessory/get-all')).flush({ data: [] });

    expect(component.returnedAmount({ orderId: 5 })).toBe(50.5);
    expect(component.returnedAmount({ orderId: 7 })).toBe(0);
  });
});
