import { TestBed } from '@angular/core/testing';

import { SummaryBuilder } from './summary-builder';

describe('SummaryBuilder', () => {
  let service: SummaryBuilder;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SummaryBuilder);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
