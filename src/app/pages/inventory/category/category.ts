import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CategoryService } from '../../../services/category'; // Adjust path if needed

/**
 * Component responsible for displaying and managing inventory categories.
 * Implements OnInit to fetch initial data automatically on load.
 */
@Component({
  selector: 'app-category',
  standalone: true,
  imports: [CommonModule], // 💡 Required for *ngFor and *ngIf directives in HTML
  templateUrl: './category.html',
  styleUrl: './category.css',
})
export class Category implements OnInit {
  // Array to hold the fetched categories
  categories: any[] = [];

  // UI state management variables
  isLoading = true;
  errorMessage = '';

  // Inject the CategoryService
  constructor(private categoryService: CategoryService) {}

  // 💡 This method runs automatically the moment the page is opened
  ngOnInit(): void {
    this.loadCategories();
  }

  /**
   * Subscribes to the CategoryService to fetch data from the backend.
   */
  loadCategories(): void {
    this.categoryService.getAllCategories().subscribe({
      next: (response) => {
        // Assign the backend data to our local array (adjust 'response.data' if your backend sends it differently)
        this.categories = response.data || response || [];
        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = 'Failed to load categories. Please try again.';
        this.isLoading = false;
        console.error('API Error:', err);
      },
    });
  }
}
