import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the profit and draws the 30-day chart from the server summary', () => {
    const renderChart = vi.spyOn(component, 'renderChart').mockImplementation(() => {});

    httpMock.expectOne((request) => request.url.endsWith('/dashboard/summary')).flush({
      code: 200,
      data: {
        todaySales: 1500,
        todayProfit: 300,
        totalProfit: 5000,
        daily: [
          { date: '2026-10-13', sales: 300 },
          { date: '2026-10-14', sales: 1500 },
        ],
      },
    });

    expect(component.totalNetProfit).toBe(5000);
    expect(component.todayNetProfit).toBe(300);
    expect(renderChart).toHaveBeenCalledWith(['10-13', '10-14'], [300, 1500]);
  });

  it('keeps the profit at zero when the server sends none (cashiers)', () => {
    vi.spyOn(component, 'renderChart').mockImplementation(() => {});

    httpMock.expectOne((request) => request.url.endsWith('/dashboard/summary')).flush({
      code: 200,
      data: { todaySales: 1500, todayProfit: null, totalProfit: null, daily: [] },
    });

    expect(component.totalNetProfit).toBe(0);
    expect(component.todayNetProfit).toBe(0);
  });
});
