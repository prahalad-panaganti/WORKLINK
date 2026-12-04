import { Component, ElementRef, EventEmitter, Input, NgZone, OnInit, Output, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { avatarUrl } from '../core/utils';

declare const google: any;

/** Three-step login (email → password → emailed code) + optional Google button. Used on /login and in the home modal. */
@Component({
  selector: 'app-login-form',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    @if (error()) {
      <div class="form-error">{{ error() }}
        @if (notFound) {
          <a href="#" (click)="$event.preventDefault(); wantSignup.emit(email)" style="color:inherit; text-decoration:underline;">Create one?</a>
        }
      </div>
    }
    <form (ngSubmit)="submit()">
      @if (step() === 'email') {
        <div class="field"><label>Email</label><input type="email" name="email" [(ngModel)]="email" required /></div>
        <button class="btn-primary" type="submit" style="width:100%; padding:12px;">Next</button>
      }
      @if (step() === 'password') {
        <div class="account-chip">
          <div class="chip-avatar" [style.background-image]="'url(' + avatar() + ')'"></div>
          <div class="chip-email">{{ email }}</div>
          <button type="button" class="link-btn" (click)="reset()">Change</button>
        </div>
        <div class="field"><label>Password</label><input type="password" name="password" [(ngModel)]="password" required /></div>
        <button class="btn-primary" type="submit" style="width:100%; padding:12px;">Sign in</button>
      }
      @if (step() === 'code') {
        <p class="muted" style="margin-top:0;" [style.color]="emailSent() ? 'var(--ink-soft)' : 'var(--brick)'">{{ hint() }}</p>
        <div class="field"><label>6-digit code</label><input type="text" name="code" [(ngModel)]="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required /></div>
        <button class="btn-primary" type="submit" style="width:100%; padding:12px;">Verify &amp; sign in</button>
      }
    </form>
    @if (showSignupLink) {
      <p class="form-note">New here? <a routerLink="/signup" style="color:var(--navy); font-weight:600;">Create an account</a></p>
    }
    @if (googleEnabled()) {
      <div class="auth-divider" style="display:flex"><span>or</span></div>
      <div #googleBtn style="display:flex; justify-content:center"></div>
    }
  `,
})
export class LoginFormComponent implements OnInit {
  @Output() wantSignup = new EventEmitter<string>();
  @Input() showSignupLink = true;
  @ViewChild('googleBtn') googleBtn?: ElementRef<HTMLElement>;

  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private zone = inject(NgZone);

  step = signal<'email' | 'password' | 'code'>('email');
  error = signal('');
  hint = signal('');
  emailSent = signal(true);
  googleEnabled = signal(false);
  avatar = signal('');
  notFound = false;

  email = '';
  password = '';
  code = '';

  async ngOnInit() {
    try {
      const g = await this.api.get('/auth/google-status');
      if (g.enabled && g.client_id) {
        this.googleEnabled.set(true);
        await this.loadGoogleScript();
        setTimeout(() => this.renderGoogle(g.client_id));
      }
    } catch { /* Google button simply stays hidden */ }
  }

  private loadGoogleScript(): Promise<void> {
    return new Promise((resolve) => {
      if (typeof google !== 'undefined') return resolve();
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = () => resolve();
      document.head.appendChild(s);
    });
  }

  private renderGoogle(clientId: string) {
    if (!this.googleBtn || typeof google === 'undefined') return;
    google.accounts.id.initialize({
      client_id: clientId,
      callback: (resp: { credential: string }) => this.zone.run(() => this.googleLogin(resp.credential)),
    });
    google.accounts.id.renderButton(this.googleBtn.nativeElement, { theme: 'outline', size: 'large', text: 'signin_with' });
  }

  private async googleLogin(credential: string) {
    try {
      const { token, user } = await this.api.post('/auth/google', { credential });
      this.auth.setSession(token, user);
      await this.auth.goToRightPlace();
    } catch (e: any) { this.error.set(e.message); }
  }

  reset() { this.step.set('email'); this.password = ''; this.code = ''; this.error.set(''); }

  async submit() {
    this.error.set('');
    this.notFound = false;
    const email = this.email.trim();
    try {
      if (this.step() === 'email') {
        if (!email) return;
        const { exists } = await this.api.post('/auth/check-email', { email });
        if (!exists) {
          this.notFound = true;
          this.error.set("We couldn't find an account with that email.");
          return;
        }
        this.avatar.set(avatarUrl(email));
        this.step.set('password');
      } else if (this.step() === 'password') {
        const r = await this.api.post('/auth/login', { email, password: this.password });
        this.hint.set(r.message);
        this.emailSent.set(r.emailSent);
        this.step.set('code');
      } else {
        const { token, user } = await this.api.post('/auth/verify-code', { email, code: this.code.trim() });
        this.auth.setSession(token, user);
        this.toast.show(`Welcome back, ${user.name}!`);
        await this.auth.goToRightPlace();
      }
    } catch (e: any) { this.error.set(e.message); }
  }
}
