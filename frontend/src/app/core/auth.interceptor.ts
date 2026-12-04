import { HttpInterceptorFn } from '@angular/common/http';

/** Adds "Authorization: Bearer <jwt>" to every API call. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('wl_token');
  if (token && req.url.startsWith('/api') && !req.headers.has('Authorization')) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req);
};
