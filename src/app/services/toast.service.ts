import { Injectable } from '@angular/core';
import Swal from 'sweetalert2';


/**
 * Global Utility Service for rendering elegant, non-intrusive Toast notifications.
 * Wraps the SweetAlert2 library to provide a standardized alert interface across the application.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Injectable({
  providedIn: 'root',
})
export class ToastService {
  /** * Pre-configured SweetAlert2 mixin for bottom-end toast notifications.
   * Features a 3-second auto-close timer, progress bar, and pause-on-hover mechanics.
   */
  private toastConfig = Swal.mixin({
    toast: true,
    position: 'bottom-end',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    didOpen: (toast) => {
      toast.onmouseenter = Swal.stopTimer;
      toast.onmouseleave = Swal.resumeTimer;
    },
  });

  /**
   * Displays a green success toast notification.
   * * @param message The success message to display.
   */
  showSuccess(message: string): void {
    this.toastConfig.fire({
      icon: 'success',
      title: message,
    });
  }

  /**
   * Displays a red error toast notification.
   * * @param message The error message to display.
   */
  showError(message: string): void {
    this.toastConfig.fire({
      icon: 'error',
      title: message,
    });
  }

  /**
   * Displays a yellow warning toast notification.
   * * @param message The warning message to display.
   */
  showWarning(message: string): void {
    this.toastConfig.fire({
      icon: 'warning',
      title: message,
    });
  }
}
