import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RepairJobService } from '../../../services/repair-job';

/**
 * Component responsible for managing Mobile Phone Repair Jobs.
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

  constructor(private repairJobService: RepairJobService) {}

  ngOnInit(): void {
    this.loadRepairJobs();
  }

  loadRepairJobs(): void {
    this.isLoading = true;
    this.repairJobService.getAllRepairJobs().subscribe({
      next: (res: any) => {
        this.repairJobs = res.data || res || [];
        this.isLoading = false;
      },
      error: (err: any) => {
        this.errorMessage = 'Failed to load repair jobs.';
        this.isLoading = false;
        console.error(err);
      },
    });
  }

  saveNewRepairJob(): void {
    if (
      !this.newCustomerName ||
      !this.newContactNumber ||
      !this.newDeviceModel ||
      !this.newIssueDescription
    ) {
      alert('Please fill in all required fields!');
      return;
    }
    this.isSaving = true;

    // Notice: We don't send 'status' here, because our Backend Magic automatically sets it to PENDING!
    const payload = {
      customerName: this.newCustomerName,
      contactNumber: this.newContactNumber,
      deviceModel: this.newDeviceModel,
      issueDescription: this.newIssueDescription,
      estimatedCost: this.newEstimatedCost || 0,
    };

    this.repairJobService.saveRepairJob(payload).subscribe({
      next: () => {
        this.resetAddForm();
        this.loadRepairJobs();
      },
      error: (err: any) => {
        alert('Failed to save repair job.');
        this.isSaving = false;
        console.error(err);
      },
    });
  }

  openEditModal(job: any): void {
    this.editRepairId = job.repairId;
    this.editCustomerName = job.customerName;
    this.editContactNumber = job.contactNumber;
    this.editDeviceModel = job.deviceModel;
    this.editIssueDescription = job.issueDescription;
    this.editEstimatedCost = job.estimatedCost;
    this.editStatus = job.status;
  }

  saveEditedRepairJob(): void {
    if (!this.editRepairId) return;
    this.isUpdating = true;

    const payload = {
      customerName: this.editCustomerName,
      contactNumber: this.editContactNumber,
      deviceModel: this.editDeviceModel,
      issueDescription: this.editIssueDescription,
      estimatedCost: this.editEstimatedCost,
      status: this.editStatus, // Here we send the updated status!
    };

    this.repairJobService.updateRepairJob(this.editRepairId, payload).subscribe({
      next: () => {
        this.isUpdating = false;
        this.loadRepairJobs();
      },
      error: (err: any) => {
        alert('Failed to update repair job.');
        this.isUpdating = false;
        console.error(err);
      },
    });
  }

  deleteRepairJob(id: number): void {
    if (confirm('Are you sure you want to delete this repair record?')) {
      this.repairJobService.deleteRepairJob(id).subscribe({
        next: () => this.loadRepairJobs(),
        error: (err: any) => alert('Failed to delete repair job.'),
      });
    }
  }

  private resetAddForm(): void {
    this.newCustomerName = '';
    this.newContactNumber = '';
    this.newDeviceModel = '';
    this.newIssueDescription = '';
    this.newEstimatedCost = null;
    this.isSaving = false;
  }
}
