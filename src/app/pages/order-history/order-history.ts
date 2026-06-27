import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrderService } from '../../services/order';
import { AccessoryService } from '../../services/accessory';

/**
 * Component responsible for displaying transaction history and detailed invoice views.
 * Manages the retrieval of order records, cross-references device/accessory IDs with the inventory,
 * and renders vital financial analytics including per-transaction net profit.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-order-history',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './order-history.html',
  styleUrl: './order-history.css',
})
export class OrderHistoryComponent implements OnInit {
  /** * Holds the list of completed orders retrieved from the backend API.
   * Now includes the 'totalProfit' metric within each order object.
   */
  ordersList: any[] = [];

  /** Stores the inventory of mobile phones for dynamic ID-to-Name resolution. */
  mobilePhones: any[] = [];

  /** Stores the inventory of accessories for dynamic ID-to-Name resolution. */
  accessories: any[] = [];

  /** Holds the currently selected order object to be displayed within the detailed invoice modal. */
  selectedOrder: any = null;

  /**
   * Injects required services for fetching order history and inventory data.
   *
   * @param orderService Service to handle orders and mobile phone data.
   * @param accessoryService Service to handle accessory inventory data.
   */
  constructor(
    private orderService: OrderService,
    private accessoryService: AccessoryService,
  ) {}

  /**
   * Lifecycle hook that is called after Angular has initialized all data-bound properties.
   * Triggers the parallel loading of orders, phones, and accessories.
   */
  ngOnInit(): void {
    this.loadOrders();
    this.loadPhones();
    this.loadAccessories();
  }

  /**
   * Subscribes to the OrderService to fetch all historical transaction records.
   * The retrieved list is automatically reversed to chronologically display the most recent transactions first.
   */
  loadOrders(): void {
    this.orderService.getAllOrders().subscribe({
      next: (res: any) => {
        this.ordersList = res.data || res || [];
        this.ordersList.reverse();
      },
      error: (err: any) => {
        console.error('Failed to retrieve order history from the server:', err);
      },
    });
  }

  /**
   * Fetches the complete list of mobile phones from the inventory database.
   * Crucial for resolving raw phone IDs into human-readable brand and model names on the invoice.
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
   * Crucial for resolving raw accessory IDs into human-readable brand and item names on the invoice.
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
   * @param order The specific transaction record selected by the user from the data table.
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
    // Check if the item is a Mobile Phone
    if (item.phoneId != null) {
      const phone = this.mobilePhones.find((p) => p.phoneId === item.phoneId);
      return phone ? `${phone.brand} ${phone.model}` : `Unknown Phone (ID: ${item.phoneId})`;
    }
    // Check if the item is an Accessory
    else if (item.accessoryId != null) {
      const acc = this.accessories.find((a) => a.accessoryId === item.accessoryId);
      return acc ? `${acc.brand} ${acc.itemName}` : `Unknown Accessory (ID: ${item.accessoryId})`;
    }

    return 'Unknown Item';
  }

  /**
   * Formats the raw payment method string into a user-friendly badge label.
   * Provides a fallback to 'Cash' for legacy records lacking explicit payment metadata.
   *
   * @param method The raw payment method string from the database (e.g., 'CARD', 'BANK_TRANSFER').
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
}
