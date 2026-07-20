import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// 💡 NEW: Importing the QR Code library component for generating live tracking codes
import { QRCodeComponent } from 'angularx-qrcode';

import { RepairJobService } from '../../../services/repair-job';
import { ToastService } from '../../../services/toast.service';

/**
 * Component responsible for managing Mobile Phone Repair Jobs.
 * Incorporates real-time state management, CRUD operations,
 * animated toast notifications, and PWA-ready interactive QR receipt printing.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-repair-job',
  standalone: true,
  // 💡 NEW: Added QRCodeComponent to the imports array to utilize it in the HTML template
  imports: [CommonModule, FormsModule, QRCodeComponent],
  templateUrl: './repair-job.html',
  styleUrl: './repair-job.css',
})
export class RepairJobComponent implements OnInit {
  repairJobs: any[] = [];
  isLoading: boolean = true;
  errorMessage: string = '';
  isSaving: boolean = false;
  isUpdating: boolean = false;

  // Available Statuses for Edit Modal
  statusOptions = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'DELIVERED'];

  // Form Variables - ADD NEW
  newCustomerName: string = '';
  newContactNumber: string = '';
  newDeviceModel: string = '';
  newIssueDescription: string = '';
  newEstimatedCost: number | null = null;

  // Form Variables - EDIT EXISTING
  editRepairId: number | null = null;
  editCustomerName: string = '';
  editContactNumber: string = '';
  editDeviceModel: string = '';
  editIssueDescription: string = '';
  editEstimatedCost: number | null = null;
  editStatus: string = '';

  // 💡 NEW: Variables for Receipt Printing & QR Code Generation
  selectedPrintJob: any = null;
  currentTrackingUrl: string = '';

  /**
   * Constructor for dependency injection.
   *
   * @param repairJobService Handles backend API communications for repairs.
   * @param toastService Handles modern, animated UI feedback notifications.
   */
  constructor(
    private repairJobService: RepairJobService,
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.loadRepairJobs();
  }

  /**
   * Fetches the complete list of repair jobs from the backend.
   */
  loadRepairJobs(): void {
    this.isLoading = true;
    this.repairJobService.getAllRepairJobs().subscribe({
      next: (res: any) => {
        this.repairJobs = res.data || res || [];
        this.isLoading = false;
      },
      error: (err: any) => {
        this.errorMessage = 'Failed to load repair jobs.';
        this.toastService.showError('Unable to load repair records from the server.');
        this.isLoading = false;
        console.error(err);
      },
    });
  }

  /**
   * Validates and submits a new repair job to the backend API.
   * Triggers a success animation upon successful database insertion.
   */
  saveNewRepairJob(): void {
    if (
      !this.newCustomerName ||
      !this.newContactNumber ||
      !this.newDeviceModel ||
      !this.newIssueDescription
    ) {
      this.toastService.showError('Please fill in all required fields!');
      return;
    }

    this.isSaving = true;

    const payload = {
      customerName: this.newCustomerName,
      contactNumber: this.newContactNumber,
      deviceModel: this.newDeviceModel,
      issueDescription: this.newIssueDescription,
      estimatedCost: this.newEstimatedCost || 0,
    };

    this.repairJobService.saveRepairJob(payload).subscribe({
      next: () => {
        this.toastService.showSuccess('New repair job logged successfully!');
        this.resetAddForm();
        this.loadRepairJobs();
      },
      error: (err: any) => {
        this.toastService.showError('Failed to save the repair job.');
        this.isSaving = false;
        console.error(err);
      },
    });
  }

  /**
   * Populates the Edit Modal with the selected repair job's current data.
   */
  openEditModal(job: any): void {
    this.editRepairId = job.repairId;
    this.editCustomerName = job.customerName;
    this.editContactNumber = job.contactNumber;
    this.editDeviceModel = job.deviceModel;
    this.editIssueDescription = job.issueDescription;
    this.editEstimatedCost = job.estimatedCost;
    this.editStatus = job.status;
  }

  /**
   * Submits the modified repair job data (including status updates) to the backend.
   * Triggers a success animation upon successful update.
   */
  saveEditedRepairJob(): void {
    if (!this.editRepairId) return;
    this.isUpdating = true;

    const payload = {
      customerName: this.editCustomerName,
      contactNumber: this.editContactNumber,
      deviceModel: this.editDeviceModel,
      issueDescription: this.editIssueDescription,
      estimatedCost: this.editEstimatedCost,
      status: this.editStatus,
    };

    this.repairJobService.updateRepairJob(this.editRepairId, payload).subscribe({
      next: () => {
        this.toastService.showSuccess('Repair job updated successfully!');
        this.isUpdating = false;
        this.loadRepairJobs();
      },
      error: (err: any) => {
        this.toastService.showError('Failed to update the repair job.');
        this.isUpdating = false;
        console.error(err);
      },
    });
  }

  /**
   * Deletes a specific repair record from the database after user confirmation.
   * Triggers a success animation upon successful deletion.
   */
  deleteRepairJob(id: number): void {
    if (confirm('Are you sure you want to permanently delete this repair record?')) {
      this.repairJobService.deleteRepairJob(id).subscribe({
        next: () => {
          this.toastService.showSuccess('Repair job deleted successfully!');
          this.loadRepairJobs();
        },
        error: (err: any) => {
          this.toastService.showError('Failed to delete the repair job.');
          console.error(err);
        },
      });
    }
  }

  /**
   * 💡 NEW: Prepares the repair job details and generates the secure tracking URL
   * before triggering the browser's native print dialog for the receipt.
   */
  printReceipt(job: any): void {
    if (!job.trackingCode) {
      this.toastService.showWarning('Tracking code not found for this legacy job.');
      return;
    }

    this.selectedPrintJob = job;

    // Construct the absolute tracking URL pointing to the future tracking page component.
    // Example: http://localhost:4200/track/550e8400-e29b-41d4-a716-446655440000
    this.currentTrackingUrl = `${window.location.origin}/track/${job.trackingCode}`;

    // Allow Angular a brief moment to render the QR Code DOM element before opening the print dialog
    setTimeout(() => {
      window.print();
    }, 150);
  }

  /**
   * Clears the input fields of the 'Add New' form.
   */
  private resetAddForm(): void {
    this.newCustomerName = '';
    this.newContactNumber = '';
    this.newDeviceModel = '';
    this.newIssueDescription = '';
    this.newEstimatedCost = null;
    this.isSaving = false;
  }
}
