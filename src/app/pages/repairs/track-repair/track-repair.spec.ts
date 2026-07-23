import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TrackRepair } from './track-repair';

describe('TrackRepair', () => {
  let component: TrackRepair;
  let fixture: ComponentFixture<TrackRepair>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TrackRepair],
    }).compileComponents();

    fixture = TestBed.createComponent(TrackRepair);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
