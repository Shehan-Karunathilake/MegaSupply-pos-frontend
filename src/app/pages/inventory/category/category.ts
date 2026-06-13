import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryService } from '../../../services/category';

/**
 * Component responsible for displaying and managing inventory categories.
 * Handles CRUD operations: fetching, creating, updating, and deleting categories.
 * * @author K.A.S.S. Karunathillake (Reg: 123598878)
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

  // UI state management variables
  isLoading: boolean = true;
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

  // Inject the CategoryService for backend communication
  constructor(private categoryService: CategoryService) {}

  /**
   * Lifecycle hook that runs automatically upon component initialization.
   */
  ngOnInit(): void {
    this.loadCategories();
  }

  /**
   * Subscribes to the CategoryService to fetch all categories from the backend.
   */
  loadCategories(): void {
    this.isLoading = true;

    this.categoryService.getAllCategories().subscribe({
      next: (response: any) => {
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
   * Constructs the payload and triggers the save API call for a NEW category.
   */
  saveNewCategory(): void {
    if (!this.newCategoryName.trim()) {
      alert('Category Name is required!');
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
        this.newCategoryName = '';
        this.newCategoryDescription = '';
        this.isSaving = false;
        this.loadCategories(); // Reload table
      },
      error: (err: any) => {
        alert('Failed to save the category. Please try again.');
        this.isSaving = false;
        console.error('API Error while saving:', err);
      },
    });
  }

  /**
   * Opens the edit modal and populates it with the selected category's current data.
   * @param category The category object selected from the UI table.
   */
  openEditModal(category: any): void {
    this.editCategoryId = category.categoryId;
    this.editCategoryName = category.categoryName;
    this.editCategoryDescription = category.description;
  }

  /**
   * Constructs the payload and triggers the update API call for an EXISTING category.
   */
  saveEditedCategory(): void {
    if (!this.editCategoryName.trim() || this.editCategoryId === null) {
      alert('Category Name is required!');
      return;
    }

    this.isUpdating = true;

    const payload = {
      categoryName: this.editCategoryName,
      description: this.editCategoryDescription,
      isActive: true
    };

    this.categoryService.updateCategory(this.editCategoryId, payload).subscribe({
      next: (response: any) => {
        this.isUpdating = false;
        this.loadCategories(); // Reload table to reflect changes
      },
      error: (err: any) => {
        alert('Failed to update the category. Please try again.');
        this.isUpdating = false;
        console.error('API Error while updating:', err);
      }
    });
  }

  /**
   * Prompts the user for confirmation and deletes the specified category.
   * @param categoryId The ID of the category to delete.
   */
  deleteCategory(categoryId: number): void {
    const isConfirmed = confirm(
      'Are you sure you want to delete this category? This action cannot be undone.',
    );

    if (isConfirmed) {
      this.categoryService.deleteCategory(categoryId).subscribe({
        next: (response: any) => {
          this.loadCategories(); // Reload table after successful deletion
        },
        error: (err: any) => {
          alert('Failed to delete the category. It might be linked to existing products.');
          console.error('API Error while deleting:', err);
        },
      });
    }
  }
}
