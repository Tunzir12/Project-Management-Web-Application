import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map,filter, take, switchMap } from 'rxjs/operators';
import { AuthService } from '../services/auth';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.isAuthenticated$.pipe(
    filter(loading => !loading),      // wait until Auth0 finishes loading
    take(1),
    switchMap(() => auth.isAuthenticated$),
    map(isAuthenticated => isAuthenticated || router.createUrlTree(['/auth/login']))
  );
};