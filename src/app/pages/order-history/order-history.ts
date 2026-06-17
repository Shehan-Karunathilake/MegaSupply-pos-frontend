import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrderService } from '../../services/order';

/**
 * Component responsible for displaying the complete transaction history.
 * Fetches and presents a tabular view of all historical orders including their dates and totals.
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

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.loadOrders();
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
}
