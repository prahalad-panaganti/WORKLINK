import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Row } from '../core/models';
import { CATEGORIES, CITIES, SERVICE_TYPES, avatarUrl, categoryIcon } from '../core/utils';
import { VerifyBadgeComponent } from '../shared/verify-badge.component';

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [RouterLink, VerifyBadgeComponent],
  template: `
    <main class="app">
      <h2>{{ inList() ? (service() ? service() + ' providers' : 'All providers') : 'Browse by category' }}</h2>

      @if (!inList()) {
        <section class="catalog-view">
          <p class="catalog-subtitle">Pick a category to see who's available.</p>
          <div class="category-tiles">
            @for (c of categories; track c.name) {
              <button type="button" class="category-tile" (click)="go(c.name, '')">
                <span class="emoji">{{ c.emoji }}</span><span class="name">{{ c.name }}</span>
              </button>
            }
          </div>
        </section>
      } @else {
        <section class="catalog-view">
          <p class="breadcrumb"><a href="#" (click)="$event.preventDefault(); go('', '', true)">← All categories</a></p>
          <div class="filter-bar">
            <div class="custom-dropdown" [class.open]="open() === 'service'">
              <button type="button" class="dropdown-button" (click)="toggle($event, 'service')">
                <span class="dropdown-icon">{{ service() ? icon(service()) : '🛠️' }}</span>
                <span>{{ service() || 'All services' }}</span><span class="dropdown-arrow">▼</span>
              </button>
              <div class="dropdown-menu">
                <div class="dropdown-option" [class.active]="!service()" (click)="pick($event, '', location())"><span class="option-icon">🛠️</span><span>All services</span></div>
                @for (s of serviceTypes; track s) {
                  <div class="dropdown-option" [class.active]="s === service()" (click)="pick($event, s, location())"><span class="option-icon">{{ icon(s) }}</span><span>{{ s }}</span></div>
                }
              </div>
            </div>
            <div class="custom-dropdown" [class.open]="open() === 'location'">
              <button type="button" class="dropdown-button" (click)="toggle($event, 'location')">
                <span class="dropdown-icon">📍</span><span>{{ location() || 'All cities' }}</span><span class="dropdown-arrow">▼</span>
              </button>
              <div class="dropdown-menu">
                <div class="dropdown-option" [class.active]="!location()" (click)="pick($event, service(), '')"><span class="option-icon">📍</span><span>All cities</span></div>
                @for (c of cities; track c) {
                  <div class="dropdown-option" [class.active]="c === location()" (click)="pick($event, service(), c)"><span class="option-icon">📍</span><span>{{ c }}</span></div>
                }
              </div>
            </div>
          </div>

          @if (loading()) { <div class="filter-loading" style="display:block">Updating providers…</div> }
          @if (error()) { <div class="empty-state">{{ error() }}</div> }
          @else if (!loading() && providers().length === 0) { <div class="empty-state">No providers match your selected filters.</div> }
          @else {
            <div class="provider-grid" [class.results-loading]="loading()">
              @for (p of providers(); track p['id']) {
                <div class="provider-card">
                  <a [routerLink]="['/provider', p['id']]" class="provider-card-head" style="text-decoration:none; color:inherit;">
                    <img class="avatar" [src]="avatar(p)" [alt]="p['name']" />
                    <div class="name-block"><h3>{{ p['name'] }}</h3><div class="exp">{{ p['experience_years'] || 0 }} yrs experience</div></div>
                  </a>
                  <div class="provider-tags">
                    <span class="tag">{{ p['service_type'] }}</span>
                    <app-verify-badge [badge]="p['badge']" />
                    <span class="tag" [class.available]="p['is_available']" [class.unavailable]="!p['is_available']">{{ p['is_available'] ? 'Available' : 'Unavailable' }}</span>
                  </div>
                  <p class="provider-meta">📍 {{ p['location'] }}</p>
                  @if (p['phone']) { <p class="provider-meta">📞 {{ p['phone'] }}</p> }
                  <p class="provider-meta">{{ p['bio'] || 'No bio yet.' }}</p>
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span class="price">\${{ p['price_per_hour'] }}/hr</span>
                    <span class="rating">★ {{ p['avg_rating'] || '—' }} {{ p['rating_count'] ? '(' + p['rating_count'] + ')' : '' }}</span>
                  </div>
                  <a class="btn-primary" style="text-align:center; display:block; text-decoration:none;" [routerLink]="['/provider', p['id']]">View &amp; book</a>
                </div>
              }
            </div>
          }
        </section>
      }
    </main>`,
})
export class CatalogComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  categories = CATEGORIES;
  serviceTypes = SERVICE_TYPES;
  cities = CITIES;
  icon = categoryIcon;

  inList = signal(false);
  service = signal('');
  location = signal('');
  open = signal<'service' | 'location' | null>(null);
  providers = signal<Row[]>([]);
  loading = signal(false);
  error = signal('');

  ngOnInit() {
    this.route.queryParamMap.subscribe((q) => {
      const s = q.get('service_type') || '';
      const l = q.get('location') || '';
      this.service.set(s);
      this.location.set(l);
      if (s || l || q.get('all')) { this.inList.set(true); this.load(); } else { this.inList.set(false); }
    });
  }

  @HostListener('document:click') closeMenus() { this.open.set(null); }

  avatar(p: Row) { return avatarUrl(p['name'], p['photo_url']); }

  toggle(e: Event, which: 'service' | 'location') {
    e.stopPropagation();
    this.open.set(this.open() === which ? null : which);
  }

  pick(e: Event, service: string, location: string) { e.stopPropagation(); this.go(service, location); }

  go(service: string, location: string, categories = false) {
    this.open.set(null);
    const queryParams: Record<string, string> = {};
    if (service) queryParams['service_type'] = service;
    if (location) queryParams['location'] = location;
    // "All services + All cities" is still the list view, so mark it explicitly.
    if (!categories && !service && !location) queryParams['all'] = '1';
    this.router.navigate(['/catalog'], { queryParams });
  }

  async load() {
    this.loading.set(true);
    this.error.set('');
    const params = new URLSearchParams();
    if (this.service()) params.set('service_type', this.service());
    if (this.location()) params.set('location', this.location());
    try {
      const q = params.toString();
      this.providers.set((await this.api.get('/providers' + (q ? '?' + q : ''))).providers || []);
    } catch (e: any) { this.error.set(e.message); }
    this.loading.set(false);
  }
}
