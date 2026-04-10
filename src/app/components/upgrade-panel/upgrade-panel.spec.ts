import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UpgradePanel } from './upgrade-panel';

describe('UpgradePanel', () => {
  let component: UpgradePanel;
  let fixture: ComponentFixture<UpgradePanel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UpgradePanel],
    }).compileComponents();

    fixture = TestBed.createComponent(UpgradePanel);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
