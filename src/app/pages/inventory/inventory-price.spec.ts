import { NEVER } from 'rxjs';
import { validInventoryPrice } from './inventory-price';
import { MobilePhoneComponent } from './mobile-phone/mobile-phone';
import { AccessoryComponent } from './accessory/accessory';

function setup() {
  const api = {
    saveMobilePhone: vi.fn(() => NEVER), updateMobilePhone: vi.fn(() => NEVER),
    saveAccessory: vi.fn(() => NEVER), updateAccessory: vi.fn(() => NEVER),
  };
  const toast = { showWarning: vi.fn() };
  const phone = new MobilePhoneComponent(api as never, {} as never, toast as never);
  const acc = new AccessoryComponent(api as never, {} as never, toast as never);
  Object.assign(phone, {
    newPhoneBrand: 'Test', newPhoneModel: 'A', newPhoneImei: '123', newPhoneCategoryId: 1,
    newPhonePrice: 10, editPhoneId: 1, editPhoneCategoryId: 1, editPhonePrice: 10,
  });
  Object.assign(acc, {
    newAccBrand: 'Test', newAccName: 'Cable', newAccCategoryId: 2,
    newAccPrice: 10, editAccId: 8, editAccCategoryId: 2, editAccPrice: 10,
  });
  return { phone, acc, api, toast };
}

describe('Inventory price safeguards', () => {
  it('rejects missing, zero, negative, non-finite and sub-cent prices', () => {
    for (const v of [null, undefined, '', '3', 0, -1, NaN, Infinity, 0.001]) {
      expect(validInventoryPrice(v)).toBe(false);
    }
    expect(validInventoryPrice(0.01)).toBe(true);
  });

  it('stops both add forms before an empty cost becomes zero', () => {
    const { phone, acc, api, toast } = setup();
    phone.saveNewPhone();
    acc.saveNewAccessory();
    expect(api.saveMobilePhone.mock.calls.length + api.saveAccessory.mock.calls.length).toBe(0);
    expect(toast.showWarning.mock.calls.length).toBe(2);
    expect(phone.isSaving || acc.isSaving).toBe(false);
  });

  it('keeps legacy zero costs visible on edit and prevents saving them', () => {
    const { phone, acc, api, toast } = setup();
    const row = { phoneId: 1, accessoryId: 8, category: {categoryId: 2}, buyingPrice: 0, sellingPrice: 10 };
    phone.openEditModal(row);
    acc.openEditModal(row);
    expect([phone.editPhoneBuyingPrice, acc.editAccBuyingPrice]).toEqual([0, 0]);
    phone.saveEditedPhone();
    acc.saveEditedAccessory();
    expect(api.updateMobilePhone.mock.calls.length + api.updateAccessory.mock.calls.length).toBe(0);
    expect(toast.showWarning.mock.calls.length).toBe(2);
  });

  it('validates the selling price on both add and edit', () => {
    const { phone, acc, toast } = setup();
    phone.newPhoneBuyingPrice = phone.editPhoneBuyingPrice = 1;
    acc.newAccBuyingPrice = acc.editAccBuyingPrice = 1;
    phone.newPhonePrice = acc.newAccPrice = -1;
    phone.editPhonePrice = acc.editAccPrice = null;
    phone.saveNewPhone();
    acc.saveNewAccessory();
    phone.saveEditedPhone();
    acc.saveEditedAccessory();
    expect(toast.showWarning.mock.calls.length).toBe(4);
  });

  it('submits explicit prices even for sales below cost', () => {
    const { phone, acc, api } = setup();
    phone.newPhoneBuyingPrice = phone.editPhoneBuyingPrice = 11.25;
    acc.newAccBuyingPrice = acc.editAccBuyingPrice = 11.25;
    phone.saveNewPhone();
    acc.saveNewAccessory();
    phone.saveEditedPhone();
    acc.saveEditedAccessory();
    for (const fn of Object.values(api)) {
      expect(fn.mock.calls.length).toBe(1);
      const call = fn.mock.calls[0] as unknown[];
      expect(call[call.length - 1]).toMatchObject({buyingPrice: 11.25, sellingPrice: 10});
    }
  });

  it('hides masked costs from cashiers and lets admins filter legacy rows', () => {
    const { phone, acc } = setup();
    const rows = [{buyingPrice: 0, sellingPrice: 3}, {buyingPrice: 1, sellingPrice: 3}];
    phone.mobilePhones = acc.accessories = rows;
    for (const page of [phone, acc]) {
      page.showPriceIssues();
      expect(page.priceReviewCount).toBe(0);
      expect(page.stockFilter).toBe('all');
      page.isAdmin = true;
      page.p = 2;
      page.searchText = 'stale';
      page.showPriceIssues();
      expect(page.priceReviewCount).toBe(1);
      expect(page.p).toBe(1);
      expect(page.filteredItems).toEqual([rows[0]]);
      page.clearFilters();
      expect(page.filteredItems.length).toBe(2);
    }
  });
});
