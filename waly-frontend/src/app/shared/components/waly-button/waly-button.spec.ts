import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WalyButton } from './waly-button';

describe('WalyButton', () => {
  let component: WalyButton;
  let fixture: ComponentFixture<WalyButton>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WalyButton]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WalyButton);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
