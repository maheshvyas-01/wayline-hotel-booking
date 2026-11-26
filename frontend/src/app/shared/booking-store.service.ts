import { Injectable, signal } from '@angular/core';
import { Booking } from './models';

/** Remembers the latest booking so the confirmation page survives a refresh. */
@Injectable({ providedIn: 'root' })
export class BookingStore {
  private key = 'wayline.lastBooking';
  readonly booking = signal<Booking | null>(this.read());

  set(b: Booking | null): void {
    this.booking.set(b);
    try {
      if (b) sessionStorage.setItem(this.key, JSON.stringify(b));
      else sessionStorage.removeItem(this.key);
    } catch { /* storage unavailable: in-memory copy is enough */ }
  }

  private read(): Booking | null {
    try {
      const raw = sessionStorage.getItem(this.key);
      return raw ? (JSON.parse(raw) as Booking) : null;
    } catch { return null; }
  }
}
