import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Importing the data services and UI notification utility
import { OrderService } from '../../services/order';
import { AccessoryService } from '../../services/accessory';
import { ToastService } from '../../services/toast.service';

/**
 * Interactive POS Billing Component.
 * Manages cart operations, Barcode scanning, checkout processing, suspended transactions,
 * dynamic discounts, payment methods, physical receipt generation, and real-time profit calculations.
 * * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './billing.html',
  styleUrl: './billing.css',
})
export class BillingComponent implements OnInit {

  // ==========================================
  // INVENTORY & CART STATE
  // ==========================================

  customers: any[] = [];
  mobilePhones: any[] = [];
  accessories: any[] = [];

  /** Holds the items currently added to the billing cart. */
  cart: any[] = [];

  /** Array to temporarily store suspended transactions. */
  heldBills: any[] = [];

  // ==========================================
  // UI SELECTION STATE
  // ==========================================

  selectedCustomerId: number | null = null;
  selectedPhoneId: number | null = null;
  selectedAccessoryId: number | null = null;
  orderQty: number = 1;

  // ==========================================
  // FINANCIAL CALCULATION VARIABLES
  // ==========================================

  /** The gross total before any discounts are applied. */
  grandTotal: number = 0;

  /** Type of discount: 'FLAT' (e.g., Rs. 500 off) or 'PERCENT' (e.g., 10% off) */
  discountType: 'FLAT' | 'PERCENT' = 'FLAT';

  /** The raw value entered by the user (e.g., 500 or 10) */
  discountValue: number = 0;

  /** The calculated exact currency amount to be deducted. */
  discountAmount: number = 0;

  /** The final payable amount after all deductions. */
  netTotal: number = 0;

  // ==========================================
  // PAYMENT & PROCESSING STATE
  // ==========================================

  /** Stores the currently selected payment method. Defaults to 'CASH' for quick processing. */
  paymentMethod: string = 'CASH';

  isProcessing: boolean = false;
  currentDate: Date = new Date();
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
      this.processItemIntoCart(phone, 'phone', 1);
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

    // 4. Reset scanner input and auto-focus for continuous scanning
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
    this.selectedPhoneId = null;
    this.orderQty = 1;
  }

  /**
   * Manually adds a selected Accessory from the UI dropdown.
   */
  addManualAccessory(): void {
    if (!this.selectedAccessoryId) return this.toastService.showWarning('Please select an accessory!');
    if (this.orderQty < 1) return this.toastService.showWarning('Quantity must be at least 1!');
    const accessory = this.accessories.find((a) => a.accessoryId == this.selectedAccessoryId);
    if (accessory) this.processItemIntoCart(accessory, 'accessory', this.orderQty);
    this.selectedAccessoryId = null;
    this.orderQty = 1;
  }

  /**
   * Core logic to validate stock, aggregate existing items, and push new items to the cart.
   * Seamlessly captures 'buyingPrice' for BOTH Mobile Phones and Accessories to power the profit engine.
   */
  private processItemIntoCart(item: any, type: 'phone' | 'accessory', qty: number): void {
    const isPhone = type === 'phone';
    const itemId = isPhone ? item.phoneId : item.accessoryId;
    const stock = item.stockQuantity;
    const price = item.sellingPrice;

    // 💡 UNIFIED COST EXTRACTION: Safely captures the original cost (buying price).
    // Defaults to 0 if not present to avoid NaN calculation errors during checkout.
    const cost = item.buyingPrice || 0;

    const name = isPhone ? `${item.brand} ${item.model}` : `${item.brand} ${item.itemName}`;

    if (qty > stock) return this.toastService.showWarning(`Not enough stock! Only ${stock} available.`);

    const existingItem = this.cart.find((c) => isPhone ? c.phoneId === itemId : c.accessoryId === itemId);

    if (existingItem) {
      if (existingItem.orderQty + qty > stock) return this.toastService.showWarning(`Cannot add more. Exceeds stock!`);
      existingItem.orderQty += qty;
      existingItem.quantity = existingItem.orderQty;
      existingItem.subTotal = existingItem.orderQty * existingItem.unitPrice;
      this.toastService.showSuccess(`Updated quantity for ${name}`);
    } else {
      this.cart.push({
        isPhone: isPhone,
        phoneId: isPhone ? itemId : null,
        accessoryId: !isPhone ? itemId : null,
        brand: item.brand,
        model: isPhone ? item.model : item.itemName,
        orderQty: qty,
        unitPrice: price,
        buyingPrice: cost, // 💡 Essential payload data for the profit calculation engine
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
   * CORE CALCULATION LOGIC FOR DISCOUNTS
   * Calculates Gross Total, dynamically applies the chosen discount, and computes Net Total.
   */
  calculateTotal(): void {
    // 1. Calculate gross total of all items
    this.grandTotal = this.cart.reduce((sum, item) => sum + item.subTotal, 0);

    // 2. Calculate the discount amount based on type
    if (this.discountType === 'PERCENT') {
      this.discountAmount = (this.grandTotal * (this.discountValue || 0)) / 100;
    } else {
      this.discountAmount = this.discountValue || 0;
    }

    // 3. Prevent over-discounting (discount cannot exceed grand total)
    if (this.discountAmount > this.grandTotal) {
      this.discountAmount = this.grandTotal;
    }

    // 4. Calculate final net payable amount
    this.netTotal = this.grandTotal - this.discountAmount;
  }

  /**
   * Triggered when the user changes the discount value or type in the UI.
   */
  onDiscountChange(): void {
    this.calculateTotal();
  }

  // ==========================================
  // TRANSACTION HOLD & RESUME LOGIC
  // ==========================================

  /**
   * Suspends the current transaction by saving the active cart state (items, customer, discount, total)
   * into the 'heldBills' array and subsequently clearing the active cart.
   */
  holdCurrentBill(): void {
    if (this.cart.length > 0) {
      this.heldBills.push({
        customerId: this.selectedCustomerId,
        cartItems: [...this.cart],
        discountType: this.discountType,
        discountValue: this.discountValue,
        paymentMethod: this.paymentMethod,
        total: this.netTotal
      });

      // Clear the active session
      this.cart = [];
      this.selectedCustomerId = null;
      this.discountValue = 0;
      this.paymentMethod = 'CASH';
      this.calculateTotal();

      this.toastService.showSuccess('Bill successfully put on hold!');
    } else {
      this.toastService.showWarning('The cart is empty. Nothing to hold.');
    }
  }

  /**
   * Resumes a previously suspended transaction, restoring cart items and applied discounts.
   */
  resumeBill(index: number): void {
    const savedBill = this.heldBills[index];

    this.cart = [...savedBill.cartItems];
    this.selectedCustomerId = savedBill.customerId;
    this.discountType = savedBill.discountType || 'FLAT';
    this.discountValue = savedBill.discountValue || 0;
    this.paymentMethod = savedBill.paymentMethod || 'CASH';

    this.calculateTotal();
    this.heldBills.splice(index, 1);
    this.toastService.showSuccess('Bill successfully resumed!');
  }

  // ==========================================
  // CHECKOUT & FINANCIAL PROCESSING LOGIC
  // ==========================================

  /**
   * Constructs the payload according to the OrdersDTO specification.
   * Executes the client-side profit calculation engine and submits the transaction to the backend API.
   */
  placeOrder(): void {
    if (!this.selectedCustomerId) return this.toastService.showWarning('Please select a customer first!');
    if (this.cart.length === 0) return this.toastService.showWarning('Your cart is empty!');

    this.isProcessing = true;

    // 💡 UNIFIED PROFIT ENGINE: Dynamically calculates margin for all inventory types
    let totalOrderProfit = 0;

    this.cart.forEach(item => {
      // Line Profit = (Unit Selling Price - Unit Buying Price) * Quantity
      const margin = item.unitPrice - (item.buyingPrice || 0);
      totalOrderProfit += (margin * item.orderQty);
    });

    // 💡 Deduct the explicitly given order discount from the total profit
    // Explicit discounts directly reduce the business's net margin for the transaction
    totalOrderProfit = totalOrderProfit - this.discountAmount;

    // Safety check: Prevent negative profit reporting (business rule enforcement)
    if (totalOrderProfit < 0) {
      totalOrderProfit = 0;
    }

    const orderDetailsPayload = this.cart.map((item) => ({
      phoneId: item.phoneId,
      accessoryId: item.accessoryId,
      orderQty: item.orderQty,
      unitPrice: item.unitPrice,
    }));

    const payload = {
      customerId: this.selectedCustomerId,
      totalAmount: this.netTotal,
      discountAmount: this.discountAmount,
      paymentMethod: this.paymentMethod,
      totalProfit: totalOrderProfit, // Attaching the computed financial metric
      orderDetails: orderDetailsPayload,
    };

    this.orderService.placeOrder(payload).subscribe({
      next: () => {
        this.toastService.showSuccess('Order Placed Successfully! Stock has been updated.');
        // Reset operational state post-checkout
        this.cart = [];
        this.selectedCustomerId = null;
        this.discountValue = 0;
        this.paymentMethod = 'CASH';
        this.calculateTotal();
        this.isProcessing = false;

        // Refresh inventory to reflect stock deductions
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
