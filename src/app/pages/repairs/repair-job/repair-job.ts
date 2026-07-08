import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RepairJobService } from '../../../services/repair-job';
// 💡 IMPORTING TOAST SERVICE: Adjust the path if your service file is located elsewhere
import { ToastService } from '../../../services/toast.service';

/**
 * Component responsible for managing Mobile Phone Repair Jobs.
 * Incorporates real-time state management, CRUD operations, and
 * animated toast notifications for an enhanced, professional User Experience (UX).
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-repair-job',
  standalone: true,
  imports: [CommonModule, FormsModule],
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

  /**
   * Constructor for dependency injection.
   *
   * @param repairJobService Handles backend API communications for repairs.
   * @param toastService Handles modern, animated UI feedback notifications.
   */
  constructor(
    private repairJobService: RepairJobService,
    private toastService: ToastService, // 💡 INJECTED TOAST SERVICE HERE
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
        this.toastService.showError('Unable to load repair records from the server.'); // 💡 UI ERROR FEEDBACK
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
    // Form Validation
    if (
      !this.newCustomerName ||
      !this.newContactNumber ||
      !this.newDeviceModel ||
      !this.newIssueDescription
    ) {
      this.toastService.showError('Please fill in all required fields!'); // 💡 REPLACED ALERT WITH TOAST
      return;
    }

    this.isSaving = true;

    // Notice: We don't send 'status' here, because our Backend automatically sets it to PENDING!
    const payload = {
      customerName: this.newCustomerName,
      contactNumber: this.newContactNumber,
      deviceModel: this.newDeviceModel,
      issueDescription: this.newIssueDescription,
      estimatedCost: this.newEstimatedCost || 0,
    };

    this.repairJobService.saveRepairJob(payload).subscribe({
      next: () => {
        this.toastService.showSuccess('New repair job logged successfully!'); // 💡 SUCCESS ANIMATION TRIGGER
        this.resetAddForm();
        this.loadRepairJobs();
      },
      error: (err: any) => {
        this.toastService.showError('Failed to save the repair job.'); // 💡 ERROR ANIMATION TRIGGER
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
      status: this.editStatus, // Sends the updated workflow status
    };

    this.repairJobService.updateRepairJob(this.editRepairId, payload).subscribe({
      next: () => {
        this.toastService.showSuccess('Repair job updated successfully!'); // 💡 SUCCESS ANIMATION TRIGGER
        this.isUpdating = false;
        this.loadRepairJobs();
      },
      error: (err: any) => {
        this.toastService.showError('Failed to update the repair job.'); // 💡 ERROR ANIMATION TRIGGER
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
          this.toastService.showSuccess('Repair job deleted successfully!'); // 💡 SUCCESS ANIMATION TRIGGER
          this.loadRepairJobs();
        },
        error: (err: any) => {
          this.toastService.showError('Failed to delete the repair job.'); // 💡 ERROR ANIMATION TRIGGER
          console.error(err);
        },
      });
    }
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
