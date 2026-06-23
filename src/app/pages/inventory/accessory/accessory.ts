import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgxPaginationModule } from 'ngx-pagination';

import { AccessoryService } from '../../../services/accessory';
import { CategoryService } from '../../../services/category';
import { SearchPipe } from '../../../pipes/search.pipe';
import { ToastService } from '../../../services/toast.service';

/**
 * Component responsible for managing Accessories within the inventory module.
 * Handles CRUD operations, dynamic search filtering, pagination, system barcode generation,
 * and thermal barcode printing capabilities.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-accessory',
  standalone: true,
  imports: [CommonModule, FormsModule, SearchPipe, NgxPaginationModule],
  templateUrl: './accessory.html',
  styleUrl: './accessory.css',
})
export class AccessoryComponent implements OnInit {

  accessories: any[] = [];
  categories: any[] = [];
  searchText: string = '';
  p: number = 1;

  isLoading: boolean = true;
  errorMessage: string = '';
  isSaving: boolean = false;
  isUpdating: boolean = false;

  newAccBarcode: string = ''; // 💡 Can now be left blank to trigger auto-generation
  newAccBrand: string = '';
  newAccName: string = '';
  newAccPrice: number | null = null;
  newAccQty: number | null = null;
  newAccCategoryId: number | null = null;

  editAccId: number | null = null;
  editAccBarcode: string = '';
  editAccBrand: string = '';
  editAccName: string = '';
  editAccPrice: number | null = null;
  editAccQty: number | null = null;
  editAccCategoryId: number | null = null;

  // 💡 NEW: Holds the currently selected accessory for thermal barcode printing
  selectedAccessoryForPrint: any = null;

  constructor(
    private accessoryService: AccessoryService,
    private categoryService: CategoryService,
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.loadAccessories();
    this.loadCategoriesForDropdown();
  }

  loadAccessories(): void {
    this.isLoading = true;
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

  /**
   * Validates form inputs, constructs the JSON payload, and persists a new accessory record.
   * 💡 UPDATED: Barcode validation removed. If empty, the backend automatically generates one.
   */
  saveNewAccessory(): void {
    if (!this.newAccBrand || !this.newAccName || !this.newAccCategoryId) {
      this.toastService.showWarning('Please fill in Brand, Item Name, and Category!');
      return;
    }
    this.isSaving = true;

    const payload = {
      barcode: this.newAccBarcode, // If empty, backend handles it
      brand: this.newAccBrand,
      itemName: this.newAccName,
      sellingPrice: this.newAccPrice || 0,
      stockQuantity: this.newAccQty || 0,
      category: { categoryId: this.newAccCategoryId, isActive: true },
    };

    this.accessoryService.saveAccessory(payload).subscribe({
      next: () => {
        this.resetAddForm();
        this.loadAccessories();
        this.toastService.showSuccess('Accessory saved successfully! System barcode generated if left blank.');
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
    this.editAccPrice = acc.sellingPrice;
    this.editAccQty = acc.stockQuantity;
    this.editAccCategoryId = acc.category?.categoryId || null;
  }

  saveEditedAccessory(): void {
    if (!this.editAccId || !this.editAccCategoryId) return;
    this.isUpdating = true;

    const payload = {
      barcode: this.editAccBarcode,
      brand: this.editAccBrand,
      itemName: this.editAccName,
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

  /**
   * 💡 NEW: Initiates the thermal barcode printing process.
   * Isolates the selected accessory and triggers the native browser print dialog.
   * @param acc The accessory object to be printed as a barcode sticker.
   */
  printBarcode(acc: any): void {
    this.selectedAccessoryForPrint = acc;
    // Allow a tiny delay for Angular to bind the selected data to the hidden print template
    setTimeout(() => {
      window.print();
      // Reset after printing to avoid interference
      this.selectedAccessoryForPrint = null;
    }, 100);
  }

  private resetAddForm(): void {
    this.newAccBarcode = '';
    this.newAccBrand = '';
    this.newAccName = '';
    this.newAccPrice = null;
    this.newAccQty = null;
    this.newAccCategoryId = null;
    this.isSaving = false;
  }
}
