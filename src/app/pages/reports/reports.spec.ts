import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { ReportsComponent } from './reports';

describe('ReportsComponent', () => {
  let component: ReportsComponent;
  let fixture: ComponentFixture<ReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReportsComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and start with the current month selected', () => {
    expect(component).toBeTruthy();
    expect(component.from <= component.to).toBe(true);
    expect(component.from.endsWith('-01')).toBe(true);
  });

  it('should reject a range whose first day is after the last day', () => {
    component.from = '2026-10-10';
    component.to = '2026-10-01';

    expect(component.rangeIsValid).toBe(false);
  });
});
