import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { from, of } from 'rxjs';
import { concatMap, catchError, tap } from 'rxjs/operators';

// Importing the data services, UI notification utility, and network monitor
import { OrderService } from '../../services/order';
import { AccessoryService } from '../../services/accessory';
import { ToastService } from '../../services/toast.service';
import { NetworkService } from '../../services/network.service';
import { RejectedOrderService } from '../../services/rejected-order';

/**
 * Interactive POS Billing Component.
 * Manages cart operations, Barcode scanning, checkout processing, suspended transactions,
 * dynamic discounts, payment methods, physical receipt generation, real-time profit calculations,
 * robust PWA Offline Mode transaction caching, and Customer Loyalty Point redemption.
 *
 * Security notes:
 *  - The browser only SENDS the items, discount and payment method. The server recalculates prices,
 *    totals and profit from its own database, and re-checks loyalty points and the cashier discount limit.
 *  - Every order carries a unique 'clientOrderId', so an order that is sent twice (for example when the
 *    offline queue is replayed) is saved only once by the server.
 *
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

  productSearch = '';
  productFilter: 'all' | 'phone' | 'accessory' = 'all';
  catalogLimit = 24;

  get catalogProducts() {
    const query = this.productSearch.trim().toLowerCase();
    const products = [
      ...this.mobilePhones.map(item => ({ item, type: 'phone' as const,
        name: `${item.brand || ''} ${item.model || ''}`.trim() })),
      ...this.accessories.map(item => ({ item, type: 'accessory' as const,
        name: `${item.brand || ''} ${item.itemName || ''}`.trim() })),
    ];
    return products.filter(p => (this.productFilter === 'all' || p.type === this.productFilter) &&
      [p.name, p.item.barcode, p.item.imeiNumber].filter(Boolean).join(' ').toLowerCase().includes(query));
  }

  trackCatalogProduct(_index: number, product: { item: any; type: 'phone' | 'accessory' }): string {
    return `${product.type}:${product.type === 'phone' ? product.item.phoneId : product.item.accessoryId}`;
  }

  get cartQuantity(): number {
    return this.cart.reduce((total, item) => total + item.orderQty, 0);
  }

  availableStock(item: any, type: 'phone' | 'accessory'): number {
    const id = type === 'phone' ? item.phoneId : item.accessoryId;
    const inCart = this.cart.find(c => type === 'phone' ? c.phoneId === id : c.accessoryId === id);
    return Math.max(0, Number(item.stockQuantity) - (inCart?.orderQty || 0));
  }

  addCatalogItem(item: any, type: 'phone' | 'accessory'): void {
    this.processItemIntoCart(item, type, 1);
  }

  changeCartQuantity(index: number, delta: -1 | 1): void {
    if (this.isProcessing) return;
    const line = this.cart[index];
    if (!line) return;
    if (delta === 1) {
      const item = line.isPhone
        ? this.mobilePhones.find(p => p.phoneId === line.phoneId)
        : this.accessories.find(a => a.accessoryId === line.accessoryId);
      if (!item) { this.toastService.showWarning('Item is no longer available.'); return; }
      this.processItemIntoCart(item, line.isPhone ? 'phone' : 'accessory', 1);
    } else if (line.orderQty > 1) {
      line.orderQty--;
      line.quantity = line.orderQty;
      line.subTotal = line.orderQty * line.unitPrice;
      this.calculateTotal();
    }
  }

  onCustomerChanged(): void {
    if (this.loyaltyCustomerId !== null && this.loyaltyCustomerId !== this.selectedCustomerId) {
      this.loyaltyRedeemPoints = 0;
      this.loyaltyCustomerId = null;
      this.discountValue = 0;
      this.calculateTotal();
    }
  }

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

  /**
   * Loyalty points the cashier turned into a discount (1 point = Rs. 1), and the customer they belong to.
   * The server uses these to verify the real balance and to deduct the points after the sale.
   */
  loyaltyRedeemPoints: number = 0;
  loyaltyCustomerId: number | null = null;

  // ==========================================
  // PAYMENT, PROCESSING & NETWORK STATE
  // ==========================================

  /** Stores the currently selected payment method. Defaults to 'CASH' for quick processing. */
  paymentMethod: string = 'CASH';

  isProcessing: boolean = false;

  /**
   * The id of the order that is being sent. It stays the SAME while the same bill is sent again
   * (for example after a lost network answer), so the server recognises it and never saves it twice.
   * It is reset when the bill is cleared, or when the server definitively refuses the order.
   */
  private currentClientOrderId: string | null = null;
  currentDate: Date = new Date();
  scannedBarcode: string = '';

  /** State variable to visually indicate to the cashier if the system is disconnected from the internet. */
  isOfflineMode: boolean = false;

  @ViewChild('barcodeScanner') barcodeScannerInput!: ElementRef;

  /**
   * Constructor for dependency injection.
   *
   * @param orderService Handles order dispatching and phone inventory.
   * @param accessoryService Handles accessory inventory.
   * @param toastService Manages UI alert notifications.
   * @param networkService Monitors real-time internet connectivity status.
   */
  constructor(
    private orderService: OrderService,
    private accessoryService: AccessoryService,
    private toastService: ToastService,
    private networkService: NetworkService,
    private rejectedOrderService: RejectedOrderService,
  ) {}

  /**
   * Lifecycle hook triggered upon component initialization.
   * Loads initial cache data and establishes a network connectivity listener.
   */
  ngOnInit(): void {
    this.loadInitialData();

    // Subscribe to real-time network changes to immediately update the UI
    this.networkService.isOnline$.subscribe((isOnline) => {
      // If NOT online, toggle Offline Mode to TRUE
      this.isOfflineMode = !isOnline;

      // If the connection is restored, immediately attempt to sync any cached offline transactions
      if (isOnline) {
        this.syncOfflineOrders();
      }
    });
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
    this.orderService.getAllCustomers().subscribe({
      next: (res: any) => (this.customers = res.data || res || []),
      error: (err: any) => console.error('Error loading customers:', err),
    });

    this.orderService.getAllMobilePhones().subscribe({
      next: (res: any) => {
        const phones = res.data || res || [];
        this.mobilePhones = phones.filter((p: any) => p.stockQuantity > 0);
      },
      error: (err: any) => console.error('Error loading phones:', err),
    });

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

    // Search in Mobile Phones
    const phone = this.mobilePhones.find(
      (p) => p.imeiNumber === scannedCode || p.barcode === scannedCode,
    );
    if (phone) {
      this.processItemIntoCart(phone, 'phone', 1);
      itemFound = true;
    }

    // Search in Accessories
    if (!itemFound) {
      const accessory = this.accessories.find((a) => a.barcode === scannedCode);
      if (accessory) {
        this.processItemIntoCart(accessory, 'accessory', 1);
        itemFound = true;
      }
    }

    if (!itemFound) {
      this.toastService.showError(`Item not found for barcode: ${scannedCode}`);
    }

    this.scannedBarcode = '';
    setTimeout(() => {
      if (this.barcodeScannerInput) {
        this.barcodeScannerInput.nativeElement.focus();
      }
    }, 10);
  }

  addManualPhone(): void {
    if (!this.selectedPhoneId) return this.toastService.showWarning('Please select a phone model!');
    if (this.orderQty < 1) return this.toastService.showWarning('Quantity must be at least 1!');
    const phone = this.mobilePhones.find((p) => p.phoneId == this.selectedPhoneId);
    if (phone) this.processItemIntoCart(phone, 'phone', this.orderQty);
    this.selectedPhoneId = null;
    this.orderQty = 1;
  }

  addManualAccessory(): void {
    if (!this.selectedAccessoryId)
      return this.toastService.showWarning('Please select an accessory!');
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
    if (this.isProcessing) return;
    if (!Number.isInteger(qty) || qty < 1) {
      this.toastService.showWarning('Enter a positive whole quantity.');
      return;
    }
    const isPhone = type === 'phone';
    const itemId = isPhone ? item.phoneId : item.accessoryId;
    const stock = item.stockQuantity;
    const price = item.sellingPrice;

    // Safely captures the original cost (buying price). Defaults to 0 to avoid calculation errors.
    const cost = item.buyingPrice || 0;
    const name = isPhone ? `${item.brand} ${item.model}` : `${item.brand} ${item.itemName}`;

    if (qty > stock)
      return this.toastService.showWarning(`Not enough stock! Only ${stock} available.`);

    const existingItem = this.cart.find((c) =>
      isPhone ? c.phoneId === itemId : c.accessoryId === itemId,
    );

    if (existingItem) {
      if (existingItem.orderQty + qty > stock)
        return this.toastService.showWarning(`Cannot add more. Exceeds stock!`);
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
        buyingPrice: cost,
        subTotal: qty * price,
        deviceName: name,
        quantity: qty,
      });
      this.toastService.showSuccess(`Added ${name} to cart`);
    }
    this.calculateTotal();
  }

  removeFromCart(index: number): void {
    if (this.isProcessing) return;
    this.cart.splice(index, 1);
    this.calculateTotal();
  }

  /**
   * Recalculates the financial totals of the cart, applying active discounts.
   * Includes boundary checks to prevent invalid percentage inputs.
   */
  calculateTotal(): void {
    this.discountValue = Number.isFinite(this.discountValue) ? Math.max(0, this.discountValue) : 0;
    this.grandTotal = this.cart.reduce((sum, item) => sum + item.subTotal, 0);

    if (this.discountType === 'PERCENT') {
      // 💡 BUG FIX: Enforce a maximum threshold of 100% to prevent negative billing totals
      if (this.discountValue > 100) {
        this.discountValue = 100;
        this.toastService.showWarning('Maximum discount percentage cannot exceed 100%');
      }
      this.discountAmount = (this.grandTotal * (this.discountValue || 0)) / 100;
    } else {
      this.discountAmount = this.discountValue || 0;
    }

    // Safety fallback: Ensure a flat discount amount never exceeds the grand total
    if (this.discountAmount > this.grandTotal) {
      this.discountAmount = this.grandTotal;
    }

    this.netTotal = this.grandTotal - this.discountAmount;
  }

  onDiscountChange(): void {
    this.calculateTotal();
  }

  // ==========================================
  // LOYALTY PROGRAM REDEMPTION LOGIC
  // ==========================================

  /**
   * Applies the selected customer's accumulated loyalty points as a flat discount.
   * Requires a minimum balance of 100 points to redeem.
   */
  applyLoyaltyPoints(): void {
    if (!this.selectedCustomerId) {
      this.toastService.showWarning(
        'Please select a customer first to check and apply loyalty points.',
      );
      return;
    }

    const customer = this.customers.find((c) => c.customerId === this.selectedCustomerId);

    if (customer && customer.loyaltyPoints >= 100) {
      // Convert points directly into a flat monetary discount (1 point = Rs. 1 discount)
      this.discountValue = customer.loyaltyPoints;
      this.discountType = 'FLAT';

      // Remember what was redeemed so the server can verify and deduct the points
      this.loyaltyRedeemPoints = customer.loyaltyPoints;
      this.loyaltyCustomerId = customer.customerId;

      this.calculateTotal();
      this.toastService.showSuccess(
        `Success! ${customer.loyaltyPoints} Loyalty points applied as a flat discount.`,
      );
    } else {
      const currentPoints = customer?.loyaltyPoints || 0;
      this.toastService.showWarning(
        `Insufficient points. Customer only has ${currentPoints} points (Minimum 100 required to redeem).`,
      );
    }
  }

  // ==========================================
  // TRANSACTION HOLD & RESUME LOGIC
  // ==========================================

  /**
   * Suspends the current bill so another customer can be served.
   * The loyalty redemption is stored with the bill, so it is restored together with the discount on resume.
   */
  holdCurrentBill(): void {
    if (this.isProcessing) return;
    if (this.cart.length > 0) {
      this.heldBills.push({
        customerId: this.selectedCustomerId,
        cartItems: [...this.cart],
        discountType: this.discountType,
        discountValue: this.discountValue,
        loyaltyRedeemPoints: this.loyaltyRedeemPoints,
        loyaltyCustomerId: this.loyaltyCustomerId,
        paymentMethod: this.paymentMethod,
        total: this.netTotal,
      });

      this.clearActiveCart();
      this.toastService.showSuccess('Bill successfully put on hold!');
    } else {
      this.toastService.showWarning('The cart is empty. Nothing to hold.');
    }
  }

  /**
   * Restores a suspended bill (cart, customer, discount, loyalty redemption and payment method).
   *
   * @param index Position of the bill in the 'heldBills' list.
   */
  resumeBill(index: number): void {
    if (this.isProcessing) return;
    if (this.cart.length > 0) {
      this.toastService.showWarning('Hold the current bill before resuming another.');
      return;
    }
    const savedBill = this.heldBills[index];
    if (!savedBill) return;
    this.cart = [...savedBill.cartItems];
    this.selectedCustomerId = savedBill.customerId;
    this.discountType = savedBill.discountType || 'FLAT';
    this.discountValue = savedBill.discountValue || 0;
    this.loyaltyRedeemPoints = savedBill.loyaltyRedeemPoints || 0;
    this.loyaltyCustomerId = savedBill.loyaltyCustomerId ?? null;
    this.paymentMethod = savedBill.paymentMethod || 'CASH';

    this.calculateTotal();
    this.heldBills.splice(index, 1);
    this.toastService.showSuccess('Bill successfully resumed!');
  }

  // ==========================================
  // CHECKOUT & PWA OFFLINE PROCESSING LOGIC
  // ==========================================

  /**
   * Modified placeOrder method to elegantly handle PWA Offline Mode.
   * If the system is disconnected, the transaction is serialized and cached locally in localStorage.
   * If online, it proceeds to the backend API as normal.
   */
  placeOrder(): void {
    // Ignore extra clicks while an order is already being sent (prevents accidental double orders)
    if (this.isProcessing) return;

    if (!this.selectedCustomerId)
      return this.toastService.showWarning('Please select a customer first!');
    if (this.cart.length === 0) return this.toastService.showWarning('Your cart is empty!');

    this.isProcessing = true;

    // 1. Profit Calculation Logic
    let totalOrderProfit = 0;
    this.cart.forEach((item) => {
      const margin = item.unitPrice - (item.buyingPrice || 0);
      totalOrderProfit += margin * item.orderQty;
    });

    totalOrderProfit = totalOrderProfit - this.discountAmount;
    if (totalOrderProfit < 0) {
      totalOrderProfit = 0; // Enforce minimum zero profit rule
    }

    // 2. Prepare Order Details Payload
    // Note: the server ignores 'unitPrice' and uses the price from its own database, so a tampered price has no effect.
    const orderDetailsPayload = this.cart.map((item) => ({
      phoneId: item.phoneId,
      accessoryId: item.accessoryId,
      orderQty: item.orderQty,
      unitPrice: item.unitPrice,
    }));

    // 3. Prepare Final Payload
    // Create the order id once per bill, and keep it if the same bill is sent again
    if (!this.currentClientOrderId) {
      this.currentClientOrderId = crypto.randomUUID();
    }

    const payload = {
      // Unique id for THIS order. If the same order reaches the server twice, the server saves it only once.
      clientOrderId: this.currentClientOrderId,
      customerId: this.selectedCustomerId,
      // 'totalAmount' and 'totalProfit' are for display only; the server recalculates both itself.
      totalAmount: this.netTotal,
      // Cashiers can only give a limited discount (default 10%). Larger discounts are refused by the server.
      discountAmount: this.discountAmount,
      // Points only count for the customer they were applied to, and never more than the discount covers
      loyaltyPointsRedeemed:
        this.loyaltyCustomerId === this.selectedCustomerId
          ? Math.min(this.loyaltyRedeemPoints, Math.floor(this.discountAmount))
          : 0,
      paymentMethod: this.paymentMethod,
      totalProfit: totalOrderProfit,
      orderDetails: orderDetailsPayload,
      // Used locally to tell cached offline orders apart (the server ignores it).
      timestamp: new Date().getTime(),
    };

    // 4. THE PWA OFFLINE LOGIC BRANCH
    if (this.networkService.isOnline) {
      // -> Normal Online Flow (Internet is active)
      this.orderService.placeOrder(payload).subscribe({
        next: () => {
          // Success: the order is saved, stock has been deducted and loyalty points have been updated on the server
          this.toastService.showSuccess('Order Placed Successfully! Stock has been updated.');
          this.clearActiveCart();
          this.loadInitialData(); // Refresh true inventory from DB
        },
        error: (err: any) => {
          // Show the server's own reason (stock, discount limit, loyalty points...) when it gave one
          const reason =
            err.status === 400 ? err.error?.message : err.status === 404 ? err.error?.data : null;
          this.toastService.showError(reason || 'Failed to place order. Please try again.');
          console.error('Checkout error:', err);

          // The server definitively refused this order, so a corrected retry must be a NEW order
          if (err.status === 400 || err.status === 404 || err.status === 422) {
            this.currentClientOrderId = null;
          }
          this.isProcessing = false;
        },
      });
    } else {
      // -> Offline Flow (No Internet)
      // Extract existing cached orders from LocalStorage, or initialize an empty array
      const offlineOrders = JSON.parse(localStorage.getItem('offlineOrders') || '[]');

      // Push the new transaction to the cache
      offlineOrders.push(payload);

      // Re-save the updated array back to LocalStorage
      localStorage.setItem('offlineOrders', JSON.stringify(offlineOrders));

      this.toastService.showWarning(
        'System Offline: Order saved locally. It will auto-sync when reconnected.',
      );

      // Temporarily adjust UI stock locally so the cashier can continue billing without waiting
      this.updateLocalStockTemporarily();
      this.clearActiveCart();
    }
  }

  /**
   * Removes one order from the offline cache.
   * Orders are matched by their 'timestamp', which is unique per order.
   *
   * @param order The cached order to forget.
   */
  private removeFromOfflineCache(order: any): void {
    const current = JSON.parse(localStorage.getItem('offlineOrders') || '[]');
    const remaining = current.filter((o: any) => o.timestamp !== order.timestamp);
    localStorage.setItem('offlineOrders', JSON.stringify(remaining));
  }

  /** Removes one order from this browser's list of refused orders (it is now safe on the server). */
  private removeFromRejectedList(order: any): void {
    const current = JSON.parse(localStorage.getItem('rejectedOfflineOrders') || '[]');
    const remaining = current.filter((e: any) => e.order?.timestamp !== order.timestamp);
    localStorage.setItem('rejectedOfflineOrders', JSON.stringify(remaining));
  }

  /**
   * Moves an order the server rejected into a separate list ('rejectedOfflineOrders'),
   * so it stops being retried but is not lost either. A manager reviews these on the
   * "Offline Order Review" page (dashboard).
   *
   * @param order The order the server refused.
   * @param err   The HTTP error returned by the server (its message explains why).
   */
  private parkRejectedOrder(order: any, err: any): void {
    this.removeFromOfflineCache(order);

    const reason = err.error?.message || err.error?.data || 'Rejected by the server';
    const rejected = JSON.parse(localStorage.getItem('rejectedOfflineOrders') || '[]');
    rejected.push({ order, reason, rejectedAt: new Date().toISOString() });
    localStorage.setItem('rejectedOfflineOrders', JSON.stringify(rejected));

    // Also report it to the server, so a manager on ANY computer can review it. If the server cannot be
    // reached right now, the order stays in this browser's list and is uploaded later (when the review page opens).
    this.rejectedOrderService.record({ order, reason }).subscribe({
      next: () => this.removeFromRejectedList(order),
      error: () => {},
    });

    this.toastService.showError(
      `An offline order was rejected by the server: ${reason}. Open "Offline Order Review" on the dashboard.`,
    );
  }

  /**
   * Background synchronization function triggered immediately when the network reconnects.
   * Dispatches all locally cached transactions to the backend securely, one at a time and in order.
   *
   * What happens to each order depends on the server's answer:
   *  - success        -> removed from the cache
   *  - 409 (duplicate)-> the server already has it, so it is removed from the cache
   *  - 400/404/422    -> the server will never accept it, so it is parked for manual review
   *  - anything else  -> (no network, server down) kept in the cache and retried later
   */
  private syncOfflineOrders(): void {
    const offlineOrders = JSON.parse(localStorage.getItem('offlineOrders') || '[]');
    if (offlineOrders.length === 0) return;

    this.toastService.showWarning(
      `Syncing ${offlineOrders.length} offline orders to the central database...`,
    );

    // Send orders ONE BY ONE, in order
    from(offlineOrders)
      .pipe(
        concatMap((order: any) =>
          this.orderService.placeOrder(order).pipe(
            // Success: remove only this order from the cache
            tap(() => this.removeFromOfflineCache(order)),
            // Failure: decide what to do depending on WHY it failed, then continue with the next order
            catchError((err) => {
              console.error('Offline order failed to sync:', err);

              if (err.status === 409) {
                // 409 = the server already has this order (same clientOrderId) -> safe to forget it
                this.removeFromOfflineCache(order);
              } else if (err.status === 400 || err.status === 404 || err.status === 422) {
                // The server will NEVER accept this order -> park it so it is not retried forever
                this.parkRejectedOrder(order, err);
              }
              // Anything else (no network, server down, 5xx) is temporary -> keep it and retry later
              return of(null);
            }),
          ),
        ),
      )
      .subscribe({
        complete: () => {
          const left = JSON.parse(localStorage.getItem('offlineOrders') || '[]');
          if (left.length === 0) {
            this.toastService.showSuccess('All offline orders synced successfully!');
            this.loadInitialData();
          } else {
            this.toastService.showWarning(
              `${left.length} order(s) could not sync. Will retry later.`,
            );
          }
        },
      });
  }

  /**
   * Helper method to reset operational state post-checkout or post-hold.
   * Also forgets any applied loyalty redemption, so it can never leak into the next customer's bill.
   */
  private clearActiveCart(): void {
    this.cart = [];
    this.selectedCustomerId = null;
    this.discountValue = 0;
    this.loyaltyRedeemPoints = 0;
    this.loyaltyCustomerId = null;
    this.currentClientOrderId = null; // the next bill gets a brand new order id
    this.paymentMethod = 'CASH';
    this.calculateTotal();
    this.isProcessing = false;
  }

  /**
   * Helper method to manually decrease displayed stock locally during Offline Mode.
   * Prevents cashiers from over-selling items before the system can reconnect and sync.
   */
  private updateLocalStockTemporarily(): void {
    this.cart.forEach((cartItem) => {
      if (cartItem.isPhone) {
        const phone = this.mobilePhones.find((p) => p.phoneId === cartItem.phoneId);
        if (phone) phone.stockQuantity -= cartItem.orderQty;
      } else {
        const acc = this.accessories.find((a) => a.accessoryId === cartItem.accessoryId);
        if (acc) acc.stockQuantity -= cartItem.orderQty;
      }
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
