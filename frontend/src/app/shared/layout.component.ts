import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterLink, RouterOutlet],
  template: `
    <header class="topbar">
      <div class="topbar-inner">
        <a routerLink="/" class="logo">Work<span>Link</span></a>
        <nav class="topnav">
          <a class="navlink" routerLink="/catalog">Browse services</a>
          @if (user(); as u) {
            @if (u.role) {
              <a class="navlink" routerLink="/dashboard">Dashboard</a>
              <a class="navlink" routerLink="/bookings">Bookings</a>
              <a class="navlink" routerLink="/notifications">Notifications</a>
            }
            <a class="navlink" routerLink="/analytics">Insights</a>
            @if (u.role === 'provider') {
              <a class="navuser profile-link" routerLink="/provider-setup" title="Click to open your profile">
                <span class="profile-icon" aria-hidden="true">👤</span>
                <span class="profile-name">{{ u.name }} (provider)</span>
              </a>
            } @else {
              <span class="navuser">{{ u.name }}{{ u.role ? ' (' + u.role + ')' : '' }}</span>
            }
            <button class="btn-ghost" type="button" (click)="auth.logout()">Log out</button>
          } @else {
            <a class="navlink" routerLink="/login">Log in</a>
            <a class="btn-primary" routerLink="/signup">Sign up</a>
          }
        </nav>
      </div>
    </header>
    <router-outlet />
    <footer class="footer"><p>WorkLink — connecting everyday needs with skilled hands.</p></footer>
  `,
})
export class LayoutComponent {
  auth = inject(AuthService);
  user = this.auth.user;
}
