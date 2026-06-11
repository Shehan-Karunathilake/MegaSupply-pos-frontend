import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';

/**
 * Component responsible for user authentication interface and logic.
 * Handles credential submission, API integration, and token storage.
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule], // 💡 Imported modules for two-way binding and directives
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  // Variables to hold the user inputs
  username = '';
  password = '';

  // Variables for UI state management
  errorMessage = '';
  isLoading = false;

  // Dependency injection for authentication service and routing
  constructor(private authService: AuthService, private router: Router) {}

  /**
   * Executes the login process when the user submits the form.
   */
  onLogin() {
    // 1. Basic validation
    if (!this.username || !this.password) {
      this.errorMessage = 'Please enter both username and password.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const authRequest = {
      username: this.username,
      password: this.password
    };

    // 2. Call the Spring Boot backend via AuthService
    this.authService.login(authRequest).subscribe({
      next: (response) => {
        // 3. On Success: Save tokens and redirect
        if (response.code === 200 && response.data) {
          localStorage.setItem('accessToken', response.data.accessToken);
          localStorage.setItem('refreshToken', response.data.refreshToken);

          // Redirect to a dashboard (we will create this later)
          // this.router.navigate(['/dashboard']);
          alert('Login Successful! Tokens saved to local storage.');
        }
        this.isLoading = false;
      },
      error: (err) => {
        // 4. On Error: Display the exact error from the backend
        this.errorMessage = err.error?.message || 'Invalid credentials or server error!';
        this.isLoading = false;
      }
    });
  }
}
