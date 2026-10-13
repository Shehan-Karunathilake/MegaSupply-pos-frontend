import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { TrackRepairComponent } from './track-repair';

describe('TrackRepairComponent', () => {
  let component: TrackRepairComponent;
  let fixture: ComponentFixture<TrackRepairComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TrackRepairComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(TrackRepairComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
