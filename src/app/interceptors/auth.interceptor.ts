import {
  HttpInterceptorFn,
  HttpRequest,
  HttpHandlerFn,
  HttpErrorResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { throwError, BehaviorSubject } from 'rxjs';
import { catchError, filter, switchMap, take } from 'rxjs/operators';
import { AuthService } from '../services/auth';
import { ToastService } from '../services/toast.service';
import { clearSession } from '../services/session';

/**
 * State flag to prevent multiple concurrent refresh token API calls.
 * Ensures that only one refresh request is dispatched even if multiple API calls fail simultaneously.
 */
let isRefreshing = false;

/**
 * A reactive subject acting as a queue for pending HTTP requests.
 * Holds concurrent requests while the new access token is being generated,
 * then releases them with the updated token.
 */
const refreshTokenSubject = new BehaviorSubject<string | null>(null);

/**
 * Global HTTP Interceptor Function for managing JWT Authentication.
 *
 * Responsibilities:
 * 1. Automatically attaches the active Access Token to the Authorization header of outbound requests.
 * 2. Intercepts 401 (Unauthorized) and 403 (Forbidden) responses from the backend.
 * 3. Transparently executes a "Silent Refresh" to obtain a new Access Token using the Refresh Token.
 * 4. Re-attempts the originally failed requests without interrupting the user experience.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Dependency Injection using Angular's functional injection context
  const authService = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);

  // 1. Retrieve the current access token from secure local storage
  const accessToken = localStorage.getItem('accessToken');
  let authReq = req;

  // 2. Clone the immutable request and append the Authorization Bearer token if it exists
  if (accessToken) {
    authReq = req.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } });
  }

  // 3. Forward the modified request to the backend and listen for potential authentication errors
  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      // If the backend rejects the token (401/403) AND the request is not related to login/refresh operations
      if (
        error.status === 401 &&
        !req.url.includes('auth/refresh-token') &&
        !req.url.includes('auth/login')
      ) {
        return handle401Error(authReq, next, authService, router, toastService);
      }
      // If the error is not authentication-related, propagate it to the component
      return throwError(() => error);
    }),
  );
};

/**
 * Handles the Silent Refresh workflow when an Access Token expires.
 *
 * @param req The original HTTP request that failed.
 * @param next The HTTP handler to re-dispatch the request.
 * @param authService Service to execute the refresh API call.
 * @param router Router for redirecting unrecoverable sessions.
 * @param toastService Service to provide UI feedback on session termination.
 */
function handle401Error(
  req: HttpRequest<any>,
  next: HttpHandlerFn,
  authService: AuthService,
  router: Router,
  toastService: ToastService,
) {
  if (!isRefreshing) {
    // Lock the refresh state to prevent duplicate refresh API calls
    isRefreshing = true;

    // Clear the subject queue to block incoming requests
    refreshTokenSubject.next(null);

    const refreshToken = localStorage.getItem('refreshToken');

    if (refreshToken) {
      // Dispatch the refresh token to the Spring Boot backend
      return authService.refreshToken({ refreshToken: refreshToken }).pipe(
        switchMap((response: any) => {
          // Unlock the refresh state upon successful token generation
          isRefreshing = false;

          // Securely persist the new cryptographic tokens
          const newAccessToken = response.data.accessToken;
          localStorage.setItem('accessToken', newAccessToken);

          if (response.data.refreshToken) {
            localStorage.setItem('refreshToken', response.data.refreshToken);
          }

          // Release the queue by emitting the new access token to all pending requests
          refreshTokenSubject.next(newAccessToken);

          // Re-clone and dispatch the originally failed request with the fresh token
          return next(req.clone({ setHeaders: { Authorization: `Bearer ${newAccessToken}` } }));
        }),
        catchError((err) => {
          // Catastrophic Failure: Refresh token is also expired or tampered with
          isRefreshing = false;
          clearSession(); // keep offline orders and other shop data
          toastService.showError('Security session expired. Please log in again to continue.');
          router.navigate(['/login']);
          return throwError(() => err);
        }),
      );
    } else {
      // Fallback: No refresh token exists in the browser storage
      isRefreshing = false;
      clearSession(); // keep offline orders and other shop data
      router.navigate(['/login']);
      return throwError(() => new Error('Refresh token is missing from local storage.'));
    }
  } else {
    // If a refresh is already actively in progress, queue this request until the new token arrives
    return refreshTokenSubject.pipe(
      filter((token) => token !== null), // Wait until the subject emits a valid non-null token
      take(1), // Take only the first emitted token and immediately unsubscribe
      switchMap((token) => {
        // Once the token arrives, append it and dispatch the queued request
        return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
      }),
    );
  }
}
