import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { BillingComponent } from './billing';
import { ToastService } from '../../services/toast.service';
import { NetworkService } from '../../services/network.service';
import { of } from 'rxjs';

describe('BillingComponent', () => {
  let component: BillingComponent;
  let fixture: ComponentFixture<BillingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BillingComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: ToastService, useValue: { showSuccess: () => {}, showWarning: () => {}, showError: () => {} } },
        { provide: NetworkService, useValue: { isOnline$: of(false), isOnline: false } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BillingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
  it('filters the real catalog by type and case-insensitive search', () => {
    component.mobilePhones = [{ phoneId: 1, brand: 'Apple', model: 'iPhone', stockQuantity: 2 }];
    component.accessories = [{ accessoryId: 1, brand: 'Anker', itemName: 'Charger', barcode: 'ABC123', stockQuantity: 3 }];
    component.productSearch = 'abc123';
    expect(component.catalogProducts.map(p => p.type)).toEqual(['accessory']);
    component.productSearch = '';
    component.productFilter = 'phone';
    expect(component.catalogProducts.map(p => p.name)).toEqual(['Apple iPhone']);
  });

  it('adds real catalog items and caps quantity at stock', () => {
    const item = { phoneId: 1, brand: 'Apple', model: 'iPhone', stockQuantity: 2, sellingPrice: 1000 };
    component.mobilePhones = [item];
    component.addCatalogItem(item, 'phone');
    component.changeCartQuantity(0, 1);
    component.changeCartQuantity(0, 1);
    expect(component.cartQuantity).toBe(2);
    expect(component.availableStock(item, 'phone')).toBe(0);
    expect(component.netTotal).toBe(2000);
    component.changeCartQuantity(0, -1);
    expect(component.cart[0].quantity).toBe(1);
    expect(component.netTotal).toBe(1000);
  });

  it('rejects fractional manual quantities', () => {
    component.mobilePhones = [{ phoneId: 1, stockQuantity: 5, sellingPrice: 100 }];
    component.selectedPhoneId = 1;
    component.orderQty = 1.5;
    component.addManualPhone();
    expect(component.cart.length).toBe(0);
  });

  it('does not overwrite an active cart when resuming', () => {
    const item = { phoneId: 1, brand: 'Apple', model: 'iPhone', stockQuantity: 5, sellingPrice: 100 };
    component.addCatalogItem(item, 'phone');
    component.holdCurrentBill();
    component.addCatalogItem(item, 'phone');
    component.resumeBill(0);
    expect(component.cartQuantity).toBe(1);
    expect(component.heldBills.length).toBe(1);
  });

  it('clears loyalty discount when the selected customer changes', () => {
    component.customers = [{ customerId: 1, loyaltyPoints: 100 }];
    component.selectedCustomerId = 1;
    component.applyLoyaltyPoints();
    component.selectedCustomerId = 2;
    component.onCustomerChanged();
    expect(component.loyaltyRedeemPoints).toBe(0);
    expect(component.discountValue).toBe(0);
  });
});
