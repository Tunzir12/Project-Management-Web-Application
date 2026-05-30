import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })

export class UnreadCountService {
  count = signal(0);

  decrement(): void {
    this.count.update(c => Math.max(0, c - 1));
  }

  reset(): void {
    this.count.set(0);
  }

  set(value: number): void {
    this.count.set(value);
  }
}