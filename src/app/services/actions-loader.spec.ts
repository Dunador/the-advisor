import { TestBed } from '@angular/core/testing';

import { ActionsLoader } from './actions-loader';

describe('ActionsLoader', () => {
  let service: ActionsLoader;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ActionsLoader);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
