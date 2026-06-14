import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
// 💡 Importing the services we created
import { MobilePhoneService } from '../../../services/mobile-phone';
import { CategoryService } from '../../../services/category';

/**
 * Component responsible for managing Mobile Phones in the inventory.
 * Handles CRUD operations and interacts with the respective services.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-mobile-phone',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './mobile-phone.html',
  styleUrl: './mobile-phone.css',
})
export class MobilePhoneComponent implements OnInit {
  // Arrays to hold fetched data from the database
  mobilePhones: any[] = [];
  categories: any[] = [];

  // UI state management variables
  isLoading: boolean = true;
  errorMessage: string = '';
  isSaving: boolean = false;
  isUpdating: boolean = false;

  // Form Variables for ADDING a new phone
  newPhoneBrand: string = '';
  newPhoneModel: string = '';
  newPhoneImei: string = '';
  newPhonePrice: number | null = null;
  newPhoneQty: number | null = null;
  newPhoneCategoryId: number | null = null; // Holds the selected category ID

  // Form Variables for EDITING an existing phone
  editPhoneId: number | null = null;
  editPhoneBrand: string = '';
  editPhoneModel: string = '';
  editPhoneImei: string = '';
  editPhonePrice: number | null = null;
  editPhoneQty: number | null = null;
  editPhoneCategoryId: number | null = null;

  /**
   * Constructor injects the necessary services.
   */
  constructor(
    private mobilePhoneService: MobilePhoneService,
    private categoryService: CategoryService,
  ) {}

  /**
   * Lifecycle hook that runs when the component initializes.
   */
  ngOnInit(): void {
    this.loadMobilePhones();
    this.loadCategoriesForDropdown();
  }

  /**
   * Fetches all mobile phones from the backend API.
   */
  loadMobilePhones(): void {
    this.isLoading = true;
    this.mobilePhoneService.getAllMobilePhones().subscribe({
      next: (response: any) => {
        // Map the standard response data to our local array
        this.mobilePhones = response.data || response || [];
        this.isLoading = false;
      },
      error: (err: any) => {
        this.errorMessage = 'Failed to load mobile phones.';
        this.isLoading = false;
        console.error('Error fetching mobile phones:', err);
      },
    });
  }

  /**
   * Fetches active categories to populate the select dropdown in the UI.
   * Filters the list to ONLY show 'Mobile Phones' related categories.
   */
  loadCategoriesForDropdown(): void {
    this.categoryService.getAllCategories().subscribe({
      next: (response: any) => {
        const allCategories = response.data || response || [];
        // 💡 THE FIX: Filter the array to only keep the category named 'Mobile Phones'
        this.categories = allCategories.filter((cat: any) => cat.categoryName === 'Mobile Phones');
      },
      error: (err: any) => console.error('Failed to load categories for dropdown', err),
    });
  }

  /**
   * Validates input, constructs the payload, and saves a new mobile phone.
   */
  saveNewPhone(): void {
    // Basic validation
    if (
      !this.newPhoneBrand ||
      !this.newPhoneModel ||
      !this.newPhoneImei ||
      !this.newPhoneCategoryId
    ) {
      alert('Please fill in all required fields!');
      return;
    }

    this.isSaving = true;

    // Construct the payload matching the MobilePhoneDTO structure
    const payload = {
      brand: this.newPhoneBrand,
      model: this.newPhoneModel,
      imeiNumber: this.newPhoneImei,
      sellingPrice: this.newPhonePrice || 0,
      stockQuantity: this.newPhoneQty || 0,
      category: {
        categoryId: this.newPhoneCategoryId,
        isActive: true
      },
    };

    this.mobilePhoneService.saveMobilePhone(payload).subscribe({
      next: (res: any) => {
        this.resetAddForm();
        this.loadMobilePhones(); // Refresh the table
      },
      error: (err: any) => {
        alert('Failed to save. Ensure IMEI is unique.');
        this.isSaving = false;
        console.error('Error saving phone:', err);
      },
    });
  }

  /**
   * Opens the edit modal and populates it with the selected phone's data.
   * @param phone The mobile phone object selected from the table.
   */
  openEditModal(phone: any): void {
    this.editPhoneId = phone.phoneId;
    this.editPhoneBrand = phone.brand;
    this.editPhoneModel = phone.model;
    this.editPhoneImei = phone.imeiNumber;
    this.editPhonePrice = phone.sellingPrice;
    this.editPhoneQty = phone.stockQuantity;
    this.editPhoneCategoryId = phone.category?.categoryId || null;
  }

  /**
   * Constructs the payload and updates an existing mobile phone.
   */
  saveEditedPhone(): void {
    if (!this.editPhoneId || !this.editPhoneCategoryId) return;

    this.isUpdating = true;

    const payload = {
      brand: this.editPhoneBrand,
      model: this.editPhoneModel,
      imeiNumber: this.editPhoneImei,
      sellingPrice: this.editPhonePrice,
      stockQuantity: this.editPhoneQty,
      category: {
        categoryId: this.editPhoneCategoryId,
        isActive: true,
      },
    };

    this.mobilePhoneService.updateMobilePhone(this.editPhoneId, payload).subscribe({
      next: (res: any) => {
        this.isUpdating = false;
        this.loadMobilePhones(); // Refresh the table
      },
      error: (err: any) => {
        alert('Failed to update phone.');
        this.isUpdating = false;
        console.error('Error updating phone:', err);
      },
    });
  }

  /**
   * Prompts for confirmation and deletes a mobile phone.
   * @param phoneId The ID of the mobile phone to delete.
   */
  deletePhone(phoneId: number): void {
    if (confirm('Are you sure you want to delete this phone?')) {
      this.mobilePhoneService.deleteMobilePhone(phoneId).subscribe({
        next: () => this.loadMobilePhones(), // Refresh table on success
        error: (err: any) => {
          alert('Failed to delete phone. It might be linked to an order.');
          console.error('Error deleting phone:', err);
        },
      });
    }
  }

  /**
   * Utility method to clear the 'Add New' form fields.
   */
  private resetAddForm(): void {
    this.newPhoneBrand = '';
    this.newPhoneModel = '';
    this.newPhoneImei = '';
    this.newPhonePrice = null;
    this.newPhoneQty = null;
    this.newPhoneCategoryId = null;
    this.isSaving = false;
  }
}
