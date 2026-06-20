import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Importing the data services and UI notification utility
import { OrderService } from '../../services/order';
import { AccessoryService } from '../../services/accessory';
import { ToastService } from '../../services/toast.service';

/**
 * Interactive POS Billing Component.
 * Manages cart operations, Barcode scanning, checkout processing, suspended transactions (Hold Bills), and physical receipt generation.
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
  // Master arrays for inventory data
  customers: any[] = [];
  mobilePhones: any[] = [];
  accessories: any[] = [];

  /** Holds the items currently added to the billing cart. */
  cart: any[] = [];

  /**
   * Array to temporarily store suspended transactions.
   * Each element represents a saved cart state (items, customer, total) to be resumed later.
   */
  heldBills: any[] = [];

  // UI state variables for manual selection
  selectedCustomerId: number | null = null;
  selectedPhoneId: number | null = null;
  selectedAccessoryId: number | null = null;
  orderQty: number = 1;

  grandTotal: number = 0;
  isProcessing: boolean = false;

  /** Stores the current timestamp for the receipt generation. */
  currentDate: Date = new Date();

  // --- BARCODE SCANNER INTEGRATION ---
  scannedBarcode: string = '';
  @ViewChild('barcodeScanner') barcodeScannerInput!: ElementRef;

  constructor(
    private orderService: OrderService,
    private accessoryService: AccessoryService,
    private toastService: ToastService
  ) {}

  ngOnInit(): void {
    this.loadInitialData();
  }

  /**
   * Retrieves the name of the currently selected customer for the print receipt.
   */
  get selectedCustomerName(): string {
    if (!this.selectedCustomerId) return '';
    const customer = this.customers.find((c) => c.customerId === this.selectedCustomerId);
    return customer ? customer.customerName : '';
  }

  /**
   * Fetches active customers, available mobile phones, and accessories from the backend API.
   * Excludes items with zero stock to prevent invalid transactions.
   */
  loadInitialData(): void {
    // Load Customers
    this.orderService.getAllCustomers().subscribe({
      next: (res: any) => (this.customers = res.data || res || []),
      error: (err: any) => console.error('Error loading customers:', err),
    });

    // Load Mobile Phones
    this.orderService.getAllMobilePhones().subscribe({
      next: (res: any) => {
        const phones = res.data || res || [];
        this.mobilePhones = phones.filter((p: any) => p.stockQuantity > 0);
      },
      error: (err: any) => console.error('Error loading phones:', err),
    });

    // Load Accessories
    this.accessoryService.getAllAccessories().subscribe({
      next: (res: any) => {
        const accs = res.data || res || [];
        this.accessories = accs.filter((a: any) => a.stockQuantity > 0);
      },
      error: (err: any) => console.error('Error loading accessories:', err),
    });
  }

  /**
   * Listens to the Barcode Scanner 'Enter' event.
   * Dynamically searches both Phones and Accessories arrays and adds to cart instantly.
   */
  onBarcodeScanned(): void {
    if (!this.scannedBarcode || this.scannedBarcode.trim() === '') return;

    const scannedCode = this.scannedBarcode.trim();
    let itemFound = false;

    // 1. Search in Mobile Phones (Using IMEI or Barcode)
    const phone = this.mobilePhones.find(
      (p) => p.imeiNumber === scannedCode || p.barcode === scannedCode
    );
    if (phone) {
      this.processItemIntoCart(phone, 'phone', 1); // Default scan qty is 1
      itemFound = true;
    }

    // 2. Search in Accessories (Using Barcode)
    if (!itemFound) {
      const accessory = this.accessories.find((a) => a.barcode === scannedCode);
      if (accessory) {
        this.processItemIntoCart(accessory, 'accessory', 1);
        itemFound = true;
      }
    }

    // 3. Handle Not Found
    if (!itemFound) {
      this.toastService.showError(`Item not found for barcode: ${scannedCode}`);
    }

    // 4. Reset scanner input and auto-focus for the next rapid scan
    this.scannedBarcode = '';
    setTimeout(() => {
      if (this.barcodeScannerInput) {
        this.barcodeScannerInput.nativeElement.focus();
      }
    }, 10);
  }

  /**
   * Manually adds a selected Mobile Phone from the UI dropdown.
   */
  addManualPhone(): void {
    if (!this.selectedPhoneId) return this.toastService.showWarning('Please select a phone model!');
    if (this.orderQty < 1) return this.toastService.showWarning('Quantity must be at least 1!');

    const phone = this.mobilePhones.find((p) => p.phoneId == this.selectedPhoneId);
    if (phone) this.processItemIntoCart(phone, 'phone', this.orderQty);

    this.selectedPhoneId = null; // Reset dropdown
    this.orderQty = 1; // Reset quantity
  }

  /**
   * Manually adds a selected Accessory from the UI dropdown.
   */
  addManualAccessory(): void {
    if (!this.selectedAccessoryId) return this.toastService.showWarning('Please select an accessory!');
    if (this.orderQty < 1) return this.toastService.showWarning('Quantity must be at least 1!');

    const accessory = this.accessories.find((a) => a.accessoryId == this.selectedAccessoryId);
    if (accessory) this.processItemIntoCart(accessory, 'accessory', this.orderQty);

    this.selectedAccessoryId = null; // Reset dropdown
    this.orderQty = 1; // Reset quantity
  }

  /**
   * Core logic to validate stock, aggregate existing items, and push new items to the cart.
   * Standardizes the payload for both Phones and Accessories.
   */
  private processItemIntoCart(item: any, type: 'phone' | 'accessory', qty: number): void {
    const isPhone = type === 'phone';
    const itemId = isPhone ? item.phoneId : item.accessoryId;
    const stock = item.stockQuantity;
    const price = item.sellingPrice;
    const name = isPhone ? `${item.brand} ${item.model}` : `${item.brand} ${item.itemName}`;

    // Validate available inventory
    if (qty > stock) {
      this.toastService.showWarning(`Not enough stock! Only ${stock} available.`);
      return;
    }

    // Check if the item already exists in the cart to aggregate quantities
    const existingItem = this.cart.find((c) =>
      isPhone ? c.phoneId === itemId : c.accessoryId === itemId
    );

    if (existingItem) {
      if (existingItem.orderQty + qty > stock) {
        this.toastService.showWarning(`Cannot add more. Exceeds available stock!`);
        return;
      }
      existingItem.orderQty += qty;
      existingItem.quantity = existingItem.orderQty; // For print binding
      existingItem.subTotal = existingItem.orderQty * existingItem.unitPrice;
      this.toastService.showSuccess(`Updated quantity for ${name}`);
    } else {
      // Add new distinct item to cart
      this.cart.push({
        isPhone: isPhone,
        phoneId: isPhone ? itemId : null,
        accessoryId: !isPhone ? itemId : null,
        brand: item.brand,
        model: isPhone ? item.model : item.itemName,
        orderQty: qty,
        unitPrice: price,
        subTotal: qty * price,
        deviceName: name,
        quantity: qty,
      });
      this.toastService.showSuccess(`Added ${name} to cart`);
    }

    this.calculateTotal();
  }

  /**
   * Removes a specific item from the cart array using its index.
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

  // ==========================================
  // TRANSACTION HOLD & RESUME LOGIC
  // ==========================================

  /**
   * Suspends the current transaction by saving the active cart state (items, customer, total)
   * into the 'heldBills' array and subsequently clearing the active cart.
   * This allows the cashier to serve the next customer without losing data.
   */
  holdCurrentBill(): void {
    if (this.cart.length > 0) {
      // 1. Save the current state securely into the 'heldBills' array
      this.heldBills.push({
        customerId: this.selectedCustomerId,
        cartItems: [...this.cart], // Using spread operator to clone the array
        total: this.grandTotal
      });

      // 2. Clear the active working area (The table/cart)
      this.cart = [];
      this.selectedCustomerId = null;
      this.grandTotal = 0;

      // 3. Notify the user
      this.toastService.showSuccess('Bill successfully put on hold!');
    } else {
      this.toastService.showWarning('The cart is empty. Nothing to hold.');
    }
  }

  /**
   * Resumes a previously suspended transaction.
   * Retrieves the saved cart state from 'heldBills' based on the index,
   * restores it to the active cart, and removes it from the holding array.
   *
   * @param index The array index of the held bill to be resumed.
   */
  resumeBill(index: number): void {
    // 1. Retrieve the saved transaction object
    const savedBill = this.heldBills[index];

    // 2. Restore data to the active working area
    this.cart = [...savedBill.cartItems];
    this.selectedCustomerId = savedBill.customerId;

    // 3. Recalculate to ensure absolute accuracy
    this.calculateTotal();

    // 4. Remove the restored bill from the holding list
    this.heldBills.splice(index, 1);

    // 5. Notify the user
    this.toastService.showSuccess('Bill successfully resumed!');
  }

  // ==========================================
  // CHECKOUT & PRINT LOGIC
  // ==========================================

  /**
   * Constructs the payload according to the OrdersDTO specification and
   * submits the transaction to the backend API via OrderService.
   */
  placeOrder(): void {
    if (!this.selectedCustomerId) return this.toastService.showWarning('Please select a customer first!');
    if (this.cart.length === 0) return this.toastService.showWarning('Your cart is empty!');

    this.isProcessing = true;

    // Map cart UI models strictly to the expected backend DTO structure
    const orderDetailsPayload = this.cart.map((item) => ({
      phoneId: item.phoneId,
      accessoryId: item.accessoryId,
      orderQty: item.orderQty,
      unitPrice: item.unitPrice,
    }));

    const payload = {
      customerId: this.selectedCustomerId,
      totalAmount: this.grandTotal,
      orderDetails: orderDetailsPayload,
    };

    this.orderService.placeOrder(payload).subscribe({
      next: () => {
        this.toastService.showSuccess('Order Placed Successfully! Stock has been updated.');
        this.cart = [];
        this.selectedCustomerId = null;
        this.grandTotal = 0;
        this.isProcessing = false;
        // Refresh inventory levels to accurately reflect the recent stock deductions
        this.loadInitialData();
      },
      error: (err: any) => {
        this.toastService.showError('Failed to place order. Please try again.');
        console.error('Checkout error:', err);
        this.isProcessing = false;
      },
    });
  }

  /**
   * Refreshes the current timestamp and triggers the browser's native print dialog.
   */
  printBill(): void {
    this.currentDate = new Date();
    window.print();
  }
}
