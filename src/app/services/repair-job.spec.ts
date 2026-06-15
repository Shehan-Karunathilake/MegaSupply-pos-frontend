import { TestBed } from '@angular/core/testing';

import { RepairJob } from './repair-job';

describe('RepairJob', () => {
  let service: RepairJob;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(RepairJob);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
