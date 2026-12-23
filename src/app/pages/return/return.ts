import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
// Fixed relative paths: traversed up two directories instead of three
import { ReturnService, ReturnRequestDTO } from '../../services/return.service';
import { ToastService } from '../../services/toast.service';

/**
 * Component responsible for handling product returns and financial refunds.
 * Strictly checks for ADMIN privileges before allowing transaction modifications.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-return',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './return.html',
  styleUrl: './return.css',
})
export class ReturnComponent implements OnInit {
  /**
   * Initializes the data payload matching the Backend DTO.
   * Defaults to 'MOBILE_PHONE' and a quantity of 1.
   */
  returnRequest: ReturnRequestDTO = {
    orderId: null,
    itemId: null,
    itemType: 'MOBILE_PHONE',
    returnedQuantity: 1,
    returnReason: '',
  };

  /** State flag to prevent multiple submissions while an API call is in progress. */
  isProcessing: boolean = false;
  private readonly pendingKey = 'megaSupply.pendingReturn.v1';
  pending = false;
  receipt = '';

  /** State flag to enforce Role-Based Access Control (RBAC) on the UI. */
  isAdmin: boolean = false;

  /**
   * Constructor for dependency injection.
   *
   * @param returnService Handles HTTP communications for return processing.
   * @param toastService Provides modern, non-intrusive UI feedback notifications.
   */
  constructor(
    private returnService: ReturnService,
    private toastService: ToastService,
  ) {}

  /**
   * Lifecycle hook initialized upon component mounting.
   * Resolves the user's RBAC profile to secure sensitive UI elements.
   */
  ngOnInit(): void {
    // Security Check: Only Administrators can process returns and deduct revenue
    this.isAdmin = localStorage.getItem('userRole') === 'ADMIN';
    if (!this.isAdmin) return;
    try {
      const raw = sessionStorage.getItem(this.pendingKey);
      if (raw) {
        const saved = JSON.parse(raw);
        if (!saved?.clientReturnId || !saved.orderId || !saved.itemId) throw new Error();
        this.returnRequest = { ...saved, returnReason: '' };
        this.pending = true;
      }
    } catch {
      this.pending = true;
      this.toastService.showWarning('Check return history before clearing the pending refund.');
    }
  }

  processReturn(): void {
    if (this.isProcessing || !this.isAdmin) return;
    const { orderId, itemId, itemType, returnedQuantity, returnReason } = this.returnRequest;
    if (![orderId, itemId, returnedQuantity].every(n => n != null && Number.isSafeInteger(n) && n > 0)) {
      this.toastService.showWarning('Enter a positive whole number for each ID and quantity.');
      return;
    }
    if (returnReason.length > 255) {
      this.toastService.showWarning('Keep the return reason to 255 characters or fewer.');
      return;
    }
    if (this.pending && !this.returnRequest.clientReturnId) {
      this.toastService.showWarning('Check return history and clear the pending form first.');
      return;
    }
    if (!window.confirm('Confirm refund for order #' + orderId + '? This updates stock, revenue and loyalty.')) return;

    // Save before sending. A lost response or reload in this tab keeps the same reference.
    // Free-text remarks stay out of session storage.
    try {
      const clientReturnId = this.returnRequest.clientReturnId ??
        Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
      sessionStorage.setItem(this.pendingKey, JSON.stringify({ orderId, itemId, itemType, returnedQuantity, clientReturnId }));
      this.returnRequest.clientReturnId = clientReturnId;
    } catch {
      this.toastService.showError('Could not save a retry reference. No request sent. Check browser storage.');
      return;
    }
    this.pending = true;
    this.receipt = '';
    this.isProcessing = true;
    this.returnService.processReturn({ ...this.returnRequest }).subscribe({
      next: res => {
        this.isProcessing = false;
        this.receipt = 'Order #' + orderId + ' · ' + res.data;
        this.toastService.showSuccess(this.receipt);
        this.clearRequest(this.returnRequest.clientReturnId);
      },
      error: err => {
        this.isProcessing = false;
        this.toastService.showError(err.error?.data || err.error?.message ||
          'Refund status unknown. Check return history before retrying.');
      },
    });
  }

  resetForm(): void {
    if (this.isProcessing) return;
    if (this.pending && !window.confirm('Have you checked return history? Clearing discards the retry reference. A new submission can create another refund.')) return;
    this.receipt = '';
    this.clearRequest();
  }

  private clearRequest(completedId?: string): void {
    try {
      // A response from a previous view must not discard a newer pending refund.
      if (completedId) {
        const stored = sessionStorage.getItem(this.pendingKey);
        if (stored && JSON.parse(stored).clientReturnId !== completedId) return;
      }
      sessionStorage.removeItem(this.pendingKey);
    } catch {
      this.toastService.showWarning('Could not clear this reference. Check return history before continuing.');
      return;
    }
    this.pending = false;
    this.returnRequest = {
      orderId: null,
      itemId: null,
      itemType: 'MOBILE_PHONE',
      returnedQuantity: 1,
      returnReason: '',
    };
  }
}
