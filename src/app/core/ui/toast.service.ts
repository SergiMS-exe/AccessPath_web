import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
  readonly id: number;
  readonly text: string;
  readonly tone: 'neutral' | 'error';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly _messages = signal<readonly ToastMessage[]>([]);
  private timers = new Map<number, ReturnType<typeof setTimeout>>();

  readonly messages = this._messages.asReadonly();

  show(text: string, tone: 'neutral' | 'error' = 'neutral', duration = 3200): void {
    const id = this.nextId++;
    this._messages.update((messages) => [...messages.slice(-2), { id, text, tone }]);
    const timer = setTimeout(() => this.dismiss(id), duration);
    this.timers.set(id, timer);
  }

  error(text: string): void {
    this.show(text, 'error', 4200);
  }

  dismiss(id: number): void {
    this._messages.update((messages) => messages.filter((message) => message.id !== id));
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
  }
}
