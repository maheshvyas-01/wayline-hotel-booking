import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, Input } from '@angular/core';
import { Booking } from './models';
import { coverGradient } from './utils';

/** The confirmation, designed like a boarding pass: main ticket on the left, reference stub on the right. */
@Component({
  selector: 'app-voucher',
  standalone: true,
  imports: [CurrencyPipe, DatePipe],
  template: `
    <article class="ticket" [class.cancelled]="booking.status === 'CANCELLED'">
      <div class="main">
        <div class="strip" [style.background]="cover(booking.hotelId)"></div>
        <p class="eyebrow">Stay voucher</p>
        <h2>{{ booking.hotelName }}</h2>
        <p class="loc">{{ booking.hotelLocation }}</p>
        <dl>
          <div><dt>Guest</dt><dd>{{ booking.guestName }}</dd></div>
          <div><dt>Check-in</dt><dd>{{ booking.checkIn | date:'EEE, d MMM y' }}<small>from 2:00 PM</small></dd></div>
          <div><dt>Check-out</dt><dd>{{ booking.checkOut | date:'EEE, d MMM y' }}<small>until 11:00 AM</small></dd></div>
          <div><dt>Nights</dt><dd>{{ booking.nights }}</dd></div>
          <div><dt>{{ booking.status === 'CANCELLED' ? 'Refunded' : 'Total' }}</dt>
            <dd>{{ (booking.status === 'CANCELLED' ? (booking.refundAmount ?? 0) : booking.totalAmount) | currency:'INR':'symbol':'1.0-2' }}</dd></div>
        </dl>
      </div>
      <div class="stub">
        <span class="label">Booking reference</span>
        <strong class="ref">{{ booking.reference }}</strong>
        <span class="stamp" [class.bad]="booking.status === 'CANCELLED'">{{ booking.status === 'CANCELLED' ? 'Cancelled' : 'Confirmed' }}</span>
        <span class="small">Show this reference at check-in. Keep it with the email you booked with.</span>
      </div>
    </article>
  `,
  styles: [`
    .ticket { display: grid; grid-template-columns: 1fr 250px; background: var(--card); border: 1.5px solid var(--ink); border-radius: 22px; overflow: hidden; box-shadow: 10px 12px 0 -2px rgba(23,33,29,.14); position: relative; }
    .main { padding: 0 1.8rem 1.6rem; position: relative; } .strip { height: 12px; margin: 0 -1.8rem 1.3rem; }
    h2 { font-size: clamp(1.5rem, 3vw, 2rem); margin-top: .25rem; } .loc { margin: .2rem 0 1.2rem; color: var(--ink-2); }
    dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 1rem 1.4rem; margin: 0; }
    dt { font-size: .68rem; text-transform: uppercase; letter-spacing: .12em; font-weight: 700; color: var(--ink-2); }
    dd { margin: .15rem 0 0; font-weight: 700; display: grid; } dd small { font-weight: 500; color: var(--ink-2); font-size: .78rem; }
    .stub { border-left: 2px dashed var(--ink); background: var(--paper-2); padding: 1.6rem 1.3rem; display: grid; align-content: center; gap: .7rem; text-align: center; position: relative; }
    .stub::before, .stub::after { content: ''; position: absolute; left: -13px; width: 24px; height: 24px; border-radius: 50%; background: var(--paper); border: 1.5px solid var(--ink); }
    .stub::before { top: -13px; clip-path: inset(50% 0 0 0); } .stub::after { bottom: -13px; clip-path: inset(0 0 50% 0); }
    .label { font-size: .68rem; text-transform: uppercase; letter-spacing: .14em; font-weight: 700; color: var(--ink-2); }
    .ref { font-family: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace; font-size: 1.45rem; letter-spacing: .06em; word-break: break-all; }
    .stamp { justify-self: center; border: 2px solid var(--ok); color: var(--ok); font-weight: 800; letter-spacing: .14em; text-transform: uppercase; font-size: .78rem; padding: .3rem .8rem; border-radius: 8px; transform: rotate(-4deg); }
    .stamp.bad { border-color: var(--bad); color: var(--bad); } .small { font-size: .76rem; color: var(--ink-2); }
    .cancelled .main { opacity: .72; }
    @media (max-width: 720px) { .ticket { grid-template-columns: 1fr; } .stub { border-left: 0; border-top: 2px dashed var(--ink); } .stub::before, .stub::after { display: none; } }
  `]
})
export class VoucherComponent {
  @Input({ required: true }) booking!: Booking;
  cover = coverGradient;
}
