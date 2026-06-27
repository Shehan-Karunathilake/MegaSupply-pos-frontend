import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgxPaginationModule } from 'ngx-pagination';

import { MobilePhoneService } from '../../../services/mobile-phone';
import { CategoryService } from '../../../services/category';
import { SearchPipe } from '../../../pipes/search.pipe';
import { ToastService } from '../../../services/toast.service';

/**
 * Component responsible for managing Mobile Phones in the inventory.
 * Handles CRUD operations, real-time search filtering, pagination, standardized UI notifications,
 * and now financial cost tracking (buying price) for accurate profit analytics.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-mobile-phone',
  standalone: true,
  imports: [CommonModule, FormsModule, SearchPipe, NgxPaginationModule],
  templateUrl: './mobile-phone.html',
  styleUrl: './mobile-phone.css',
})
export class MobilePhoneComponent implements OnInit {

  mobilePhones: any[] = [];
  categories: any[] = [];
  searchText: string = '';
  p: number = 1;

  isLoading: boolean = true;
  errorMessage: string = '';
  isSaving: boolean = false;
  isUpdating: boolean = false;

  newPhoneBrand: string = '';
  newPhoneModel: string = '';
  newPhoneImei: string = '';
  // 💡 NEW: Variable to hold the new buying price input from the UI
  newPhoneBuyingPrice: number | null = null;
  newPhonePrice: number | null = null;
  newPhoneQty: number | null = null;
  newPhoneCategoryId: number | null = null;

  editPhoneId: number | null = null;
  editPhoneBrand: string = '';
  editPhoneModel: string = '';
  editPhoneImei: string = '';
  // 💡 NEW: Variable to hold the buying price during edit operations
  editPhoneBuyingPrice: number | null = null;
  editPhonePrice: number | null = null;
  editPhoneQty: number | null = null;
  editPhoneCategoryId: number | null = null;

  constructor(
    private mobilePhoneService: MobilePhoneService,
    private categoryService: CategoryService,
    private toastService: ToastService
  ) {}

  ngOnInit(): void {
    this.loadMobilePhones();
    this.loadCategoriesForDropdown();
  }

  loadMobilePhones(): void {
    this.isLoading = true;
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
    if (!this.newPhoneBrand || !this.newPhoneModel || !this.newPhoneImei || !this.newPhoneCategoryId) {
      this.toastService.showWarning('Please fill in all required fields before saving!');
      return;
    }

    this.isSaving = true;

    const payload = {
      brand: this.newPhoneBrand,
      model: this.newPhoneModel,
      imeiNumber: this.newPhoneImei,
      // 💡 NEW: Attaching the buying price to the payload for backend financial processing
      buyingPrice: this.newPhoneBuyingPrice || 0,
      sellingPrice: this.newPhonePrice || 0,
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
    // 💡 NEW: Populate the edit modal with the existing buying price from the database
    this.editPhoneBuyingPrice = phone.buyingPrice || null;
    this.editPhonePrice = phone.sellingPrice;
    this.editPhoneQty = phone.stockQuantity;
    this.editPhoneCategoryId = phone.category?.categoryId || null;
  }

  saveEditedPhone(): void {
    if (!this.editPhoneId || !this.editPhoneCategoryId) return;
    this.isUpdating = true;

    const payload = {
      brand: this.editPhoneBrand,
      model: this.editPhoneModel,
      imeiNumber: this.editPhoneImei,
      // 💡 NEW: Send the updated buying price to the backend
      buyingPrice: this.editPhoneBuyingPrice || 0,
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

  deletePhone(phoneId: number): void {
    if (confirm('Are you sure you want to permanently delete this mobile phone from the inventory?')) {
      this.mobilePhoneService.deleteMobilePhone(phoneId).subscribe({
        next: () => {
          this.loadMobilePhones();
          this.toastService.showSuccess('Mobile phone deleted successfully!');
        },
        error: (err: any) => {
          this.toastService.showError('Failed to delete. It might be constrained by existing order history logs.');
          console.error('Error deleting mobile phone:', err);
        },
      });
    }
  }

  private resetAddForm(): void {
    this.newPhoneBrand = '';
    this.newPhoneModel = '';
    this.newPhoneImei = '';
    // 💡 NEW: Clear the buying price field on form reset
    this.newPhoneBuyingPrice = null;
    this.newPhonePrice = null;
    this.newPhoneQty = null;
    this.newPhoneCategoryId = null;
    this.isSaving = false;
  }
}
