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
    refundAmount: null,
    returnReason: '',
  };

  /** State flag to prevent multiple submissions while an API call is in progress. */
  isProcessing: boolean = false;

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
  }

  /**
   * Validates input fields and dispatches the return request to the Spring Boot Backend.
   * Prompts the user for final confirmation before executing the financial deduction.
   */
  processReturn(): void {
    // 1. Pre-flight validation for mandatory fields
    if (
      !this.returnRequest.orderId ||
      !this.returnRequest.itemId ||
      !this.returnRequest.refundAmount
    ) {
      this.toastService.showWarning(
        'Please fill all mandatory fields (Order ID, Item ID, Refund Amount).',
      );
      return;
    }

    // 2. Await explicit administrative confirmation
    if (
      confirm(
        'Are you sure you want to process this return? This action will automatically replenish inventory and deduct the refunded amount from the daily revenue.',
      )
    ) {
      this.isProcessing = true;

      // 3. Dispatch the payload to the backend API
      this.returnService.processReturn(this.returnRequest).subscribe({
        next: (res: any) => {
          this.toastService.showSuccess(
            'Return processed successfully! Financial ledgers updated.',
          );
          this.resetForm();
          this.isProcessing = false;
        },
        error: (err: any) => {
          this.toastService.showError(
            err.error?.message || 'Failed to process return. Check Order ID and Item details.',
          );
          this.isProcessing = false;
          console.error('Return Processing Error:', err);
        },
      });
    }
  }

  /**
   * Clears the form data securely and resets the payload to its default state.
   */
  resetForm(): void {
    this.returnRequest = {
      orderId: null,
      itemId: null,
      itemType: 'MOBILE_PHONE',
      returnedQuantity: 1,
      refundAmount: null,
      returnReason: '',
    };
  }
}
