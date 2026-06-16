import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../services/order';

/**
 * Interactive POS Billing Component.
 * Manages cart operations, checkout processing, and physical receipt generation.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './billing.html',
  styleUrl: './billing.css',
})
export class BillingComponent implements OnInit {
  customers: any[] = [];
  mobilePhones: any[] = [];

  /** Holds the items currently added to the billing cart. */
  cart: any[] = [];

  selectedCustomerId: number | null = null;
  selectedPhoneId: number | null = null;
  orderQty: number = 1;

  grandTotal: number = 0;
  isProcessing: boolean = false;

  /** Stores the current timestamp for the receipt generation. */
  currentDate: Date = new Date();

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.loadInitialData();
  }

  /**
   * Retrieves the name of the currently selected customer for the print receipt.
   * Dynamically evaluates based on the selectedCustomerId.
   */
  get selectedCustomerName(): string {
    if (!this.selectedCustomerId) return '';
    const customer = this.customers.find(c => c.customerId === this.selectedCustomerId);
    return customer ? customer.customerName : '';
  }

  /**
   * Fetches active customers and available mobile phones (stock > 0) from the backend API.
   * Called upon component initialization and after successful transactions.
   */
  loadInitialData(): void {
    this.orderService.getAllCustomers().subscribe((res: any) => {
      this.customers = res.data || res || [];
    });

    this.orderService.getAllMobilePhones().subscribe((res: any) => {
      const phones = res.data || res || [];
      // Filter out out-of-stock items to prevent invalid UI selections
      this.mobilePhones = phones.filter((p: any) => p.stockQuantity > 0);
    });
  }

  /**
   * Validates the selected item and quantity, checks available inventory capacity,
   * and pushes the selection to the cart or aggregates an existing entry.
   */
  addToCart(): void {
    if (!this.selectedPhoneId) return alert('Please select a phone model!');
    if (this.orderQty < 1) return alert('Quantity must be at least 1!');

    const phone = this.mobilePhones.find((p) => p.phoneId == this.selectedPhoneId);
    if (!phone) return;

    if (this.orderQty > phone.stockQuantity) {
      return alert(`Not enough stock! Only ${phone.stockQuantity} available.`);
    }

    // Check if the item already exists in the cart to aggregate quantities
    const existingItem = this.cart.find((item) => item.phoneId === phone.phoneId);
    if (existingItem) {
      if (existingItem.orderQty + this.orderQty > phone.stockQuantity) {
        return alert(`Cannot add more. Exceeds available stock!`);
      }
      existingItem.orderQty += this.orderQty;
      // Also update the UI mapping quantities for the print bill
      existingItem.quantity = existingItem.orderQty;
      existingItem.subTotal = existingItem.orderQty * existingItem.unitPrice;
    } else {
      this.cart.push({
        phoneId: phone.phoneId,
        model: phone.model,
        brand: phone.brand,
        orderQty: this.orderQty,
        unitPrice: phone.sellingPrice,
        subTotal: this.orderQty * phone.sellingPrice,

        // Mappings specifically required for the physical HTML Print Receipt
        deviceName: `${phone.brand} ${phone.model}`,
        quantity: this.orderQty
      });
    }

    this.calculateTotal();
    this.selectedPhoneId = null; // Reset dropdown
    this.orderQty = 1;           // Reset quantity
  }

  /**
   * Removes a specific item from the cart array using its index.
   * @param index The array index of the item to be removed.
   */
  removeFromCart(index: number): void {
    this.cart.splice(index, 1);
    this.calculateTotal();
  }

  /**
   * Iterates through the cart items to calculate the aggregated grand total.
   */
  calculateTotal(): void {
    this.grandTotal = this.cart.reduce((sum, item) => sum + item.subTotal, 0);
  }

  /**
   * Constructs the payload according to the OrdersDTO specification and
   * submits the transaction to the backend API via OrderService.
   */
  placeOrder(): void {
    if (!this.selectedCustomerId) return alert('Please select a customer first!');
    if (this.cart.length === 0) return alert('Your cart is empty!');

    this.isProcessing = true;

    // Map cart UI models strictly to the expected backend DTO structure
    const orderDetailsPayload = this.cart.map((item) => ({
      phoneId: item.phoneId,
      orderQty: item.orderQty,
      unitPrice: item.unitPrice,
    }));

    const payload = {
      customerId: this.selectedCustomerId,
      totalAmount: this.grandTotal,
      orderDetails: orderDetailsPayload,
    };

    this.orderService.placeOrder(payload).subscribe({
      next: (res: any) => {
        alert('🎉 Order Placed Successfully! Stock has been updated.');
        this.cart = [];
        this.selectedCustomerId = null;
        this.grandTotal = 0;
        this.isProcessing = false;
        // Refresh inventory levels to accurately reflect the recent stock deductions
        this.loadInitialData();
      },
      error: (err: any) => {
        alert('Failed to place order. Check console.');
        console.error(err);
        this.isProcessing = false;
      },
    });
  }

  /**
   * Refreshes the current timestamp and triggers the browser's native print dialog.
   * The UI transformation is handled entirely by the @media print CSS rules.
   */
  printBill(): void {
    // Ensure the timestamp is precise at the exact moment of printing
    this.currentDate = new Date();
    window.print();
  }
}
