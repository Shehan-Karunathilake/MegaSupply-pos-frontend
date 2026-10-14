import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { ReturnService } from '../../services/return.service';
import { MobilePhoneService } from '../../services/mobile-phone';
import { AccessoryService } from '../../services/accessory';
import { ToastService } from '../../services/toast.service';

/**
 * Return history for administrators: every refund with the item, quantity, amount, reason, who processed it
 * and when. Item names are looked up from the phone and accessory lists.
 */
@Component({
  selector: 'app-return-history',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './return-history.html',
  styleUrl: './return-history.css',
})
export class ReturnHistoryComponent implements OnInit {
  returns: any[] = [];
  searchText: string = '';
  isLoading: boolean = true;

  private phoneNames = new Map<number, string>();
  private accessoryNames = new Map<number, string>();

  constructor(
    private returnService: ReturnService,
    private mobilePhoneService: MobilePhoneService,
    private accessoryService: AccessoryService,
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading = true;

    forkJoin({
      returns: this.returnService.getHistory(),
      // The item names are only a convenience, so a failure here must not hide the history itself
      phones: this.mobilePhoneService.getAllMobilePhones().pipe(catchError(() => of({ data: [] }))),
      accessories: this.accessoryService.getAllAccessories().pipe(catchError(() => of({ data: [] }))),
    }).subscribe({
      next: (result: any) => {
        this.returns = result.returns.data || [];
        (result.phones.data || result.phones || []).forEach((p: any) =>
          this.phoneNames.set(p.phoneId, `${p.brand} ${p.model}`),
        );
        (result.accessories.data || result.accessories || []).forEach((a: any) =>
          this.accessoryNames.set(a.accessoryId, `${a.brand} ${a.itemName}`),
        );
        this.isLoading = false;
      },
      error: (err: any) => {
        this.isLoading = false;
        this.toastService.showError('Failed to load the return history.');
        console.error('Error loading return history:', err);
      },
    });
  }

  /** A readable item name, or the type and id when the item no longer exists. */
  itemName(entry: any): string {
    const name =
      entry.itemType === 'MOBILE_PHONE'
        ? this.phoneNames.get(entry.itemId)
        : this.accessoryNames.get(entry.itemId);
    return name || `${entry.itemType === 'MOBILE_PHONE' ? 'Phone' : 'Accessory'} #${entry.itemId}`;
  }

  /** The returns that match the search box (order number, item, reason or the person who processed it). */
  get filteredReturns(): any[] {
    const text = this.searchText.trim().toLowerCase();
    if (!text) return this.returns;

    return this.returns.filter(
      (r) =>
        String(r.orderId).includes(text) ||
        this.itemName(r).toLowerCase().includes(text) ||
        (r.returnReason || '').toLowerCase().includes(text) ||
        (r.processedBy || '').toLowerCase().includes(text),
    );
  }

  /** Total refunded in the rows that are currently shown. */
  get totalRefunded(): number {
    return this.filteredReturns.reduce((sum, r) => sum + (r.refundAmount || 0), 0);
  }
}
