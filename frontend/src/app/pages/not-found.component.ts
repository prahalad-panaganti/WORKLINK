import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `<main class="app"><div class="empty-state">
    <h2>404 — Page not found</h2><p>The page you're looking for doesn't exist.</p>
    <a class="btn-primary" routerLink="/">Go home</a></div></main>`,
})
export class NotFoundComponent {}
