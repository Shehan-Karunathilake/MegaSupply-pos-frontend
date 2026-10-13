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

  /** The id of the customer being edited, or null when the form is adding a NEW customer. */
  editingId: number | null = null;

  /** Only administrators may delete customers. */
  isAdmin: boolean = false;

  /** The values typed into the "Add customer" form. */
  form = { customerName: '', phoneNumber: '', email: '', address: '' };

  constructor(
    private customerService: CustomerService,
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.isAdmin = localStorage.getItem('userRole') === 'ADMIN';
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
    // Opening the form from the top button always means "add a NEW customer"
    this.resetForm();
  }

  /** Opens the form filled with an existing customer's details, so they can be changed. */
  startEdit(customer: any): void {
    this.editingId = customer.customerId;
    this.form = {
      customerName: customer.customerName || '',
      phoneNumber: customer.phoneNumber || '',
      email: customer.email || '',
      address: customer.address || '',
    };
    this.showForm = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

    // Create a new customer, or update the one being edited
    const wasEditing = this.editingId !== null;
    const request$ = wasEditing
      ? this.customerService.updateCustomer(this.editingId as number, payload)
      : this.customerService.saveCustomer(payload);

    request$.subscribe({
      next: () => {
        this.isSaving = false;
        this.toastService.showSuccess(
          wasEditing ? 'Customer updated successfully!' : 'Customer added successfully!',
        );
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
              : err.status === 404
                ? 'This customer no longer exists.'
                : null;
        this.toastService.showError(reason || 'Failed to save the customer.');
        console.error('Error saving customer:', err);
      },
    });
  }

  /** Deletes a customer (administrators only). The server refuses customers who already have orders. */
  deleteCustomer(customer: any): void {
    if (!this.isAdmin) return;
    if (!confirm(`Delete customer "${customer.customerName}"? This cannot be undone.`)) return;

    this.customerService.deleteCustomer(customer.customerId).subscribe({
      next: () => {
        this.toastService.showSuccess('Customer deleted successfully!');
        this.loadCustomers();
      },
      error: (err: any) => {
        const reason = err.status === 400 ? err.error?.message : null;
        this.toastService.showError(reason || 'Failed to delete the customer.');
        console.error('Error deleting customer:', err);
      },
    });
  }

  /** Clears the form and goes back to "add a NEW customer" mode. */
  private resetForm(): void {
    this.editingId = null;
    this.form = { customerName: '', phoneNumber: '', email: '', address: '' };
  }
}
