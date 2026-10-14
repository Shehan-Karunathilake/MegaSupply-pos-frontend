import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { OrderService } from '../../services/order';
import { MobilePhoneService } from '../../services/mobile-phone';
import { AccessoryService } from '../../services/accessory';
import { ToastService } from '../../services/toast.service';
import { Report, buildReport, emptyReport, toDateKey } from './report-builder';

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

  isLoading: boolean = true;
  report: Report = emptyReport();

  private orders: any[] = [];
  private phones: any[] = [];
  private accessories: any[] = [];

  constructor(
    private orderService: OrderService,
    private mobilePhoneService: MobilePhoneService,
    private accessoryService: AccessoryService,
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.setThisMonth();
    this.loadData();
  }

  /** Fetches the orders and the item names from the server, then builds the report. */
  loadData(): void {
    this.isLoading = true;

    forkJoin({
      orders: this.orderService.getAllOrders(),
      phones: this.mobilePhoneService.getAllMobilePhones(),
      accessories: this.accessoryService.getAllAccessories(),
    }).subscribe({
      next: (result: any) => {
        this.orders = result.orders.data || result.orders || [];
        this.phones = result.phones.data || result.phones || [];
        this.accessories = result.accessories.data || result.accessories || [];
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
    this.report = this.rangeIsValid
      ? buildReport(this.orders, this.phones, this.accessories, this.from, this.to)
      : emptyReport();
  }

  setToday(): void {
    this.from = this.to = toDateKey(new Date());
    this.refresh();
  }

  setThisMonth(): void {
    const now = new Date();
    this.from = toDateKey(new Date(now.getFullYear(), now.getMonth(), 1));
    this.to = toDateKey(now);
    this.refresh();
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
