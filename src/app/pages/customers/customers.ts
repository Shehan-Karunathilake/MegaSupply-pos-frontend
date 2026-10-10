import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { CustomerService } from '../../services/customer';
import { ToastService } from '../../services/toast.service';

/**
 * Customer management page: lists customers, searches them and adds new ones.
 * Available to every logged-in user, because cashiers register customers at the counter.
 */
@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './customers.html',
  styleUrl: './customers.css',
})
export class CustomersComponent implements OnInit {
  customers: any[] = [];
  searchText: string = '';
  isLoading: boolean = true;

  /** Whether the "Add customer" form is open. */
  showForm: boolean = false;
  isSaving: boolean = false;

  /** The values typed into the "Add customer" form. */
  form = { customerName: '', phoneNumber: '', email: '', address: '' };

  constructor(
    private customerService: CustomerService,
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.isLoading = true;
    this.customerService.getAllCustomers().subscribe({
      next: (res: any) => {
        this.customers = res.data || res || [];
        this.isLoading = false;
      },
      error: (err: any) => {
        this.isLoading = false;
        this.toastService.showError('Failed to load customers from the server.');
        console.error('Error loading customers:', err);
      },
    });
  }

  /** The customers that match the search box (name, phone number or email). */
  get filteredCustomers(): any[] {
    const text = this.searchText.trim().toLowerCase();
    if (!text) return this.customers;

    return this.customers.filter(
      (c) =>
        (c.customerName || '').toLowerCase().includes(text) ||
        (c.phoneNumber || '').toLowerCase().includes(text) ||
        (c.email || '').toLowerCase().includes(text),
    );
  }

  toggleForm(): void {
    this.showForm = !this.showForm;
    if (!this.showForm) this.resetForm();
  }

  /**
   * Checks the form with the same rules as the server.
   *
   * @returns A message describing the first problem, or null when everything is fine.
   */
  validateForm(): string | null {
    const name = this.form.customerName.trim();
    const phone = this.form.phoneNumber.trim();
    const email = this.form.email.trim();

    if (!name) return 'Customer name is required.';
    if (name.length > 100) return 'Customer name must be 100 characters or fewer.';
    if (!/^[0-9+]{7,15}$/.test(phone)) {
      return 'Phone number must be 7 to 15 digits (a leading + is allowed).';
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Email address is not valid.';
    return null;
  }

  saveCustomer(): void {
    if (this.isSaving) return;

    const problem = this.validateForm();
    if (problem) {
      this.toastService.showWarning(problem);
      return;
    }

    this.isSaving = true;
    const payload = {
      customerName: this.form.customerName.trim(),
      phoneNumber: this.form.phoneNumber.trim(),
      email: this.form.email.trim(),
      address: this.form.address.trim(),
    };

    this.customerService.saveCustomer(payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.toastService.showSuccess('Customer added successfully!');
        this.resetForm();
        this.showForm = false;
        this.loadCustomers();
      },
      error: (err: any) => {
        this.isSaving = false;
        const reason =
          err.status === 400
            ? err.error?.message
            : err.status === 409
              ? 'A customer with this phone number already exists.'
              : null;
        this.toastService.showError(reason || 'Failed to save the customer.');
        console.error('Error saving customer:', err);
      },
    });
  }

  private resetForm(): void {
    this.form = { customerName: '', phoneNumber: '', email: '', address: '' };
  }
}
