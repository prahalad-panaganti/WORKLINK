import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards';
import { LayoutComponent } from './shared/layout.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./pages/home.component').then((m) => m.HomeComponent) },
  { path: 'admin', loadComponent: () => import('./pages/admin.component').then((m) => m.AdminComponent) },
  {
    path: '',
    component: LayoutComponent,
    children: [
      { path: 'login', loadComponent: () => import('./pages/login.component').then((m) => m.LoginPageComponent) },
      { path: 'signup', loadComponent: () => import('./pages/signup.component').then((m) => m.SignupPageComponent) },
      { path: 'role-select', canActivate: [authGuard], loadComponent: () => import('./pages/role-select.component').then((m) => m.RoleSelectComponent) },
      { path: 'dashboard', canActivate: [authGuard], loadComponent: () => import('./pages/dashboard.component').then((m) => m.DashboardComponent) },
      { path: 'catalog', loadComponent: () => import('./pages/catalog.component').then((m) => m.CatalogComponent) },
      { path: 'provider/:id', loadComponent: () => import('./pages/provider-detail.component').then((m) => m.ProviderDetailComponent) },
      { path: 'bookings', canActivate: [authGuard], loadComponent: () => import('./pages/bookings.component').then((m) => m.BookingsComponent) },
      { path: 'notifications', canActivate: [authGuard], loadComponent: () => import('./pages/notifications.component').then((m) => m.NotificationsComponent) },
      { path: 'analytics', loadComponent: () => import('./pages/analytics.component').then((m) => m.AnalyticsComponent) },
      { path: 'provider-setup', canActivate: [roleGuard('provider')], loadComponent: () => import('./pages/provider-setup.component').then((m) => m.ProviderSetupComponent) },
      { path: 'verification', canActivate: [roleGuard('provider')], loadComponent: () => import('./pages/verification.component').then((m) => m.VerificationComponent) },
      { path: '**', loadComponent: () => import('./pages/not-found.component').then((m) => m.NotFoundComponent) },
    ],
  },
];
