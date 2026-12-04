import { Component, Input, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-signup-form',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (error()) { <div class="form-error">{{ error() }}</div> }
    <form (ngSubmit)="submit()">
      <div class="field"><label>Full name</label><input name="name" [(ngModel)]="name" required /></div>
      <div class="field"><label>Email</label><input type="email" name="email" [(ngModel)]="email" required /></div>
      <div class="field"><label>Phone number</label>
        <input name="phone" type="tel" inputmode="tel" [(ngModel)]="phone" required minlength="10" maxlength="16"
          pattern="[+]?[0-9 \\-]{10,16}" placeholder="e.g. 9876543210" title="Phone number is required: enter 10 to 13 digits" /></div>
      <div class="field"><label>Password</label><input type="password" name="password" [(ngModel)]="password" minlength="6" required /></div>
      <button class="btn-primary" type="submit" style="width:100%; padding:12px;">Continue</button>
    </form>
  `,
})
export class SignupFormComponent {
  @Input() set prefillEmail(v: string) { if (v) this.email = v; }
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);

  error = signal('');
  name = ''; email = ''; phone = ''; password = '';

  async submit() {
    this.error.set('');
    try {
      const { token, user } = await this.api.post('/auth/signup', {
        name: this.name, email: this.email, password: this.password, phone: this.phone,
      });
      this.auth.setSession(token, user);
      this.toast.show(`Welcome to WorkLink, ${user.name}!`);
      this.router.navigateByUrl('/role-select');
    } catch (e: any) { this.error.set(e.message); }
  }
}
