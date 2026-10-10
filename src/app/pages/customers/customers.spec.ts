import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { CustomersComponent } from './customers';

describe('CustomersComponent', () => {
  let component: CustomersComponent;
  let fixture: ComponentFixture<CustomersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CustomersComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(CustomersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should filter customers by name, phone or email', () => {
    component.customers = [
      { customerName: 'Kasun Perera', phoneNumber: '0771234567', email: 'kasun@example.com' },
      { customerName: 'Nimali Silva', phoneNumber: '0712223334', email: '' },
    ];

    component.searchText = 'nimali';
    expect(component.filteredCustomers.length).toBe(1);

    component.searchText = '077';
    expect(component.filteredCustomers[0].customerName).toBe('Kasun Perera');

    component.searchText = '';
    expect(component.filteredCustomers.length).toBe(2);
  });

  it('should validate the form with the same rules as the server', () => {
    component.form = { customerName: '', phoneNumber: '0771234567', email: '', address: '' };
    expect(component.validateForm()).toContain('name');

    component.form = { customerName: 'Kasun', phoneNumber: 'abc', email: '', address: '' };
    expect(component.validateForm()).toContain('Phone');

    component.form = { customerName: 'Kasun', phoneNumber: '0771234567', email: 'bad-email', address: '' };
    expect(component.validateForm()).toContain('Email');

    component.form = { customerName: 'Kasun', phoneNumber: '0771234567', email: 'kasun@example.com', address: '' };
    expect(component.validateForm()).toBeNull();
  });
});
