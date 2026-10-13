import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { RepairJobComponent } from './repair-job';

describe('RepairJobComponent', () => {
  let component: RepairJobComponent;
  let fixture: ComponentFixture<RepairJobComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RepairJobComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(RepairJobComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
