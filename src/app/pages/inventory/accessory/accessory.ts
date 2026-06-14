import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AccessoryService } from '../../../services/accessory';
import { CategoryService } from '../../../services/category';

/**
 * Component responsible for managing Accessories in the inventory.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-accessory',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './accessory.html',
  styleUrl: './accessory.css',
})
export class AccessoryComponent implements OnInit {
  accessories: any[] = [];
  categories: any[] = [];

  isLoading: boolean = true;
  errorMessage: string = '';
  isSaving: boolean = false;
  isUpdating: boolean = false;

  // Form Variables - ADD NEW
  newAccBarcode: string = '';
  newAccBrand: string = '';
  newAccName: string = '';
  newAccPrice: number | null = null;
  newAccQty: number | null = null;
  newAccCategoryId: number | null = null;

  // Form Variables - EDIT EXISTING
  editAccId: number | null = null;
  editAccBarcode: string = '';
  editAccBrand: string = '';
  editAccName: string = '';
  editAccPrice: number | null = null;
  editAccQty: number | null = null;
  editAccCategoryId: number | null = null;

  constructor(
    private accessoryService: AccessoryService,
    private categoryService: CategoryService,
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
        this.errorMessage = 'Failed to load accessories.';
        this.isLoading = false;
        console.error(err);
      },
    });
  }

  loadCategoriesForDropdown(): void {
    this.categoryService.getAllCategories().subscribe({
      next: (res: any) => {
        const allCategories = res.data || res || [];
        // 💡 Keep only 'Accessories' category
        this.categories = allCategories.filter((cat: any) => cat.categoryName === 'Accessories');
      },
      error: (err: any) => console.error(err),
    });
  }

  saveNewAccessory(): void {
    if (!this.newAccBarcode || !this.newAccBrand || !this.newAccName || !this.newAccCategoryId) {
      alert('Please fill in all required fields!');
      return;
    }
    this.isSaving = true;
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
        this.loadAccessories();
      },
      error: (err: any) => {
        alert('Failed to save. Ensure Barcode is unique.');
        this.isSaving = false;
        console.error(err);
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
      },
      error: (err: any) => {
        alert('Failed to update accessory.');
        this.isUpdating = false;
        console.error(err);
      },
    });
  }

  deleteAccessory(id: number): void {
    if (confirm('Are you sure you want to delete this accessory?')) {
      this.accessoryService.deleteAccessory(id).subscribe({
        next: () => this.loadAccessories(),
        error: (err: any) => alert('Failed to delete accessory.'),
      });
    }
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
