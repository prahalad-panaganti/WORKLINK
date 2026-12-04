import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SignupFormComponent } from '../shared/signup-form.component';

@Component({
  selector: 'app-signup-page',
  standalone: true,
  imports: [SignupFormComponent, RouterLink],
  template: `
    <main class="app">
      <div class="card card-narrow">
        <h2>Create your account</h2>
        <p class="muted" style="margin-top:-8px">You'll choose seeker or provider on the next step.</p>
        <app-signup-form />
        <p class="form-note">Already have an account? <a routerLink="/login" style="color:var(--navy); font-weight:600;">Log in</a></p>
      </div>
    </main>`,
})
export class SignupPageComponent {}
