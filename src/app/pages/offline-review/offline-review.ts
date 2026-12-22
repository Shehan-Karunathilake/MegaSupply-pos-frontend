import { Component, OnInit, DestroyRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { from, of } from 'rxjs';
import { catchError, concatMap, tap } from 'rxjs/operators';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { OfflineOrderSync } from '../../services/offline-order-sync';
import { OrderService } from '../../services/order';
import { RejectedOrderService } from '../../services/rejected-order';
import { ToastService } from '../../services/toast.service';

/** A refused order as stored on the server. */
interface ServerRejection {
  rejectedId: number;
  clientOrderId: string;
  customerId: number | null;
  totalAmount: number;
  reason: string;
  orderJson: string;
  status: string;
  reportedBy: string;
  reportedAt: string;
}

/**
 * Lists the offline orders that the server refused. The goods were already handed over, so nothing may be lost:
 * a manager can retry the order (an administrator may give bigger discounts) or dismiss it.
 *
 * The list comes from the SERVER, so it can be reviewed from any computer. If the server could not be reached
 * when an order was refused, the order waits in this browser ('rejectedOfflineOrders') and is uploaded
 * automatically when this page opens.
 */
@Component({
  selector: 'app-offline-review',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './offline-review.html',
  styleUrl: './offline-review.css',
})
export class OfflineReviewComponent implements OnInit {
  /** Refused orders that still need attention (from the server). */
  rejections: ServerRejection[] = [];

  /** Orders still waiting in THIS browser's offline queue (they are sent automatically when online). */
  waitingCount: number = 0;
  localReviewCount = 0;
  loadFailed = false;
  storageError = false;
  private readonly sync = inject(OfflineOrderSync);
  private readonly destroyRef = inject(DestroyRef);

  /** Only administrators may dismiss an order. */
  isAdmin: boolean = false;

  isLoading: boolean = true;

  /** The refused order that is being retried right now, or null. */
  retryingId: number | null = null;

  constructor(
    private orderService: OrderService,
    private rejectedOrderService: RejectedOrderService,
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.isAdmin = localStorage.getItem('userRole') === 'ADMIN';
    this.sync.completed$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.loadList());
    this.uploadWaitingRejections();
  }

  /**
   * Sends refused orders that exist only in this browser to the server, one at a time,
   * then shows the server's list. An order that cannot be uploaded now simply stays here for next time.
   */
  uploadWaitingRejections(): void {
    const local = this.readList('rejectedOfflineOrders');
    const waiting = local.filter(entry => entry?.order?.clientOrderId &&
      !this.sync.isReporting(entry.order.clientOrderId));
    // A running sync will refresh the list after its report finishes.
    if (!waiting.length && local.some(entry => this.sync.isReporting(entry?.order?.clientOrderId))) {
      this.isLoading = true;
      return;
    }
    if (waiting.length === 0) {
      this.loadList();
      return;
    }

    from(waiting)
      .pipe(
        concatMap((entry: any) =>
          this.rejectedOrderService.record(entry).pipe(
            tap(() => this.sync.removeReported(entry.order?.clientOrderId)),
            catchError(() => of(null)),
          ),
        ),
      )
      .subscribe({ complete: () => this.loadList() });
  }

  /** Loads the refused orders from the server. */
  loadList(): void {
    this.waitingCount = this.readList('offlineOrders').length;
    this.localReviewCount = this.readList('rejectedOfflineOrders').length;
    this.loadFailed = false;
    this.isLoading = true;
    this.rejectedOrderService.list().subscribe({
      next: (res: any) => {
        this.rejections = res.data || [];
        this.isLoading = false;
      },
      error: (err: any) => {
        this.isLoading = false;
        this.loadFailed = true;
        this.toastService.showError('Failed to load the refused orders from the server.');
        console.error('Error loading refused orders:', err);
      },
    });
  }

  /** Reads the saved order (JSON text) back into an object, or null if the text is damaged. */
  parseOrder(entry: ServerRejection): any {
    try {
      return JSON.parse(entry.orderJson);
    } catch {
      return null;
    }
  }

  /** Total number of units on a refused order. */
  unitCount(entry: ServerRejection): number {
    const order = this.parseOrder(entry);
    return (order?.orderDetails || []).reduce((sum: number, line: any) => sum + (line.orderQty || 0), 0);
  }

  /** Sends the order to the server again. The same clientOrderId is used, so it can never be saved twice. */
  retry(entry: ServerRejection): void {
    if (this.retryingId !== null) return;

    const order = this.parseOrder(entry);
    if (!order || !entry.clientOrderId?.trim() || order.clientOrderId !== entry.clientOrderId) {
      this.toastService.showError('The saved order data is damaged, so it cannot be retried.');
      return;
    }

    this.retryingId = entry.rejectedId;
    this.orderService.placeOrder(order).subscribe({
      next: () => this.markResolved(entry, 'The order was saved successfully.'),
      error: (err: any) => {
        if (err.status === 409) {
          this.retryingId = null;
          this.toastService.showWarning('Conflict. Check Order history before retrying. This order stays in review.');
          return;
        }
        this.retryingId = null;
        const reason =
          err.status === 400 ? err.error?.message : err.status === 404 ? err.error?.data : null;
        this.toastService.showError(reason || 'Could not save the order. Please try again later.');
      },
    });
  }

  /** Tells the server that the order is now saved, so it leaves the list. */
  private markResolved(entry: ServerRejection, message: string): void {
    this.rejectedOrderService.resolve(entry.rejectedId).subscribe({
      next: () => {
        this.retryingId = null;
        this.toastService.showSuccess(message);
        this.loadList();
      },
      error: (err: any) => {
        this.retryingId = null;
        this.toastService.showError(
          err.error?.message || 'The order was saved, but it could not be marked as resolved.',
        );
        this.loadList();
      },
    });
  }

  /** Gives up on an order for good (administrators only). */
  dismiss(entry: ServerRejection): void {
    if (!this.isAdmin) return;
    if (!confirm('Dismiss this order? It will leave the review list and cannot be retried.')) return;

    this.rejectedOrderService.dismiss(entry.rejectedId).subscribe({
      next: () => {
        this.toastService.showSuccess('The order was dismissed.');
        this.loadList();
      },
      error: (err: any) => {
        this.toastService.showError(err.error?.message || 'Failed to dismiss the order.');
      },
    });
  }

  /** Saves the list as a JSON file, so a manager keeps a copy. */
  exportList(): void {
    if (this.rejections.length === 0) return;

    const blob = new Blob([JSON.stringify(this.rejections, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `refused-offline-orders-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();

    URL.revokeObjectURL(url);
  }

  private readList(key: string): any[] {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw === null ? [] : JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // Leave corrupt data untouched for recovery.
    }
    this.storageError = true;
    return [];
  }
}
