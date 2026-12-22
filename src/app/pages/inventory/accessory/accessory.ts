import { validInventoryPrice } from '../inventory-price';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgxPaginationModule } from 'ngx-pagination';

import { AccessoryService } from '../../../services/accessory';
import { CategoryService } from '../../../services/category';
import { ToastService } from '../../../services/toast.service';
import Swal from 'sweetalert2';

/**
 * Component responsible for managing Accessories within the inventory module.
 * Handles CRUD operations, dynamic search filtering, pagination, system barcode generation,
 * thermal barcode printing, bulk CSV data importation, financial tracking, and UI RBAC.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-accessory',
  standalone: true,
  imports: [CommonModule, FormsModule, NgxPaginationModule],
  templateUrl: './accessory.html',
  styleUrl: './accessory.css',
})
export class AccessoryComponent implements OnInit {
  accessories: any[] = [];
  categories: any[] = [];
  searchText: string = '';
  p: number = 1;
  stockFilter = 'all';
  pageSize = 10;
  get totalUnits(): number { return this.accessories.reduce((sum, item) => sum + (Number(item.stockQuantity) || 0), 0); }
  get lowStockCount(): number { return this.accessories.filter(item => item.stockQuantity > 0 && item.stockQuantity < 5).length; }
  get outOfStockCount(): number { return this.accessories.filter(item => item.stockQuantity <= 0).length; }
  readonly validPrice = validInventoryPrice;

  // The API masks costs in cashier responses. Only admins can review prices.
  get priceReviewCount(): number {
    return this.isAdmin ? this.accessories.filter(item => this.needsPriceReview(item)).length : 0;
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
    return this.accessories.filter(item => {
      const matches = [item.brand, item.itemName, item.barcode, item.category?.categoryName, item.sellingPrice].some(value => String(value ?? '').toLowerCase().includes(query));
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

  newAccBarcode: string = '';
  newAccBrand: string = '';
  newAccName: string = '';
  newAccBuyingPrice: number | null = null;
  newAccPrice: number | null = null;
  newAccQty: number | null = null;
  newAccCategoryId: number | null = null;

  editAccId: number | null = null;
  editAccBarcode: string = '';
  editAccBrand: string = '';
  editAccName: string = '';
  editAccBuyingPrice: number | null = null;
  editAccPrice: number | null = null;
  editAccQty: number | null = null;
  editAccCategoryId: number | null = null;

  selectedAccessoryForPrint: any = null;
  selectedFile: File | null = null;
  isUploading: boolean = false;

  constructor(
    private accessoryService: AccessoryService,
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

    this.loadAccessories();
    this.loadCategoriesForDropdown();
  }

  loadAccessories(): void {
    this.errorMessage = '';
    this.isLoading = true;
    this.p = 1;
    this.accessoryService.getAllAccessories().subscribe({
      next: (res: any) => {
        this.accessories = res.data || res || [];
        this.isLoading = false;
      },
      error: (err: any) => {
        this.errorMessage = 'Failed to load accessories from the server.';
        this.isLoading = false;
        console.error('Error fetching accessories:', err);
      },
    });
  }

  loadCategoriesForDropdown(): void {
    this.categoryService.getAllCategories().subscribe({
      next: (res: any) => {
        const allCategories = res.data || res || [];
        this.categories = allCategories.filter((cat: any) => cat.categoryName === 'Accessories');
      },
      error: (err: any) => console.error('Failed to load categories for the dropdown menu:', err),
    });
  }

  saveNewAccessory(): void {
    if (!this.newAccBrand || !this.newAccName || !this.newAccCategoryId) {
      this.toastService.showWarning('Please fill in Brand, Item Name, and Category!');
      return;
    }
    if (this.isSaving) return;
    if (!this.validPrice(this.newAccBuyingPrice) || !this.validPrice(this.newAccPrice)) {
      this.toastService.showWarning('Enter buying and selling prices of at least Rs. 0.01.');
      return;
    }
    this.isSaving = true;

    const payload = {
      barcode: this.newAccBarcode,
      brand: this.newAccBrand,
      itemName: this.newAccName,
      buyingPrice: this.newAccBuyingPrice,
      sellingPrice: this.newAccPrice,
      stockQuantity: this.newAccQty || 0,
      category: { categoryId: this.newAccCategoryId, isActive: true },
    };

    this.accessoryService.saveAccessory(payload).subscribe({
      next: () => {
        this.resetAddForm();
        this.loadAccessories();
        this.toastService.showSuccess(
          'Accessory saved successfully! System barcode generated if left blank.',
        );
      },
      error: (err: any) => {
        this.toastService.showError('Failed to save the accessory.');
        this.isSaving = false;
        console.error('Error saving new accessory:', err);
      },
    });
  }

  openEditModal(acc: any): void {
    this.editAccId = acc.accessoryId;
    this.editAccBarcode = acc.barcode;
    this.editAccBrand = acc.brand;
    this.editAccName = acc.itemName;
    this.editAccBuyingPrice = acc.buyingPrice ?? null;
    this.editAccPrice = acc.sellingPrice;
    this.editAccQty = acc.stockQuantity;
    this.editAccCategoryId = acc.category?.categoryId || null;
  }

  saveEditedAccessory(): void {
    if (!this.editAccId || !this.editAccCategoryId) return;
    if (this.isUpdating) return;
    if (!this.validPrice(this.editAccBuyingPrice) || !this.validPrice(this.editAccPrice)) {
      this.toastService.showWarning('Enter buying and selling prices of at least Rs. 0.01.');
      return;
    }
    this.isUpdating = true;

    const payload = {
      barcode: this.editAccBarcode,
      brand: this.editAccBrand,
      itemName: this.editAccName,
      buyingPrice: this.editAccBuyingPrice,
      sellingPrice: this.editAccPrice,
      stockQuantity: this.editAccQty,
      category: { categoryId: this.editAccCategoryId, isActive: true },
    };

    this.accessoryService.updateAccessory(this.editAccId, payload).subscribe({
      next: () => {
        this.isUpdating = false;
        this.loadAccessories();
        this.toastService.showSuccess('Accessory updated successfully!');
      },
      error: (err: any) => {
        this.toastService.showError('Failed to apply updates to the accessory details.');
        this.isUpdating = false;
        console.error('Error updating accessory:', err);
      },
    });
  }

  /**
   * Executes the deletion of an accessory record.
   * NOTE: The corresponding UI button calling this method is protected via RBAC (isAdmin).
   */
  deleteAccessory(id: number): void {
    if (confirm('Are you sure you want to permanently delete this accessory from the system?')) {
      this.accessoryService.deleteAccessory(id).subscribe({
        next: () => {
          this.loadAccessories();
          this.toastService.showSuccess('Accessory deleted successfully!');
        },
        error: (err: any) => {
          this.toastService.showError('Failed to delete the accessory.');
          console.error('Error deleting accessory:', err);
        },
      });
    }
  }

  printBarcode(acc: any): void {
    this.selectedAccessoryForPrint = acc;
    setTimeout(() => {
      window.print();
      this.selectedAccessoryForPrint = null;
    }, 100);
  }

  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (file) {
      this.selectedFile = file;
    }
  }

  uploadCSV(): void {
    if (!this.selectedFile) {
      this.toastService.showWarning('Please select a CSV file first before uploading!');
      return;
    }

    this.isUploading = true;
    this.accessoryService.importAccessories(this.selectedFile).subscribe({
      next: (res: any) => {
        this.isUploading = false;
        this.selectedFile = null;
        this.loadAccessories();
        this.toastService.showSuccess(res.message || 'Bulk CSV import completed successfully!');
      },
      error: (err: any) => {
        this.isUploading = false;
        // Show the server's reason, e.g. "Line 4: CategoryID, SellingPrice, Stock and BuyingPrice must be valid numbers."
        this.toastService.showError(
          err.error?.message ||
            'Failed to upload the CSV file. Please ensure it follows the correct format.',
        );
        console.error('Error uploading CSV file:', err);
      },
    });
  }

  /**
   * Asks how many units arrived and adds them to the stock.
   * Available to everyone (cashiers too), because it can only ADD units.
   */
  receiveStock(acc: any): void {
    Swal.fire({
      title: 'Receive stock',
      text: `${acc.brand} ${acc.itemName}`,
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

      this.accessoryService.receiveStock(acc.accessoryId, Number(result.value)).subscribe({
        next: (res: any) => {
          this.toastService.showSuccess(res?.data || 'Stock updated.');
          this.loadAccessories();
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
    this.newAccBarcode = '';
    this.newAccBrand = '';
    this.newAccName = '';
    this.newAccBuyingPrice = null;
    this.newAccPrice = null;
    this.newAccQty = null;
    this.newAccCategoryId = null;
    this.isSaving = false;
  }
}
