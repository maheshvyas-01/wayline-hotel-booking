import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorOf } from '../shared/api.service';
import { Booking } from '../shared/models';
import { PolicyComponent } from '../shared/policy.component';
import { VoucherComponent } from '../shared/voucher.component';
import { EMAIL_RE } from '../shared/utils';

@Component({
  selector: 'app-manage',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, RouterLink, VoucherComponent, PolicyComponent],
  template: `
    <div class="container page">
      <div class="no-print">
        <p class="eyebrow">Manage booking</p>
        <h1>Find your booking</h1>
        <form class="find card" (ngSubmit)="find()" novalidate>
          <div class="field"><label for="r">Booking reference</label>
            <input id="r" name="r" [(ngModel)]="reference" placeholder="WL-XXXXXXXX" autocomplete="off" style="text-transform:uppercase"></div>
          <div class="field"><label for="m">Email used to book</label>
            <input id="m" name="m" type="email" [(ngModel)]="email" autocomplete="email"></div>
          <button class="btn btn-primary" type="submit" [disabled]="loading()">{{ loading() ? 'Looking…' : 'Find booking' }}</button>
        </form>
        @if (error()) { <div class="alert alert-bad" role="alert" style="margin-top:1rem">{{ error() }}</div> }
      </div>

      @if (booking(); as b) {
        <app-voucher class="rise" [booking]="b" />

        <section class="card action no-print">
          @if (b.status === 'CANCELLED') {
            <h3>This booking is cancelled</h3>
            <p class="muted">Refund of <b>{{ (b.refundAmount ?? 0) | currency:'INR':'symbol':'1.0-2' }}</b> has been recorded. The room has been released.</p>
          } @else if (b.cancellable && b.policy) {
            <h3>Cancel this booking</h3>
            <app-policy [policy]="b.policy" [total]="b.totalAmount" />
            @if (!confirming()) {
              <button class="btn btn-clay" (click)="confirming.set(true)">Cancel booking</button>
            } @else {
              <div class="confirm">
                <p><b>Cancel and get {{ (b.refundIfCancelledNow ?? 0) | currency:'INR':'symbol':'1.0-2' }} back?</b> This cannot be undone.</p>
                <div class="row">
                  <button class="btn btn-clay" (click)="cancel()" [disabled]="cancelling()">{{ cancelling() ? 'Cancelling…' : 'Yes, cancel it' }}</button>
                  <button class="btn btn-ghost" (click)="confirming.set(false)" [disabled]="cancelling()">Keep my booking</button>
                </div>
              </div>
            }
          } @else {
            <h3>This stay has started</h3>
            <p class="muted">Bookings can no longer be cancelled once check-in time has passed.</p>
          }
        </section>
        <div class="no-print"><button class="btn btn-ghost" (click)="print()">Print voucher</button>
          <a class="btn btn-ghost" routerLink="/stays" style="margin-left:.8rem">Book another stay</a></div>
      }
    </div>
  `,
  styles: [`
    .page { padding: 2.5rem 0 0; display: grid; gap: 1.6rem; } h1 { font-size: clamp(1.9rem, 4vw, 2.8rem); margin: .4rem 0 1.2rem; }
    .find { display: grid; grid-template-columns: 1fr 1fr auto; gap: 1rem; align-items: end; padding: 1.2rem; }
    .action { padding: 1.5rem; max-width: 620px; display: grid; gap: 1rem; justify-items: start; } .action h3 { font-size: 1.4rem; }
    .action app-policy { width: 100%; } .confirm { background: #f8e3df; border-radius: 14px; padding: 1rem 1.2rem; width: 100%; } .confirm p { margin: 0 0 .8rem; }
    .row { display: flex; gap: .8rem; flex-wrap: wrap; }
    @media (max-width: 760px) { .find { grid-template-columns: 1fr; } }
  `]
})
export class ManageComponent {
  private api = inject(ApiService);
  readonly booking = signal<Booking | null>(null);
  readonly loading = signal(false);
  readonly cancelling = signal(false);
  readonly confirming = signal(false);
  readonly error = signal('');
  reference = inject(ActivatedRoute).snapshot.queryParamMap.get('reference') ?? '';
  email = '';

  private clean(): boolean {
    this.reference = this.reference.trim().toUpperCase();
    this.email = this.email.trim();
    if (!this.reference || !this.email) { this.error.set('Enter both your booking reference and email.'); return false; }
    if (!EMAIL_RE.test(this.email)) { this.error.set('Enter a valid email address.'); return false; }
    this.error.set('');
    return true;
  }

  async find() {
    if (!this.clean() || this.loading()) return;
    this.loading.set(true);
    this.confirming.set(false);
    this.booking.set(null);
    try {
      this.booking.set(await firstValueFrom(this.api.lookup(this.reference, this.email)));
    } catch (e) {
      this.error.set(errorOf(e).message);
    } finally {
      this.loading.set(false);
    }
  }

  async cancel() {
    if (!this.clean() || this.cancelling()) return;
    this.cancelling.set(true);
    try {
      this.booking.set(await firstValueFrom(this.api.cancel(this.reference, this.email)));
      this.confirming.set(false);
    } catch (e) {
      this.error.set(errorOf(e).message);
      this.confirming.set(false);
    } finally {
      this.cancelling.set(false);
    }
  }

  print() { window.print(); }
}
