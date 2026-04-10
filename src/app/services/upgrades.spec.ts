import { TestBed } from '@angular/core/testing';

import { Upgrades } from './upgrades';

describe('Upgrades', () => {
  let service: Upgrades;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Upgrades);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
