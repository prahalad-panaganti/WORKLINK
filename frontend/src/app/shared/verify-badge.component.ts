import { Component, Input } from '@angular/core';
import { Badge } from '../core/models';

@Component({
  selector: 'app-verify-badge',
  standalone: true,
  template: `@if (badge) {
    <span class="tag v-{{ badge.key }}" title="Verification level">{{ badge.key === 'registered' ? '' : '✔ ' }}{{ badge.label }}</span>
  }`,
})
export class VerifyBadgeComponent {
  @Input() badge: Badge | null | undefined;
}
