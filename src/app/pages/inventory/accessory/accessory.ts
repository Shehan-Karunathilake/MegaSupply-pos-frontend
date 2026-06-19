import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgxPaginationModule } from 'ngx-pagination'; // 💡 Imported Pagination Module for client-side pagination

// Importing the data services, custom search pipe, and UI notification service
import { AccessoryService } from '../../../services/accessory';
import { CategoryService } from '../../../services/category';
import { SearchPipe } from '../../../pipes/search.pipe';
import { ToastService } from '../../../services/toast.service'; // 💡 ToastService successfully integrated

/**
 * Component responsible for managing Accessories within the inventory module.
 * Handles CRUD operations, dynamic search filtering, pagination, and standardized UI notifications.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-accessory',
  standalone: true,
  imports: [CommonModule, FormsModule, SearchPipe, NgxPaginationModule], // 💡 Added NgxPaginationModule to standalone imports
  templateUrl: './accessory.html',
  styleUrl: './accessory.css',
})
export class AccessoryComponent implements OnInit {

  // Arrays to hold fetched backend data for rendering
  accessories: any[] = [];
  categories: any[] = [];

  /** Holds the active search query string for real-time table filtering */
  searchText: string = '';

  /** Tracks the current active page number for the data table pagination */
  p: number = 1; // 💡 Current page variable for ngx-pagination tracking

  // UI state management flags
  isLoading: boolean = true;
  errorMessage: string = '';
  isSaving: boolean = false;
  isUpdating: boolean = false;

  // Form payload variables for ADDING a new accessory
  newAccBarcode: string = '';
  newAccBrand: string = '';
  newAccName: string = '';
  newAccPrice: number | null = null;
  newAccQty: number | null = null;
  newAccCategoryId: number | null = null;

  // Form payload variables for EDITING an existing accessory
  editAccId: number | null = null;
  editAccBarcode: string = '';
  editAccBrand: string = '';
  editAccName: string = '';
  editAccPrice: number | null = null;
  editAccQty: number | null = null;
  editAccCategoryId: number | null = null;

  /**
   * Constructor injects the necessary services for backend communication and UI alerts.
   * @param accessoryService Service to handle accessory HTTP requests.
   * @param categoryService Service to handle category HTTP requests.
   * @param toastService Global utility service for rendering elegant UI notifications.
   */
  constructor(
    private accessoryService: AccessoryService,
    private categoryService: CategoryService,
    private toastService: ToastService, // 💡 Injected the ToastService for elegant UI alerts
  ) {}

  /**
   * Lifecycle hook triggered upon component initialization.
   * Initiates asynchronous data fetching for the data table and category dropdowns.
   */
  ngOnInit(): void {
    this.loadAccessories();
    this.loadCategoriesForDropdown();
  }

  /**
   * Retrieves the comprehensive list of accessories from the backend API.
   * Updates the local array used for rendering the paginated inventory data table.
   */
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

  /**
   * Fetches the active categories and filters the dataset to strictly retain
   * the explicitly named 'Accessories' category for the UI dropdown menu.
   */
  loadCategoriesForDropdown(): void {
    this.categoryService.getAllCategories().subscribe({
      next: (res: any) => {
        const allCategories = res.data || res || [];
        // Isolate only the relevant category for accessory item mapping
        this.categories = allCategories.filter((cat: any) => cat.categoryName === 'Accessories');
      },
      error: (err: any) => console.error('Failed to load categories for the dropdown menu:', err),
    });
  }

  /**
   * Validates form inputs, constructs the JSON payload, and persists a new accessory record.
   * Utilizes ToastService to broadcast the operation's outcome to the user.
   */
  saveNewAccessory(): void {
    if (!this.newAccBarcode || !this.newAccBrand || !this.newAccName || !this.newAccCategoryId) {
      // 💡 Replaced default alert with a beautiful warning toast
      this.toastService.showWarning('Please fill in all required fields to proceed!');
      return;
    }
    this.isSaving = true;

    // Construct the payload accurately mapping to the AccessoryDTO structure
    const payload = {
      barcode: this.newAccBarcode,
      brand: this.newAccBrand,
      itemName: this.newAccName,
      sellingPrice: this.newAccPrice || 0,
      stockQuantity: this.newAccQty || 0,
      category: { categoryId: this.newAccCategoryId, isActive: true },
    };

    this.accessoryService.saveAccessory(payload).subscribe({
      next: () => {
        this.resetAddForm();
        this.loadAccessories(); // Refresh the data table upon successful creation
        // 💡 Trigger success toast upon completion
        this.toastService.showSuccess('Accessory saved successfully!');
      },
      error: (err: any) => {
        // 💡 Trigger error toast upon failure
        this.toastService.showError(
          'Failed to save the accessory. Please verify that the barcode is unique.',
        );
        this.isSaving = false;
        console.error('Error saving new accessory:', err);
      },
    });
  }

  /**
   * Opens the operational edit modal and populates it with the selected accessory's data.
   * @param acc The selected accessory object from the UI table.
   */
  openEditModal(acc: any): void {
    this.editAccId = acc.accessoryId;
    this.editAccBarcode = acc.barcode;
    this.editAccBrand = acc.brand;
    this.editAccName = acc.itemName;
    this.editAccPrice = acc.sellingPrice;
    this.editAccQty = acc.stockQuantity;
    this.editAccCategoryId = acc.category?.categoryId || null;
  }

  /**
   * Constructs the modified payload and updates an existing accessory record via the REST API.
   * Utilizes ToastService to broadcast the operation's outcome to the user.
   */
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
        this.loadAccessories(); // Refresh the data table upon successful update
        // 💡 Trigger success toast upon update
        this.toastService.showSuccess('Accessory updated successfully!');
      },
      error: (err: any) => {
        // 💡 Trigger error toast upon failure
        this.toastService.showError('Failed to apply updates to the accessory details.');
        this.isUpdating = false;
        console.error('Error updating accessory:', err);
      },
    });
  }

  /**
   * Prompts for administrative confirmation before permanently removing an accessory record.
   * Utilizes ToastService to broadcast the operation's outcome to the user.
   * @param id The unique primary key identifier of the accessory to be deleted.
   */
  deleteAccessory(id: number): void {
    if (confirm('Are you sure you want to permanently delete this accessory from the system?')) {
      this.accessoryService.deleteAccessory(id).subscribe({
        next: () => {
          this.loadAccessories(); // Refresh the data table upon successful deletion
          // 💡 Trigger success toast upon deletion
          this.toastService.showSuccess('Accessory deleted successfully!');
        },
        error: (err: any) => {
          // 💡 Trigger error toast upon failure
          this.toastService.showError(
            'Failed to delete the accessory. It may be constrained by existing transaction records.',
          );
          console.error('Error deleting accessory:', err);
        },
      });
    }
  }

  /**
   * Utility method to safely reset the 'Add New' operational form fields and UI states.
   */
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
