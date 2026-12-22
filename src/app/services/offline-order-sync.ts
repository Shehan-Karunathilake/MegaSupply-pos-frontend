import { Injectable, inject } from '@angular/core';
import {
  EMPTY,
  Observable,
  Subject,
  catchError,
  concatMap,
  defer,
  distinctUntilChanged,
  exhaustMap,
  filter,
  finalize,
  from,
  map,
  merge,
  of,
  reduce,
  share,
  skip,
  tap,
} from 'rxjs';
import { NetworkService } from './network.service';
import { OrderService } from './order';
import { RejectedOrderService } from './rejected-order';
import { ToastService } from './toast.service';

interface QueuedOrder {
  clientOrderId: string;
  [key: string]: unknown;
}

interface LocalRejection {
  order: QueuedOrder;
  reason: string;
  rejectedAt: string;
}

type Outcome = 'saved' | 'rejected' | 'waiting' | 'conflict' | 'invalid';
type Counts = Record<Outcome, number>;

function readQueue<T>(key: string): T[] {
  const raw = localStorage.getItem(key);
  const values = raw === null ? [] : JSON.parse(raw);
  if (!Array.isArray(values)) throw new Error('Invalid queue');
  return values;
}

@Injectable({ providedIn: 'root' })
export class OfflineOrderSync {
  private readonly network = inject(NetworkService);
  private readonly orders = inject(OrderService);
  private readonly review = inject(RejectedOrderService);
  private readonly toast = inject(ToastService);
  private readonly opened = new Subject<void>();
  private readonly reporting = new Set<string>();

  isReporting(id: string): boolean {
    return this.reporting.has(id);
  }

  // One subscription per workspace. Route changes must not restart an active batch.
  // Skip the initial network value so signing in on the dashboard alone does not replay orders.
  readonly completed$ = merge(
    this.opened,
    this.network.isOnline$.pipe(
      distinctUntilChanged(),
      skip(1),
      filter((online) => online),
    ),
  ).pipe(
    filter(() => this.network.isOnline),
    exhaustMap(() =>
      defer(() => this.runBatch()).pipe(
        catchError(() => {
          this.toast.showError(
            'Cannot update the offline queue. Check browser storage before retrying.',
          );
          return EMPTY;
        }),
      ),
    ),
    share(),
  );

  onBillingOpen(): void {
    this.opened.next();
  }

  enqueue(order: QueuedOrder): boolean {
    try {
      const pending = readQueue<QueuedOrder>('offlineOrders');
      if (pending.some((row) => row?.clientOrderId === order.clientOrderId)) {
        this.toast.showError(
          'This bill is already in the offline queue. Check it before retrying.',
        );
        return false;
      }
      localStorage.setItem('offlineOrders', JSON.stringify([...pending, order]));
      return true;
    } catch {
      this.toast.showError('Order not saved. Check browser storage. Your cart is still open.');
      return false;
    }
  }

  private runBatch(): Observable<Counts> {
    const batch = readQueue<QueuedOrder>('offlineOrders');
    if (!batch.length) return EMPTY;

    const frequencies = new Map<string, number>();
    for (const order of batch) {
      const id = order?.clientOrderId;
      frequencies.set(id, (frequencies.get(id) ?? 0) + 1);
    }

    const counts: Counts = { saved: 0, rejected: 0, waiting: 0, conflict: 0, invalid: 0 };
    return from(batch).pipe(
      concatMap((order): Observable<Outcome> => {
        const id = order?.clientOrderId;
        // Never send unidentifiable records or discard two different bills carrying one ID.
        if (typeof id !== 'string' || !id.trim() || id.length > 64 || frequencies.get(id) !== 1) {
          return of('invalid');
        }
        if (!this.network.isOnline) return of('waiting');
        return this.orders.placeOrder(order).pipe(
          map((): Outcome => {
            this.removePending(id);
            return 'saved';
          }),
          catchError((error): Observable<Outcome> => {
            if ([400, 404, 422].includes(error?.status)) {
              return this.park(order, error.error?.data || error.error?.message);
            }
            // A confirmed replay returns 201. A generic 409 is not proof of payment.
            if (error?.status === 409) return of('conflict');
            if (typeof error?.status !== 'number') throw error;
            return of('waiting');
          }),
        );
      }),
      reduce((totals, outcome) => {
        totals[outcome]++;
        return totals;
      }, counts),
      tap((result) => this.notify(result)),
    );
  }

  private removePending(id: string): void {
    // Re-read so a bill added during the request is not overwritten.
    const pending = readQueue<QueuedOrder>('offlineOrders');
    const index = pending.findIndex((order) => order?.clientOrderId === id);
    if (index < 0) return;
    pending.splice(index, 1);
    localStorage.setItem('offlineOrders', JSON.stringify(pending));
  }

  private park(order: QueuedOrder, detail: unknown): Observable<Outcome> {
    const reason = typeof detail === 'string' && detail ? detail.slice(0, 500) : 'Order rejected';
    const entry = { order, reason, rejectedAt: new Date().toISOString() };
    const refused = readQueue<LocalRejection>('rejectedOfflineOrders');
    // Save a durable copy before removing the queued sale.
    if (!refused.some((row) => row?.order?.clientOrderId === order.clientOrderId)) {
      localStorage.setItem('rejectedOfflineOrders', JSON.stringify([...refused, entry]));
    }
    this.removePending(order.clientOrderId);
    this.reporting.add(order.clientOrderId);
    return this.review.record(entry).pipe(
      finalize(() => this.reporting.delete(order.clientOrderId)),
      tap(() => this.removeReported(order.clientOrderId)),
      map((): Outcome => 'rejected'),
      // Offline Review retries the local report if this upload fails.
      catchError(() => of<Outcome>('rejected')),
    );
  }

  removeReported(id: string): void {
    if (!id) return;
    const entries = readQueue<LocalRejection>('rejectedOfflineOrders');
    const remaining = entries.filter((entry) => entry?.order?.clientOrderId !== id);
    if (entries.length !== remaining.length) {
      localStorage.setItem('rejectedOfflineOrders', JSON.stringify(remaining));
    }
  }

  private notify(counts: Counts): void {
    const pending = readQueue<QueuedOrder>('offlineOrders').length;
    const summary =
      'Synced: ' + counts.saved + '. Rejected: ' + counts.rejected + '. Waiting: ' + pending + '.';
    if (counts.rejected || counts.invalid || counts.conflict) {
      let action = counts.rejected ? ' Open Offline Review.' : '';
      if (counts.conflict) action += ' Conflicts kept on this device. Check Order history.';
      if (counts.invalid) action += ' Missing or duplicate IDs need manual review.';
      this.toast.showError(summary + action);
    } else if (pending || counts.waiting) {
      this.toast.showWarning(summary + ' Reopen Billing when connected to retry.');
    } else {
      this.toast.showSuccess(summary);
    }
  }
}
