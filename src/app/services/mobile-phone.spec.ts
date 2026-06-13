import { TestBed } from '@angular/core/testing';

import { MobilePhone } from './mobile-phone';

describe('MobilePhone', () => {
  let service: MobilePhone;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MobilePhone);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
