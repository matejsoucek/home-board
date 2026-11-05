// Author: Filip Vondrák (xvondr00)

import {
  ApplicationConfig,
  inject,
  LOCALE_ID,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideHttpClient } from '@angular/common/http';
import { API_URL } from './tokens/api-url.token';
import { environment } from '../environments/environment';
import { AuthService } from './services/auth-service';

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'cs' },
    { provide: API_URL, useValue: environment.apiUrl },
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(routes),
    provideAppInitializer(() => {
      const authService = inject(AuthService);
      return authService.loadUserFromStorage();
    }),
  ],
};
