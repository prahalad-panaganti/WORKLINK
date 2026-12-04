import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { LoginFormComponent } from '../shared/login-form.component';
import { SignupFormComponent } from '../shared/signup-form.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, LoginFormComponent, SignupFormComponent],
  template: `
    <header class="simple-header">
      <div class="simple-header-inner">
        @if (user(); as u) {
          <a class="btn-primary" [routerLink]="u.role === 'provider' ? '/dashboard' : (u.role ? '/catalog' : '/role-select')">
            {{ u.role === 'provider' ? 'Go to dashboard' : 'Browse services' }}
          </a>
        } @else {
          <button class="btn-ghost-light" (click)="open('login')">Log in</button>
          <button class="btn-primary" (click)="open('signup')">Sign up</button>
        }
      </div>
    </header>

    <main class="landing-centered">
      <svg width="56" height="56" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="20" r="19" stroke="#E8A33D" stroke-width="2"/>
        <path d="M13 20a7 7 0 0 1 7-7c1.8 0 3.4.7 4.6 1.9M27 20a7 7 0 0 1-7 7c-1.8 0-3.4-.7-4.6-1.9" stroke="#1F3A52" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="24.5" cy="14.5" r="2.4" fill="#E8A33D"/>
        <circle cx="15.5" cy="25.5" r="2.4" fill="#E8A33D"/>
      </svg>
      <h1 class="landing-name">Work<span>Link</span></h1>
      <p class="landing-description">
        WorkLink connects you with trusted, background-checked local professionals —
        plumbers, cleaners, tutors, electricians, and more. Browse real profiles,
        book in a few taps, and get a response within minutes.
      </p>
      <button class="btn-primary btn-lg" (click)="router.navigateByUrl('/catalog')">Browse services</button>
    </main>

    <footer class="minimal-footer">
      <p>Need help? <a href="mailto:support@worklink.dev">Contact support</a></p>
    </footer>

    <div class="modal-overlay" [class.open]="modalOpen()" (click)="close()">
      <div class="modal-box" (click)="$event.stopPropagation()">
        <button class="modal-close" aria-label="Close" (click)="close()">&times;</button>
        <div class="modal-tabs">
          <button type="button" [class.active]="tab() === 'login'" (click)="tab.set('login')">Log in</button>
          <button type="button" [class.active]="tab() === 'signup'" (click)="tab.set('signup')">Sign up</button>
        </div>
        @if (modalOpen()) {
          @if (tab() === 'login') {
            <app-login-form [showSignupLink]="false" (wantSignup)="prefill = $event; tab.set('signup')" />
          } @else {
            <app-signup-form [prefillEmail]="prefill" />
          }
        }
      </div>
    </div>
  `,
})
export class HomeComponent {
  router = inject(Router);
  user = inject(AuthService).user;
  modalOpen = signal(false);
  tab = signal<'login' | 'signup'>('login');
  prefill = '';

  open(t: 'login' | 'signup') { this.tab.set(t); this.modalOpen.set(true); }
  close() { this.modalOpen.set(false); }
}
