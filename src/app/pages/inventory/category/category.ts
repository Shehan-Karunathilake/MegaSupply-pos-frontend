import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryService } from '../../../services/category';
// 💡 IMPORTING TOAST SERVICE: Integrating modern UI feedback mechanisms
import { ToastService } from '../../../services/toast.service';

/**
 * Component responsible for displaying and managing inventory categories.
 * Handles CRUD operations with real-time state management and animated
 * toast notifications for an enhanced enterprise user experience.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-category',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './category.html',
  styleUrl: './category.css',
})
export class Category implements OnInit {
  // Array to hold the fetched categories for the data table
  categories: any[] = [];
  searchText = '';
  get filteredItems(): any[] {
    const query = this.searchText.trim().toLowerCase();
    return this.categories.filter(item => [item.categoryName ?? item.name, item.description].some(value => String(value ?? '').toLowerCase().includes(query)));
  }
  clearFilters(): void { this.searchText = ''; }


  // UI state management variables
  isLoading: boolean = true;

  /** True only for administrators; controls who sees the Add / Edit / Delete buttons. */
  isAdmin: boolean = false;
  errorMessage: string = '';

  // Form state variables for adding a NEW category
  newCategoryName: string = '';
  newCategoryDescription: string = '';
  isSaving: boolean = false;

  // Form state variables for EDITING an existing category
  editCategoryId: number | null = null;
  editCategoryName: string = '';
  editCategoryDescription: string = '';
  isUpdating: boolean = false;

  /**
   * Constructor for dependency injection.
   *
   * @param categoryService Handles backend API communications for categories.
   * @param toastService Handles modern, animated UI feedback notifications.
   */
  constructor(
    private categoryService: CategoryService,
    private toastService: ToastService, // 💡 INJECTED TOAST SERVICE HERE
  ) {}

  /**
   * Lifecycle hook that runs automatically upon component initialization.
   */
  ngOnInit(): void {
    this.isAdmin = localStorage.getItem('userRole') === 'ADMIN';
    this.loadCategories();
  }

  /**
   * Subscribes to the CategoryService to fetch all categories from the backend.
   */
  loadCategories(): void {
    this.errorMessage = '';
    this.isLoading = true;

    this.categoryService.getAllCategories().subscribe({
      next: (response: any) => {
        this.categories = response.data || response || [];
        this.isLoading = false;
      },
      error: (err: any) => {
        this.errorMessage = 'Failed to load categories. Please try again.';
        this.toastService.showError('Unable to load categories from the server.'); // 💡 UI ERROR FEEDBACK
        this.isLoading = false;
        console.error('API Error:', err);
      },
    });
  }

  /**
   * Constructs the payload and triggers the save API call for a NEW category.
   * Triggers a success animation upon successful database insertion.
   */
  saveNewCategory(): void {
    if (!this.newCategoryName.trim()) {
      this.toastService.showError('Category Name is required!'); // 💡 REPLACED ALERT WITH TOAST
      return;
    }

    this.isSaving = true;

    const payload = {
      categoryName: this.newCategoryName,
      description: this.newCategoryDescription,
      isActive: true,
    };

    this.categoryService.saveCategory(payload).subscribe({
      next: (response: any) => {
        this.toastService.showSuccess('New category added successfully!'); // 💡 SUCCESS ANIMATION TRIGGER
        this.newCategoryName = '';
        this.newCategoryDescription = '';
        this.isSaving = false;
        this.loadCategories(); // Reload table
      },
      error: (err: any) => {
        this.toastService.showError('Failed to save the category. Please try again.'); // 💡 ERROR ANIMATION TRIGGER
        this.isSaving = false;
        console.error('API Error while saving:', err);
      },
    });
  }

  /**
   * Opens the edit modal and populates it with the selected category's current data.
   *
   * @param category The category object selected from the UI table.
   */
  openEditModal(category: any): void {
    this.editCategoryId = category.categoryId;
    this.editCategoryName = category.categoryName;
    this.editCategoryDescription = category.description;
  }

  /**
   * Constructs the payload and triggers the update API call for an EXISTING category.
   * Triggers a success animation upon successful database update.
   */
  saveEditedCategory(): void {
    if (!this.editCategoryName.trim() || this.editCategoryId === null) {
      this.toastService.showError('Category Name is required!'); // 💡 REPLACED ALERT WITH TOAST
      return;
    }

    this.isUpdating = true;

    const payload = {
      categoryName: this.editCategoryName,
      description: this.editCategoryDescription,
      isActive: true,
    };

    this.categoryService.updateCategory(this.editCategoryId, payload).subscribe({
      next: (response: any) => {
        this.toastService.showSuccess('Category updated successfully!'); // 💡 SUCCESS ANIMATION TRIGGER
        this.isUpdating = false;
        this.loadCategories(); // Reload table to reflect changes
      },
      error: (err: any) => {
        this.toastService.showError('Failed to update the category. Please try again.'); // 💡 ERROR ANIMATION TRIGGER
        this.isUpdating = false;
        console.error('API Error while updating:', err);
      },
    });
  }

  /**
   * Prompts the user for confirmation and deletes the specified category.
   * Triggers a success animation upon successful deletion.
   *
   * @param categoryId The ID of the category to delete.
   */
  deleteCategory(categoryId: number): void {
    const isConfirmed = confirm(
      'Are you sure you want to delete this category? This action cannot be undone.',
    );

    if (isConfirmed) {
      this.categoryService.deleteCategory(categoryId).subscribe({
        next: (response: any) => {
          this.toastService.showSuccess('Category deleted successfully!'); // 💡 SUCCESS ANIMATION TRIGGER
          this.loadCategories(); // Reload table after successful deletion
        },
        error: (err: any) => {
          this.toastService.showError(
            'Failed to delete category. It might be linked to existing products.',
          ); // 💡 ERROR ANIMATION TRIGGER
          console.error('API Error while deleting:', err);
        },
      });
    }
  }
}
