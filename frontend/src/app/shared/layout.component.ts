import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';

interface NavItem { path: string; label: string; short: string; icon: string; }

// Simple line icons (they take the colour of the text, so they follow the metallic theme).
const ICONS = {
  browse: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4',
  dashboard: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  bookings: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  alerts: 'M6 17V11a6 6 0 1 1 12 0v6l2 2H4l2-2Zm4 3a2 2 0 0 0 4 0',
  insights: 'M5 20V11M12 20V5M19 20v-7',
};

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <header class="topbar">
      <div class="topbar-inner">
        <a routerLink="/" class="logo">Work<span>Link</span></a>
        <nav class="topnav">
          @if (user(); as u) {
            <!-- desktop links (phones use the bottom tab bar instead) -->
            @for (n of items(); track n.path) {
              <a class="navlink nav-desktop" [routerLink]="n.path" routerLinkActive="active">{{ n.label }}</a>
            }
            @if (u.role === 'provider') {
              <a class="navuser profile-link" routerLink="/provider-setup" title="Open your profile">
                <span class="profile-icon" aria-hidden="true">👤</span>
                <span class="profile-name">{{ u.name }} (provider)</span>
              </a>
            } @else {
              <span class="navuser nav-desktop">{{ u.name }}{{ u.role ? ' (' + u.role + ')' : '' }}</span>
            }
            <button class="btn-ghost" type="button" (click)="auth.logout()">Log out</button>
          } @else {
            <a class="navlink" routerLink="/catalog" routerLinkActive="active">Browse<span class="nav-desktop"> services</span></a>
            <a class="navlink" routerLink="/login">Log in</a>
            <a class="btn-primary" routerLink="/signup">Sign up</a>
          }
        </nav>
      </div>
    </header>

    <router-outlet />
    <footer class="footer"><p>WorkLink — connecting everyday needs with skilled hands.</p></footer>

    @if (user(); as u) {
      <nav class="tabbar" aria-label="Main">
        @for (n of items(); track n.path) {
          <a class="tab" [routerLink]="n.path" routerLinkActive="active">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"
                 stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="n.icon" /></svg>
            <span>{{ n.short }}</span>
          </a>
        }
      </nav>
    }
  `,
})
export class LayoutComponent {
  auth = inject(AuthService);
  user = this.auth.user;

  items = computed<NavItem[]>(() => {
    const u = this.user();
    const list: NavItem[] = [{ path: '/catalog', label: 'Browse services', short: 'Browse', icon: ICONS.browse }];
    if (u?.role) {
      list.push(
        { path: '/dashboard', label: 'Dashboard', short: 'Home', icon: ICONS.dashboard },
        { path: '/bookings', label: 'Bookings', short: 'Bookings', icon: ICONS.bookings },
        { path: '/notifications', label: 'Notifications', short: 'Alerts', icon: ICONS.alerts },
      );
    }
    list.push({ path: '/analytics', label: 'Insights', short: 'Insights', icon: ICONS.insights });
    return list;
  });
}
