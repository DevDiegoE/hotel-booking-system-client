import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BookingCancellation } from './booking-cancellation';

describe('BookingCancellation', () => {
  let component: BookingCancellation;
  let fixture: ComponentFixture<BookingCancellation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BookingCancellation]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BookingCancellation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
