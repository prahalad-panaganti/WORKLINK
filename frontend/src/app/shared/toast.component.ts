import { Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  template: `<div class="toast" [class.show]="t.visible()" [class.error]="t.isError()">{{ t.message() }}</div>`,
})
export class ToastComponent {
  t = inject(ToastService);
}
