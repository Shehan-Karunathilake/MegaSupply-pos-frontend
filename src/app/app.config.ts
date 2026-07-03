import { ApplicationConfig, isDevMode, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http'; // 💡 Added the HTTP Client provider import
// @ts-ignore
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';

/**
 * Global application configuration provider.
 * Registers essential core services like routing and HTTP client management.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(), // 💡 Enabled HttpClient globally for API communications
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
