import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrderService } from '../../services/order';
import { AccessoryService } from '../../services/accessory'; // 💡 NEW: Import AccessoryService

/**
 * Component responsible for displaying transaction history and detailed invoice views.
 * Manages the retrieval of order records and cross-references device/accessory IDs with the inventory.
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
  /** Holds the list of completed orders retrieved from the backend API. */
  ordersList: any[] = [];

  /** Stores the inventory of mobile phones for ID-to-Name resolution. */
  mobilePhones: any[] = [];

  /** 💡 NEW: Stores the inventory of accessories for ID-to-Name resolution. */
  accessories: any[] = [];

  /** Holds the currently selected order object to be displayed within the invoice modal. */
  selectedOrder: any = null;

  constructor(
    private orderService: OrderService,
    private accessoryService: AccessoryService // 💡 NEW: Inject AccessoryService
  ) {}

  ngOnInit(): void {
    this.loadOrders();
    this.loadPhones();
    this.loadAccessories(); // 💡 NEW: Load accessories on init
  }

  /**
   * Subscribes to the OrderService to fetch all historical transaction records.
   * The retrieved list is reversed to display the most recent transactions at the top.
   */
  loadOrders(): void {
    this.orderService.getAllOrders().subscribe({
      next: (res: any) => {
        this.ordersList = res.data || res || [];
        this.ordersList.reverse(); // Reverse to show newest first
      },
      error: (err: any) => {
        console.error('Failed to retrieve order history:', err);
      },
    });
  }

  /**
   * Fetches the complete list of mobile phones from the inventory.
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
   * 💡 NEW: Fetches the complete list of accessories from the inventory.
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
   * @param order The specific transaction record selected by the user.
   */
  viewDetails(order: any): void {
    this.selectedOrder = order;
  }

  /**
   * Closes the detailed invoice modal.
   */
  closeModal(): void {
    this.selectedOrder = null;
  }

  /**
   * 💡 NEW: Resolves an item's brand and model name by intelligently checking
   * whether it is a Mobile Phone or an Accessory.
   *
   * @param item The specific order detail row.
   * @returns A formatted string containing the brand and model/itemName.
   */
  getItemName(item: any): string {
    // Check if the item is a Mobile Phone
    if (item.phoneId != null) {
      const phone = this.mobilePhones.find(p => p.phoneId === item.phoneId);
      return phone ? `${phone.brand} ${phone.model}` : `Unknown Phone (ID: ${item.phoneId})`;
    }
    // Check if the item is an Accessory
    else if (item.accessoryId != null) {
      const acc = this.accessories.find(a => a.accessoryId === item.accessoryId);
      return acc ? `${acc.brand} ${acc.itemName}` : `Unknown Accessory (ID: ${item.accessoryId})`;
    }

    return 'Unknown Item';
  }
}
