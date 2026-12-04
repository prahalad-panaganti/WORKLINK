import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly message = signal('');
  readonly isError = signal(false);
  readonly visible = signal(false);
  private timer: any;

  show(message: string, isError = false) {
    this.message.set(message);
    this.isError.set(isError);
    this.visible.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.visible.set(false), 3000);
  }
}
