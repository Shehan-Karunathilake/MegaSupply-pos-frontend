import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgxPaginationModule } from 'ngx-pagination'; // 💡 Imported Pagination Module

// Importing the data services, custom pipes, and UI notification service
import { MobilePhoneService } from '../../../services/mobile-phone';
import { CategoryService } from '../../../services/category';
import { SearchPipe } from '../../../pipes/search.pipe';
import { ToastService } from '../../../services/toast.service'; // 💡 Integrated ToastService

/**
 * Component responsible for managing Mobile Phones in the inventory.
 * Handles CRUD operations, real-time search filtering, pagination, and standardized UI notifications.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-mobile-phone',
  standalone: true,
  imports: [CommonModule, FormsModule, SearchPipe, NgxPaginationModule], // 💡 Added NgxPaginationModule
  templateUrl: './mobile-phone.html',
  styleUrl: './mobile-phone.css',
})
export class MobilePhoneComponent implements OnInit {

  // Arrays to hold fetched data from the backend database
  mobilePhones: any[] = [];
  categories: any[] = [];

  /** Holds the dynamic search query entered by the user for filtering the inventory list */
  searchText: string = '';

  /** Tracks the current active page number for the data table pagination */
  p: number = 1; // 💡 Current page variable for ngx-pagination

  // UI state management variables
  isLoading: boolean = true;
  errorMessage: string = '';
  isSaving: boolean = false;
  isUpdating: boolean = false;

  // Form Variables for ADDING a new mobile phone
  newPhoneBrand: string = '';
  newPhoneModel: string = '';
  newPhoneImei: string = '';
  newPhonePrice: number | null = null;
  newPhoneQty: number | null = null;
  newPhoneCategoryId: number | null = null;

  // Form Variables for EDITING an existing mobile phone
  editPhoneId: number | null = null;
  editPhoneBrand: string = '';
  editPhoneModel: string = '';
  editPhoneImei: string = '';
  editPhonePrice: number | null = null;
  editPhoneQty: number | null = null;
  editPhoneCategoryId: number | null = null;

  /**
   * Constructor injects the necessary services for backend communication and UI alerts.
   * @param mobilePhoneService Service to handle mobile phone HTTP requests.
   * @param categoryService Service to handle category HTTP requests.
   * @param toastService Global utility service for rendering elegant UI notifications.
   */
  constructor(
    private mobilePhoneService: MobilePhoneService,
    private categoryService: CategoryService,
    private toastService: ToastService // 💡 Injected ToastService
  ) {}

  /**
   * Lifecycle hook that runs when the component initializes.
   * Triggers the initial data fetch for the inventory table and category dropdowns.
   */
  ngOnInit(): void {
    this.loadMobilePhones();
    this.loadCategoriesForDropdown();
  }

  /**
   * Fetches the complete list of mobile phones from the backend API.
   * Updates the local array used for rendering the paginated inventory data table.
   */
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

  /**
   * Fetches active categories to populate the select dropdown in the UI forms.
   * Filters the retrieved list to strictly isolate and display 'Mobile Phones' related categories.
   */
  loadCategoriesForDropdown(): void {
    this.categoryService.getAllCategories().subscribe({
      next: (response: any) => {
        const allCategories = response.data || response || [];
        this.categories = allCategories.filter((cat: any) => cat.categoryName === 'Mobile Phones');
      },
      error: (err: any) => console.error('Failed to load categories for the dropdown menu:', err),
    });
  }

  /**
   * Validates user input, constructs the JSON payload, and persists a new mobile phone record.
   * Utilizes ToastService to broadcast the operation's outcome.
   */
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
      sellingPrice: this.newPhonePrice || 0,
      stockQuantity: this.newPhoneQty || 0,
      category: { categoryId: this.newPhoneCategoryId, isActive: true },
    };

    this.mobilePhoneService.saveMobilePhone(payload).subscribe({
      next: (res: any) => {
        this.resetAddForm();
        this.loadMobilePhones(); // Trigger a table refresh to display the newly added data
        this.toastService.showSuccess('Mobile phone saved successfully!');
      },
      error: (err: any) => {
        this.toastService.showError('Failed to save. Please ensure the IMEI number is unique.');
        this.isSaving = false;
        console.error('Error saving new mobile phone:', err);
      },
    });
  }

  /**
   * Opens the editing modal interface and binds the selected mobile phone's existing data.
   * @param phone The target mobile phone object selected from the inventory table.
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
   * Constructs the updated payload and modifies an existing mobile phone record in the database.
   * Utilizes ToastService to broadcast the operation's outcome.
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
      category: { categoryId: this.editPhoneCategoryId, isActive: true },
    };

    this.mobilePhoneService.updateMobilePhone(this.editPhoneId, payload).subscribe({
      next: (res: any) => {
        this.isUpdating = false;
        this.loadMobilePhones(); // Trigger a table refresh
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
   * Prompts for administrative confirmation and permanently removes a mobile phone record.
   * @param phoneId The unique primary key identifier of the mobile phone to delete.
   */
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

  /**
   * Private utility method to clear the 'Add New Phone' operational form fields and reset states.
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
