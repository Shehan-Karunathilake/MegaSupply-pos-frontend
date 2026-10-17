import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../services/order';
import { AccessoryService } from '../../services/accessory';
import { ReturnService } from '../../services/return.service';
import { toDateKey } from '../reports/report-builder';
import { ToastService } from '../../services/toast.service'; // 💡 IMPORT THIS for UI notifications

/**
 * Component responsible for displaying transaction history and detailed invoice views.
 * Manages the retrieval of order records, cross-references device/accessory IDs with the inventory,
 * integrates UI Role-Based Access Control (RBAC), and handles secure PDF report downloads.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-order-history',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './order-history.html',
  styleUrl: './order-history.css',
})
export class OrderHistoryComponent implements OnInit {
  /** Holds the list of completed orders retrieved from the backend API. */
  ordersList: any[] = [];

  /** Stores the inventory of mobile phones for dynamic ID-to-Name resolution. */
  mobilePhones: any[] = [];

  /** Stores the inventory of accessories for dynamic ID-to-Name resolution. */
  accessories: any[] = [];

  /** Holds the currently selected order object to be displayed within the detailed invoice modal. */
  selectedOrder: any = null;

  /** 💡 NEW: Tracks if the PDF download process is currently active to disable the button and show a loading spinner. */
  isDownloading: boolean = false;

  /** 💡 NEW: State flag indicating if the current user has ADMIN privileges. */
  isAdmin: boolean = false;

  /** The chosen first and last day ("YYYY-MM-DD"). Only the orders in these dates are loaded. */
  from: string = '';
  to: string = '';
  isLoading: boolean = false;

  /** For administrators: how much was refunded for each order number. */
  private refundedByOrder = new Map<number, number>();

  /**
   * Constructor for dependency injection of required services.
   *
   * @param orderService Service to handle orders, mobile phone data, and PDF extraction.
   * @param accessoryService Service to handle accessory inventory data.
   * @param toastService Service to provide non-intrusive UI alerts.
   */
  constructor(
    private orderService: OrderService,
    private accessoryService: AccessoryService,
    private toastService: ToastService, // 💡 INJECTED TOAST SERVICE
    private returnService: ReturnService,
  ) {}

  /**
   * Lifecycle hook that is called after Angular has initialized all data-bound properties.
   * Establishes the RBAC state and triggers the parallel loading of orders, phones, and accessories.
   */
  ngOnInit(): void {
    // 💡 NEW: Extract and validate the user role to enforce UI-level security constraints
    this.isAdmin = localStorage.getItem('userRole') === 'ADMIN';


    // Show the last 30 days by default (the user can change the dates)
    const today = new Date();
    this.to = toDateKey(today);
    this.from = toDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29));

    this.loadOrders();
    if (this.isAdmin) {
      this.loadReturns();
    }
    this.loadPhones();
    this.loadAccessories();
  }

  /**
   * Subscribes to the OrderService to fetch all historical transaction records.
   * The retrieved list is automatically reversed to chronologically display the most recent transactions first.
   */
  /** Loads ONLY the orders in the chosen dates (newest first), not every order ever made. */
  loadOrders(): void {
    if (!this.from || !this.to || this.from > this.to) {
      this.ordersList = [];
      this.toastService.showWarning('Please choose a valid range: the first day cannot be after the last day.');
      return;
    }

    this.isLoading = true;
    this.orderService.searchOrders(this.from, this.to).subscribe({
      next: (res: any) => {
        this.ordersList = res.data || res || [];
        this.isLoading = false;
      },
      error: (err: any) => {
        this.isLoading = false;
        this.toastService.showError(err.error?.message || 'Failed to load the orders for these dates.');
        console.error('Failed to retrieve order history from the server:', err);
      },
    });
  }

  /** Called when the user changes a date. */
  onRangeChange(): void {
    this.loadOrders();
  }

  /** Administrators only: loads the refunds, so each order can show how much of it was returned. */
  loadReturns(): void {
    this.returnService.getHistory().subscribe({
      next: (res: any) => {
        this.refundedByOrder.clear();
        for (const entry of res.data || []) {
          const total = this.refundedByOrder.get(entry.orderId) || 0;
          this.refundedByOrder.set(entry.orderId, total + (entry.refundAmount || 0));
        }
      },
      error: (err: any) => {
        // The refund column is extra information, so a failure must not break the page
        console.error('Failed to retrieve the return history:', err);
      },
    });
  }

  /** The total refunded for one order (0 when nothing was returned). */
  returnedAmount(order: any): number {
    return this.refundedByOrder.get(order.orderId) || 0;
  }

  /**
   * Fetches the complete list of mobile phones from the inventory database.
   */
  loadPhones(): void {
    this.orderService.getAllMobilePhones().subscribe({
      next: (res: any) => {
        this.mobilePhones = res.data || res || [];
      },
      error: (err: any) => {
        console.error('Failed to retrieve mobile phones inventory:', err);
      },
    });
  }

  /**
   * Fetches the complete list of accessories from the inventory database.
   */
  loadAccessories(): void {
    this.accessoryService.getAllAccessories().subscribe({
      next: (res: any) => {
        this.accessories = res.data || res || [];
      },
      error: (err: any) => {
        console.error('Failed to retrieve accessories inventory:', err);
      },
    });
  }

  /**
   * Triggers the display of the detailed invoice modal.
   *
   * @param order The specific transaction record selected by the user.
   */
  viewDetails(order: any): void {
    this.selectedOrder = order;
  }

  /**
   * Closes the detailed invoice modal and clears the selected order state.
   */
  closeModal(): void {
    this.selectedOrder = null;
  }

  /**
   * Resolves an item's brand and model name by intelligently checking
   * whether the payload reference belongs to a Mobile Phone or an Accessory.
   *
   * @param item The specific order detail row from the transaction payload.
   * @returns A formatted string containing the resolved brand and model/itemName.
   */
  getItemName(item: any): string {
    if (item.phoneId != null) {
      const phone = this.mobilePhones.find((p: any) => p.phoneId === item.phoneId);
      return phone ? `${phone.brand} ${phone.model}` : `Unknown Phone (ID: ${item.phoneId})`;
    } else if (item.accessoryId != null) {
      const acc = this.accessories.find((a: any) => a.accessoryId === item.accessoryId);
      return acc ? `${acc.brand} ${acc.itemName}` : `Unknown Accessory (ID: ${item.accessoryId})`;
    }

    return 'Unknown Item';
  }

  /**
   * Formats the raw payment method string into a user-friendly badge label.
   * Provides a fallback to 'Cash' for legacy records lacking explicit payment metadata.
   *
   * @param method The raw payment method string from the database (e.g., 'CARD').
   * @returns A formatted, readable string tailored for UI display.
   */
  getPaymentMethodLabel(method: string): string {
    if (!method) return 'Cash';

    switch (method.toUpperCase()) {
      case 'CARD':
        return 'Credit/Debit Card';
      case 'BANK_TRANSFER':
        return 'Bank Transfer';
      case 'CASH':
      default:
        return 'Cash';
    }
  }

  /**
   * 💡 NEW: Initiates the process to download the comprehensive Sales & Profit PDF report.
   * Utilizes Blob processing to securely stream and save the file to the client's local machine.
   * NOTE: The corresponding UI button is strictly protected via RBAC (*ngIf="isAdmin").
   */
  downloadPdfReport(): void {
    this.isDownloading = true;

    this.orderService.exportSalesToPDF().subscribe({
      next: (blob: Blob) => {
        // 1. Create a temporary invisible anchor (<a>) element in the DOM
        const a = document.createElement('a');

        // 2. Create a temporary local URL representing the downloaded Blob data
        const objectUrl = URL.createObjectURL(blob);
        a.href = objectUrl;

        // 3. Set a dynamic filename with a timestamp
        const dateStr = new Date().toISOString().replace(/T/, '_').replace(/:/g, '-').split('.')[0];
        a.download = `MegaSupply_Sales_Report_${dateStr}.pdf`;

        // 4. Programmatically trigger the browser's download prompt
        a.click();

        // 5. Revoke the object URL to free up browser memory
        URL.revokeObjectURL(objectUrl);

        this.isDownloading = false;
        this.toastService.showSuccess('Report successfully downloaded!');
      },
      error: (err: any) => {
        console.error('Failed to download PDF report:', err);
        this.isDownloading = false;

        // Handle explicit HTTP 403 Forbidden errors if a non-admin bypasses the UI
        if (err.status === 403) {
          this.toastService.showError(
            'Access Denied: You lack permissions to download financial reports.',
          );
        } else {
          this.toastService.showError('Failed to generate report. Please try again later.');
        }
      },
    });
  }
}
