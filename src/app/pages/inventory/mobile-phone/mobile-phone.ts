import { validInventoryPrice } from '../inventory-price';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgxPaginationModule } from 'ngx-pagination';

import { MobilePhoneService } from '../../../services/mobile-phone';
import { CategoryService } from '../../../services/category';
import { ToastService } from '../../../services/toast.service';
import Swal from 'sweetalert2';

/**
 * Component responsible for managing Mobile Phones in the inventory.
 * Handles CRUD operations, real-time search filtering, pagination, standardized UI notifications,
 * financial cost tracking (buying price), and UI-level Role-Based Access Control (RBAC).
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-mobile-phone',
  standalone: true,
  imports: [CommonModule, FormsModule, NgxPaginationModule],
  templateUrl: './mobile-phone.html',
  styleUrl: './mobile-phone.css',
})
export class MobilePhoneComponent implements OnInit {
  mobilePhones: any[] = [];
  categories: any[] = [];
  searchText: string = '';
  p: number = 1;
  stockFilter = 'all';
  pageSize = 10;
  get totalUnits(): number { return this.mobilePhones.reduce((sum, item) => sum + (Number(item.stockQuantity) || 0), 0); }
  get lowStockCount(): number { return this.mobilePhones.filter(item => item.stockQuantity > 0 && item.stockQuantity < 5).length; }
  get outOfStockCount(): number { return this.mobilePhones.filter(item => item.stockQuantity <= 0).length; }
  readonly validPrice = validInventoryPrice;

  // The API masks costs in cashier responses. Only admins can review prices.
  get priceReviewCount(): number {
    return this.isAdmin ? this.mobilePhones.filter(item => this.needsPriceReview(item)).length : 0;
  }

  needsPriceReview(item: { buyingPrice: unknown; sellingPrice: unknown }): boolean {
    return !this.validPrice(item.buyingPrice) || !this.validPrice(item.sellingPrice);
  }

  showPriceIssues(): void {
    if (!this.isAdmin) return;
    this.searchText = '';
    this.stockFilter = 'prices';
    this.p = 1;
  }

  get filteredItems(): any[] {
    const query = this.searchText.trim().toLowerCase();
    return this.mobilePhones.filter(item => {
      const matches = [item.brand, item.model, item.imeiNumber, item.category?.categoryName, item.sellingPrice].some(value => String(value ?? '').toLowerCase().includes(query));
      if (this.stockFilter === 'prices') {
        return this.isAdmin && matches && this.needsPriceReview(item);
      }
      const qty = Number(item.stockQuantity);
      return matches && (this.stockFilter === 'all' || (this.stockFilter === 'in' && qty >= 5) || (this.stockFilter === 'low' && qty > 0 && qty < 5) || (this.stockFilter === 'out' && qty <= 0));
    });
  }
  clearFilters(): void { this.searchText = ''; this.stockFilter = 'all'; this.p = 1; }


  isLoading: boolean = true;
  errorMessage: string = '';
  isSaving: boolean = false;
  isUpdating: boolean = false;

  /** 💡 NEW: State flag indicating if the current user has ADMIN privileges, used to conditionally render restricted UI elements. */
  isAdmin: boolean = false;

  newPhoneBrand: string = '';
  newPhoneModel: string = '';
  newPhoneImei: string = '';
  newPhoneBuyingPrice: number | null = null;
  newPhonePrice: number | null = null;
  newPhoneQty: number | null = null;
  newPhoneCategoryId: number | null = null;

  editPhoneId: number | null = null;
  editPhoneBrand: string = '';
  editPhoneModel: string = '';
  editPhoneImei: string = '';
  editPhoneBuyingPrice: number | null = null;
  editPhonePrice: number | null = null;
  editPhoneQty: number | null = null;
  editPhoneCategoryId: number | null = null;

  constructor(
    private mobilePhoneService: MobilePhoneService,
    private categoryService: CategoryService,
    private toastService: ToastService,
  ) {}

  /**
   * Lifecycle hook initialized upon component mounting.
   * Resolves the user's RBAC profile and triggers data fetch operations.
   */
  ngOnInit(): void {
    // 💡 NEW: Extract and validate the user role to enforce UI-level security (e.g., hiding delete buttons)
    this.isAdmin = localStorage.getItem('userRole') === 'ADMIN';

    this.loadMobilePhones();
    this.loadCategoriesForDropdown();
  }

  loadMobilePhones(): void {
    this.errorMessage = '';
    this.isLoading = true;
    this.p = 1;
    this.mobilePhoneService.getAllMobilePhones().subscribe({
      next: (response: any) => {
        this.mobilePhones = response.data || response || [];
        this.isLoading = false;
      },
      error: (err: any) => {
        this.errorMessage = 'Failed to load mobile phones from the server.';
        this.isLoading = false;
        console.error('Error fetching mobile phones:', err);
      },
    });
  }

  loadCategoriesForDropdown(): void {
    this.categoryService.getAllCategories().subscribe({
      next: (response: any) => {
        const allCategories = response.data || response || [];
        this.categories = allCategories.filter((cat: any) => cat.categoryName === 'Mobile Phones');
      },
      error: (err: any) => console.error('Failed to load categories for the dropdown menu:', err),
    });
  }

  saveNewPhone(): void {
    if (
      !this.newPhoneBrand ||
      !this.newPhoneModel ||
      !this.newPhoneImei ||
      !this.newPhoneCategoryId
    ) {
      this.toastService.showWarning('Please fill in all required fields before saving!');
      return;
    }

    if (this.isSaving) return;
    if (!this.validPrice(this.newPhoneBuyingPrice) || !this.validPrice(this.newPhonePrice)) {
      this.toastService.showWarning('Enter buying and selling prices of at least Rs. 0.01.');
      return;
    }
    this.isSaving = true;

    const payload = {
      brand: this.newPhoneBrand,
      model: this.newPhoneModel,
      imeiNumber: this.newPhoneImei,
      buyingPrice: this.newPhoneBuyingPrice,
      sellingPrice: this.newPhonePrice,
      stockQuantity: this.newPhoneQty || 0,
      category: { categoryId: this.newPhoneCategoryId, isActive: true },
    };

    this.mobilePhoneService.saveMobilePhone(payload).subscribe({
      next: (res: any) => {
        this.resetAddForm();
        this.loadMobilePhones();
        this.toastService.showSuccess('Mobile phone saved successfully!');
      },
      error: (err: any) => {
        this.toastService.showError('Failed to save. Please ensure the IMEI number is unique.');
        this.isSaving = false;
        console.error('Error saving new mobile phone:', err);
      },
    });
  }

  openEditModal(phone: any): void {
    this.editPhoneId = phone.phoneId;
    this.editPhoneBrand = phone.brand;
    this.editPhoneModel = phone.model;
    this.editPhoneImei = phone.imeiNumber;
    this.editPhoneBuyingPrice = phone.buyingPrice ?? null;
    this.editPhonePrice = phone.sellingPrice;
    this.editPhoneQty = phone.stockQuantity;
    this.editPhoneCategoryId = phone.category?.categoryId || null;
  }

  saveEditedPhone(): void {
    if (!this.editPhoneId || !this.editPhoneCategoryId) return;
    if (this.isUpdating) return;
    if (!this.validPrice(this.editPhoneBuyingPrice) || !this.validPrice(this.editPhonePrice)) {
      this.toastService.showWarning('Enter buying and selling prices of at least Rs. 0.01.');
      return;
    }
    this.isUpdating = true;

    const payload = {
      brand: this.editPhoneBrand,
      model: this.editPhoneModel,
      imeiNumber: this.editPhoneImei,
      buyingPrice: this.editPhoneBuyingPrice,
      sellingPrice: this.editPhonePrice,
      stockQuantity: this.editPhoneQty,
      category: { categoryId: this.editPhoneCategoryId, isActive: true },
    };

    this.mobilePhoneService.updateMobilePhone(this.editPhoneId, payload).subscribe({
      next: (res: any) => {
        this.isUpdating = false;
        this.loadMobilePhones();
        this.toastService.showSuccess('Mobile phone updated successfully!');
      },
      error: (err: any) => {
        this.toastService.showError('Failed to apply updates to the mobile phone details.');
        this.isUpdating = false;
        console.error('Error updating mobile phone:', err);
      },
    });
  }

  /**
   * Executes the deletion of a mobile phone record.
   * NOTE: The corresponding UI button calling this method is protected via RBAC (isAdmin).
   */
  deletePhone(phoneId: number): void {
    if (
      confirm('Are you sure you want to permanently delete this mobile phone from the inventory?')
    ) {
      this.mobilePhoneService.deleteMobilePhone(phoneId).subscribe({
        next: () => {
          this.loadMobilePhones();
          this.toastService.showSuccess('Mobile phone deleted successfully!');
        },
        error: (err: any) => {
          this.toastService.showError(
            'Failed to delete. It might be constrained by existing order history logs.',
          );
          console.error('Error deleting mobile phone:', err);
        },
      });
    }
  }

  /**
   * Asks how many units arrived and adds them to the stock.
   * Available to everyone (cashiers too), because it can only ADD units.
   */
  receiveStock(phone: any): void {
    Swal.fire({
      title: 'Receive stock',
      text: `${phone.brand} ${phone.model}`,
      input: 'number',
      inputLabel: 'How many units arrived?',
      inputAttributes: { min: '1', step: '1' },
      showCancelButton: true,
      confirmButtonText: 'Add to stock',
      inputValidator: (value) => {
        const quantity = Number(value);
        return Number.isInteger(quantity) && quantity >= 1
          ? null
          : 'Enter a whole number of 1 or more';
      },
    }).then((result) => {
      if (!result.isConfirmed) return;

      this.mobilePhoneService.receiveStock(phone.phoneId, Number(result.value)).subscribe({
        next: (res: any) => {
          this.toastService.showSuccess(res?.data || 'Stock updated.');
          this.loadMobilePhones();
        },
        error: (err: any) => {
          const reason =
            err.status === 400 ? err.error?.message : err.status === 404 ? err.error?.data : null;
          this.toastService.showError(reason || 'Failed to update the stock.');
          console.error('Error receiving stock:', err);
        },
      });
    });
  }

  private resetAddForm(): void {
    this.newPhoneBrand = '';
    this.newPhoneModel = '';
    this.newPhoneImei = '';
    this.newPhoneBuyingPrice = null;
    this.newPhonePrice = null;
    this.newPhoneQty = null;
    this.newPhoneCategoryId = null;
    this.isSaving = false;
  }
}
