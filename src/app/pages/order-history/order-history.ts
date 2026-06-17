import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrderService } from '../../services/order';

/**
 * Component responsible for displaying transaction history and detailed invoice views.
 * Manages the retrieval of order records and cross-references device IDs with the inventory.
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

  /** Stores the inventory of mobile phones for ID-to-Name resolution in order details. */
  mobilePhones: any[] = [];

  /** Holds the currently selected order object to be displayed within the invoice modal. */
  selectedOrder: any = null;

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.loadOrders();
    this.loadPhones();
  }

  /**
   * Subscribes to the OrderService to fetch all historical transaction records.
   * The retrieved list is reversed to display the most recent transactions at the top.
   */
  loadOrders(): void {
    this.orderService.getAllOrders().subscribe({
      next: (res: any) => {
        // Safely extract the data payload from the standard REST response
        this.ordersList = res.data || res || [];

        // Reverse the array to ensure chronological descending order (newest first)
        this.ordersList.reverse();
      },
      error: (err: any) => {
        console.error('Failed to retrieve order history:', err);
      },
    });
  }

  /**
   * Fetches the complete list of mobile phones from the inventory.
   * Required to dynamically map the raw phone IDs in the order details to readable brand and model names.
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
   * Triggers the display of the detailed invoice modal.
   * * @param order The specific transaction record selected by the user.
   */
  viewDetails(order: any): void {
    this.selectedOrder = order;
  }

  /**
   * Closes the detailed invoice modal by clearing the selected order state.
   */
  closeModal(): void {
    this.selectedOrder = null;
  }

  /**
   * Resolves a physical device's brand and model name using its unique identifier.
   *
   * @param phoneId The unique ID of the mobile phone stored in the order details.
   * @returns A formatted string containing the brand and model, or a fallback tag if not found.
   */
  getDeviceName(phoneId: number): string {
    const phone = this.mobilePhones.find(p => p.phoneId === phoneId);
    return phone ? `${phone.brand} ${phone.model}` : `Unknown Device (ID: ${phoneId})`;
  }
}
