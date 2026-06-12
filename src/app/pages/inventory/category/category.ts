import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // 💡 Imported for two-way data binding ([(ngModel)])
import { CategoryService } from '../../../services/category'; // Adjust path if needed

/**
 * Component responsible for displaying and managing inventory categories.
 * Handles data fetching, UI state, and submission of new categories.
 * * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-category',
  standalone: true,
  imports: [CommonModule, FormsModule], // 💡 Added FormsModule to enable form inputs
  templateUrl: './category.html',
  styleUrl: './category.css',
})
export class Category implements OnInit {
  // Array to hold the fetched categories
  categories: any[] = [];

  // UI state management variables for the data table
  isLoading: boolean = true;
  errorMessage: string = '';

  // Form state variables for adding a new category
  newCategoryName: string = '';
  newCategoryDescription: string = '';
  isSaving: boolean = false;

  // Inject the CategoryService for backend communication
  constructor(private categoryService: CategoryService) {}

  /**
   * Lifecycle hook that runs automatically upon component initialization.
   */
  ngOnInit(): void {
    this.loadCategories();
  }

  /**
   * Subscribes to the CategoryService to fetch data from the backend.
   */
  loadCategories(): void {
    this.isLoading = true; // Ensure spinner shows when refreshing

    this.categoryService.getAllCategories().subscribe({
      next: (response: any) => {
        // Assign the backend data to our local array (adjusting for StandardResponse format)
        this.categories = response.data || response || [];
        this.isLoading = false;
      },
      error: (err: any) => {
        this.errorMessage = 'Failed to load categories. Please try again.';
        this.isLoading = false;
        console.error('API Error:', err);
      },
    });
  }

  /**
   * Constructs the category payload and triggers the save API call.
   * Automatically reloads the data table upon a successful save.
   */
  saveNewCategory(): void {
    // 1. Basic frontend validation to prevent empty submissions
    if (!this.newCategoryName.trim()) {
      alert('Category Name is required!');
      return;
    }

    this.isSaving = true;

    // 2. Construct the payload matching the EXACT backend CategoryDTO structure
    const payload = {
      categoryName: this.newCategoryName, //
      description: this.newCategoryDescription,
      isActive: true,
    };

    // 3. Send data to the backend via CategoryService
    this.categoryService.saveCategory(payload).subscribe({
      next: (response: any) => {
        // Clear the form inputs and reset the saving state
        this.newCategoryName = '';
        this.newCategoryDescription = '';
        this.isSaving = false;

        // 4. Reload the table to instantly show the newly added category!
        this.loadCategories();
      },
      error: (err: any) => {
        alert('Failed to save the category. Please try again.');
        this.isSaving = false;
        console.error('API Error while saving:', err);
      },
    });
  }

  /**
   * Prompts the user for confirmation and deletes the category.
   * Automatically reloads the data table upon success.
   * @param categoryId The ID of the category to delete.
   */
  deleteCategory(categoryId: number): void {
    // Show browser confirmation dialog
    const isConfirmed = confirm(
      'Are you sure you want to delete this category? This action cannot be undone.',
    );

    if (isConfirmed) {
      this.categoryService.deleteCategory(categoryId).subscribe({
        next: (response: any) => {
          // Reload the table instantly to reflect the deletion
          this.loadCategories();
        },
        error: (err: any) => {
          alert('Failed to delete the category. It might be linked to existing products.');
          console.error('API Error while deleting:', err);
        },
      });
    }
  }
}
