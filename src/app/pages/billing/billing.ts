import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../services/order';

/**
 * Interactive POS Billing Component.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './billing.component.html',
  styleUrl: './billing.component.css',
})
export class BillingComponent implements OnInit {
  customers: any[] = [];
  mobilePhones: any[] = [];
  cart: any[] = []; // 🛒 අපේ බඩු කරත්තය

  selectedCustomerId: number | null = null;
  selectedPhoneId: number | null = null;
  orderQty: number = 1;

  grandTotal: number = 0;
  isProcessing: boolean = false;

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.loadInitialData();
  }

  // 💡 සිස්ටම් එක ඕපන් වෙද්දී කස්ටමර්ලා සහ බඩු තොග ගෙනත් තියාගන්නවා
  loadInitialData(): void {
    this.orderService.getAllCustomers().subscribe((res: any) => {
      this.customers = res.data || res || [];
    });

    this.orderService.getAllMobilePhones().subscribe((res: any) => {
      const phones = res.data || res || [];
      // බිංදුවක් තියෙන ඒවා විකුණන්න බෑනේ, ඒ නිසා Stock තියෙන ඒවා විතරක් පෙන්නනවා!
      this.mobilePhones = phones.filter((p: any) => p.stockQuantity > 0);
    });
  }

  // 🛒 කරත්තයට බඩු දාන මැජික් එක
  addToCart(): void {
    if (!this.selectedPhoneId) return alert('Please select a phone model!');
    if (this.orderQty < 1) return alert('Quantity must be at least 1!');

    const phone = this.mobilePhones.find((p) => p.phoneId == this.selectedPhoneId);
    if (!phone) return;

    if (this.orderQty > phone.stockQuantity) {
      return alert(`Not enough stock! Only ${phone.stockQuantity} available.`);
    }

    // එකම ෆෝන් එක දෙපාරක් දැම්මොත් ලිස්ට් එක දික් කරන්නේ නැතුව ගාණ (Qty) විතරක් වැඩි කරනවා
    const existingItem = this.cart.find((item) => item.phoneId === phone.phoneId);
    if (existingItem) {
      if (existingItem.orderQty + this.orderQty > phone.stockQuantity) {
        return alert(`Cannot add more. Exceeds available stock!`);
      }
      existingItem.orderQty += this.orderQty;
      existingItem.subTotal = existingItem.orderQty * existingItem.unitPrice;
    } else {
      this.cart.push({
        phoneId: phone.phoneId,
        model: phone.model,
        brand: phone.brand,
        unitPrice: phone.sellingPrice,
        orderQty: this.orderQty,
        subTotal: this.orderQty * phone.sellingPrice,
      });
    }

    this.calculateTotal();
    this.selectedPhoneId = null;
    this.orderQty = 1;
  }

  // 🗑️ කරත්තයෙන් බඩු අයින් කරනවා
  removeFromCart(index: number): void {
    this.cart.splice(index, 1);
    this.calculateTotal();
  }

  // 🧮 මුළු බිලේ ගාණ හදනවා
  calculateTotal(): void {
    this.grandTotal = this.cart.reduce((sum, item) => sum + item.subTotal, 0);
  }

  // 📦 අන්තිමට බිල කඩලා සේව් කරනවා!
  placeOrder(): void {
    if (!this.selectedCustomerId) return alert('Please select a customer first!');
    if (this.cart.length === 0) return alert('Your cart is empty!');

    this.isProcessing = true;

    // Backend එක ඉල්ලන විදිහටම පාර්සලේ ලස්සනට පැක් කරනවා (DTO Format)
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
        this.loadInitialData(); // බඩු විකුණුනාට පස්සේ අලුත් තොග ගණන් ආයෙත් ගන්නවා
      },
      error: (err: any) => {
        alert('Failed to place order. Check console.');
        console.error(err);
        this.isProcessing = false;
      },
    });
  }
}
