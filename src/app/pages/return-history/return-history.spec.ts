import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { ReturnHistoryComponent } from './return-history';

describe('ReturnHistoryComponent', () => {
  let component: ReturnHistoryComponent;
  let fixture: ComponentFixture<ReturnHistoryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReturnHistoryComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ReturnHistoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should search by order number, reason or staff member and total the refunds shown', () => {
    component.returns = [
      { orderId: 12, itemType: 'ACCESSORY', itemId: 5, refundAmount: 1500, returnReason: 'Factory defect', processedBy: 'admin' },
      { orderId: 31, itemType: 'MOBILE_PHONE', itemId: 2, refundAmount: 90000, returnReason: 'Changed mind', processedBy: 'boss' },
    ];

    expect(component.totalRefunded).toBe(91500);

    component.searchText = 'defect';
    expect(component.filteredReturns.length).toBe(1);
    expect(component.totalRefunded).toBe(1500);

    component.searchText = '31';
    expect(component.filteredReturns[0].processedBy).toBe('boss');
  });

  it('should show the item type and id when the item name is unknown', () => {
    expect(component.itemName({ itemType: 'MOBILE_PHONE', itemId: 9 })).toBe('Phone #9');
    expect(component.itemName({ itemType: 'ACCESSORY', itemId: 4 })).toBe('Accessory #4');
  });
});
