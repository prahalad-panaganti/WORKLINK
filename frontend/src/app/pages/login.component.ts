import { Component } from '@angular/core';
import { LoginFormComponent } from '../shared/login-form.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [LoginFormComponent],
  template: `
    <main class="app">
      <div class="card card-narrow">
        <h2>Log in</h2>
        <app-login-form />
      </div>
    </main>`,
})
export class LoginPageComponent {}
