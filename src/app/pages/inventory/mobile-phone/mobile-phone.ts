import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Importing the data services and custom pipes
import { MobilePhoneService } from '../../../services/mobile-phone';
import { CategoryService } from '../../../services/category';
import { SearchPipe } from '../../../pipes/search.pipe'; // 💡 Successfully imported the new Search Pipe

/**
 * Component responsible for managing Mobile Phones in the inventory.
 * Handles CRUD operations, real-time search filtering, and interacts with the respective REST API services.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-mobile-phone',
  standalone: true,
  imports: [CommonModule, FormsModule, SearchPipe], // 💡 Added SearchPipe to the standalone imports
  templateUrl: './mobile-phone.html',
  styleUrl: './mobile-phone.css',
})
export class MobilePhoneComponent implements OnInit {
  // Arrays to hold fetched data from the backend database
  mobilePhones: any[] = [];
  categories: any[] = [];

  /** Holds the dynamic search query entered by the user for filtering the inventory list */
  searchText: string = ''; // 💡 Added the search text binding variable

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
  newPhoneCategoryId: number | null = null; // Holds the selected category ID reference

  // Form Variables for EDITING an existing mobile phone
  editPhoneId: number | null = null;
  editPhoneBrand: string = '';
  editPhoneModel: string = '';
  editPhoneImei: string = '';
  editPhonePrice: number | null = null;
  editPhoneQty: number | null = null;
  editPhoneCategoryId: number | null = null;

  /**
   * Constructor injects the necessary services for backend communication.
   * @param mobilePhoneService Service to handle mobile phone HTTP requests.
   * @param categoryService Service to handle category HTTP requests.
   */
  constructor(
    private mobilePhoneService: MobilePhoneService,
    private categoryService: CategoryService,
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
   * Updates the local array used for rendering the inventory data table.
   */
  loadMobilePhones(): void {
    this.isLoading = true;
    this.mobilePhoneService.getAllMobilePhones().subscribe({
      next: (response: any) => {
        // Map the standard API response payload to the local component array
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
        // Filter the array to strictly keep the category explicitly named 'Mobile Phones'
        this.categories = allCategories.filter((cat: any) => cat.categoryName === 'Mobile Phones');
      },
      error: (err: any) => console.error('Failed to load categories for the dropdown menu:', err),
    });
  }

  /**
   * Validates user input, constructs the JSON payload, and persists a new mobile phone record.
   */
  saveNewPhone(): void {
    // Basic field validation to ensure mandatory data constraints are met
    if (
      !this.newPhoneBrand ||
      !this.newPhoneModel ||
      !this.newPhoneImei ||
      !this.newPhoneCategoryId
    ) {
      alert('Please fill in all required fields before saving!');
      return;
    }

    this.isSaving = true;

    // Construct the payload mapping accurately to the backend MobilePhoneDTO structure
    const payload = {
      brand: this.newPhoneBrand,
      model: this.newPhoneModel,
      imeiNumber: this.newPhoneImei,
      sellingPrice: this.newPhonePrice || 0,
      stockQuantity: this.newPhoneQty || 0,
      category: {
        categoryId: this.newPhoneCategoryId,
        isActive: true,
      },
    };

    this.mobilePhoneService.saveMobilePhone(payload).subscribe({
      next: (res: any) => {
        this.resetAddForm();
        this.loadMobilePhones(); // Trigger a table refresh to display the newly added data
      },
      error: (err: any) => {
        alert('Failed to save the mobile phone. Please ensure the IMEI number is unique.');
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
   */
  saveEditedPhone(): void {
    if (!this.editPhoneId || !this.editPhoneCategoryId) return;

    this.isUpdating = true;

    // Construct the payload mapping accurately to the backend MobilePhoneDTO structure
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
        this.loadMobilePhones(); // Trigger a table refresh to display the modified data
      },
      error: (err: any) => {
        alert('Failed to apply updates to the mobile phone details.');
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
    if (
      confirm('Are you sure you want to permanently delete this mobile phone from the inventory?')
    ) {
      this.mobilePhoneService.deleteMobilePhone(phoneId).subscribe({
        next: () => this.loadMobilePhones(), // Trigger a table refresh upon successful deletion
        error: (err: any) => {
          alert(
            'Failed to delete the mobile phone. It might be constrained by existing order history logs.',
          );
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
