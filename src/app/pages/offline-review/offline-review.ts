import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import { OrderService } from '../../services/order';
import { ToastService } from '../../services/toast.service';

/** One order the server refused while the shop was offline, kept here so a manager can review it. */
interface RejectedEntry {
  order: any;
  reason: string;
  rejectedAt: string;
}

/**
 * Lists the offline orders that the server refused (stored by the billing page under
 * 'rejectedOfflineOrders'). The goods were already handed over, so nothing may be lost silently:
 * a manager can retry the order (an administrator is allowed to give bigger discounts) or dismiss it.
 *
 * NOTE: the list lives in THIS browser's storage, so it must be reviewed on the same computer
 * that took the offline order.
 */
@Component({
  selector: 'app-offline-review',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './offline-review.html',
  styleUrl: './offline-review.css',
})
export class OfflineReviewComponent implements OnInit {
  /** Orders the server refused. */
  rejectedOrders: RejectedEntry[] = [];

  /** Orders still waiting in the offline queue (they will be sent automatically when online). */
  waitingCount: number = 0;

  /** Only administrators may dismiss an order. */
  isAdmin: boolean = false;

  /** The order that is being retried right now (its timestamp), or null. */
  retryingId: number | null = null;

  constructor(
    private orderService: OrderService,
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.isAdmin = localStorage.getItem('userRole') === 'ADMIN';
    this.reload();
  }

  /** Reads both lists again from the browser storage. */
  reload(): void {
    this.rejectedOrders = this.readList('rejectedOfflineOrders');
    this.waitingCount = this.readList('offlineOrders').length;
  }

  /** Total number of units on an order. */
  unitCount(entry: RejectedEntry): number {
    return (entry.order?.orderDetails || []).reduce(
      (sum: number, line: any) => sum + (line.orderQty || 0),
      0,
    );
  }

  /** Sends the order to the server again. The same clientOrderId is used, so it can never be saved twice. */
  retry(entry: RejectedEntry): void {
    if (this.retryingId !== null) return;
    this.retryingId = entry.order.timestamp;

    this.orderService.placeOrder(entry.order).subscribe({
      next: () => {
        this.retryingId = null;
        this.removeEntry(entry);
        this.toastService.showSuccess('The order was saved successfully.');
      },
      error: (err: any) => {
        this.retryingId = null;

        if (err.status === 409) {
          // The server already has this order, so there is nothing left to do
          this.removeEntry(entry);
          this.toastService.showSuccess('The server already had this order. It was removed from the list.');
          return;
        }

        const reason =
          err.status === 400 ? err.error?.message : err.status === 404 ? err.error?.data : null;
        this.toastService.showError(reason || 'Could not save the order. Please try again later.');
      },
    });
  }

  /** Saves the refused orders as a JSON file, so a manager keeps a copy before dismissing anything. */
  exportList(): void {
    if (this.rejectedOrders.length === 0) return;

    const blob = new Blob([JSON.stringify(this.rejectedOrders, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `rejected-offline-orders-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();

    URL.revokeObjectURL(url);
  }

  /** Removes an order from the review list for good (administrators only). */
  dismiss(entry: RejectedEntry): void {
    if (!this.isAdmin) return;
    if (confirm('Remove this order from the review list? This cannot be undone.')) {
      this.removeEntry(entry);
    }
  }

  private removeEntry(entry: RejectedEntry): void {
    const remaining = this.readList('rejectedOfflineOrders').filter(
      (e: any) => e.order?.timestamp !== entry.order?.timestamp,
    );
    localStorage.setItem('rejectedOfflineOrders', JSON.stringify(remaining));
    this.reload();
  }

  /** Safely reads a JSON list from localStorage (a broken value gives an empty list). */
  private readList(key: string): any[] {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
}
