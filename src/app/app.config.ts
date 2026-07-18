import { ApplicationConfig, isDevMode, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';

// Import the custom authentication interceptor responsible for JWT management
import { authInterceptor } from './interceptors/auth.interceptor';

/**
 * Global application configuration provider for the Angular frontend.
 * Registers essential core services including routing, service workers for PWA capabilities,
 * and the HTTP client configured with global interceptors.
 *
 * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
export const appConfig: ApplicationConfig = {
  providers: [
    // Optimizes Angular's change detection mechanism by coalescing multiple events for better performance
    provideZoneChangeDetection({ eventCoalescing: true }),

    // Registers the global routing configuration defined in app.routes.ts
    provideRouter(routes),

    // Configures the global HTTP Client and strictly binds the custom authentication interceptor.
    // This ensures every outbound request is intercepted to securely attach JWTs and handle silent token refreshes.
    provideHttpClient(withInterceptors([authInterceptor])),

    // Registers the Service Worker to enable Progressive Web App (PWA) offline capabilities and caching
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
