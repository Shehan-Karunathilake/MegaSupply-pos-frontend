import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { OfflineReviewComponent } from './offline-review';

describe('OfflineReviewComponent', () => {
  let component: OfflineReviewComponent;
  let fixture: ComponentFixture<OfflineReviewComponent>;

  beforeEach(async () => {
    localStorage.removeItem('rejectedOfflineOrders');
    localStorage.removeItem('offlineOrders');

    await TestBed.configureTestingModule({
      imports: [OfflineReviewComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(OfflineReviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and start with an empty list', () => {
    expect(component).toBeTruthy();
    expect(component.rejectedOrders.length).toBe(0);
  });

  it('should read refused orders from the browser storage', () => {
    localStorage.setItem(
      'rejectedOfflineOrders',
      JSON.stringify([
        {
          order: { timestamp: 1, orderDetails: [{ orderQty: 2 }, { orderQty: 3 }] },
          reason: 'Too much discount',
          rejectedAt: '2026-10-08T10:00:00.000Z',
        },
      ]),
    );

    component.reload();

    expect(component.rejectedOrders.length).toBe(1);
    expect(component.unitCount(component.rejectedOrders[0])).toBe(5);
  });

  it('should ignore a broken value in the browser storage', () => {
    localStorage.setItem('rejectedOfflineOrders', '{not json');

    component.reload();

    expect(component.rejectedOrders).toEqual([]);
  });
});
