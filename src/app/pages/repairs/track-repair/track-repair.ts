import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { RepairJobService } from '../../../services/repair-job';

/**
 * Public-facing component for the Live Repair Tracking Portal.
 * Allows customers to view the real-time lifecycle status of their device repairs
 * securely via a UUID extracted from the URL, bypassing standard authentication.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-track-repair',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './track-repair.html',
  styleUrl: './track-repair.css',
})
export class TrackRepairComponent implements OnInit {
  /** The secure UUID tracking code extracted from the route parameters. */
  trackingCode: string | null = null;

  /** Holds the retrieved repair job data payload to be rendered in the UI. */
  jobDetails: any = null;

  /** Controls the display of the loading spinner during network requests. */
  isLoading: boolean = true;

  /** Stores user-friendly error messages if the API call fails or the code is invalid. */
  errorMessage: string = '';

  /**
   * Constructor for component dependency injection.
   *
   * @param route Facilitates extraction of dynamic URL parameters (e.g., trackingCode).
   * @param repairJobService Handles HTTP communications with the backend public REST APIs.
   */
  constructor(
    private route: ActivatedRoute,
    private repairJobService: RepairJobService,
  ) {}

  /**
   * Lifecycle hook that initializes the component.
   * Extracts the UUID from the active route and triggers the data fetching process.
   */
  ngOnInit(): void {
    // Extract the dynamically generated UUID from the URL parameter (e.g., /track/f47ac10b...)
    this.trackingCode = this.route.snapshot.paramMap.get('trackingCode');

    // Proceed to fetch data only if a tracking code is present in the URL
    if (this.trackingCode) {
      this.fetchRepairStatus();
    } else {
      this.errorMessage = 'Invalid tracking link. No secure tracking code provided.';
      this.isLoading = false;
    }
  }

  /**
   * Subscribes to the RepairJobService to securely fetch the job details
   * matching the provided tracking UUID. Updates the UI state accordingly.
   */
  fetchRepairStatus(): void {
    this.repairJobService.getRepairJobByTrackingCode(this.trackingCode!).subscribe({
      next: (res: any) => {
        // Success: Bind the retrieved data to the UI and remove the loading state
        this.jobDetails = res.data;
        this.isLoading = false;
      },
      error: (err: any) => {
        // Failure: Display a generic error message to prevent data leakage on invalid UUIDs
        this.errorMessage = 'Repair job not found or the tracking code has expired.';
        this.isLoading = false;
        console.error('Tracking Portal Error:', err);
      },
    });
  }

  /**
   * Determines the CSS class for a specific step in the UI timeline based on the current job status.
   * Dynamically maps the backend Enum state to the corresponding visual frontend representation.
   *
   * @param step The specific workflow step being evaluated (e.g., 'PENDING', 'COMPLETED').
   * @returns The CSS class name indicating whether the step is active, completed, or pending.
   */
  getStepStatus(step: string): string {
    if (!this.jobDetails) return '';

    // Define the strict chronological order of repair statuses matching the backend Enums
    const statuses = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'DELIVERED'];

    const currentIndex = statuses.indexOf(this.jobDetails.status);
    const stepIndex = statuses.indexOf(step);

    // Determine the state relative to the current progress
    if (stepIndex < currentIndex) return 'completed-step';
    if (stepIndex === currentIndex) return 'active-step';
    return 'pending-step';
  }
}
