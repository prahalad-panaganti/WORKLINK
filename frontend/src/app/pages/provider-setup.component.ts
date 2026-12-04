import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ToastService } from '../core/toast.service';
import { Row } from '../core/models';
import { CITIES, SERVICE_TYPES, avatarUrl, compressImage } from '../core/utils';
import { VerifyBadgeComponent } from '../shared/verify-badge.component';

@Component({
  selector: 'app-provider-setup',
  standalone: true,
  imports: [FormsModule, RouterLink, VerifyBadgeComponent],
  template: `
    <main class="app">
      <div class="breadcrumb"><a routerLink="/dashboard">Dashboard</a> / Provider profile</div>
      <h2>Your provider profile</h2>
      <p class="muted">This is what seekers see when they browse the catalog. Fill it in once — update it any time.</p>

      @if (verification(); as v) {
        <div style="max-width:520px">
          <div class="verif-banner" [class.ok]="v.status === 'approved'">
            <div>Verification: <app-verify-badge [badge]="v.badge" /></div>
            <a class="card-link" routerLink="/verification">{{ v.status === 'approved' ? 'View / update' : 'Get verified' }} →</a>
          </div>
          @if (v.service_type) { <p class="verif-note">Changing your service type resets verification, because your photos and quiz were for your old service.</p> }
        </div>
      }

      <div class="card" style="max-width:520px">
        @if (error()) { <div class="form-error">{{ error() }}</div> }
        <form (ngSubmit)="save()">
          <div class="field"><label>Service type</label>
            <select name="service_type" [(ngModel)]="serviceType" required>
              <option value="">Select a category</option>
              @for (s of serviceTypes; track s) { <option [value]="s">{{ s }}</option> }
            </select></div>
          <div class="form-row">
            <div class="field"><label>Price per hour ($)</label>
              <input type="number" min="1" step="0.5" name="price" [(ngModel)]="price" required /></div>
            <div class="field"><label>Location</label>
              <select name="location" [(ngModel)]="location" required>
                <option value="">Select a city</option>
                @for (c of cities; track c) { <option [value]="c">{{ c }}</option> }
              </select></div>
          </div>
          <div class="field"><label>Years of experience</label>
            <input type="number" min="0" step="1" name="experience" [(ngModel)]="experience" placeholder="e.g. 3" /></div>

          <div class="field">
            <label>Profile photo <span class="req">* (mandatory)</span></label>
            <div class="photo-upload-container" [class.has-error]="photoError()">
              <div class="photo-preview-wrap"><img class="photo-preview-img" [src]="preview()" alt="Profile preview" /></div>
              <div class="photo-upload-actions">
                <div class="photo-tab-buttons">
                  <button type="button" class="photo-tab-btn" [class.active]="mode() === 'file'" (click)="mode.set('file')">Upload image</button>
                  <button type="button" class="photo-tab-btn" [class.active]="mode() === 'url'" (click)="mode.set('url')">Image URL</button>
                </div>
                @if (mode() === 'file') {
                  <div>
                    <label class="photo-file-btn" for="photoFileInput">📁 Choose photo file</label>
                    <input type="file" id="photoFileInput" accept="image/png, image/jpeg, image/webp" style="display:none;" (change)="onFile($event)" />
                    <span style="font-size:0.8rem; color:var(--ink-soft); margin-left:8px;">{{ fileName() }}</span>
                  </div>
                } @else {
                  <input type="url" name="photoUrlInput" [ngModel]="urlInput()" (ngModelChange)="urlInput.set($event); setPhoto($event.trim())" placeholder="https://example.com/photo.jpg" style="margin-bottom:0;" />
                }
                <p class="photo-help">A clear profile photo is required so seekers can recognize you.</p>
              </div>
            </div>
          </div>

          <div class="field"><label>Short bio</label><textarea name="bio" rows="3" [(ngModel)]="bio"></textarea></div>
          <button class="btn-primary" type="submit">{{ existing() ? 'Update profile' : 'Create profile' }}</button>
        </form>
      </div>
    </main>`,
})
export class ProviderSetupComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private router = inject(Router);

  serviceTypes = SERVICE_TYPES;
  cities = CITIES;
  existing = signal(false);
  verification = signal<Row | null>(null);
  error = signal('');
  photoError = signal(false);
  mode = signal<'file' | 'url'>('file');
  fileName = signal('');
  urlInput = signal('');
  photo = signal('');
  preview = () => this.photo() || avatarUrl('Provider');

  serviceType = ''; price: number | null = null; location = ''; experience: number | null = null; bio = '';

  setPhoto(v: string) { this.photo.set(v); if (v) this.photoError.set(false); }

  async onFile(ev: Event) {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return this.toast.show('Please select an image file (PNG, JPG, or WEBP).', true);
    if (file.size > 8 * 1024 * 1024) return this.toast.show('Image file size must be under 8MB.', true);
    try {
      this.setPhoto(await compressImage(file, 600, 0.8)); // keeps the stored photo small
      this.fileName.set(file.name);
    } catch (e: any) { this.toast.show(e.message, true); }
  }

  async ngOnInit() {
    try {
      const { provider } = await this.api.get('/providers/me');
      if (!provider) return;
      this.existing.set(true);
      this.serviceType = provider.service_type;
      this.price = provider.price_per_hour;
      this.location = provider.location;
      this.experience = provider.experience_years || null;
      this.bio = provider.bio || '';
      if (provider.photo_url) {
        this.setPhoto(provider.photo_url);
        if (provider.photo_url.startsWith('data:')) this.fileName.set('Current photo uploaded');
        else this.urlInput.set(provider.photo_url);
      }
      try { this.verification.set((await this.api.get('/verification/me')).verification); } catch { /* ignore */ }
    } catch (e: any) { this.toast.show(e.message, true); }
  }

  async save() {
    this.error.set('');
    if (!this.photo().trim()) {
      this.photoError.set(true);
      this.error.set('Profile photo is mandatory. Please upload a photo or provide an image URL.');
      return;
    }
    try {
      await this.api.post('/providers/profile', {
        service_type: this.serviceType, price_per_hour: Number(this.price), location: this.location,
        experience_years: this.experience ? Number(this.experience) : 0, photo_url: this.photo().trim(), bio: this.bio || '',
      });
      this.toast.show('Profile updated successfully.');
      let next = '/dashboard';
      try {
        const { verification } = await this.api.get('/verification/me');
        if (verification && verification.status !== 'approved' && verification.status !== 'submitted') next = '/verification';
      } catch { /* fall back to dashboard */ }
      setTimeout(() => this.router.navigateByUrl(next), 1000);
    } catch (e: any) { this.error.set(e.message); }
  }
}
