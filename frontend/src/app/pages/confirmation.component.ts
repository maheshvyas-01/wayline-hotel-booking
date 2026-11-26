import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { BookingStore } from '../shared/booking-store.service';
import { PolicyComponent } from '../shared/policy.component';
import { VoucherComponent } from '../shared/voucher.component';

@Component({
  selector: 'app-confirmation',
  standalone: true,
  imports: [RouterLink, VoucherComponent, PolicyComponent],
  template: `
    @if (booking(); as b) {
      <div class="container page">
        <div class="head rise no-print">
          <p class="eyebrow">Booking confirmed</p>
          <h1>You are all set, {{ firstName(b.guestName) }}.</h1>
          <p class="muted">Keep this reference safe. With your email it lets you view or cancel the booking at any time.</p>
        </div>
        <app-voucher class="rise" [booking]="b" />
        <div class="actions no-print">
          <button class="btn btn-primary" (click)="print()">Print voucher</button>
          <button class="btn btn-ghost" (click)="copy(b.reference)">{{ copied() ? 'Copied ✓' : 'Copy reference' }}</button>
          <a class="btn btn-ghost" routerLink="/manage" [queryParams]="{ reference: b.reference }">Manage booking</a>
          <a class="btn btn-ghost" routerLink="/stays">Book another stay</a>
        </div>
        @if (b.policy) {
          <section class="card terms no-print"><h3>Your cancellation terms</h3><app-policy [policy]="b.policy" [total]="b.totalAmount" /></section>
        }
      </div>
    }
  `,
  styles: [`
    .page { padding: 2.5rem 0 0; display: grid; gap: 1.6rem; } h1 { font-size: clamp(1.9rem, 4vw, 2.8rem); margin: .4rem 0 .5rem; }
    .actions { display: flex; flex-wrap: wrap; gap: .8rem; } .terms { padding: 1.4rem; max-width: 560px; } .terms h3 { margin-bottom: .8rem; }
  `]
})
export class ConfirmationComponent implements OnInit {
  private store = inject(BookingStore);
  private router = inject(Router);
  readonly booking = this.store.booking;
  readonly copied = signal(false);

  ngOnInit() {
    if (!this.booking()) this.router.navigate(['/manage']);
  }

  firstName(full: string): string { return full.trim().split(/\s+/)[0]; }
  print() { window.print(); }

  async copy(ref: string) {
    try {
      await navigator.clipboard.writeText(ref);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch { /* clipboard blocked: the reference is visible on the voucher anyway */ }
  }
}
