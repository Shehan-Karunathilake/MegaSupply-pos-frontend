import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { OrderService } from '../../services/order';
import { ReturnService } from '../../services/return.service';
import { MobilePhoneService } from '../../services/mobile-phone';
import { AccessoryService } from '../../services/accessory';
import { ToastService } from '../../services/toast.service';
import { RefundSummary, Report, buildReport, emptyReport, sumRefunds, toDateKey } from './report-builder';

/**
 * Sales report for administrators: totals, profit, sales per day, payment methods and best sellers
 * for a chosen range of dates, with a CSV download.
 * The calculations live in report-builder.ts so they can be tested on their own.
 */
@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './reports.html',
  styleUrl: './reports.css',
})
export class ReportsComponent implements OnInit {
  /** The chosen first and last day ("YYYY-MM-DD"). */
  from: string = '';
  to: string = '';

  /** True until the item names and refunds have been loaded. */
  isLoading: boolean = true;

  /** True while the orders for the chosen dates are being loaded. */
  isLoadingOrders: boolean = false;

  /** Counts requests, so an old answer that arrives late can never overwrite a newer one. */
  private requestCounter: number = 0;

  report: Report = emptyReport();

  /** Refunds processed in the chosen dates (already deducted from the sales figures). */
  refunds: RefundSummary = { count: 0, amount: 0 };

  private orders: any[] = [];
  private phones: any[] = [];
  private accessories: any[] = [];
  private returns: any[] = [];

  constructor(
    private orderService: OrderService,
    private returnService: ReturnService,
    private mobilePhoneService: MobilePhoneService,
    private accessoryService: AccessoryService,
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.setThisMonthDates();
    this.loadData();
  }

  /** Loads the item names and the refunds, then the orders for the chosen dates. */
  loadData(): void {
    this.isLoading = true;

    forkJoin({
      phones: this.mobilePhoneService.getAllMobilePhones(),
      accessories: this.accessoryService.getAllAccessories(),
      // The refunds are extra information, so a failure here must not hide the report
      returns: this.returnService.getHistory().pipe(catchError(() => of({ data: [] }))),
    }).subscribe({
      next: (result: any) => {
        this.phones = result.phones.data || result.phones || [];
        this.accessories = result.accessories.data || result.accessories || [];
        this.returns = result.returns.data || [];
        this.isLoading = false;
        this.refresh();
      },
      error: (err: any) => {
        this.isLoading = false;
        this.toastService.showError('Failed to load the data for the report.');
        console.error('Error loading report data:', err);
      },
    });
  }

  /** True when both dates are filled in and the first day is not after the last day. */
  get rangeIsValid(): boolean {
    return !!this.from && !!this.to && this.from <= this.to;
  }

  /** Rebuilds the report for the chosen dates. */
  refresh(): void {
    if (!this.rangeIsValid) {
      this.requestCounter++; // forget any request that is still on its way
      this.isLoadingOrders = false;
      this.orders = [];
      this.report = emptyReport();
      this.refunds = { count: 0, amount: 0 };
      return;
    }

    // Only the newest request may update the screen
    const requestId = ++this.requestCounter;
    this.isLoadingOrders = true;

    this.orderService.searchOrders(this.from, this.to).subscribe({
      next: (res: any) => {
        if (requestId !== this.requestCounter) return;
        this.orders = res.data || res || [];
        this.isLoadingOrders = false;
        this.rebuild();
      },
      error: (err: any) => {
        if (requestId !== this.requestCounter) return;
        this.isLoadingOrders = false;
        this.toastService.showError(err.error?.message || 'Failed to load the orders for these dates.');
        console.error('Error loading orders:', err);
      },
    });
  }

  /** Builds the report from the orders and refunds that are already loaded. */
  private rebuild(): void {
    this.report = buildReport(this.orders, this.phones, this.accessories, this.from, this.to);
    this.refunds = sumRefunds(this.returns, this.from, this.to);
  }

  setToday(): void {
    this.from = this.to = toDateKey(new Date());
    this.refresh();
  }

  setThisMonth(): void {
    this.setThisMonthDates();
    this.refresh();
  }

  /** Sets the dates to "the 1st of this month ... today" without contacting the server. */
  private setThisMonthDates(): void {
    const now = new Date();
    this.from = toDateKey(new Date(now.getFullYear(), now.getMonth(), 1));
    this.to = toDateKey(now);
  }

  /** Downloads the day-by-day table as a CSV file (opens in Excel). */
  exportCsv(): void {
    if (this.report.daily.length === 0) return;

    const lines = [
      'Date,Orders,Sales (Rs.),Profit (Rs.)',
      ...this.report.daily.map(
        (row) => `${row.date},${row.orders},${row.sales.toFixed(2)},${row.profit.toFixed(2)}`,
      ),
    ];

    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `sales-report-${this.from}-to-${this.to}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  }
}
