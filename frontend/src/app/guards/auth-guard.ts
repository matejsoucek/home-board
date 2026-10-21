import { inject } from "@angular/core";
import {CanActivateFn, Route, Router, UrlSegment} from '@angular/router';
import {AuthService} from '../services/auth-service';

export const AuthGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const authService = inject(AuthService);

  if (authService.currentUser()) {
    return true;
  }

  return router.createUrlTree(['/login'], {
    queryParams: {
      returnUrl: state.url
    }
  });
};
