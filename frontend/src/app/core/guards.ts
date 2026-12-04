import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.user()) return true;
  return router.createUrlTree(['/login'], { queryParams: { next: state.url } });
};

export const roleGuard = (role: 'seeker' | 'provider'): CanActivateFn => (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const u = auth.user();
  if (!u) return router.createUrlTree(['/login'], { queryParams: { next: state.url } });
  return u.role === role ? true : router.createUrlTree(['/dashboard']);
};
