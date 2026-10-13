import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';

/**
 * Component responsible for user authentication interface and logic.
 * Handles credential submission, API integration, token storage, and
 * establishes the initial Role-Based Access Control (RBAC) state.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  /** Bound to the username input field in the UI. */
  username = '';

  /** Bound to the password input field in the UI. */
  password = '';

  /** Stores error messages to be displayed to the user upon authentication failure. */
  errorMessage = '';

  /** Tracks the API request state to disable the login button and show a loading indicator. */
  isLoading = false;

  /**
   * Constructor for dependency injection of required services.
   *
   * @param authService Handles HTTP communication with the backend authentication endpoints.
   * @param router Handles navigation and redirection post-login.
   */
  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

  /**
   * Executes the authentication flow when the user submits the login form.
   * Validates inputs, communicates with the backend, securely stores JWTs and RBAC roles,
   * and redirects authorized users to the dashboard.
   */
  onLogin(): void {
    // 1. Pre-flight validation: Ensure both fields are populated before dispatching an API call
    if (!this.username || !this.password) {
      this.errorMessage = 'Please enter both username and password.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const authRequest = {
      username: this.username,
      password: this.password,
    };

    // 2. Transmit credentials to the Spring Boot backend via AuthService
    this.authService.login(authRequest).subscribe({
      next: (response: any) => {
        // 3. On Success: Securely store cryptographic tokens and RBAC metadata
        if (response.code === 200 && response.data) {
          localStorage.setItem('accessToken', response.data.accessToken);
          localStorage.setItem('refreshToken', response.data.refreshToken);

          // 💡 NEW: Extract and store the user's role (e.g., ADMIN, CASHIER) to enforce UI-level security
          localStorage.setItem('userRole', response.data.role);

          // 4. Redirect the authenticated user to the main operational dashboard
          this.router.navigate(['/dashboard']);
        }
        this.isLoading = false;
      },
      error: (err: any) => {
        // 5. On Error: Gracefully handle unauthorized access and display backend error messages
        this.errorMessage = err.error?.data || err.error?.message || 'Invalid credentials or server error!';
        this.isLoading = false;
        console.error('Authentication error:', err);
      },
    });
  }
}
