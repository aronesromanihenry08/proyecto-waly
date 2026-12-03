import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductHighlight } from './product-highlight';

describe('ProductHighlight', () => {
  let component: ProductHighlight;
  let fixture: ComponentFixture<ProductHighlight>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductHighlight]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProductHighlight);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
