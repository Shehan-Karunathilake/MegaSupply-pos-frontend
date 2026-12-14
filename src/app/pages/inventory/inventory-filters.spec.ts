import { MobilePhoneComponent } from './mobile-phone/mobile-phone';
import { AccessoryComponent } from './accessory/accessory';
import { Category } from './category/category';

describe('Inventory workspace filtering', () => {
  it('counts phone records and separates low, available and out-of-stock items', () => {
    const component = new MobilePhoneComponent({} as never, {} as never, {} as never);
    component.mobilePhones = [
      { brand: 'Apple', model: 'iPhone', stockQuantity: 5 },
      { brand: 'Samsung', model: 'Galaxy', stockQuantity: 4 },
      { brand: 'Google', model: 'Pixel', stockQuantity: 0 },
    ];
    expect(component.totalUnits).toBe(9);
    expect(component.lowStockCount).toBe(1);
    expect(component.outOfStockCount).toBe(1);
    component.stockFilter = 'low';
    expect(component.filteredItems.map(item => item.model)).toEqual(['Galaxy']);
    component.searchText = 'APPLE';
    expect(component.filteredItems).toEqual([]);
    component.p = 3;
    component.clearFilters();
    expect(component.p).toBe(1);
    expect(component.filteredItems.length).toBe(3);
  });

  it('searches accessory barcode and excludes unshown buying price from search', () => {
    const component = new AccessoryComponent({} as never, {} as never, {} as never);
    component.accessories = [{ barcode: 'ACC-001', itemName: 'Cable', stockQuantity: 2, buyingPrice: 98765 }];
    component.searchText = ' acc-001 ';
    expect(component.filteredItems.length).toBe(1);
    component.stockFilter = 'in';
    expect(component.filteredItems.length).toBe(0);
    component.clearFilters();
    component.searchText = '98765';
    expect(component.filteredItems.length).toBe(0);
  });

  it('matches category name or description and clears the search', () => {
    const component = new Category({} as never, {} as never);
    component.categories = [{ categoryName: 'Phones' }, { categoryName: 'Accessories', description: 'USB cables' }];
    component.searchText = '  USB  ';
    expect(component.filteredItems.length).toBe(1);
    component.clearFilters();
    expect(component.filteredItems.length).toBe(2);
  });
});
