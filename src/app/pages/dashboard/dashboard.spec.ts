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

  afterEach(() => {
    fixture.destroy();
    httpMock.verify({ignoreCancelled: true});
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

  it('shows actual low-stock phones and pending repair count', () => {
    httpMock.expectOne(r => r.url.endsWith('/mobile-phone/get-all')).flush({data:[{phoneId:1,stockQuantity:2},{phoneId:2,stockQuantity:5}]});
    httpMock.expectOne(r => r.url.endsWith('/repair-job/get-all')).flush({data:[{repairId:1,status:'PENDING'},{repairId:2,status:'IN_PROGRESS'},{repairId:3,status:'DELIVERED'}]});
    expect(component.lowStockCount).toBe(1);
    expect(component.pendingRepairsCount).toBe(1);
    expect(component.repairQueue.length).toBe(2);
  });

  it('distinguishes a failed sales request from zero sales', () => {
    httpMock.expectOne(r => r.url.endsWith('/dashboard/summary')).flush({}, {status:503,statusText:'Unavailable'});
    expect(component.salesState).toBe('error');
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
