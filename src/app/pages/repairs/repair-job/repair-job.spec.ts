import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RepairJob } from './repair-job';

describe('RepairJob', () => {
  let component: RepairJob;
  let fixture: ComponentFixture<RepairJob>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RepairJob],
    }).compileComponents();

    fixture = TestBed.createComponent(RepairJob);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
