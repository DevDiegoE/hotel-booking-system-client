import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { AdminDashboard } from './admin-dashboard';

describe('AdminDashboard', () => {
  let component: AdminDashboard;
  let fixture: ComponentFixture<AdminDashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminDashboard],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDashboard);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('maps hotel names for room inventory rows', () => {
    component.hotels = [{ _id: 'hotel-1', name: 'Jala Suites', location: 'Cochabamba', description: '', rating: 4 }];

    expect(component.getHotelName('hotel-1')).toBe('Jala Suites');
    expect(component.getHotelName('missing')).toBe('Unknown hotel');
  });
});
